#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Test removal of Canvas reset using controlled copies; no runtime changes."""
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

VARIANTS = ("original","noReset")
EFFECTS = ("breathe","orbitGlow")
HZ = os.sysconf("SC_CLK_TCK")

def replace_once(source, old, new):
    if source.count(old) != 1:
        raise ValueError("unexpected production source: " + old)
    return source.replace(old,new)

def variants(source):
    return {"Original":source,"NoReset":replace_once(source,"        ctx.reset()\n","")}


def stat(pid):
    fields=(Path("/proc") / str(pid) / "stat").read_text().rsplit(")",1)[1].split()
    return int(fields[11])+int(fields[12]),int(fields[19])

def measure(runner,work,variant,backend,effect):
    config=dict(variant=variant,backend=backend,effect=effect)
    (work/"Scenario.js").write_text(".pragma library\n"+"".join("var "+k+" = "+json.dumps(v)+"\n" for k,v in config.items()))
    proc=subprocess.Popen([runner,"-input",str(work/"tst_cost.qml"),"-o","-,txt"],
                          stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1)
    lines=queue.Queue()
    def read():
        for line in proc.stdout:
            lines.put(line.rstrip())
        lines.put(None)
    threading.Thread(target=read,daemon=True).start()
    start=end=info=done=None
    transcript=[]
    deadline=time.monotonic()+35
    try:
        while time.monotonic()<deadline:
            try: line=lines.get(timeout=0.2)
            except queue.Empty: continue
            if line is None: break
            transcript.append(line)
            if "RESET_PROFILE_BEGIN " in line:
                if start is not None: raise ValueError("duplicate begin")
                info=json.loads(line.split("RESET_PROFILE_BEGIN ",1)[1])
                start=(time.monotonic(),stat(proc.pid))
            if "RESET_PROFILE_DONE " in line:
                if start is None or end is not None: raise ValueError("invalid end")
                end=(time.monotonic(),stat(proc.pid))
                done=json.loads(line.split("RESET_PROFILE_DONE ",1)[1])
        if proc.wait(timeout=2)!=0 or start is None or end is None:
            raise RuntimeError("QML failed or markers missing")
        duration=end[0]-start[0];ticks=end[1][0]-start[1][0]
        changes,paints=done["phaseChanges"],done["paints"]
        cadence=90<=paints<=127 and abs(paints-changes)<=5
        if not (5.5<=duration<=9 and ticks>=0 and start[1][1]==end[1][1]
                and all(info.get(k)==v for k,v in config.items())
                and (info["dpr"],info["width"],info["height"])==(1,120,80)
                and 95<=changes<=125 and cadence):
            raise ValueError("invalid sample: "+repr((info,done,duration)))
        return dict(info,**done,durationMs=round(duration*1000,3),cpuTicks=ticks,
                    ticksPerSecond=HZ,cpuPercent=round(100*ticks/HZ/duration,4))
    except Exception:
        print("\n".join(transcript),flush=True)
        raise
    finally:
        if proc.poll() is None:
            proc.kill();proc.wait()
        proc.stdout.close()

def summarize(runs):
    summary={}
    for effect in EFFECTS:
        group=[r for r in runs if r["effect"]==effect]
        pairs=[]
        for trial in (1,2,3):
            before,after=([r for r in group if r["trial"]==trial and r["variant"]==v] for v in VARIANTS)
            if len(before)!=1 or len(after)!=1: raise ValueError("invalid paired sample")
            pairs.append(round(before[0]["cpuPercent"]-after[0]["cpuPercent"],4))
        summary[effect]=dict(pairedSavingPP=pairs,medianSavingPP=statistics.median(pairs))
        for v in VARIANTS:
            rows=[r for r in group if r["variant"]==v]
            values=[r["cpuPercent"] for r in rows]
            summary[effect][v]=dict(cpuMedianPercent=statistics.median(values),cpuRangePercent=[min(values),max(values)],
                                  cpuPercent=values,paints=[r["paints"] for r in rows])
    return summary


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runner",required=True)
    parser.add_argument("--source",type=Path,required=True)
    parser.add_argument("--backend",choices=["software","opengl"],required=True)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    src=args.source.read_text()
    copies=variants(src)
    with tempfile.TemporaryDirectory(prefix="smartbar-reset-profile-") as tmp:
        work=Path(tmp);(work/"variants").mkdir()
        for name,source in copies.items():
            # Only freeze the timer for deterministic visual tests, not the native timing test.
            (work/"variants"/(name+".qml")).write_text(replace_once(source,"running: outline.moving && outline.visible","running: false"))
        for name in ["tst_pixels.qml","tst_cost.qml"]:
            shutil.copyfile(Path(__file__).with_name(name),work/name)
        pixel=subprocess.run([args.runner,"-input",str(work/"tst_pixels.qml"),"-o","-,txt"],
                             capture_output=True,text=True,timeout=180)
        print(pixel.stdout,pixel.stderr,flush=True)
        records=[json.loads(line.split("RESET_PIXEL_RESULT ",1)[1]) for line in pixel.stdout.splitlines()
                 if "RESET_PIXEL_RESULT " in line]
        if pixel.returncode or len(records)!=1 or records[0]["cases"]!=157 or records[0]["controlsExact"]!=157 or records[0]["backend"]!=args.backend or records[0]["dpr"]!=1:
            raise ValueError("pixel diagnostic failed")
        for name,source in copies.items():
            (work/"variants"/(name+".qml")).write_text(source)
        runs=[]
        for trial in (1,2,3):
            for effect in EFFECTS if trial%2 else reversed(EFFECTS):
                for v in VARIANTS if trial%2 else reversed(VARIANTS):
                    row=dict(measure(args.runner,work,v,args.backend,effect),trial=trial)
                    runs.append(row);print("RESET_PROFILE_RUN "+json.dumps(row,sort_keys=True),flush=True)
        summary=summarize(runs)
        report=dict(backend=args.backend,sourceSha256=hashlib.sha256(src.encode()).hexdigest(),pixels=records[0],runs=runs,summary=summary,
                    limitation="isolated Qt test process; controls and candidate test only; no physical GPU, KWin, total SmartBar CPU or energy")
        args.output.write_text(json.dumps(report,indent=2)+"\n")
        print("RESET_PROFILE_RESULT "+json.dumps(dict(summary=summary,pixels=records[0]),sort_keys=True),flush=True)

if __name__=="__main__":
    main()
