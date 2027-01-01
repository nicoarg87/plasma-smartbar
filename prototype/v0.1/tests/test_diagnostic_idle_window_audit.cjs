"use strict";
// SPDX-License-Identifier: MIT
// Executes the real host JS diagnostic functions with synthetic model rows.
// The timer policy is checked statically; this is not Qt/KWin or CPU evidence.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.resolve(__dirname,"../preview_soledad_input_mask.qml"),"utf8");
const timer = source.match(/id: diagnosticWatch\s+interval: (\d+)\s+repeat: true\s+running: ([^\n]+)\s+onTriggered: ([^\n]+)/);
assert.ok(timer, "audit timer contract");
const running = vm.runInNewContext("(smartbarContinuousMode) => " + timer[2]);
assert.equal(running(true), false, "no periodic audit in installed session");
assert.equal(running(false), true, "preserve short diagnostic probe");
assert.equal(Number(timer[1]), 1000);
assert.match(timer[3], /reportKdeState\("auditoria sin clic", false\)/);
// Every input of the signature has an event path; don't change control paths.
for (const [signal, reason] of [["AppId","identidad ventana"],["TaskActive","foco"],
    ["TaskMaximized","maximizada"],["TaskMinimized","minimizada"],
    ["TaskFullScreen","fullscreen"],["TaskStackingOrder","apilamiento"]]) {
    const start=source.indexOf("on"+signal+"Changed:");
    assert.ok(start>=0, signal);
    assert.ok(source.slice(start,start+500).includes('scheduleWindowRecheck("'+reason+'")'),reason);
}
assert.match(source,/onCountChanged: probe.scheduleWindowRecheck\("cantidad ventanas"\)/);
assert.match(source,/onItemAdded: probe.scheduleWindowRecheck\("ventana agregada"\)/);
assert.match(source,/onItemRemoved: probe.scheduleWindowRecheck\("ventana retirada"\)/);
assert.match(source,/onPositionProfilesJsonChanged: Qt.callLater\(probe.reportProfileState\)/);
assert.match(source,/probe.remainingStateRechecks <= 0\) \{\s+stop\(\)\s+if \(smartbarContinuousMode\)\s+probe.reportKdeState\("estados asentados", false\)/);
assert.match(source,/probe.scheduleWindowRecheck\("inicio"\)/);
const fn = name => {
    const match = source.match(new RegExp("^    function "+name+"\\([^\\n]*\\) \\{[\\s\\S]*?^    \\}","m"));
    assert.ok(match, name);
    return match[0];
};
const logs=[], queue=[];
let scans=0, reads=0, restarts=0;
const context=vm.createContext({
    lastKdeStateSignature:"", positionProfilesJson:"{}", trackedAppId:"",
    fullscreenPriorAppId:"", fullscreenSavedIslandOffset:0, fullscreenAnchorHeld:false,
    bar:{islandOffset:0}, rows:[],
    snapshotRealWindows(){ scans++; return context.rows; },
    SoledadPositionProfiles:{readProfiles(json){reads++;return JSON.parse(json);}},
    console:{log(...args){logs.push(args);}}, Qt:{callLater(cb){if(!queue.includes(cb)) queue.push(cb);}},
    remainingStateRechecks:0, pendingWindowRecheckReasons:[], stateRecheckTimer:{restart(){restarts++;}}
});
vm.runInContext(fn("reportKdeState")+"\n"+fn("reportProfileState")+"\n"+fn("scheduleWindowRecheck")+(source.includes("function reportPendingWindowRechecks(") ? "\n"+fn("reportPendingWindowRechecks") : ""),context);
let refreshes=0;
context.probe={refreshExternalWindow(){refreshes++;},reportKdeState:context.reportKdeState,
    reportPendingWindowRechecks:context.reportPendingWindowRechecks};
const flush=()=>{while(queue.length)queue.shift()();};
context.scheduleWindowRecheck("inicio");flush();
assert.equal(scans,1); assert.equal(reads,1); assert.equal(logs.length,1);
const initialScans=scans;
for(let elapsed=0;elapsed<3600000;elapsed+=Number(timer[1])) {
    if(running(true))context.reportKdeState("auditoria sin clic",false);
}
assert.equal(scans-initialScans,0);
context.rows=[{appId:"sample",active:false,maximized:false,minimized:false,fullscreen:false,stackingOrder:1}];
context.scheduleWindowRecheck("ventana agregada");flush();
assert.equal(logs.length,2);
context.positionProfilesJson='{"sample":100}';context.reportProfileState();
assert.equal(logs.length,3); assert.match(logs.at(-1).join(" "),/"hasProfile":true/);
context.reportProfileState();assert.equal(logs.length,3,"deduplicate unchanged signature");
context.rows[0].fullscreen=true;context.scheduleWindowRecheck("fullscreen");flush();
assert.match(logs.at(-1).join(" "),/"fullscreen":true/);
context.rows[0].stackingOrder=5;context.reportKdeState("estados asentados",false);
assert.match(logs.at(-1).join(" "),/"stackingOrder":5/);
context.rows=[];context.scheduleWindowRecheck("ventana retirada");flush();
assert.match(logs.at(-1).join(" "),/estados=\[\]/);
assert.equal(restarts,4);

// KDE puede notificar varios roles de muchas ventanas en la misma vuelta
// del bucle. Todos los callbacks originales leen la misma instantánea final.
context.rows=Array.from({length:48},(_,i)=>({appId:"app"+i,active:i===0,
    maximized:true,minimized:false,fullscreen:false,stackingOrder:i}));
const before={scans,reads,logs:logs.length,restarts,refreshes};
for(let i=0;i<48;i++) {
    context.scheduleWindowRecheck("apilamiento");
    context.scheduleWindowRecheck("foco");
}
context.rows[47].fullscreen=true;
flush();
assert.equal(scans-before.scans,1,"Una lectura de diagnóstico por ráfaga, no 96");
assert.equal(reads-before.reads,1,"Una lectura de perfiles");
assert.equal(logs.length-before.logs,1,"Un informe forzado del estado final");
assert.equal(refreshes-before.refreshes,1,"Mismo refresh de control coalescido por Qt");
assert.equal(restarts-before.restarts,96,"Conservar reinicio de asentamiento en cada señal");
assert.equal(context.remainingStateRechecks,12);
assert.equal(context.pendingWindowRecheckReasons.length,0);
assert.match(logs.at(-1).join(" "),/senal apilamiento x48, foco x48/);
assert.match(logs.at(-1).join(" "),/"fullscreen":true/);
context.scheduleWindowRecheck("fullscreen");flush();
assert.match(logs.at(-1).join(" "),/senal fullscreen/);
assert.equal(scans-before.scans,2,"Siguiente vuelta conserva diagnóstico independiente");
const silent=scans;
context.scheduleWindowRecheck();flush();
assert.equal(scans,silent,"Recheck sin motivo nunca fuerza diagnóstico");
console.log("WINDOW_AUDIT_BURST: 96 señales, 1 lectura, 1 diagnóstico; control y asentamiento intactos");

console.log("WINDOW_AUDIT_IDLE: 3600 ticks modeled, 0 scans installed; events, profiles, settling and probe retained");
