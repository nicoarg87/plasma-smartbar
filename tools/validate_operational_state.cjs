// SPDX-License-Identifier: MIT
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const {validate: validateEvidence} = require("./validate_execution_evidence.cjs");

const sources = [
  ["docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md", "**Orden operativo vigente", "(ESTADO_PROYECTO.md)"],
  ["docs/CONTINUIDAD_CHATGPT.md", "**Continuidad vigente:**", "(ESTADO_PROYECTO.md)"],
  ["docs/ARQUITECTURA_MODULAR.md", "**Diagnóstico #26 — avance vigente:**", "(ESTADO_PROYECTO.md)"]
];
const statePath = "docs/ESTADO_PROYECTO.md";
const planPath = "docs/PLAN_SANEAMIENTO.md";
const progressPath = "docs/registro_progreso.json";
const shaPattern = /[a-f0-9]{40}/;
const nonempty = v => typeof v === "string" && v.trim().length > 0;
function validate(read, records) {
  const errors = [];
  const need = (ok, message) => { if (!ok) errors.push(message); };
  const lines = file => read(file).split(/\r?\n/);
  const stateLines = lines(statePath);
  const headers = stateLines.filter(s => /^\*\*Estado operativo único — /.test(s));
  need(headers.length === 1 && stateLines[2] === headers[0], "Estado: debe existir un único encabezado operativo en línea 3");
  const state = headers[0] || "";
  need(/#\d+\b/.test(state) && /(?:Próximo paso|Siguiente):?/i.test(state), "Estado: falta tarea o próximo paso");
  need(state.includes("(PLAN_SANEAMIENTO.md)"), "Estado: falta referencia a evidencia histórica");
  const cut = state.match(/Último corte experimental verificado: \x60([a-f0-9]{40})\x60, \[CI (\d+)\/(\d+)\]\(https:\/\/github\.com\/nicoarg87\/plasma-smartbar\/actions\/runs\/(\d+)\)/);
  need(!!cut, "Estado: falta corte experimental verificable (SHA, resultado y enlace CI)");
  if (cut) {
    const [,commit, passed,total,run] = cut;
    need(Number(passed) > 0 && passed === total, "Estado: corte declarado verificado con pruebas fallidas");
    need(lines(planPath).some(l => l.includes(commit) && l.includes("/actions/runs/"+run+")") && l.includes(passed+"/"+total)), "Estado: SHA, ejecución y resultado no coinciden con un registro del Plan");
  }
  for (const [file,prefix,link] of sources) {
    const ll = lines(file);
    const matches = ll.filter(s => s.startsWith(prefix));
    need(matches.length === 1 && matches[0].includes(link), file+": referencia operativa ausente o duplicada");
    if (matches.length === 1) {
      need(!/supervisor (?:local )?pendiente|próximo paso|siguiente componente|CI \d+\/\d+/i.test(matches[0]), file+": etapa activa duplicada o desactualizada en encabezado");
    }
  }
  need(Array.isArray(records) && records.length > 0, "Registro de progreso vacío o inválido");
  if (Array.isArray(records)) {
    let previous = null;
    const ids = new Set();
    for (const [i,entry] of records.entries()) {
      const label = "Registro "+(i+1);
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) { errors.push(label+": inválido"); continue; }
      const {id,kind,evidence,task,stage} = entry;
      need(nonempty(id) && !ids.has(id), label+": id ausente o repetido");
      ids.add(id);
      need(nonempty(task) && nonempty(stage), label+": falta tarea o etapa");
      need(["progress","pending","no-progress"].includes(kind), label+": clase inválida");
      if (kind === "progress") {
        const e = validateEvidence(evidence);
        for (const msg of e) errors.push(label+": "+msg);
        need(evidence?.task === task && evidence?.status === "verified", label+": progreso requiere resultado verificado P08");
      } else if (kind === "pending") {
        const e = validateEvidence(evidence);
        for (const msg of e) errors.push(label+": "+msg);
        need(evidence?.task === task && evidence?.status === "pending", label+": avance pendiente requiere evidencia P08 pendiente, no acredita cierre");
      } else if (kind === "no-progress") {
        need(nonempty(evidence?.reason) && nonempty(evidence?.next), label+": falta motivo y acción correctiva");
      }
      if (previous && task === previous.task && stage === previous.stage) {
        need(!(kind === "no-progress" && previous.kind === "no-progress"), label+": estancamiento reiterado; cambiar procedimiento");
        if (kind === "pending" && previous.kind === "pending")
          need(JSON.stringify(evidence) !== JSON.stringify(previous.evidence), label+": avance pendiente reiterado sin evidencia nueva");
        if (kind === "progress" && previous.kind === "progress")
          need(JSON.stringify(evidence?.commits || []) !== JSON.stringify(previous.evidence?.commits || []) || JSON.stringify(evidence?.checks || []) !== JSON.stringify(previous.evidence?.checks || []), label+": evidencia repetida sin avance nuevo");
      }
      previous = entry;
    }
  }
  return errors;
}
function selfTest() {
  const sha = "a".repeat(40);
  const docs = {
    [statePath]: "# Estado\n\n**Estado operativo único — fecha:** #26. Último corte experimental verificado: \x60"+sha+"\x60, [CI 126/126](https://github.com/nicoarg87/plasma-smartbar/actions/runs/123). Próximo paso: interfaz. [Plan](PLAN_SANEAMIENTO.md).\n\n**Antecedente histórico:** supervisor pendiente.",
    [planPath]: "Avance "+sha+" [CI](https://github.com/nicoarg87/plasma-smartbar/actions/runs/123) 126/126"
  };
  for (const [f,p,l] of sources) docs[f]=p+" referencia "+l;
  const evidence={task:"#26",policyBlob:sha,scope:"prueba",acceptance:"resultado",status:"verified",outcome:"corrected",requiredChecks:["ci"],commits:[sha],checks:[{kind:"ci",result:"pass",evidence:"run sintético"}],documentation:[{path:statePath,blob:sha}],next:"interfaz"};
  const event={id:"1",kind:"progress",task:"#26",stage:"consentimiento",evidence};
  const check=(patch={},events=[event])=>validate(f=>({...docs,...patch})[f],events);
  assert.deepEqual(check(),[]);
  for(const patch of [
    {[statePath]:docs[statePath].replace("Estado operativo único","Estado antiguo")},
    {[statePath]:docs[statePath]+"\n"+docs[statePath].split("\n")[2]},
    {[statePath]:docs[statePath].replace("126/126","125/126")},
    {[planPath]:docs[planPath].replace("123","456")},
    {[planPath]:docs[planPath].replace(sha,"b".repeat(40))},
    {[statePath]:docs[statePath].replace("Próximo paso","Texto")},
    {[sources[0][0]]:sources[0][1]+" supervisor local pendiente "+sources[0][2]},
    {[sources[1][0]]:sources[1][1]+" sin enlace"},
    {[sources[2][0]]:docs[sources[2][0]]+"\n"+docs[sources[2][0]]}
  ]) assert.ok(check(patch).length);
  const stalled={id:"2",task:"#26",stage:"consentimiento",kind:"no-progress",evidence:{reason:"sin cambio",next:"cambiar método"}};
  assert.deepEqual(check({},[event,stalled]),[]);
  for(const list of [[],[null],[event,event],[event,{...event,id:"2"}],[event,{...event,id:"2",evidence:{...evidence,checks:[]}}],[stalled,{...stalled,id:"3"}],[{...stalled,evidence:{}}]]) assert.ok(check({},list).length);
  assert.deepEqual(check({},[event,{...event,id:"2",evidence:{...evidence,commits:["b".repeat(40)]}}]),[]);
  const pending={id:"4",kind:"pending",task:"#26",stage:"CI",evidence:{task:"#26",policyBlob:sha,scope:"fixture",acceptance:"CI real",status:"pending",stage:"CI",evidence:"CI iniciada",next:"consultar ejecución"}};
  assert.deepEqual(check({},[event,pending]),[]);
  assert.ok(check({},[event,{...pending,kind:"progress"}]).length);
  assert.ok(check({},[event,{...pending,evidence:{...evidence}}]).length);
  assert.ok(check({},[event,{...pending,task:"#99"}]).length);
  assert.ok(check({},[event,pending,{...pending,id:"5"}]).length);
  console.log("24 casos de coherencia operativa aprobados");
}
if (require.main === module) {
  if (process.argv[2] === "--self-test") selfTest();
  else {
    try {
      const root = path.resolve(__dirname,"..");
      const read = file => fs.readFileSync(path.join(root,file),"utf8");
      const errors = validate(read,JSON.parse(read(progressPath)));
      if(errors.length){console.error(errors.join("\n"));process.exitCode=1;}
      else console.log("Coherencia operativa estructural aprobada; no acredita autenticidad remota ni turnos no registrados");
    } catch(error){console.error(error.message);process.exitCode=1;}
  }
}
module.exports={validate};
