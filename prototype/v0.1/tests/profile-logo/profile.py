#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Marker-bounded process CPU and PSS, one real QML scene per fresh process."""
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

MODES = ("bare-paused", "decode-only", "bare-playing", "logo-square-paused",
         "logo-square-playing", "logo-capsule-paused", "logo-capsule-playing")
HZ = os.sysconf("SC_CLK_TCK")

def stat(pid):
    fields = (Path("/proc") / str(pid) / "stat").read_text().rsplit(")", 1)[1].split()
    return int(fields[11]) + int(fields[12]), int(fields[19])

def pss(pid):
    for line in (Path("/proc") / str(pid) / "smaps_rollup").read_text().splitlines():
        if line.startswith("Pss:"):
            return int(line.split()[1])
    raise ValueError("PSS missing")

def measure(runner, work, mode):
    (work / "Scenario.js").write_text(".pragma library\nvar mode = " + json.dumps(mode) + "\n")
    proc = subprocess.Popen([runner, "-input", str(work / "tst_profile.qml"), "-o", "-,txt"],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    lines = queue.Queue()
    def read():
        for line in proc.stdout:
            lines.put(line.rstrip())
        lines.put(None)
    threading.Thread(target=read, daemon=True).start()
    start = end = info = done = None
    samples = []
    transcript = []
    deadline = time.monotonic() + 35
    next_pss = 0
    try:
        while time.monotonic() < deadline:
            try:
                line = lines.get(timeout=0.1)
                if line is None:
                    break
                transcript.append(line)
                if "SMARTBAR_PROFILE_BEGIN " in line:
                    if start is not None:
                        raise ValueError("duplicate begin marker")
                    info = json.loads(line.split("SMARTBAR_PROFILE_BEGIN ", 1)[1])
                    start = (time.monotonic(), stat(proc.pid))
                if "SMARTBAR_PROFILE_DONE " in line:
                    if start is None or end is not None:
                        raise ValueError("invalid end marker")
                    end = (time.monotonic(), stat(proc.pid))
                    done = json.loads(line.split("SMARTBAR_PROFILE_DONE ", 1)[1])
            except queue.Empty:
                pass
            if start is not None and end is None and time.monotonic() >= next_pss:
                samples.append(pss(proc.pid))
                next_pss = time.monotonic() + 0.5
        if proc.wait(timeout=2) != 0 or start is None or end is None:
            raise RuntimeError("QML failed or measurement markers missing")
        duration = end[0] - start[0]
        ticks = end[1][0] - start[1][0]
        if not (5.5 <= duration <= 9 and ticks >= 0 and start[1][1] == end[1][1]
                and len(samples) >= 8 and info["mode"] == mode and info["backend"] == "OpenGL"
                and info["dpr"] == 1 and info["width"] > 0 and info["height"] > 0
                and info["frames"] > 1 and
                (done["changes"] > 0 if mode.endswith("-playing") or mode == "decode-only"
                 else done["changes"] == 0)):
            raise ValueError("invalid/contaminated sample: " + repr((info, done, duration, len(samples))))
        return dict(info, frameChanges=done["changes"], durationMs=round(duration*1000),
                    cpuTicks=ticks, ticksPerSecond=HZ,
                    cpuPercent=round(100*ticks/HZ/duration, 3), pssSamples=len(samples),
                    pssMedianKiB=statistics.median(samples), pssMinKiB=min(samples),
                    pssMaxKiB=max(samples))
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
    parser.add_argument("--logo", type=Path, required=True)
    parser.add_argument("--gif", type=Path, required=True)
    parser.add_argument("--reference-logo", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    modes = MODES if args.reference_logo is None else tuple(
        mode for shape in ('square', 'capsule') for playback in ('paused', 'playing')
        for mode in (f'ref-logo-{shape}-{playback}', f'logo-{shape}-{playback}'))
    runs = []
    with tempfile.TemporaryDirectory(prefix="smartbar-profile-") as tmp:
        work = Path(tmp)
        shutil.copyfile(args.logo, work/"LogoArtwork.qml")
        shutil.copyfile(args.reference_logo or args.logo, work/"ReferenceLogo.qml")
        shutil.copyfile(args.gif, work/"so-tropical.gif")
        shutil.copyfile(Path(__file__).with_name("tst_profile.qml"), work/"tst_profile.qml")
        for repeat in range(3):
            # Reverse and rotate the order to reduce systematic thermal/order effects.
            order = modes if repeat == 0 else (modes[::-1] if repeat == 1 else modes[3:]+modes[:3])
            for position, mode in enumerate(order):
                result = measure(args.runner, work, mode)
                runs.append(dict(result, repeat=repeat+1, position=position+1))
                print("SMARTBAR_PROFILE_RUN "+json.dumps(runs[-1], sort_keys=True), flush=True)
    if len({(r["frames"],r["width"],r["height"],r["dpr"]) for r in runs}) != 1:
        raise ValueError("different asset geometry or frame count")
    report = {"schema":1, "environment":"Qt Quick OpenGL RHI, Xvfb, Mesa software rendering; CPU/PSS of tester only",
              "logoSha256":hashlib.sha256(args.logo.read_bytes()).hexdigest(),
              "referenceLogoSha256":hashlib.sha256(args.reference_logo.read_bytes()).hexdigest() if args.reference_logo else None,
              "gifSha256":hashlib.sha256(args.gif.read_bytes()).hexdigest(),
              "runs":runs,
              "summary":{mode:{"cpuMedianPercent":statistics.median(r["cpuPercent"] for r in runs if r["mode"]==mode),
                                "cpuRangePercent":[min(r["cpuPercent"] for r in runs if r["mode"]==mode),
                                                   max(r["cpuPercent"] for r in runs if r["mode"]==mode)],
                                "pssMedianKiB":statistics.median(r["pssMedianKiB"] for r in runs if r["mode"]==mode),
                                "frameChanges":[r["frameChanges"] for r in runs if r["mode"]==mode]}
                         for mode in modes}}
    args.output.write_text(json.dumps(report, indent=2)+"\n")
    print("SMARTBAR_PROFILE_RESULT "+json.dumps(report["summary"],sort_keys=True), flush=True)

if __name__ == "__main__":
    main()
