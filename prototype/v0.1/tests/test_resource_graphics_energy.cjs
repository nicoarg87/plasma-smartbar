"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {parseDrm,mergeClient,readGraphics,summarizeGraphics,readEnergy,summarizeEnergy}=require("../scripts/resource_graphics_energy.cjs");
const {sample,readProcess}=require("../scripts/medir_recursos.cjs");
const drm=(id,n,device="0000:00:02.0")=>"drm-driver: i915\ndrm-client-id: "+id+"\ndrm-pdev: "+device+"\ndrm-engine-render: "+n+" ns\ndrm-engine-capacity-render: 2\ndrm-client-name: PRIVATE";
function clients(...rows){const result=new Map();for(const row of rows)mergeClient(result,parseDrm(row));return result;}
assert.equal(parseDrm("drm-engine-render: 5 ns"),null);
assert.equal(parseDrm(drm(1,10,"invalid")),null);
assert.equal(parseDrm(drm(1,10)+"\ndrm-client-id: 2"),null);
const first=clients(drm(1,100),drm(1,120),drm(1,500,"0000:00:03.0"));
assert.equal(first.size,2);
const graphics=summarizeGraphics([
    {clients:first,omitted:0},
    {clients:clients(drm(1,90),drm(1,800,"0000:00:03.0")),omitted:1},
    {clients:clients(drm(1,220),drm(1,700,"0000:00:03.0"),drm(2,10)),omitted:0},
    {clients:clients(drm(1,320),drm(2,30)),omitted:0}
]);
assert.equal(graphics.supportedSamples,4);
assert.equal(graphics.counterRegressions,2);
assert.equal(graphics.omittedFdinfoReads,1);
assert.equal(graphics.engines[0].busyMs,520/1e6);
assert.equal(graphics.unmatchedEngineIntervals,2);
assert.ok(!JSON.stringify(graphics).includes("PRIVATE")&&!JSON.stringify(graphics).includes("0000:"));
assert.deepEqual(summarizeGraphics([{clients:new Map(),omitted:1}]).engines,[]);
const own=readGraphics(process.pid,readProcess);
assert.equal(own.start,readProcess(process.pid).start);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-power-"));
try{
    const zone=path.join(tmp,"intel-rapl:0");fs.mkdirSync(zone);
    fs.writeFileSync(path.join(zone,"name"),"package-0");
    fs.writeFileSync(path.join(zone,"energy_uj"),"1000000");
    fs.writeFileSync(path.join(zone,"max_energy_range_uj"),"10000000");
    const control=path.join(tmp,"intel-rapl");fs.mkdirSync(control);
    fs.symlinkSync(zone,path.join(control,"intel-rapl:0"));
    const a=readEnergy(tmp);assert.equal(a.zones.size,1);
    fs.writeFileSync(path.join(zone,"energy_uj"),"3000000");
    const b=readEnergy(tmp);
    fs.writeFileSync(path.join(zone,"energy_uj"),"100");
    const c=readEnergy(tmp);
    const result=summarizeEnergy([{...a,ms:0},{...b,ms:1000},{...c,ms:2000}]);
    assert.equal(result.scope,"package_zones_not_processes");
    assert.equal(result.discontinuities,1);
    assert.equal(result.zones[0].energyJoules,2);
    assert.equal(result.zones[0].meanWatts,2);
    assert.ok(!JSON.stringify(result).includes(tmp));
    assert.equal(readEnergy(path.join(tmp,"missing")).zones.size,0);
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
(async()=>{
    let ms=0,readCount=0;
    const report=await sample([{label:"synthetic",pid:1}],"synthetic",{count:3,intervalMs:100,hz:100,pageSize:4096,
        now:()=>ms,sleep:async n=>{ms+=n;},read:()=>({start:1n,ticks:0n,rss:1n}),
        graphicsEnergy:true,readGpu:()=>({start:1n,clients:clients(drm(7,++readCount*1000000)),omitted:0}),
        readPower:()=>({zones:new Map(),omitted:1})});
    assert.equal(report.schemaVersion,3);assert.equal(report.processes[0].gpu.engines[0].busyMs,2);
    assert.equal(report.energy.supportedSamples,0);assert.equal(report.energy.zones.length,0);
    const actual=await sample([{label:"synthetic",pid:process.pid}],"synthetic",{intervalMs:100,count:2,graphicsEnergy:true});
    assert.equal(actual.schemaVersion,3);assert.ok(actual.processes[0].samples===2);
    console.log("GRAPHICS_ENERGY synthetic_gpu_busy_ms=2 package_joules=2 package_watts=2; real_self_samples="+actual.processes[0].samples+" gpu_supported_samples="+actual.processes[0].gpu.supportedSamples+" power_supported_samples="+actual.energy.supportedSamples+"; not SmartBar");
})().catch(e=>{console.error(e);process.exitCode=1;});
