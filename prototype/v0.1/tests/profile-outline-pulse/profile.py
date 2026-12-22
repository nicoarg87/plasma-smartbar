#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Compare actual Qt Canvas pulses with controlled copies; no runtime changes."""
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

VARIANTS = ("original","timerOnly","fixedAlpha","external","globalAlpha")
HZ = os.sysconf("SC_CLK_TCK")

def replace_once(source, old, new):
    if source.count(old) != 1:
        raise ValueError("unexpected production source: " + old)
    return source.replace(old,new)

def variants(source):
    timer = "if (outline.orbiting || outline.pulseAffectsPixels) outline.requestPaint()"
    breathing = """const breathing = pulsing && allowMotion
            ? (1 - depth) + depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * (useExternalPulse ? externalPulsePhase : pulsePhase)))
            : 1"""
    fixed = replace_once(source,breathing,"const breathing = 0.65")
    timer_only = replace_once(source,timer,"// Control: preserve phase advancement without phase paint.")
    global_alpha = replace_once(source,"            layers.push({","            const layer = {")
    global_alpha = replace_once(global_alpha,"            })\n        }\n        return layers",
        "            }\n            layer.opaqueColor = Qt.rgba(layer.r,layer.g,layer.b,1)\n            layers.push(layer)\n        }\n        return layers")
    global_alpha = replace_once(global_alpha,"    function buildHaloLayers(accent, glow, gradient) {",
        "    readonly property color opaqueCoreColor: {\n        const c = glows && !glowGradient ? glowColor : accentColor\n        return Qt.rgba(c.r,c.g,c.b,1)\n    }\n\n    function buildHaloLayers(accent, glow, gradient) {")
    global_alpha = replace_once(global_alpha,"                ctx.strokeStyle = Qt.rgba(layer.r, layer.g, layer.b, alpha)",
        "                if (pulseAffectsPixels) {\n                    ctx.globalAlpha = alpha\n                    ctx.strokeStyle = layer.opaqueColor\n                } else ctx.strokeStyle = Qt.rgba(layer.r, layer.g, layer.b, alpha)")
    global_alpha = replace_once(global_alpha,"""        ctx.strokeStyle = Qt.rgba(core.r, core.g, core.b,
                                  glows ? 0.05 + intensity * breathing * 0.95 :
                                  orbiting ? 0.32 : 0.92)""",
        """        if (pulseAffectsPixels) {
            ctx.globalAlpha = 0.05 + intensity * breathing * 0.95
            ctx.strokeStyle = opaqueCoreColor
        } else ctx.strokeStyle = Qt.rgba(core.r, core.g, core.b,
                                  glows ? 0.05 + intensity * breathing * 0.95 :
                                  orbiting ? 0.32 : 0.92)""")
    return {"Original":source,"FixedAlpha":fixed,"TimerOnly":timer_only,"GlobalAlpha":global_alpha}

def stat(pid):
    fields=(Path("/proc") / str(pid) / "stat").read_text().rsplit(")",1)[1].split()
    return int(fields[11])+int(fields[12]),int(fields[19])

def measure(runner,work,variant,backend):
    config=dict(variant=variant,backend=backend)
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
            if "PULSE_PROFILE_BEGIN " in line:
                if start is not None: raise ValueError("duplicate begin")
                info=json.loads(line.split("PULSE_PROFILE_BEGIN ",1)[1])
                start=(time.monotonic(),stat(proc.pid))
            if "PULSE_PROFILE_DONE " in line:
                if start is None or end is not None: raise ValueError("invalid end")
                end=(time.monotonic(),stat(proc.pid))
                done=json.loads(line.split("PULSE_PROFILE_DONE ",1)[1])
        if proc.wait(timeout=2)!=0 or start is None or end is None:
            raise RuntimeError("QML failed or markers missing")
        duration=end[0]-start[0];ticks=end[1][0]-start[1][0]
        changes,paints=done["phaseChanges"],done["paints"]
        cadence=paints==0 if variant=="timerOnly" else 90<=paints<=127 and abs(paints-changes)<=5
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
    for v in VARIANTS:
        group=[r for r in runs if r["variant"]==v]
        if len(group)!=3: raise ValueError("invalid sample count: "+v)
        values=[r["cpuPercent"] for r in group]
        summary[v]=dict(cpuMedianPercent=statistics.median(values),cpuRangePercent=[min(values),max(values)],
                        cpuPercent=values,paints=[r["paints"] for r in group],
                        phaseChanges=[r["phaseChanges"] for r in group])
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
    with tempfile.TemporaryDirectory(prefix="smartbar-pulse-profile-") as tmp:
        work=Path(tmp);(work/"variants").mkdir()
        for name,source in copies.items():
            (work/"variants"/(name+".qml")).write_text(source)
        for name in ["tst_pixels.qml","tst_cost.qml"]:
            shutil.copyfile(Path(__file__).with_name(name),work/name)
        pixel=subprocess.run([args.runner,"-input",str(work/"tst_pixels.qml"),"-o","-,txt"],
                             capture_output=True,text=True,timeout=180)
        print(pixel.stdout,pixel.stderr,flush=True)
        records=[json.loads(line.split("PULSE_PIXEL_RESULT ",1)[1]) for line in pixel.stdout.splitlines()
                 if "PULSE_PIXEL_RESULT " in line]
        if pixel.returncode or len(records)!=1 or records[0]["cases"]!=240 or records[0]["controlsExact"]!=240 or records[0]["backend"]!=args.backend or records[0]["dpr"]!=1:
            raise ValueError("pixel diagnostic failed")
        runs=[]
        for trial in (1,2,3):
            for v in VARIANTS if trial%2 else reversed(VARIANTS):
                row=dict(measure(args.runner,work,v,args.backend),trial=trial)
                runs.append(row);print("PULSE_PROFILE_RUN "+json.dumps(row,sort_keys=True),flush=True)
        summary=summarize(runs)
        report=dict(backend=args.backend,sourceSha256=hashlib.sha256(src.encode()).hexdigest(),pixels=records[0],runs=runs,summary=summary,
                    limitation="isolated Qt test process; controls and candidate test only; no physical GPU, KWin, total SmartBar CPU or energy")
        args.output.write_text(json.dumps(report,indent=2)+"\n")
        print("PULSE_PROFILE_RESULT "+json.dumps(dict(summary=summary,pixels=records[0]),sort_keys=True),flush=True)

if __name__=="__main__":
    main()
