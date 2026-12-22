#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""CPU of the actual isolated Qt outline; compare EB15 with its parent."""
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

# Same canvas 120 x 80, default stroke/palette/halo/pulse/speed;
# capsule/solid/22 are the representative profile, star/dotted/85 a stress case.
SCENARIOS = [
    ("off", "off", "capsule", "solid", 22, ("current",)),
    ("steady", "steady", "capsule", "solid", 22, ("current",)),
    ("glow", "glow", "capsule", "solid", 22, ("current",)),
    ("breathe", "breathe", "capsule", "solid", 22, ("current",)),
    ("orbit", "orbit", "capsule", "solid", 22, ("reference", "current")),
    ("orbitGlow", "orbitGlow", "capsule", "solid", 22, ("reference", "current")),
    ("starDottedOrbitGlow", "orbitGlow", "star", "dotted", 85, ("reference", "current")),
]

def stat(pid):
    fields = (Path("/proc") / str(pid) / "stat").read_text().rsplit(")", 1)[1].split()
    return int(fields[11]) + int(fields[12]), int(fields[19])

def measure(runner, work, scenario, variant, backend):
    name, effect, shape, style, percent, _ = scenario
    config = dict(variant=variant, effect=effect, shape=shape, trailStyle=style,
                  trailPercent=percent, backend=backend)
    (work / "Scenario.js").write_text(".pragma library\n" + "".join(
        "var " + key + " = " + json.dumps(value) + "\n" for key, value in config.items()))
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
            except queue.Empty:
                continue
            if line is None:
                break
            transcript.append(line)
            if "OUTLINE_PROFILE_BEGIN " in line:
                if start is not None:
                    raise ValueError("duplicate begin")
                info = json.loads(line.split("OUTLINE_PROFILE_BEGIN ", 1)[1])
                start = (time.monotonic(), stat(proc.pid))
            if "OUTLINE_PROFILE_DONE " in line:
                if start is None or end is not None:
                    raise ValueError("invalid end")
                end = (time.monotonic(), stat(proc.pid))
                done = json.loads(line.split("OUTLINE_PROFILE_DONE ", 1)[1])
        if proc.wait(timeout=2) != 0 or start is None or end is None:
            raise RuntimeError("QML failed or markers missing")
        duration = end[0] - start[0]
        ticks = end[1][0] - start[1][0]
        change, paint = done["phaseChanges"], done["paints"]
        animated = effect in ("breathe", "orbit", "orbitGlow")
        cadence = (95 <= change <= 125 and 90 <= paint <= 127 and abs(change-paint) <= 5
                   if animated else change == paint == 0)
        if not (5.5 <= duration <= 9 and ticks >= 0 and start[1][1] == end[1][1]
                and all(info.get(k) == v for k, v in config.items())
                and (info["width"], info["height"], info["dpr"]) == (120,80,1) and cadence):
            raise ValueError("invalid sample: " + repr((info, done, duration)))
        return dict(info, **done, scenario=name, durationMs=round(duration*1000, 3),
                    cpuTicks=ticks, ticksPerSecond=HZ,
                    cpuPercent=round(100*ticks/HZ/duration, 4))
    except Exception:
        print("\n".join(transcript), flush=True)
        raise
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait()
        proc.stdout.close()

def pixel_check(args, work):
    (work/"current").mkdir()
    (work/"reference").mkdir()
    for variant, path in (("current",args.current),("reference",args.reference)):
        source = path.read_text()
        expr = "running: outline.moving && outline.visible"
        if source.count(expr) != 1:
            raise ValueError("could not freeze exact Timer for pixels")
        (work/variant/"SoActivityOutline.qml").write_text(source.replace(expr, "running: false"))
    shutil.copyfile(args.visual, work/"tst_activity_outline.qml")
    result = subprocess.run([args.runner, "-input", str(work/"tst_activity_outline.qml"), "-o", "-,txt"],
                            capture_output=True, text=True, timeout=100)
    print(result.stdout, result.stderr, flush=True)
    if result.returncode or "SO_OUTLINE_QT pixel_equivalence_cases=150" not in result.stdout or \
            "SO_OUTLINE_ORBIT_CACHE phase_reuse=12" not in result.stdout:
        raise ValueError("pixel equivalence or cache regression failed")

def summarize(runs):
    groups = {}
    for name, _, _, _, _, variants in SCENARIOS:
        for v in variants:
            group = [r for r in runs if r["scenario"] == name and r["variant"] == v]
            if len(group) != 3:
                raise ValueError("missing samples: " + name + "/" + v)
            values = [r["cpuPercent"] for r in group]
            groups[name+"/"+v] = dict(cpuMedianPercent=statistics.median(values),
                                  cpuRangePercent=[min(values),max(values)], cpuPercent=values,
                                  paints=[r["paints"] for r in group],
                                  phaseChanges=[r["phaseChanges"] for r in group])
    paired = {}
    for name, _, _, _, _, variants in SCENARIOS:
        if len(variants) == 2:
            diffs = []
            for trial in (1,2,3):
                before = next(r for r in runs if r["scenario"]==name and r["variant"]=="reference" and r["trial"]==trial)
                after = next(r for r in runs if r["scenario"]==name and r["variant"]=="current" and r["trial"]==trial)
                diffs.append(round(before["cpuPercent"]-after["cpuPercent"],4))
            paired[name] = dict(beforeMinusAfterCpuPoints=diffs, medianPoints=statistics.median(diffs))
    return groups, paired

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runner", required=True)
    parser.add_argument("--current", type=Path, required=True)
    parser.add_argument("--reference", type=Path, required=True)
    parser.add_argument("--visual", type=Path, required=True)
    parser.add_argument("--backend", choices=["software", "opengl"], required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="smartbar-outline-profile-") as tmp:
        work = Path(tmp)
        pixel = work/"pixels"
        pixel.mkdir()
        pixel_check(args, pixel)
        for variant, path in (("reference",args.reference),("current",args.current)):
            (work/variant).mkdir()
            shutil.copyfile(path,work/variant/"SoActivityOutline.qml")
        shutil.copyfile(Path(__file__).with_name("tst_cost.qml"),work/"tst_cost.qml")
        runs = []
        # Alternate scenario order and A/B order; independent process per sample.
        for trial in (1,2,3):
            for scenario in SCENARIOS if trial % 2 else reversed(SCENARIOS):
                for variant in scenario[-1] if trial % 2 else reversed(scenario[-1]):
                    row = dict(measure(args.runner, work, scenario, variant, args.backend), trial=trial)
                    runs.append(row)
                    print("OUTLINE_PROFILE_RUN " + json.dumps(row, sort_keys=True), flush=True)
        groups, paired = summarize(runs)
        report = dict(backend=args.backend, currentSha256=hashlib.sha256(args.current.read_bytes()).hexdigest(),
                      referenceSha256=hashlib.sha256(args.reference.read_bytes()).hexdigest(),
                      runs=runs, summary=groups, paired=paired, pixelCheck="pass",
                      limitation="CPU ticks of isolated Qt test process (including fixture); no KWin, physical GPU, physical CPU comparison, or energy")
        args.output.write_text(json.dumps(report, indent=2)+"\n")
        print("OUTLINE_PROFILE_RESULT "+json.dumps(dict(summary=groups,paired=paired), sort_keys=True), flush=True)

if __name__ == "__main__":
    main()
