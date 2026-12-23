#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Factorial CPU profile of three concurrent, unmodified Qt graphics layers."""
import argparse, hashlib, itertools, json, os, queue, shutil, statistics, subprocess, tempfile, threading, time
from pathlib import Path

HZ = os.sysconf("SC_CLK_TCK")
FLAGS = ("gif", "outline", "surface")
CASES = list(itertools.product((False, True), repeat=3))
def key(flags):
    return "".join("1" if x else "0" for x in flags)

def stat(pid):
    fields=(Path("/proc") / str(pid) / "stat").read_text().rsplit(")",1)[1].split()
    return int(fields[11])+int(fields[12]),int(fields[19])

def measure(runner,work,flags):
    config=dict(zip(FLAGS,flags))
    (work/"Scenario.js").write_text(".pragma library\n"+"".join("var "+k+" = "+json.dumps(v)+"\n" for k,v in config.items()))
    proc=subprocess.Popen([runner,"-input",str(work/"tst_cost.qml"),"-o","-,txt"],
                          stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1)
    lines=queue.Queue()
    def reader():
        for line in proc.stdout:
            lines.put(line.rstrip())
        lines.put(None)
    threading.Thread(target=reader,daemon=True).start()
    start=end=info=done=None
    transcript=[]
    deadline=time.monotonic()+40
    try:
        while time.monotonic()<deadline:
            try: line=lines.get(timeout=.2)
            except queue.Empty: continue
            if line is None: break
            transcript.append(line)
            if "JOINT_BEGIN " in line:
                if start is not None: raise ValueError("duplicate begin")
                info=json.loads(line.split("JOINT_BEGIN ",1)[1])
                start=(time.monotonic(),stat(proc.pid))
            if "JOINT_DONE " in line:
                if start is None or end is not None: raise ValueError("invalid end")
                end=(time.monotonic(),stat(proc.pid))
                done=json.loads(line.split("JOINT_DONE ",1)[1])
        if proc.wait(timeout=2)!=0 or start is None or end is None:
            raise RuntimeError("Qt failed or markers missing")
        if any("QWARN" in x or "QCRITICAL" in x for x in transcript):
            raise RuntimeError("Qt warning or critical diagnostic")
        duration=end[0]-start[0]; ticks=end[1][0]-start[1][0]
        changes=done["phaseChanges"]
        def cadence(paints):
            return 90<=paints<=127 and abs(paints-changes)<=5
        if not (5.5<=duration<=9 and ticks>=0 and start[1][1]==end[1][1]
                and all(info.get(k)==v for k,v in config.items())
                and (info["backend"],info["dpr"],info["logoSize"],info["outlineSize"],info["surfaceSize"])==("opengl",1,[104,36],[132,58],[600,44])
                and info["gifFrameCount"]>1 and (95<=changes<=125 if flags[1] or flags[2] else changes==0)
                and (done["gifFrames"]>0 if flags[0] else done["gifFrames"]==0)
                and (not flags[1] or cadence(done["outlinePaints"]))
                and (not flags[2] or cadence(done["surfacePaints"]))):
            raise ValueError("invalid sample: "+repr((info,done,duration)))
        return dict(info,**done,case=key(flags),durationMs=round(duration*1000,3),cpuTicks=ticks,
                    ticksPerSecond=HZ,cpuPercent=round(100*ticks/HZ/duration,4))
    except Exception:
        print("\n".join(transcript),flush=True)
        raise
    finally:
        if proc.poll() is None:
            proc.kill(); proc.wait()
        proc.stdout.close()

def summarize(runs):
    by_case={}
    for flags in CASES:
        c=key(flags); rows=[r for r in runs if r["case"]==c]
        if len(rows)!=3 or sorted(r["trial"] for r in rows)!=[1,2,3]: raise ValueError("bad sample count")
        vals=[r["cpuPercent"] for r in rows]
        by_case[c]=dict(cpuMedianPercent=statistics.median(vals),cpuRangePercent=[min(vals),max(vals)],
                        cpuPercent=vals,outlinePaints=[r["outlinePaints"] for r in rows],
                        surfacePaints=[r["surfacePaints"] for r in rows],gifFrames=[r["gifFrames"] for r in rows],
                        sceneFrames=[r["sceneFrames"] for r in rows])
    contrasts=[]
    for trial in (1,2,3):
        v={r["case"]:r["cpuPercent"] for r in runs if r["trial"]==trial}
        base=v["000"]; singles={n: v[c]-base for n,c in zip(FLAGS,("100","010","001"))}
        pairs={n:v[c]-v[a]-v[b]+base for n,c,a,b in [("gif_outline","110","100","010"),("gif_surface","101","100","001"),("outline_surface","011","010","001")]}
        contrasts.append(dict(trial=trial,baseline=base,singleDeltas=singles,pairInteractions=pairs,allExcessPP=v["111"]-base-sum(singles.values())))
    return by_case,contrasts,statistics.median(c["allExcessPP"] for c in contrasts)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runner",required=True)
    parser.add_argument("--ui",type=Path,required=True)
    parser.add_argument("--surface-host",type=Path,required=True)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    names=("LogoArtwork.qml","SoActivityOutline.qml","SoledadIslandSurface.qml","SoledadBreathingMath.js")
    src={name:args.ui/name for name in names}
    src["so-tropical.gif"]=args.ui/"assets/so-tropical.gif"
    src["SurfaceHost.qml"]=args.surface_host
    with tempfile.TemporaryDirectory(prefix="smartbar-joint-profile-") as tmp:
        work=Path(tmp)
        for name,file in src.items(): shutil.copyfile(file,work/name)
        shutil.copyfile(Path(__file__).with_name("tst_cost.qml"),work/"tst_cost.qml")
        runs=[]
        for trial in (1,2,3):
            order=CASES if trial==1 else list(reversed(CASES)) if trial==2 else CASES[4:]+CASES[:4]
            for flags in order:
                row=dict(measure(args.runner,work,flags),trial=trial)
                runs.append(row);print("JOINT_RUN "+json.dumps(row,sort_keys=True),flush=True)
        summary,contrasts,median=summarize(runs)
        report=dict(backend="opengl",sourceSha256={n:hashlib.sha256(p.read_bytes()).hexdigest() for n,p in src.items()},
                    runs=runs,summary=summary,contrasts=contrasts,medianAllExcessPP=median,
                    limitation="QtTest isolated process with synthetic geometry; Mesa llvmpipe, not KWin, physical GPU, native FPS, or energy; controls only freeze animations, not a deployable variant")
        args.output.write_text(json.dumps(report,indent=2)+"\n")
        print("JOINT_RESULT "+json.dumps(dict(summary=summary,contrasts=contrasts,medianAllExcessPP=median),sort_keys=True),flush=True)

if __name__=="__main__":
    main()
