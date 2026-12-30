# SPDX-License-Identifier: MIT
"""Only classify measured coverage; never infer audible cuts or host cause."""
import json, os, pathlib, sys, math
root=pathlib.Path(sys.argv[1])
results={}
for phase in ("playback", "recording"):
    for mode in ("off","on"):
        key=f"{phase}-{mode}"
        r=json.loads((root/f"{key}.json").read_text())
        assert r["samples"]==8 and r["durationMs"]>=6500, key
        groups={g["label"]:g for g in r["groups"]}
        for group in ("pipewire","pipewire_pulse"):
            assert groups[group]["matchedProcessIntervals"]>=6, (key,group)
        encoder=groups["ffmpeg_independent"]
        if phase=="recording":
            assert encoder["matchedProcessIntervals"]>=6 and encoder["observedCpuMeanPercent"]>0, key
        else:
            assert encoder["maxObservedProcesses"]==0, key
        pw=r["pipewire"]
        assert pw["status"]=="observed" and pw["frames"]>=3 and pw["matchedNodeIntervals"]>=2, (key,pw)
        assert pw["unparsedRows"]==0 and pw["counterRegressions"]==0, (key,pw)
        cpu=float((root/f"{key}.cpu").read_text().split()[1])
        assert math.isfinite(cpu) and cpu>=0, key
        results[key]={"observerCpuPercent":cpu,
                      "encoderCpuPercent":encoder["observedCpuMeanPercent"],
                      "pipewireCpuPercent":groups["pipewire"]["observedCpuMeanPercent"],
                      "pipewirePulseCpuPercent":groups["pipewire_pulse"]["observedCpuMeanPercent"],
                      "errIncreasingIntervals":pw["intervalsWithErrIncrease"],
                      "matchedNodeIntervals":pw["matchedNodeIntervals"]}
summary={"scope":"private PipeWire/PulseAudio-compatible playback and independent software video encoding, no physical devices or compositor","phases":results}
(root/"summary.json").write_text(json.dumps(summary,indent=2)+"\n")
print(json.dumps(summary,indent=2))
if os.environ.get("GITHUB_OUTPUT"):
    with open(os.environ["GITHUB_OUTPUT"],"a") as out:
        for key,result in results.items():
            phase=key.replace("-","_")
            out.write(f"{phase}_err={'increased' if result['errIncreasingIntervals'] else 'zero'}\n")
            cpu=result["observerCpuPercent"]
            out.write(f"{phase}_cpu={'under_1' if cpu<1 else 'under_5' if cpu<5 else 'at_least_5'}\n")
