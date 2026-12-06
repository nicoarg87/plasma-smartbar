// SPDX-License-Identifier: MIT
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const sha = value => typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
const kinds = ["document", "static", "simulation", "node", "ci", "native"];
const present = s => typeof s === "string" && s.trim().length > 0;
function validate(record) {
  const errors = [];
  const need = (ok, msg) => { if (!ok) errors.push(msg); };
  if (!record || typeof record !== "object" || Array.isArray(record)) return ["registro inválido"];
  need(present(record.task), "falta tarea");
  need(sha(record.policyBlob), "falta SHA rector");
  need(["verified", "pending", "blocked"].includes(record.status), "estado inválido");
  need(present(record.scope), "falta alcance");
  need(present(record.acceptance), "falta criterio de aceptación");
  if (record.status === "verified") {
    need(record.outcome === "corrected" || record.outcome === "no-defect", "falta resultado resolutivo");
    if (record.outcome === "corrected") need(Array.isArray(record.commits) && record.commits.length > 0 && record.commits.every(x => sha(x)), "faltan commits completos");
    need(Array.isArray(record.checks) && record.checks.length > 0 && record.checks.every(x => x && kinds.includes(x.kind) && x.result === "pass" && present(x.evidence)), "faltan verificaciones satisfactorias con evidencia");
    need(Array.isArray(record.requiredChecks) && record.requiredChecks.length > 0 && record.requiredChecks.every(k => kinds.includes(k)) && new Set(record.requiredChecks).size === record.requiredChecks.length, "faltan niveles de verificación exigidos o son inválidos");
    if (Array.isArray(record.requiredChecks) && Array.isArray(record.checks)) {
      for (const kind of record.requiredChecks) need(record.checks.some(x => x && x.kind === kind && x.result === "pass" && present(x.evidence)), "falta verificación exigida: " + kind);
    }
    need(Array.isArray(record.documentation) && record.documentation.length > 0 && record.documentation.every(x => x && present(x.path) && sha(x.blob)), "falta documentación publicada y releída");
    need(present(record.next), "falta continuidad");
  } else {
    need(present(record.stage), "falta etapa pendiente");
    need(present(record.evidence), "falta evidencia de avance o impedimento");
    need(present(record.next), "falta acción siguiente");
    if (record.status === "blocked") {
      need(present(record.operation) && present(record.error), "falta operación y error concreto");
      need(Array.isArray(record.alternatives) && record.alternatives.length > 0 && record.alternatives.every(present), "faltan alternativas intentadas");
    }
  }
  return errors;
}
function selfTest() {
  const base = {task:"P08",policyBlob:"a".repeat(40),scope:"documental",acceptance:"relectura idéntica",status:"verified",outcome:"corrected",requiredChecks:["document"],commits:["b".repeat(40)],checks:[{kind:"document",result:"pass",evidence:"comparación"}],documentation:[{path:"docs/ESTADO_PROYECTO.md",blob:"c".repeat(40)}],next:"siguiente caso"};
  assert.deepEqual(validate(base), []);
  for (const patch of [{commits:[]},{checks:[]},{checks:[{kind:"ci",result:"fail",evidence:"run"}]},{documentation:[]},{next:""},{policyBlob:"abc"},{outcome:"proposal"}]) assert.ok(validate({...base,...patch}).length);
  const pending={task:"P08",policyBlob:base.policyBlob,scope:"documental",acceptance:"comparar",status:"pending",stage:"publicar",evidence:"diagnóstico",next:"escribir"};
  assert.deepEqual(validate(pending), []);
  assert.ok(validate({...pending,status:"verified"}).length);
  assert.ok(validate({...pending,status:"blocked"}).length);
  assert.deepEqual(validate({...pending,status:"blocked",operation:"escritura",error:"403",alternatives:["otra vía"]}),[]);
  for (const patch of [{policyBlob:["a".repeat(40)]},{commits:[["b".repeat(40)]]},{documentation:[{path:"docs/ESTADO_PROYECTO.md",blob:["c".repeat(40)]}]},{requiredChecks:["ci"],checks:[{kind:"simulation",result:"pass",evidence:"ficticia"}]},{requiredChecks:[]},{requiredChecks:["unknown"]},{requiredChecks:["document","document"]},{requiredChecks:undefined}]) assert.ok(validate({...base,...patch}).length);
  assert.deepEqual(validate({...base,requiredChecks:["document","ci"],checks:[...base.checks,{kind:"ci",result:"pass",evidence:"CI ficticia"}]}), []);
  console.log("21 casos de control de evidencia aprobados");
}
if (require.main === module) {
  if (process.argv[2] === "--self-test") selfTest();
  else {
    try {
      const errors=validate(JSON.parse(fs.readFileSync(process.argv[2],"utf8")));
      if(errors.length){console.error(errors.join("\n"));process.exitCode=1;}else console.log("Estructura de evidencia válida; no certifica autenticidad remota");
    } catch(e){console.error(e.message);process.exitCode=1;}
  }
}
module.exports={validate};
