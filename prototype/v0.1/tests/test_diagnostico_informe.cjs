#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Pruebas sintéticas, no recopilan ni transmiten información del equipo.
const assert=require("node:assert/strict");
const path=require("node:path");
const {spawnSync}=require("node:child_process");
const {buildReport}=require("../scripts/diagnostico_informe.cjs");

const input={
    environment:{distribution:"cachyos",plasmaVersion:"6.5.2",smartbarVersion:"0.1.0",
        qtVersion:"6.10.1",kwinVersion:"6.5.2",architecture:"x86_64",
        sessionType:"wayland",revision:"a".repeat(40),hostname:"privado-usuario"},
    event:{scope:"soledad",module:"sni",code:"process_signal",signal:"SIGABRT",
        exitCode:134,detail:"/home/privado-usuario/token-secreto",
        query:"consulta-privada",windowTitle:"titulo-privado",clipboard:"portapapeles-privado"},
    logs:["credencial-secreta"],userId:"id-privado"
};
const before=JSON.stringify(input);
const report=buildReport(input);
assert.equal(JSON.stringify(input),before);
assert.equal(report.schemaVersion,1);
assert.equal(report.environment.distribution,"cachyos");
assert.equal(report.environment.plasmaVersion,"6.5.2");
assert.equal(report.environment.smartbarVersion,"0.1.0");
assert.equal(report.environment.qtVersion,"6.10.1");
assert.equal(report.environment.kwinVersion,"6.5.2");
assert.equal(report.environment.architecture,"x86_64");
assert.equal(report.environment.sessionType,"wayland");
assert.equal(report.environment.revision,"a".repeat(40));
assert.equal(report.incident.scope,"soledad");
assert.equal(report.incident.module,"sni");
assert.equal(report.incident.signal,"SIGABRT");
assert.equal(report.incident.exitCode,null);
assert.equal(report.incident.kind,"unexpected_exit");
assert.equal(report.incident.severity,"error");
assert.equal(report.incident.signature,"sni:process_signal:unexpected_exit::SIGABRT");
assert.equal(report.incident.structuredDetailAvailable,true);
assert.equal(report.limitations.rawLogsIncluded,false);
assert.doesNotMatch(JSON.stringify(report),/privad|token-secreto|credencial-secreta|hostname|clipboard|windowTitle|userId|"logs"/);
const fallback=buildReport({environment:{distribution:"mi-equipo",plasmaVersion:"/home/private",
    smartbarVersion:"0.1.0 SECRET",revision:"abc",architecture:"arbitrary",sessionType:"secret"},
    event:{scope:"otro",module:"secret",code:"__proto__",detail:"private"}});
assert(Object.values(fallback.environment).every(x=>x===null));
assert.equal(fallback.incident.scope,"unknown");
assert.equal(fallback.incident.module,"unknown");
assert.equal(fallback.incident.kind,"unknown");
assert.equal(fallback.incident.signature,null);
assert.equal(fallback.incident.structuredDetailAvailable,false);
assert.match(fallback.incident.description,/No hay detalle/);
assert.deepEqual(buildReport(null),buildReport({}));
assert.deepEqual(buildReport(Object.create({event:input.event})),buildReport({}));
let getterCalled=false;
const accessor={get event(){getterCalled=true;return input.event;}};
assert.deepEqual(buildReport(accessor),buildReport({}));
assert.equal(getterCalled,false);
for(const scope of ["soledad","malvina","both","shared","unknown"]) {
    const r=buildReport({event:{scope,module:"process",code:"process_exit_nonzero",exitCode:134}});
    assert.equal(r.incident.scope,scope);
    assert.equal(r.incident.exitCode,134);
    assert.equal(r.incident.signal,null);
}
for(const exitCode of [0,-1,256,1.5,"7",null]) {
    assert.equal(buildReport({event:{code:"process_exit_nonzero",exitCode}}).incident.exitCode,null);
}
assert.equal(buildReport({event:{code:"process_signal",signal:"secret"}}).incident.signal,null);
assert.equal(buildReport({event:{code:"technical_error",module:"qml"}}).incident.scope,"unknown");
assert.equal(buildReport({event:{code:"detection_failed",module:"bluetooth"}}).incident.code,"detection_failed");
assert.notEqual(buildReport({event:{code:"detection_failed",module:"bluetooth"}}).incident.signature,
    buildReport({event:{code:"dependency_missing",module:"bluetooth"}}).incident.signature);
assert.equal(buildReport({event:{code:"technical_error",module:"qml",scope:"both"}}).incident.signature,
    buildReport({event:{code:"technical_error",module:"qml",scope:"shared"}}).incident.signature);

// La falta de un código/señal preciso no se agrupa como una causa conocida.
for (const event of [{code:"process_signal",module:"process",signal:"invalida"},
    {code:"process_exit_nonzero",module:"process",exitCode:0}]) {
    const r=buildReport({event});
    assert.equal(r.incident.structuredDetailAvailable,false);
    assert.equal(r.incident.signature,null);
}
const absent=buildReport({event:{scope:"soledad",module:"bluetooth",code:"hardware_absent"}});
assert.equal(absent.incident.severity,"info");
assert.equal(absent.incident.kind,"capability");
assert.equal(absent.incident.signature,null);
assert.equal(absent.incident.structuredDetailAvailable,true);
assert.equal(buildReport({event:{module:"bluetooth",code:"detection_failed"}}).incident.severity,"warning");
assert.equal(buildReport({environment:{plasmaVersion:"6.5.2\n",revision:"a".repeat(40)+"\n"}}).environment.plasmaVersion,null);
// CLI real: tampoco persiste, abre navegador ni reproduce entrada inválida.
const tool=path.resolve(__dirname,"../scripts/generar_informe_smartbar.cjs");
const run=(input,args=[])=>spawnSync(process.execPath,[tool,...args],{
    input,encoding:"utf8",timeout:5000,shell:false});
const good=run(JSON.stringify(input));
assert.equal(good.status,0,good.stderr);
assert.deepEqual(JSON.parse(good.stdout),report);
for(const payload of ["{secreto", "[]", "null", '"secreto"', "x".repeat(65537)]) {
    const bad=run(payload);
    assert.equal(bad.status,2);
    assert.equal(bad.stdout,"");
    assert.doesNotMatch(bad.stderr,/secreto|x{20}/);
}
// Provider classification is a closed enum, not a permission to collect content.
for (const module of ["clipboard","applet"]) {
    const payload={event:{module,scope:"soledad",code:"detection_failed",
        clipboard:"PRIVATE_CLIPBOARD_SENTINEL",appletId:"PRIVATE_APPLET_SENTINEL",
        path:"/home/PRIVATE_PATH_SENTINEL",detail:"PRIVATE_DETAIL_SENTINEL"}};
    const expected=buildReport(payload);
    assert.equal(expected.incident.module,module);
    assert.equal(expected.incident.signature,module+":detection_failed:detection::");
    assert.equal(expected.incident.severity,"warning");
    assert.equal(expected.incident.scope,"soledad");
    assert.doesNotMatch(JSON.stringify(expected),/PRIVATE_|appletId/);
    const actual=run(JSON.stringify(payload));
    assert.equal(actual.status,0,actual.stderr);
    assert.deepEqual(JSON.parse(actual.stdout),expected);
}
for(const module of ["clipboard:private","applet/path","clipboard\n","Clipboard", "org.kde.klipper"]) {
    const r=buildReport({event:{module,code:"detection_failed"}});
    assert.equal(r.incident.module,"unknown");
    assert.equal(r.incident.signature,null);
}
assert.equal(run("{}",["--send"]).status,2);
console.log("OK: informe mínimo local, clasificación, detalle ausente, privacidad y CLI sin envío.");
