#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""EB36: bounded experiment for the exact bundled 16-frame GIF, not runtime policy."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import statistics
import tempfile

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / "profile-logo"
spec = importlib.util.spec_from_file_location("logo_profile", BASE / "profile.py")
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
EXPECTED_GIF = (16, 439, 217)
MODES = ("ref-logo-square-playing", "logo-square-playing",
         "ref-logo-capsule-playing", "logo-capsule-playing")

def candidate(reference):
    source = reference.read_text()
    old = "            cache: false\n"
    if source.count(old) != 1:
        raise ValueError("reference cache contract changed")
    return source.replace(old, "            cache: true\n")

def summary(rows):
    result = {}
    for shape in ("square", "capsule"):
        pairs = []
        for trial in (1, 2, 3):
            subset = {r["mode"]: r for r in rows if r["trial"] == trial}
            a, b = (subset[f"ref-logo-{shape}-playing"], subset[f"logo-{shape}-playing"])
            if not all((r["frames"], r["width"], r["height"]) == EXPECTED_GIF
                       and 39 <= r["frameChanges"] <= 41 for r in (a, b)):
                raise ValueError("unexpected asset or cadence")
            if abs(a["frameChanges"]-b["frameChanges"]) > 1:
                raise ValueError("cadence differs across pair")
            pairs.append({"trial": trial, "cpuSavedPP": round(a["cpuPercent"]-b["cpuPercent"], 3),
                          "pssDeltaKiB": b["pssMedianKiB"]-a["pssMedianKiB"],
                          "peakPssDeltaKiB": b["pssMaxKiB"]-a["pssMaxKiB"],
                          "referenceCPU": a["cpuPercent"], "candidateCPU": b["cpuPercent"]})
        saved = statistics.median(p["cpuSavedPP"] for p in pairs)
        reference = statistics.median(p["referenceCPU"] for p in pairs)
        result[shape] = {"pairs": pairs, "medianSavedPP": saved, "referenceMedianPercent": reference,
                         "candidateMedianPercent": statistics.median(p["candidateCPU"] for p in pairs),
                         "material": saved >= .33 and saved >= .15 * reference
                                     and all(p["cpuSavedPP"] > 0 for p in pairs),
                         "noMaterialRegression": saved >= -.166,
                         "boundedPss": all(p["peakPssDeltaKiB"] <= 12*1024 for p in pairs)}
    eligible = (any(s["material"] for s in result.values()) and
                all(s["noMaterialRegression"] and s["boundedPss"] for s in result.values()))
    return result, eligible

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runner", required=True)
    parser.add_argument("--logo", type=Path, required=True)
    parser.add_argument("--gif", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    rows = []
    with tempfile.TemporaryDirectory(prefix="smartbar-gif-cache-profile-") as tmp:
        work = Path(tmp)
        shutil.copyfile(args.logo, work/"ReferenceLogo.qml")
        (work/"LogoArtwork.qml").write_text(candidate(args.logo))
        shutil.copyfile(args.gif, work/"so-tropical.gif")
        fixture = (BASE/"tst_profile.qml").read_text()
        if fixture.count("wait(1500)") != 1:
            raise ValueError("warmup contract changed")
        (work/"tst_profile.qml").write_text(fixture.replace("wait(1500)", "wait(4000)"))
        for trial in (1, 2, 3):
            order = MODES if trial == 1 else MODES[::-1] if trial == 2 else MODES[2:]+MODES[:2]
            for mode in order:
                row = dict(base.measure(args.runner, work, mode), trial=trial)
                rows.append(row)
                print("GIF_CACHE_RUN "+json.dumps(row, sort_keys=True), flush=True)
        result, eligible = summary(rows)
        report = {"logoSha256": hashlib.sha256(args.logo.read_bytes()).hexdigest(),
                  "gifSha256": hashlib.sha256(args.gif.read_bytes()).hexdigest(),
                  "candidateLogoSha256": hashlib.sha256((work/"LogoArtwork.qml").read_bytes()).hexdigest(),
                  "scope": "Isolated Qt OpenGL RHI llvmpipe tester; no physical GPU, KWin or energy",
                  "warmupMs": 4000, "sampleMs": 6000,
                  "runs": rows, "summary": result, "performanceCandidateEligible": eligible}
        args.output.write_text(json.dumps(report, indent=2)+"\n")
        print("GIF_CACHE_RESULT "+json.dumps({"summary": result, "performanceCandidateEligible": eligible},sort_keys=True),flush=True)

if __name__ == "__main__":
    main()
