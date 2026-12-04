#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui = "package/contents/ui/";
const policy = {};
vm.runInNewContext(read(ui+"SystemTrayPlacement.js").replace(/^\.pragma library\s*/,""),policy);
const controller = read(ui+"SystemTrayPlacementController.qml");
const methods = controller.slice(controller.indexOf("    function currentEntry("),controller.lastIndexOf("}"));
const a = {itemId:"kmix",objectPath:"/StatusNotifierItem",service:":1.4"};
const b = {itemId:"steam",objectPath:"/StatusNotifierItem",service:":1.5"};
function setup() {
    const state={entries:[a,b],operational:true,preferences:{[policy.identity(b)]:"primary"},token:"",sourceZone:"",
        targetZone:"",targetBeforeKey:"",snapshot:null,serial:0,Placement:policy,
        storage:{locations:"{}",writes:0,sync(){this.writes++}},console:{log(){}}};
    vm.createContext(state);
    vm.runInContext(methods,state);
    return state;
}
let s=setup(), t=s.begin(a,"primary");
assert.ok(t);
assert.equal(s.stage("foreign","secondary"),false);
assert.equal(s.stage(t,"primary"),false);
assert.equal(s.stage(t,"secondary"),true);
assert.equal(s.storage.writes,0);
s.finish(t,true);
assert.equal(policy.partition(s.entries,s.preferences).secondary[0],a);
assert.equal(s.storage.writes,1);
assert.equal(policy.partition([{...a,service:":1.7"},b],JSON.parse(s.storage.locations)).secondary.length,1);
t=s.begin(a,"secondary");
assert.equal(s.stage(t,"primary"),true);
s.finish(t,true);
assert.equal(policy.partition(s.entries,s.preferences).primary.length,2);
s=setup(); t=s.begin(a,"primary"); s.stage(t,"secondary"); s.finish(t,false);
assert.equal(s.storage.writes,0);
t=s.begin(a,"primary"); s.stage(t,"secondary"); s.entries=[b]; s.finish(t,true);
assert.equal(s.storage.writes,0);
s=setup(); s.entries=[a,{...a,service:":1.9"}];
assert.equal(s.begin(a,"primary"),"");
s=setup(); t=s.begin(a,"primary"); s.stage(t,"secondary"); s.operational=false; s.finish(t,true);
assert.equal(s.storage.writes,0);
s=setup(); t=s.begin(a,"primary"); s.finish(t,true);
assert.equal(s.storage.writes,0);
assert.equal(s.begin(a,"secondary"),"");
assert.equal(s.begin(null,"primary"),"");
s=setup(); t=s.begin(b,"primary");
assert.equal(s.stage(t,"primary",policy.identity(a)),true);
s.finish(t,true);
assert.equal(policy.partition(s.entries,s.preferences).primary[0],b);
assert.equal(s.storage.writes,1);
const drag = read(ui+"SystemTrayDrag.qml");
assert.match(drag,/Drag\.dragType:\s*Drag\.None/);
assert.match(drag,/gesture\.Drag\.active = true\s*gesture\.Drag\.startDrag\(Qt\.MoveAction\)/);
assert.match(drag,/Drag\.onDragFinished:/);
assert.match(drag,/gesture\.controller\.cancel\(\)/);
assert.match(read(ui+"SystemTrayDrop.qml"),/controller\.stage\(tokenOf\(event\), zone, beforeKeyAt/);
assert.match(read(ui+"SystemTrayRealView.qml"),/zone: "primary"/);
assert.match(read(ui+"LayerShellTraySecondary.qml"),/zone: "secondary"/);
assert.match(read(ui+"SmartBarContent.qml"),/placementController: root\.trayPlacementController/);
assert.match(read("preview_soledad_input_mask.qml"),/trayPlacementPreferences: trayPlacementStore\.preferences/);
console.log("OK: sesión de arrastre, cancelación, reconexión, persistencia simulada y enlaces.");
