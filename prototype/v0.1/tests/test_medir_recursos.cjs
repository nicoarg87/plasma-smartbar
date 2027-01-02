"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const {sample,parseStat,summarize}=require("../scripts/medir_recursos.cjs");
const {parsePss,readDetail,summarizeDetail,threadCategoryHint}=require("../scripts/resource_detail.cjs");
assert.equal(parsePss("Rss: 9 kB\nPss: 4 kB\n"),4096);
assert.equal(parsePss("Pss_Anon: 4 kB"),null);
assert.equal(parsePss("Pss: 2 kB\nPss: 3 kB"),null);
const extra=(ms,ticks,pss)=>({pss,omitted:0,threads:new Map([["private:1",{ms,ticks,main:true}]])});
const summary=summarizeDetail([extra(0,0n,2048),extra(1000,20n,4096),extra(2000,30n,null)],100);
assert.equal(summary.pssMeanBytes,3072);
assert.equal(summary.pssSamples,2);
assert.equal(summary.threads[0].cpuMeanPercent,15);
assert.equal(summary.threads[0].role,"main");
assert.equal(summary.threads[0].categoryHint,"main");
assert.ok(!JSON.stringify(summary).includes("private"));
const churn=summarizeDetail([extra(0,10n,null),{pss:null,omitted:2,threads:new Map([["new",{ms:1000,ticks:1n,main:false}]])}],100);
assert.equal(churn.pssMeanBytes,null);assert.equal(churn.unmatchedThreadIntervals,2);assert.equal(churn.threadOmittedReads,2);
const mock=["S",...Array(21).fill("0")];
mock[11]="10";mock[12]="5";mock[19]="42";mock[21]="100";
assert.deepEqual(parseStat("123 (a ) tricky\nname) "+mock.join(" ")),{ticks:15n,start:42n,rss:100n});
assert.throws(()=>parseStat("123 (bad) Z "+mock.slice(1).join(" ")));
const statOf=name=>"123 ("+name+") "+mock.join(" ");
const hintCases=[
    ["QSGRenderThread",false,"qt_scenegraph_render_hint"],
    ["QQmlThread",false,"qt_qml_worker_hint"],
    ["QSGRenderThread",true,"main"],
    ["QSGRenderThrea",false,"unknown"],
    ["QSGRenderThreadExtra",false,"unknown"],
    ["QQmlThread ",false,"unknown"],
    ["qqmlthread",false,"unknown"],
    ["QSGRenderThread) x",false,"unknown"],
    ["private/user\ncontent",false,"unknown"],
    ["QThreadPool",false,"unknown"]
];
for(const [name,main,expected] of hintCases)assert.equal(threadCategoryHint(statOf(name),main),expected);
assert.equal(threadCategoryHint("malformed (QQmlThread) S"),"unknown");
assert.equal(threadCategoryHint("123 (QQmlThread)"),"unknown");
const renderHint="qt_scenegraph_render_hint",qmlHint="qt_qml_worker_hint";
const named=(ms,rows)=>({pss:4096,omitted:0,threads:new Map(rows.map(([id,ticks,hint])=>[id,{ms,ticks,main:false,categoryHint:hint}]))});
const a=named(0,[["render-private",0n,renderHint],["qml-private",0n,qmlHint],["changed-private",0n,renderHint],["raw-private",0n,"user secret"],["missing-private",0n,undefined]]);
const b=named(1000,[["render-private",20n,renderHint],["qml-private",10n,qmlHint],["changed-private",5n,qmlHint],["raw-private",3n,"user secret"],["missing-private",2n,renderHint]]);
const c=named(2000,[["render-private",40n,renderHint],["qml-private",20n,qmlHint],["changed-private",10n,qmlHint],["raw-private",6n,"user secret"],["missing-private",4n,renderHint]]);
const classified=summarizeDetail([a,b,c],100);
assert.deepEqual(classified.threads.map(x=>x.categoryHint),[renderHint,qmlHint,"unknown","unknown","unknown"]);
assert.deepEqual(classified.threads.map(x=>x.cpuMeanPercent),[20,10,5,3,2]);
assert.ok(!JSON.stringify(classified).includes("private")&&!JSON.stringify(classified).includes("user secret"));
console.log("THREAD_CATEGORY_HINTS="+(hintCases.length+2)+" name cases, stable/rename/missing/private and unchanged counters");
const series=[{ticks:10n,start:1n,rss:2n,ms:0},{ticks:20n,start:1n,rss:3n,ms:1000},{ticks:40n,start:1n,rss:4n,ms:2000}];
assert.deepEqual(summarize(series,100,4096),{samples:3,durationMs:2000,cpuMeanPercent:15,cpuPeakIntervalPercent:20,rssMeanBytes:12288,rssPeakBytes:16384});
assert.throws(()=>summarize([series[0],{...series[1],start:2n}],100,4096));
assert.throws(()=>summarize([series[0],{...series[1],ticks:1n}],100,4096));
assert.throws(()=>summarize([series[0],{...series[1],ms:0}],100,4096));
(async()=>{
    // Explicitly name the controlled Linux test threads via procfs; Worker's
    // JS name option does not reliably set the OS name across Node versions.
    // This is a synthetic fixture, not Qt or SmartBar.
    const namedFixture=process.platform==="linux";
    const program=namedFixture?`
        const {Worker}=require("node:worker_threads");
        const code="const {workerData,parentPort}=require('node:worker_threads');require('node:fs').writeFileSync('/proc/thread-self/comm',workerData);parentPort.postMessage('ready');setInterval(()=>{},1000)";
        const workers=["QSGRenderThread","QQmlThread","privateTag42"].map(name=>new Worker(code,{eval:true,workerData:name}));
        Promise.all(workers.map(w=>new Promise(resolve=>w.once("message",resolve))))
            .then(()=>process.stdout.write("ready\\n"));
        setInterval(()=>{},1000);
    `:"process.stdout.write('ready\\n');setInterval(()=>{},1000)";
    const child=spawn(process.execPath,["-e",program],{stdio:["ignore","pipe","ignore"]});
    try{
        await once(child.stdout,"data",{signal:AbortSignal.timeout(10000)});
        if(namedFixture){
            const actual=[...readDetail(child.pid,parseStat).threads.values()];
            assert.ok(actual.some(x=>x.categoryHint===renderHint));
            assert.ok(actual.some(x=>x.categoryHint===qmlHint));
            assert.ok(actual.some(x=>!x.main&&x.categoryHint==="unknown"));
            console.log("THREAD_CATEGORY_PROCFS=controlled_named_workers_real, not Qt");
        }
        const report=await sample([{label:"synthetic",pid:child.pid}],"synthetic",{intervalMs:100,count:4});
        const row=report.processes[0];
        assert.equal(row.samples,4);
        assert.ok(row.durationMs>=280&&row.rssMeanBytes>0&&row.cpuMeanPercent>=0);
        assert.equal(Object.hasOwn(row,"pid"),false);
        assert.ok(!JSON.stringify(report).includes("ready"));
        const full=await sample([{label:"synthetic",pid:child.pid}],"synthetic",{intervalMs:100,count:4,detailed:true});
        const f=full.processes[0];assert.equal(full.schemaVersion,2);
        assert.ok(f.threadPeakCount>=1&&f.threads.some(x=>x.role==="main"&&x.categoryHint==="main"));
        assert.ok(f.threads.every(x=>["main","unknown","qt_scenegraph_render_hint","qt_qml_worker_hint"].includes(x.categoryHint)));
        assert.ok(!JSON.stringify(full).includes("privateTag42")&&!JSON.stringify(full).includes("QSGRenderThread")&&!JSON.stringify(full).includes("QQmlThread"));
        assert.ok(f.pssSamples===0?f.pssMeanBytes===null:f.pssMeanBytes>0);
        console.log("Detalle sintético real (no SmartBar): "+JSON.stringify(full));
        await assert.rejects(sample([{label:"synthetic",pid:child.pid},{label:"soledad",pid:child.pid}],"idle",{count:2,intervalMs:100}));
        console.log("Baseline sintética real (no SmartBar): "+JSON.stringify(report));
        child.kill();await once(child,"exit");
        await assert.rejects(sample([{label:"synthetic",pid:child.pid}],"synthetic",{count:2,intervalMs:100}));
    } finally {if(child.exitCode===null&&child.signalCode===null)child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
