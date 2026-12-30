// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawn}=require("node:child_process"),{once}=require("node:events");
const {classifyExecutable,systemCpu,readSnapshot,summarize,parsePipewire,sample}=require("../scripts/diagnosticar_carga_grabacion.cjs");
assert.equal(classifyExecutable("/usr/bin/pipewire","pipewire-pulse"),"pipewire_pulse");
assert.equal(classifyExecutable("/usr/bin/pipewire","pipewire"),"pipewire");
assert.equal(classifyExecutable("/usr/bin/pipewire-pulse","pipewire-pulse"),"pipewire_pulse");
assert.equal(classifyExecutable("/usr/bin/unrelated","pipewire-pulse"),undefined);
assert.deepEqual(systemCpu("cpu  100 2 30 400 5 6 7 8 90 90\ncpu0 1"),{total:558n,idle:405n});
assert.throws(()=>systemCpu("cpu 1 2 3"));
const records=[
    {ms:0,cpu:{total:1000n,idle:800n},processes:new Map([["10:1",{group:"brave",ticks:100n}],["11:1",{group:"smartbar_probe",ticks:10n}]]),scanMs:1,omitted:0},
    {ms:1000,cpu:{total:1200n,idle:900n},processes:new Map([["10:1",{group:"brave",ticks:180n}],["11:1",{group:"smartbar_probe",ticks:20n}],["12:1",{group:"brave",ticks:10n}]]),scanMs:2,omitted:0},
    {ms:2000,cpu:{total:1400n,idle:1000n},processes:new Map([["10:2",{group:"brave",ticks:1000n}],["11:1",{group:"smartbar_probe",ticks:30n}],["12:1",{group:"brave",ticks:50n}]]),scanMs:3,omitted:1}
];
const report=summarize(records,100),get=g=>report.groups.find(v=>v.label===g);
assert.equal(get("brave").observedCpuMeanPercent,60);
assert.equal(get("brave").observedCpuPeakPercent,80);
assert.equal(get("brave").unmatchedProcessIntervals,3);
assert.equal(get("smartbar_probe").observedCpuMeanPercent,10);
assert.equal(get("spectacle").observedCpuMeanPercent,null);
assert.equal(report.systemBusyPercent,50);
assert.equal(report.omittedKnownProcessReads,1);
assert.equal(report.maxScanMs,3);
assert(!JSON.stringify(report).includes("10:2"));
const header="S ID QUANT RATE WAIT BUSY W/Q B/Q ERR FORMAT NAME";
const row=(id,err,name)=>"R "+id+" 1024 48000 0.1us 5us 0.00 0.01 "+err+" F32P 2 48000 "+name;
const frames=[header,row(2,5,"secret device"),row(3,2,"secret stream"),header,row(2,8,"secret device"),row(3,1,"secret stream"),header,row(2,9,"secret device"),row(4,999,"new node")].join("\n");
const pw=parsePipewire(frames);
assert.equal(pw.status,"observed");
assert.equal(pw.matchedNodeIntervals,2);
assert.equal(pw.intervalsWithErrIncrease,2);
assert.equal(pw.maxErrIncreasePerNodeInterval,3);
assert.equal(pw.counterRegressions,1);
assert.equal(pw.unmatchedNodeIntervals,2);
assert(!JSON.stringify(pw).includes("secret"));
assert.equal(parsePipewire("unexpected output").status,"unavailable");
assert.equal(parsePipewire([header,row(2,0,"foo")].join("\n")).status,"unavailable");
assert.equal(parsePipewire([header,row(2,1,"foo"),header,row(2,2,"bar")].join("\n")).status,"unavailable");
const real=readSnapshot();
assert(real.processes instanceof Map&&typeof real.cpu.total==="bigint");
async function awaitGroup(child,group){
    // Spawn means the exec was requested; /proc observation can race with
    // process initialization on a loaded runner. Bounded readiness, not a relaxed assertion.
    const until=Date.now()+1500;
    do {
        const current=readSnapshot();
        if([...current.processes].some(([key,value])=>key.startsWith(child.pid+":")&&value.group===group))return;
        if(child.exitCode!==null||child.signalCode!==null)break;
        await new Promise(resolve=>setTimeout(resolve,25));
    }while(Date.now()<until);
    const dir="/proc/"+child.pid;
    let comm="unavailable",exe="unavailable";
    try{comm=fs.readFileSync(dir+"/comm","utf8").trim();exe=path.basename(fs.readlinkSync(dir+"/exe"));}catch{}
    assert.fail("fixture group not observed: "+group+" executable="+exe+" comm="+comm);
}
(async()=>{
    // Real /proc, controlled child only; not Brave or a user process.
    const temp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-capture-load-"));
    let child,pulse,core;
    try{
        const bin=path.join(temp,"brave");
        fs.copyFileSync("/bin/sleep",bin);fs.chmodSync(bin,0o700);
        child=spawn(bin,["10"],{stdio:"ignore"});
        await once(child,"spawn");
        await awaitGroup(child,"brave");
        const shared=path.join(temp,"pipewire"),alias=path.join(temp,"pipewire-pulse");
        fs.copyFileSync("/bin/sleep",shared);fs.chmodSync(shared,0o700);fs.symlinkSync("pipewire",alias);
        core=spawn(shared,["10"],{stdio:"ignore"});await once(core,"spawn");
        pulse=spawn(alias,["10"],{stdio:"ignore"});await once(pulse,"spawn");
        assert.equal(fs.readlinkSync("/proc/"+pulse.pid+"/exe"),fs.readlinkSync("/proc/"+core.pid+"/exe"));
        await awaitGroup(core,"pipewire");
        await awaitGroup(pulse,"pipewire_pulse");
    }finally{
        for(const process of [child,pulse,core])if(process&&process.exitCode===null&&process.signalCode===null){
            const ended=once(process,"exit");process.kill();await ended;
        }
        fs.rmSync(temp,{recursive:true,force:true});
    }
    let i=0;
    const r=await sample("recording",3,{read:()=>records[i++],sleep:async()=>{},monitor:async()=>pw,hz:100});
    assert.equal(r.phaseDeclared,"recording");
    assert.equal(r.pipewire.status,"observed");
    assert.equal(r.samples,3);
    await assert.rejects(sample("bad",2),/Uso/);
    await assert.rejects(sample("recording",62),/Uso/);
    console.log("CAPTURE_LOAD: CPU por grupos, PID reutilizado, cobertura, ERR, privacidad y /proc real verificados; PipeWire sintético.");
})().catch(e=>{console.error(e);process.exitCode=1;});
