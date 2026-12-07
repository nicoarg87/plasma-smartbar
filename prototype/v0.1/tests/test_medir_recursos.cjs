"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const {sample,parseStat,summarize}=require("../scripts/medir_recursos.cjs");
const {parsePss,summarizeDetail}=require("../scripts/resource_detail.cjs");
assert.equal(parsePss("Rss: 9 kB\nPss: 4 kB\n"),4096);
assert.equal(parsePss("Pss_Anon: 4 kB"),null);
assert.equal(parsePss("Pss: 2 kB\nPss: 3 kB"),null);
const extra=(ms,ticks,pss)=>({pss,omitted:0,threads:new Map([["private:1",{ms,ticks,main:true}]])});
const summary=summarizeDetail([extra(0,0n,2048),extra(1000,20n,4096),extra(2000,30n,null)],100);
assert.equal(summary.pssMeanBytes,3072);
assert.equal(summary.pssSamples,2);
assert.equal(summary.threads[0].cpuMeanPercent,15);
assert.equal(summary.threads[0].role,"main");
assert.ok(!JSON.stringify(summary).includes("private"));
const churn=summarizeDetail([extra(0,10n,null),{pss:null,omitted:2,threads:new Map([["new",{ms:1000,ticks:1n,main:false}]])}],100);
assert.equal(churn.pssMeanBytes,null);assert.equal(churn.unmatchedThreadIntervals,2);assert.equal(churn.threadOmittedReads,2);
const mock=["S",...Array(21).fill("0")];
mock[11]="10";mock[12]="5";mock[19]="42";mock[21]="100";
assert.deepEqual(parseStat("123 (a ) tricky\nname) "+mock.join(" ")),{ticks:15n,start:42n,rss:100n});
assert.throws(()=>parseStat("123 (bad) Z "+mock.slice(1).join(" ")));
const series=[{ticks:10n,start:1n,rss:2n,ms:0},{ticks:20n,start:1n,rss:3n,ms:1000},{ticks:40n,start:1n,rss:4n,ms:2000}];
assert.deepEqual(summarize(series,100,4096),{samples:3,durationMs:2000,cpuMeanPercent:15,cpuPeakIntervalPercent:20,rssMeanBytes:12288,rssPeakBytes:16384});
assert.throws(()=>summarize([series[0],{...series[1],start:2n}],100,4096));
assert.throws(()=>summarize([series[0],{...series[1],ticks:1n}],100,4096));
assert.throws(()=>summarize([series[0],{...series[1],ms:0}],100,4096));
(async()=>{
    const child=spawn(process.execPath,["-e","process.stdout.write('ready\\n');setInterval(()=>{},1000)"],{stdio:["ignore","pipe","ignore"]});
    try{
        await once(child.stdout,"data");
        const report=await sample([{label:"synthetic",pid:child.pid}],"synthetic",{intervalMs:100,count:4});
        const row=report.processes[0];
        assert.equal(row.samples,4);
        assert.ok(row.durationMs>=280&&row.rssMeanBytes>0&&row.cpuMeanPercent>=0);
        assert.equal(Object.hasOwn(row,"pid"),false);
        assert.ok(!JSON.stringify(report).includes("ready"));
        const full=await sample([{label:"synthetic",pid:child.pid}],"synthetic",{intervalMs:100,count:4,detailed:true});
        const f=full.processes[0];assert.equal(full.schemaVersion,2);
        assert.ok(f.threadPeakCount>=1&&f.threads.some(x=>x.role==="main"));
        assert.ok(f.pssSamples===0?f.pssMeanBytes===null:f.pssMeanBytes>0);
        console.log("Detalle sintético real (no SmartBar): "+JSON.stringify(full));
        await assert.rejects(sample([{label:"synthetic",pid:child.pid},{label:"soledad",pid:child.pid}],"idle",{count:2,intervalMs:100}));
        console.log("Baseline sintética real (no SmartBar): "+JSON.stringify(report));
        child.kill();await once(child,"exit");
        await assert.rejects(sample([{label:"synthetic",pid:child.pid}],"synthetic",{count:2,intervalMs:100}));
    } finally {if(child.exitCode===null&&child.signalCode===null)child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
