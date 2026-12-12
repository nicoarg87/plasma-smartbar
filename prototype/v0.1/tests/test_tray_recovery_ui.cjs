#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui="package/contents/ui/";
const load = p => { const c={}; vm.runInNewContext(read(ui+p).replace(/^\.pragma library\s*/,""),c); return c; };
const r=load("TrayRecovery.js"), placement=load("SystemTrayPlacement.js");
const real={provider:"native-network",itemId:"network",objectPath:"/org/freedesktop/NetworkManager"};
const entries=[real];
for(const state of ["disabled","unknown","present","absent","service_unavailable",undefined]) assert.equal(r.project([],true,state,state).length,0);
assert.equal(r.project([],false,"detection_error","detection_error").length,0);
const errors=r.project([],true,"detection_error","detection_error");
assert.equal(errors.length,2);
assert.equal(errors[0].recoveryOnly,true);
assert.equal(errors[0].iconSource,"");
assert.equal(placement.identity(errors[0]),placement.identity(real));
assert.equal(r.project(entries,true,"detection_error","present").length,1);
assert.equal(entries.length,1);
const key=placement.identity(real);
const saved={$pinned:[key],$order:[key]};
assert.equal(placement.pinnedEntries(errors,saved)[0],errors[0]);
assert.equal(placement.pinnedEntries(entries,saved)[0],real);
assert.equal(saved.$pinned.length,1);
let n=0,b=0;
const net={detectionState:"detection_error",requestRecovery(){n++;return true;}};
const bt={detectionState:"detection_error",requestRecovery(){b++;return false;}};
assert.equal(r.request("native-network",true,false,net,bt),true);
assert.equal(r.request("native-bluetooth",true,false,net,bt),false);
assert.equal(r.request("native-network",true,true,net,bt),false);
assert.equal(r.request("native-network",false,false,net,bt),false);
assert.equal(r.request("sni",true,false,net,bt),false);
net.detectionState="present";
assert.equal(r.request("native-network",true,false,net,bt),false);
assert.equal(n,1);assert.equal(b,1);
for(const f of ["SystemTrayRealView.qml","LayerShellTraySecondary.qml"]){
 const q=read(ui+f);
 assert.match(q,/onClicked: if \(modelData.recoveryOnly\)/);
 assert.match(q,/enabled: !\w*(?:\.)?modelData.recoveryOnly/);
 assert.match(q,/recoveryOnly \? null :/);
}
const host=read("preview_soledad_input_mask.qml");
assert.match(host,/entries: bar.realSystemTrayEntries/);
assert.match(host,/trayDisplayEntries: TrayRecovery.project/);
assert.equal((host.match(/TrayRecovery.request\(/g)||[]).length,2);
console.log("OK: proyección de error, anclajes conservados, despacho acotado y contrato QML.");
