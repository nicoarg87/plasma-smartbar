// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict");
const {compare}=require("../scripts/comparar_recursos.cjs");
const processRow=label=>({label,samples:3,durationMs:2000,cpuMeanPercent:10,cpuPeakIntervalPercent:12,
    rssMeanBytes:1000,rssPeakBytes:1200,pssSamples:3,pssMeanBytes:500,
    gpu:{supportedSamples:3,omittedFdinfoReads:0,unmatchedEngineIntervals:0,counterRegressions:0,
        engines:[{engine:"render",busyMs:20,matchedIntervals:2}]}});
const report=()=>({schemaVersion:3,scenario:"idle",requestedIntervalMs:1000,
    environment:{platform:"linux",arch:"x64",clockTicksPerSecond:100,pageSizeBytes:4096},
    processes:[processRow("soledad"),processRow("malvina")],
    provenance:{executableSha256:"a".repeat(64),sourceRevision:"b".repeat(40),checkoutRevision:"c".repeat(40),
        checkoutScope:"clean_checkout_observed_at_sample_boundaries_not_loaded_source"},
    energy:{scope:"package_zones_not_processes",supportedSamples:3,omittedReads:0,unmatchedZoneIntervals:0,discontinuities:0,
        zones:[{matchedIntervals:2,meanWatts:2,energyJoules:4,observedDurationMs:2000}]}});
const a=report(),b=report();b.processes.reverse();b.processes[1].cpuMeanPercent=5;
let out=compare(a,b);
assert.equal(out.combinedCpuMeanPercent.relativePercent,-25);
assert.equal(out.processes[0].cpuMeanPercent.relativePercent,-50);
assert.equal(out.combinedPssMeanBytes.before,1000);
assert.equal(out.processes[0].drmBusyMsPerSecond[0].busyMsPerSecond.before,10);
assert.equal(out.packageMeanWatts.after,2);
assert.equal(out.provenance.before.exactExecutedRevision,null);
assert.equal(out.provenance.before.checkoutRevision,"c".repeat(40));
assert.equal(out.provenance.before.installedSelectionRevision,null);
a.targetSelection="unique_installed_smartbar_pair_same_executable";
a.provenance.installedSelectionRevision="f".repeat(40);
a.provenance.installedSelectionScope="selected_release_paths_and_inode_at_boundaries_not_loaded_source";
b.targetSelection=a.targetSelection;
b.provenance.installedSelectionRevision="1".repeat(40);
b.provenance.installedSelectionScope=a.provenance.installedSelectionScope;
out=compare(a,b);
assert.equal(out.provenance.before.installedSelectionRevision,"f".repeat(40));
assert.equal(out.provenance.after.installedSelectionRevision,"1".repeat(40));
assert.equal(out.provenance.before.exactExecutedRevision,null);
for(const mutate of [
    r=>delete r.targetSelection,
    r=>r.targetSelection="unique_smartbar_probe_pair_same_executable",
    r=>delete r.provenance.installedSelectionScope,
    r=>r.provenance.installedSelectionScope="unknown",
    r=>r.provenance.installedSelectionRevision="not-a-sha",
    r=>delete r.provenance.executableSha256
]){
    const invalid=structuredClone(a);mutate(invalid);
    assert.equal(compare(invalid,b).provenance.before.installedSelectionRevision,null);
}
a.provenance.launch={artifactSha256:"a".repeat(64),checkoutRevision:"d".repeat(40),
    scope:"launch_record_matched_to_pair_not_loaded_source"};
assert.equal(compare(a,b).provenance.before.launchCheckoutRevision,"d".repeat(40));
a.provenance.launch.artifactSha256="e".repeat(64);
assert.equal(compare(a,b).provenance.before.launchCheckoutRevision,null);
b.processes[1].pssSamples=2;b.processes[1].gpu.omittedFdinfoReads=1;b.energy.discontinuities=1;
out=compare(a,b);
assert.equal(out.combinedPssMeanBytes,null);assert.equal(out.processes[0].drmBusyMsPerSecond,null);
assert.equal(out.packageMeanWatts.after,null);
a.processes[0].cpuMeanPercent=0;assert.equal(compare(a,b).processes[0].cpuMeanPercent.relativePercent,null);
for(const mutate of [r=>r.scenario="tray",r=>r.requestedIntervalMs=500,r=>r.processes[0].samples=2,
    r=>r.processes[0].cpuMeanPercent=NaN,r=>r.processes[0].label="soledad",r=>r.environment.arch="arm64",
    r=>r.processes[0].rssPeakBytes=1]){
    const bad=structuredClone(b);mutate(bad);assert.throws(()=>compare(a,bad));
}
const legacy=report();legacy.schemaVersion=1;delete legacy.provenance;delete legacy.energy;
for(const p of legacy.processes){delete p.gpu;delete p.pssSamples;delete p.pssMeanBytes;}
out=compare(legacy,b);assert.equal(out.combinedPssMeanBytes,null);assert.equal(out.provenance.before.executableSha256,null);assert.equal(out.provenance.before.installedSelectionRevision,null);
console.log("RESOURCE_COMPARISON: descriptive deltas, coverage, incompatible and legacy reports passed");
