// SPDX-License-Identifier: MIT
"use strict";
// One-time, pinned historical reconciliation. This is not a second closure mechanism.
const {createHash} = require("node:crypto");
const {isDeepStrictEqual} = require("node:util");
const assert = require("node:assert/strict");

const LEGACY = Object.freeze({
    baseMain: "ff9105d20f6f68eef373526b3d83dac21dc2bfda",
    journalBlob: "07b794a9a9cdb2f770d6bb86dcc64b124fb40e65",
    progressBlob: "b73bb204a533677b2645565f64cacbd7c0f7c6dd",
    eventCount: 170,
    progressCount: 57,
    journalSha256: "2b5c7e3abaf4b53d759ce3683d48d259d41082d4cfe3216b495b9df6f2bd0a4a",
    progressSha256: "5a5614755ffdf7216c0a3127550d091003c00600d7060a5c8114d3a767bf6104"
});
const MANIFEST_PATH = "docs/reconciliacion_diario_2026-12-21.json";
const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const terminal = event => event.type === "close" || event.type === "abandon";
const counts = groups => Object.fromEntries([...new Set(groups.map(x=>x.disposition))].sort()
    .map(k=>[k,groups.filter(x=>x.disposition===k).length]));

// Grouping is for diagnosis only: it cannot grant a close rejected by the original state machine.
function auditLegacy(events, progress, inspect) {
    const grouped = new Map();
    const byId = new Map(progress.map(x=>[x.id,x]));
    const recordedOpen = new Set(), overlaps = [];
    for (const [i,e] of events.entries()) {
        if (!grouped.has(e.operation)) grouped.set(e.operation,[]);
        grouped.get(e.operation).push({index:i+1,event:e});
        if (e.type==="start") {
            if (recordedOpen.size) overlaps.push({index:i+1,operation:e.operation,recordedOpen:[...recordedOpen]});
            recordedOpen.add(e.operation);
        } else if (terminal(e)) recordedOpen.delete(e.operation);
    }
    const groups = [...grouped].map(([operation,items])=>{
        const isolated = items.map(x=>x.event);
        const start = isolated.find(e=>e.type==="start");
        const end = isolated.find(terminal);
        const checkpoint = isolated.filter(e=>e.type==="checkpoint").at(-1);
        const progressEntry = end && byId.get(end.progressId);
        const evidence = progressEntry?.evidence;
        const strict = inspect(isolated,progress);
        const differences = [];
        if (start && end?.type==="close" && evidence) {
            if (start.scope!==evidence.scope) differences.push({field:"scope",start:start.scope,recorded:evidence.scope});
            if (start.policyBlob!==evidence.policyBlob) differences.push({field:"policyBlob",start:start.policyBlob,recorded:evidence.policyBlob});
            if (!start.requiredChecks.every(k=>evidence.requiredChecks?.includes(k)))
                differences.push({field:"requiredChecks",start:start.requiredChecks,recorded:evidence.requiredChecks??null});
            if (checkpoint && evidence.outcome!=="no-defect" && !evidence.commits?.includes(checkpoint.commit))
                differences.push({field:"checkpoint",start:checkpoint.commit,recorded:evidence.commits??null});
        }
        let disposition;
        if (!start) disposition="orphan-no-start";
        else if (!end) disposition="historical-no-end";
        else if (strict.errors.length || strict.active) disposition="recorded-end-disputed";
        else disposition=end.type==="close"?"closed-structural":"abandoned-structural";
        return {operation,indices:items.map(x=>x.index),task:start?.task??null,disposition,
            progressId:end?.progressId??null,checkpoint:checkpoint?.commit??null,
            next:checkpoint?.next??start?.next??null,differences,isolatedErrors:strict.errors};
    });
    return {schema:1,source:{...LEGACY},eventCount:events.length,groupCount:groups.length,
        dispositions:counts(groups),
        meaning:"Los cierres estructurales conservan su alcance. Los discrepantes, huérfanos y sin cierre quedan históricos NO resueltos; consultar Estado/Plan y sus pruebas para cualquier nueva operación. No se reconstruyen eventos ni se deduce cierre funcional.",
        strictGlobalErrors:inspect(events,progress).errors,overlaps,groups};
}

function boundary(manifest) {
    return {operation:"reconciliacion-historica-2026-12-21",type:"reconcile-legacy",
        baseMain:LEGACY.baseMain,eventCount:LEGACY.eventCount,progressCount:LEGACY.progressCount,
        manifest:MANIFEST_PATH,manifestSha256:digest(manifest)};
}

// Validate the frozen historical events AND the original progress entries on every run,
// including workflow_dispatch. The only grandfathered transition is at fixed index 171;
// all following operations use the original, unchanged strict state machine.
function inspectReconciled(events,progress,previous,manifest,inspect) {
    const errors=[];
    const fail = message => ({errors:[message],active:null});
    if (![events,progress,previous].every(Array.isArray)) return fail("diario, progreso o historial inválido");
    if (events.length<previous.length || !previous.every((e,i)=>isDeepStrictEqual(e,events[i])))
        return fail("historial previo alterado o eliminado");
    const prefix=events.slice(0,LEGACY.eventCount), oldProgress=progress.slice(0,LEGACY.progressCount);
    if (prefix.length!==LEGACY.eventCount || digest(prefix)!==LEGACY.journalSha256)
        return fail("prefijo histórico de diario alterado o incompleto");
    if (oldProgress.length!==LEGACY.progressCount || digest(oldProgress)!==LEGACY.progressSha256)
        return fail("prefijo histórico de progreso alterado o incompleto");
    const expected=auditLegacy(prefix,oldProgress,inspect);
    if (!isDeepStrictEqual(manifest,expected)) return fail("reconciliación histórica no coincide con auditoría reproducida");
    if (!isDeepStrictEqual(events[LEGACY.eventCount],boundary(expected)))
        return fail("falta o difiere transición única de reconciliación histórica");
    const tail=events.slice(LEGACY.eventCount+1);
    const reservedIds=new Set([...prefix.map(e=>e.operation),boundary(expected).operation]);
    const reservedProgress=new Set(oldProgress.map(p=>p.id));
    for (const e of tail) {
        if (reservedIds.has(e?.operation)) errors.push("identificador histórico reutilizado: "+e.operation);
        if (reservedProgress.has(e?.progressId)) errors.push("progreso histórico reutilizado: "+e.progressId);
    }
    const current=inspect(tail,progress);
    return {errors:errors.concat(current.errors),active:current.active,legacy:expected.dispositions};
}

function selfTest(events,progress,manifest,inspect) {
    const base=events.slice(0,LEGACY.eventCount);
    const oldProgress=progress.slice(0,LEGACY.progressCount);
    const marker=boundary(manifest);
    const frozen=[...base,marker];
    const check=(e=frozen,p=oldProgress,h=[],m=manifest)=>inspectReconciled(e,p,h,m,inspect);
    let count=0;
    const good=(...args)=>{const r=check(...args);assert.deepEqual(r.errors,[]);count++;return r;};
    const bad=(...args)=>{assert.ok(check(...args).errors.length);count++;};
    good(); good(frozen,oldProgress,base);
    assert.equal(good().active,null);
    // Real historical classification, including the first 92 valid events, 16 disputed closures,
    // and the later incomplete history. Nothing is silently promoted to verified.
    assert.deepEqual(manifest.dispositions,{"abandoned-structural":2,"closed-structural":20,
        "historical-no-end":9,"orphan-no-start":1,"recorded-end-disputed":16});count++;
    assert.deepEqual(manifest.groups.flatMap(g=>g.indices).sort((a,b)=>a-b),Array.from({length:170},(_,i)=>i+1));count++;
    bad(base);bad([...base,{...marker,manifestSha256:"0".repeat(64)}]);bad([...base,marker,marker]);
    bad([{...base[0],next:"alterado"},...base.slice(1),marker]);
    bad([...base.slice(1),marker]);bad(frozen,[...oldProgress.slice(1)]);
    bad(frozen,[{...oldProgress[0],stage:"alterado"},...oldProgress.slice(1)]);
    bad(frozen,oldProgress,[],{...manifest,dispositions:{"closed-structural":48}});
    bad(frozen,oldProgress,[],{...manifest,groups:manifest.groups.slice(1)});
    bad(frozen,oldProgress,[...base,{...marker,manifestSha256:"1".repeat(64)}]);
    const a="a".repeat(40),b="b".repeat(40),c="c".repeat(40);
    const start={operation:"nuevo-ensayo",type:"start",task:"ensayo",scope:"alcance",policyBlob:a,
        baseMain:b,baseExperimental:c,requiredChecks:["ci","document"],next:"hacer"};
    const cp={operation:start.operation,type:"checkpoint",commit:b,evidence:"evidencia",next:"verificar"};
    const record={id:"nuevo-progreso",kind:"progress",task:start.task,stage:"verificado",evidence:{
        task:start.task,policyBlob:a,scope:start.scope,acceptance:"criterio",status:"verified",outcome:"corrected",
        requiredChecks:["ci","document"],commits:[b],checks:[{kind:"ci",result:"pass",evidence:"sintética"},
            {kind:"document",result:"pass",evidence:"sintética"}],documentation:[{path:"estado",blob:c}],next:"siguiente"}};
    const close={operation:start.operation,type:"close",progressId:record.id};
    const records=[...oldProgress,record];
    assert.equal(good([...frozen,start]).active.start.operation,start.operation);
    assert.equal(good([...frozen,start,cp]).active.next,"verificar");
    assert.equal(good([...frozen,start,cp,close],records).active,null);
    bad([...frozen,start,start]);bad([...frozen,start,close],records);
    bad([...frozen,start,cp,close],oldProgress);
    bad([...frozen,start,cp,close],[...oldProgress,{...record,evidence:{...record.evidence,scope:"otro"}}]);
    bad([...frozen,start,cp,close],[...oldProgress,{...record,evidence:{...record.evidence,policyBlob:c}}]);
    bad([...frozen,start,cp,close],[...oldProgress,{...record,evidence:{...record.evidence,requiredChecks:["ci"]}}]);
    bad([...frozen,start,cp,close],[...oldProgress,{...record,evidence:{...record.evidence,status:"pending"}}]);
    bad([...frozen,{...start,operation:base[0].operation}]);
    bad([...frozen,start,cp,{...close,progressId:oldProgress[0].id}],records);
    bad([...frozen,start],oldProgress,[...frozen,start,cp]);
    console.log(count+" casos de reconciliación histórica y continuidad estricta aprobados");
}
module.exports={LEGACY,MANIFEST_PATH,auditLegacy,boundary,inspectReconciled,selfTest};

