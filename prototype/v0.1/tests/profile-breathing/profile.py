#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Compare unchanged production Canvas with a test-only cached texture candidate."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import queue
import shutil
import statistics
import subprocess
import tempfile
import threading
import time

HZ = os.sysconf("SC_CLK_TCK")

def candidate(source):
    # Fail closed if the tested production source changes.
    handler = """                    function onGradientBreathingFactorChanged() {
                        if (host.soledadGradientEnabled) canvas.requestVisiblePaint()
                    }
"""
    guarded = handler.replace("if (host.soledadGradientEnabled)",
        "// At exactly zero fill opacity, phase cannot change the pixels.\n"
        "                        // Opacity changes and reveal already invalidate the texture.\n"
        "                        if (host.soledadGradientEnabled && host.soledadOpacity !== 0)")
    if guarded in source:
        handler = guarded
    alpha = "host.soledadOpacity * host.gradientBreathingFactor"
    assert source.count(handler) == 1 and source.count(alpha) == 4
    assert source.count("    required property var host\n") == 1
    return source.replace(handler, "").replace(alpha, "1").replace(
        "    required property var host\n",
        "    required property var host\n"
        "    opacity: host.soledadGradientEnabled ? host.soledadOpacity * host.gradientBreathingFactor : 1\n")

def stat(pid):
    fields = (Path("/proc") / str(pid) / "stat").read_text().rsplit(")", 1)[1].split()
    return int(fields[11]) + int(fields[12]), int(fields[19])

def measure(runner, work, mode, backend):
    (work / "Scenario.js").write_text(".pragma library\nvar mode = " + json.dumps(mode) +
                                      "\nvar backend = " + json.dumps(backend) + "\n")
    proc = subprocess.Popen([runner, "-input", str(work/"tst_cost.qml"), "-o", "-,txt"],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    lines = queue.Queue()
    def read():
        for line in proc.stdout:
            lines.put(line.rstrip())
        lines.put(None)
    threading.Thread(target=read, daemon=True).start()
    start = end = info = done = None
    transcript = []
    deadline = time.monotonic() + 35
    try:
        while time.monotonic() < deadline:
            try:
                line = lines.get(timeout=0.2)
                if line is None:
                    break
                transcript.append(line)
                if "BREATH_PROFILE_BEGIN " in line:
                    if start is not None:
                        raise ValueError("duplicate begin")
                    info = json.loads(line.split("BREATH_PROFILE_BEGIN ", 1)[1])
                    start = (time.monotonic(), stat(proc.pid))
                if "BREATH_PROFILE_DONE " in line:
                    if start is None or end is not None:
                        raise ValueError("invalid end")
                    end = (time.monotonic(), stat(proc.pid))
                    done = json.loads(line.split("BREATH_PROFILE_DONE ", 1)[1])
            except queue.Empty:
                pass
        if proc.wait(timeout=2) != 0 or start is None or end is None:
            raise RuntimeError("QML failed or markers missing")
        duration = end[0] - start[0]
        ticks = end[1][0] - start[1][0]
        if not (5.5 <= duration <= 9 and ticks >= 0 and start[1][1] == end[1][1]
                and info["mode"] == mode and info["backend"] == backend and info["dpr"] == 1
                and 95 <= done["phaseChanges"] <= 125
                and (done["paints"] >= 90 if mode == "reference" else done["paints"] == 0)):
            raise ValueError("invalid sample: " + repr((info, done, duration)))
        return dict(info, **done, durationMs=round(duration*1000), cpuTicks=ticks,
                    ticksPerSecond=HZ, cpuPercent=round(100*ticks/HZ/duration, 3))
    except Exception:
        print("\n".join(transcript), flush=True)
        raise
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait()
        proc.stdout.close()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runner", required=True)
    parser.add_argument("--ui", type=Path, required=True)
    parser.add_argument("--reference-dir", type=Path, required=True)
    parser.add_argument("--visual", type=Path, required=True)
    parser.add_argument("--backend", choices=["software", "opengl"], required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    source = (args.ui/"SoledadIslandSurface.qml").read_text()
    cached = candidate(source)
    with tempfile.TemporaryDirectory(prefix="smartbar-breath-profile-") as tmp:
        work = Path(tmp)
        (work/"SoledadIslandSurface.qml").write_text(source)
        (work/"CachedSurface.qml").write_text(cached)
        shutil.copyfile(args.ui/"SoledadBreathingMath.js", work/"SoledadBreathingMath.js")
        for name in ["tst_pixels.qml", "tst_cost.qml", "SurfaceHost.qml"]:
            shutil.copyfile(Path(__file__).with_name(name), work/name)
        # Real production and exact fixed pre-guard reference, separate from cached experiment.
        (work/"current").mkdir()
        (work/"reference").mkdir()
        for name in ["SoledadIslandSurface.qml", "SoledadTipBackground.qml"]:
            shutil.copyfile(args.ui/name, work/"current"/name)
            shutil.copyfile(args.reference_dir/name, work/"reference"/name)
        shutil.copyfile(args.visual, work/"tst_exclusive_surfaces.qml")
        check = subprocess.run([args.runner, "-input", str(work/"tst_exclusive_surfaces.qml"), "-o", "-,txt"],
                               capture_output=True, text=True, timeout=120)
        print(check.stdout, check.stderr, flush=True)
        if check.returncode:
            raise RuntimeError("exact zero-opacity regression failed")
        zero = [json.loads(line.split("SO_SURFACE_ZERO_ALPHA ", 1)[1]) for line in check.stdout.splitlines()
                if "SO_SURFACE_ZERO_ALPHA " in line]
        if len(zero)!=1 or zero[0]["cases"]!=4 or zero[0]["currentPaints"]!=0 or zero[0]["backend"]!=args.backend:
            raise ValueError("invalid zero-opacity regression")
        # Candidate discrepancies are evidence against deployment, not a failed diagnostic.
        pixel = subprocess.run([args.runner, "-input", str(work/"tst_pixels.qml"), "-o", "-,txt"],
                               capture_output=True, text=True, timeout=180)
        print(pixel.stdout, pixel.stderr, flush=True)
        if pixel.returncode:
            raise RuntimeError("pixel diagnostic failed")
        records = [json.loads(line.split("BREATH_PIXELS ", 1)[1]) for line in pixel.stdout.splitlines()
                   if "BREATH_PIXELS " in line]
        if len(records) != 1 or records[0]["cases"] != 384 or records[0]["baselineExact"] != 384:
            raise ValueError("missing or invalid pixel matrix")
        if records[0]["backend"] != args.backend:
            raise ValueError("pixel backend mismatch")
        runs = []
        for trial in range(1, 4):
            for mode in (("reference", "cached") if trial % 2 else ("cached", "reference")):
                result = dict(measure(args.runner, work, mode, args.backend), trial=trial)
                runs.append(result)
                print("BREATH_PROFILE_RUN " + json.dumps(result, sort_keys=True), flush=True)
        if len({(r["width"], r["height"], r["dpr"]) for r in runs}) != 1:
            raise ValueError("different geometry")
        summary = {mode: {"cpuMedianPercent": statistics.median(r["cpuPercent"] for r in runs if r["mode"]==mode),
                          "cpuRangePercent": [min(r["cpuPercent"] for r in runs if r["mode"]==mode),
                                              max(r["cpuPercent"] for r in runs if r["mode"]==mode)],
                          "paints": [r["paints"] for r in runs if r["mode"]==mode],
                          "phaseChanges": [r["phaseChanges"] for r in runs if r["mode"]==mode]}
                   for mode in ("reference", "cached")}
        report = dict(backend=args.backend, referenceSha256=hashlib.sha256(source.encode()).hexdigest(),
                      candidateSha256=hashlib.sha256(cached.encode()).hexdigest(),
                      pixels=records[0], zeroOpacity=zero[0], runs=runs, summary=summary,
                      limitation="Qt isolated tester process, no KWin or physical GPU/energy")
        args.output.write_text(json.dumps(report, indent=2)+"\n")
        print("BREATH_PROFILE_RESULT "+json.dumps(summary, sort_keys=True), flush=True)

if __name__ == "__main__":
    main()
