#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Ejecuta el bloque real de espera con hijos desechables, sin iniciar Qt/KDE.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const source = fs.readFileSync(path.join(__dirname,"../probar_islas_juntas.sh"),"utf8");
const start = source.indexOf('FINISHED_PID=""');
const end = source.indexOf('\nif (( WAIT_STATUS == 0 )); then',start);
assert.ok(start >= 0 && end > start);
const block = source.slice(start,end);
const syntax = spawnSync("bash",["-n"],{input:source,encoding:"utf8",timeout:5000});
assert.equal(syntax.status,0,syntax.stderr);
function run(setup, expected, status) {
    const reason = expected === 'unknown' ? 'wait_unknown' : status === 0 ? 'normal_exit' : status >= 128 ? 'ambiguous_exit' : 'unexpected_exit';
    const script = 'set -euo pipefail\n' + setup + '\n' + block +
        '\n[[ "$FINISHED_ISLAND" == "' + expected + '" ]]\n' +
        '[[ "$WAIT_STATUS" == "' + status + '" ]]\n' +
        'if [[ "$FINISHED_ISLAND" == soledad ]]; then [[ -z "$SO_PID" && -n "$MAL_PID" ]]; fi\n' +
        'if [[ "$FINISHED_ISLAND" == malvina ]]; then [[ -z "$MAL_PID" && -n "$SO_PID" ]]; fi\n' +
        '[[ "$SESSION_END_REASON" == "' + reason + '" ]]\n' +
        '[[ "$SESSION_END_ISLAND" == "' + expected + '" && "$SESSION_END_WAIT_STATUS" == "' + status + '" ]]\n' +
        'wait || true\n';
    const result = spawnSync("bash",["-c",script],{encoding:"utf8",timeout:5000});
    assert.equal(result.status,0,JSON.stringify(result));
}
run('(sleep .05; exit 42) & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",42);
run('(sleep .3) & SO_PID=$!; (sleep .05; exit 0) & MAL_PID=$!',"malvina",0);
run('(sleep .05; exit 0) & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",0);
run('(sleep .3) & SO_PID=$!; (sleep .05; exit 23) & MAL_PID=$!',"malvina",23);
// 143 por exit explícito y por señal son indistinguibles en wait: no inferir señal.
run('(sleep .05; exit 143) & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",143);
run('(sleep .05; kill -TERM "$BASHPID") & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",143);
// 127 de un hijo identificado no equivale a un wait sin hijos esperables.
run('(sleep .05; exit 127) & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",127);
// El proceso actual y su padre nunca son hijos esperables del Bash de prueba.
run('SO_PID=$; MAL_PID=$PPID',"unknown",127);
console.log("Supervisor: ocho casos con Bash real y sintaxis completa aprobados.");

// Ejecutar la parte real de inicialización/limpieza con dependencias sintéticas.
// No se ejecutan Qt, KDE, compiladores ni scripts externos del repositorio.
const os=require("node:os");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-supervisor-"));
try {
    const fake=path.join(temp,"bin");
    fs.mkdirSync(fake);
    fs.mkdirSync(path.join(temp,"scripts"));
    fs.writeFileSync(path.join(temp,"scripts","probe_kwin_highlight.sh"),"exit 0\n");
    for(const file of ["informe_supervisor.cjs","diagnostico_informe.cjs","diagnostico_metadatos.cjs","diagnostico_procedencia.cjs","diagnostico_proveedores.cjs","revisar_informe_local.cjs"]) fs.copyFileSync(path.join(__dirname,"../scripts",file),path.join(temp,"scripts",file));
    fs.writeFileSync(path.join(temp,"probar.sh"),source);
    fs.writeFileSync(path.join(fake,"c++"),"#!/bin/bash\nexit 0\n",{mode:0o700});
    fs.writeFileSync(path.join(fake,"cmake"),"#!/bin/bash\nif [[ \"$1\" == --build ]]; then exit 19; fi\nexit \"$FAKE_CONFIG_STATUS\"\n",{mode:0o700});
    for(const [config,exit,observed] of [["17",4,17],["0",5,19]]) {
        const result=spawnSync("bash",[path.join(temp,"probar.sh")],{
            env:{...process.env,PATH:fake+":"+process.env.PATH,XDG_SESSION_TYPE:"wayland",WAYLAND_DISPLAY:"synthetic",XDG_STATE_HOME:path.join(temp,"state"),TMPDIR:temp,FAKE_CONFIG_STATUS:config},encoding:"utf8",timeout:5000});
        assert.equal(result.status,exit,JSON.stringify(result));
        assert.ok(result.stdout.includes("finalizacion=startup_failure isla=shared estado_observado="+observed),result.stdout);
        const session=fs.readFileSync(path.join(temp,"state/plasma-smartbar/ensayos/ultima_sesion.txt"),"utf8").trim();
        const file=path.join(session,"informe-local.json");
        const report=JSON.parse(fs.readFileSync(file,"utf8"));
        assert.equal(report.incident.scope,"shared");
        assert.equal(report.incident.code,"startup_failure");
        assert.equal(report.buildEvidence.artifactSha256,null);
        assert.equal(report.buildEvidence.checkoutRevision,null);
        assert.equal(report.supervisorObservation.waitStatus,observed);
        assert.equal(fs.statSync(file).mode & 0o777,0o600);
        assert.ok(fs.existsSync(path.join(session,"compilacion.log")));
        assert.ok(!fs.readdirSync(session).some(name=>name.startsWith(".informe-")));
    
    }
} finally {fs.rmSync(temp,{recursive:true,force:true});}
// Comprobar los manejadores exactos del script con señales reales al propio Bash.
for(const [sig,code,reason] of [["INT",130,"interrupted"],["TERM",143,"terminated"]]) {
    const handler=source.split("\n").find(l=>l.startsWith("trap 'SESSION_END_REASON=")&&l.endsWith(" "+sig));
    assert.ok(handler);
    const result=spawnSync("bash",["-c",handler+"\ntrap 'printf \"%s %s %s\\n\" \"$SESSION_END_REASON\" \"$SESSION_END_ISLAND\" \"$SESSION_END_WAIT_STATUS\"' EXIT\nkill -"+sig+" $$\n"],{encoding:"utf8",timeout:5000});
    assert.equal(result.status,code,JSON.stringify(result));
    assert.equal(result.stdout.trim(),reason+" unknown unknown");
}
console.log("Clasificación: ocho casos de espera, dos fallos de inicio y dos señales al supervisor aprobados.");

const {reportFromSupervisor}=require("../scripts/informe_supervisor.cjs");
for(const reason of ["normal_exit","interrupted","terminated","not-a-reason"]) assert.equal(reportFromSupervisor(reason,"soledad","0"),null);
const known=reportFromSupervisor("unexpected_exit","malvina","42");
assert.equal(known.incident.scope,"malvina");
assert.equal(known.incident.exitCode,42);
assert.equal(known.supervisorObservation.waitStatus,42);
for(const [reason,scope,value] of [["ambiguous_exit","soledad","143"],["wait_unknown","unknown","127"],["unknown","unknown","unknown"],["unexpected_exit","privado-usuario","42"]]) {
    const report=reportFromSupervisor(reason,scope,value);
    assert.equal(report.incident.code,"unknown");
    assert.equal(report.incident.signal,null);
    assert.equal(report.incident.exitCode,null);
    assert.equal(report.incident.signature,null);
    assert.equal(report.incident.structuredDetailAvailable,false);
    assert.ok(!JSON.stringify(report).includes("privado-usuario"));
}
assert.equal(reportFromSupervisor("ambiguous_exit","soledad","143").supervisorObservation.waitStatus,143);
assert.equal(reportFromSupervisor("unknown","unknown","/home/privado-usuario").supervisorObservation.waitStatus,null);
console.log("Informe supervisor: mapeo conservador, privacidad y archivo local 0600 aprobados.");
