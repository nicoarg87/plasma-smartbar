// SPDX-License-Identifier: MIT
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const {isDeepStrictEqual} = require("node:util");
const {validate: validateEvidence} = require("./validate_execution_evidence.cjs");
const nonempty = v => typeof v === "string" && v.trim().length > 0;
const sha = v => typeof v === "string" && /^[a-f0-9]{40}$/.test(v);
const kinds = ["document","static","simulation","node","ci","native"];
const validChecks = a => Array.isArray(a) && a.length > 0 && a.every(x=>kinds.includes(x)) && new Set(a).size===a.length;
const allowed = {
    start: ["operation","type","task","scope","policyBlob","baseMain","baseExperimental","requiredChecks","next"],
    checkpoint: ["operation","type","commit","evidence","next"],
    close: ["operation","type","progressId"],
    abandon: ["operation","type","progressId"]
};
// Read-only state machine. An open operation is a recovery point, not proof of failure.
function inspect(events, progress, previous = []) {
    const errors = [];
    const need = (ok, message) => { if (!ok) errors.push(message); return ok; };
    let active = null;
    const seen = new Set(), usedProgress = new Set();
    if (!Array.isArray(events) || !Array.isArray(previous) || !Array.isArray(progress))
        return {errors:["diario o historial inválido"],active:null};
    need(events.length >= previous.length && previous.every((e,i)=>isDeepStrictEqual(e,events[i])),
        "historial previo alterado o eliminado");
    for (const [i,e] of events.entries()) {
        const label = "Operación "+(i+1)+": ";
        if (!e || typeof e !== "object" || Array.isArray(e) || !Object.hasOwn(allowed,e.type)) {
            errors.push(label+"evento inválido"); continue;
        }
        need(Object.keys(e).every(k=>allowed[e.type].includes(k)),label+"campo no permitido");
        if (!need(nonempty(e.operation),label+"identificador ausente")) continue;
        if (e.type === "start") {
            if (!need(!active && !seen.has(e.operation),label+"operación simultánea o identificador reutilizado")) continue;
            need(nonempty(e.task) && nonempty(e.scope) && nonempty(e.next),label+"inicio incompleto");
            need([e.policyBlob,e.baseMain,e.baseExperimental].every(sha),label+"revisiones no identificadas");
            need(validChecks(e.requiredChecks),label+"criterios de verificación inválidos");
            seen.add(e.operation);
            active={start:e,next:e.next,checkpoint:null};
            continue;
        }
        if (!need(active && active.start.operation===e.operation,label+"no corresponde a la operación abierta")) continue;
        if (e.type==="checkpoint") {
            need(sha(e.commit) && nonempty(e.evidence) && nonempty(e.next),label+"punto de recuperación incompleto");
            need(!active.checkpoint || (e.commit!==active.checkpoint.commit || e.evidence!==active.checkpoint.evidence),
                label+"punto de recuperación repetido");
            active={...active,checkpoint:e,next:e.next};
            continue;
        }
        const matches=progress.filter(p=>p?.id===e.progressId);
        if (!need(nonempty(e.progressId) && matches.length===1 && !usedProgress.has(e.progressId),label+"referencia de progreso inexistente, ambigua o reutilizada")) continue;
        const p=matches[0], start=active.start;
        if (!need(p.task===start.task,label+"tarea no coincide")) continue;
        if (e.type==="close") {
            const ev=p.evidence;
            if (!need(p.kind==="progress" && ev?.status==="verified" && validateEvidence(ev).length===0 &&
                ev.task===start.task && ev.policyBlob===start.policyBlob && ev.scope===start.scope &&
                start.requiredChecks.every(k=>ev.requiredChecks.includes(k)),
                label+"cierre sin evidencia P08 correspondiente o criterios completos")) continue;
            if (!need(active.checkpoint && (ev.outcome==="no-defect" || ev.commits.includes(active.checkpoint.commit)),
                label+"cierre sin punto de recuperación verificable")) continue;
        } else {
            if (!need(p.kind==="no-progress" && nonempty(p.evidence?.reason) && nonempty(p.evidence?.next),
                label+"abandono sin motivo y acción siguiente registrados")) continue;
        }
        usedProgress.add(e.progressId);
        active=null;
    }
    return {errors,active};
}
function selfTest() {
    const a="a".repeat(40), b="b".repeat(40), c="c".repeat(40);
    const start={operation:"op-1",type:"start",task:"#26",scope:"control",policyBlob:a,baseMain:b,baseExperimental:c,requiredChecks:["ci","document"],next:"ejecutar"};
    const cp={operation:"op-1",type:"checkpoint",commit:b,evidence:"publicación observada",next:"verificar"};
    const ev={task:"#26",policyBlob:a,scope:"control",acceptance:"criterio",status:"verified",outcome:"corrected",requiredChecks:["ci","document"],commits:[b],checks:[{kind:"ci",result:"pass",evidence:"sintético"},{kind:"document",result:"pass",evidence:"sintético"}],documentation:[{path:"estado",blob:c}],next:"siguiente"};
    const p={id:"p1",kind:"progress",task:"#26",stage:"control",evidence:ev};
    const close={operation:"op-1",type:"close",progressId:"p1"};
    const abort={operation:"op-1",type:"abandon",progressId:"p2"};
    const stalled={id:"p2",kind:"no-progress",task:"#26",stage:"control",evidence:{reason:"motivo",next:"alternativa"}};
    let count=0;
    const good=(events,progress=[p],prev=[])=>{const r=inspect(events,progress,prev);assert.deepEqual(r.errors,[]);count++;return r;};
    const bad=(events,progress=[p],prev=[])=>{assert.ok(inspect(events,progress,prev).errors.length);count++;};
    assert.equal(good([start]).active.next,"ejecutar");
    assert.equal(good([start,cp]).active.next,"verificar");
    assert.equal(good([start,cp,close],[p],[start,cp]).active,null);
    assert.equal(good([start,abort],[stalled]).active,null);
    assert.equal(good([start,cp,close,{...start,operation:"op-2"}]).active.start.operation,"op-2");
    bad([cp]);bad([close]);bad([start,start]);bad([start,{...start,operation:"op-2"}]);
    bad([start,{...cp,operation:"otro"}]);bad([start,{...cp,commit:"abc"}]);
    bad([start,cp,cp]);bad([start,cp,close,cp]);bad([start,cp,close,start]);
    bad([start,close]);bad([start,cp,{...close,progressId:"missing"}]);
    bad([start,cp,close],[{...p,task:"#27"}]);
    bad([start,cp,close],[{...p,evidence:{...ev,scope:"otro"}}]);
    bad([start,cp,close],[{...p,evidence:{...ev,policyBlob:b}}]);
    bad([start,cp,close],[{...p,evidence:{...ev,requiredChecks:["ci"]}}]);
    bad([start,cp,close],[{...p,evidence:{...ev,checks:[]}}]);
    bad([start,cp,close],[{...p,evidence:{...ev,commits:[c]}}]);
    bad([start,abort],[p]);bad([start,cp,close],[p,p]);
    bad([start],[p],[start,cp]);bad([{...start,next:"otra cosa"}],[p],[start]);
    bad([{...start,requiredChecks:[]}]);bad([{...start,extra:true}]);
    bad([start,cp,close,{...start,operation:"op-2"},{...cp,operation:"op-2"},{...close,operation:"op-2"}]);
    bad(null);bad([null]);bad([start],null);
    console.log(count+" casos de continuidad operativa aprobados");
}
if(require.main===module) {
    try {
        const root=path.resolve(__dirname,"..");
        const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
        const migration=require("./reconcile_legacy_journal.cjs");
        const events=read(path.join(root,"docs/operaciones.json"));
        const progress=read(path.join(root,"docs/registro_progreso.json"));
        const manifest=read(path.join(root,migration.MANIFEST_PATH));
        if(process.argv[2]==="--self-test") {
            selfTest();
            migration.selfTest(events,progress,manifest,inspect);
        } else {
            const args=process.argv.slice(2);
            if(args.length && !(args.length===2 && args[0]==="--previous")) throw Error("Uso: validate_operation_journal.cjs [--self-test | --previous archivo.json]");
            const result=migration.inspectReconciled(events,progress,args.length?read(args[1]):[],manifest,inspect);
            if(result.errors.length) {console.error(result.errors.join("\n"));process.exitCode=1;}
            else {
                console.log("HISTORIAL RECONCILIADO: "+JSON.stringify(result.legacy)+"; discrepantes y pendientes NO cerrados.");
                if(result.active) console.log("OPERACIÓN ABIERTA: "+result.active.start.operation+" | "+result.active.start.task+" | Reanudar: "+result.active.next);
                else console.log("Diario vigente válido; sin operación abierta. Consultar Estado para la próxima tarea.");
            }
        }
    } catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={inspect};
