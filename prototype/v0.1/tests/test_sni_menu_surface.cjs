#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Simulación de la lógica QML real + contratos de seguridad de presentación.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname,"..");
const read = p => fs.readFileSync(path.join(root,p),"utf8");
const qml = read("package/contents/ui/LayerShellSniMenu.qml");
const view = read("package/contents/ui/SystemTrayRealView.qml");
const bar = read("package/contents/ui/SmartBarContent.qml");
const preview = read("preview_soledad_input_mask.qml");
assert.match(qml,/Window\s*\{/);
assert.match(qml,/LayerShell.Window.exclusionZone: -1/);
assert.match(qml,/visible: runtimeActive && requested/);
assert.match(qml,/Screen.height - topOffset - 8/);
assert.match(qml,/Screen.width - width, centerX - width \/ 2/);
assert.match(qml,/textFormat: Text.PlainText/g);
assert.doesNotMatch(qml,/onClicked:|onTapped:|onTriggered:|\.activate\(|\.triggerMenuEntry\(|\.contextMenu\(|autoCollapseTray|QQC2\.Menu\s*\{/);
assert.match(qml,/onRuntimeActiveChanged: if \(!runtimeActive\) closeMenu\(\)/);
assert.match(qml,/onSourceEntriesChanged: if \(requested && !stillRegistered\(requestedId\)\) closeMenu\(\)/);
assert.match(qml,/Keys.onEscapePressed: menu.closeMenu\(\)/);
assert.match(view,/acceptedButtons: Qt.RightButton/);
assert.match(view,/Qt.Key_Menu/);
assert.doesNotMatch(view,/onClicked:|autoCollapseTray/);
assert.match(bar,/property bool realTrayMenuReadEnabled: false/);
assert.match(bar,/root.requestRealTrayMenuRead\(registeredId, title, centerX\)/);
assert.match(preview,/runtimeActive: smartbarContinuousMode && probe.visible &&\s*bar.useRealSystemTray && bar.trayExpanded &&\s*!bar.realTrackedFullscreen && smartbarSniMenu.available/);
assert.match(preview,/topOffset: probe.height \+ 4/);
assert.match(preview,/trayMenu.openFor\(registeredId, title, centerX\)/);
assert.match(preview,/onActualIslandWidthChanged: \{\s*trayMenu.closeMenu\(\)/);
function extract(name) {
    const start=qml.indexOf("    function "+name+"(");
    assert(start>=0,name);
    let depth=0, begin=qml.indexOf("{",start);
    for(let i=begin;i<qml.length;i++){
        if(qml[i]==="{")depth++;
        else if(qml[i]==="}"&&--depth===0)return qml.slice(start,i+1);
    }
    throw Error(name);
}
const a=":1.54/StatusNotifierItem", b=":1.55/StatusNotifierItem";
const state={runtimeActive:true,sourceEntries:[
    {service:":1.54",objectPath:"/StatusNotifierItem"},
    {service:":1.55",objectPath:"/StatusNotifierItem"}
], requestedId:"",waiting:false,loading:false,rows:[],wasActive:false,centerX:0,itemTitle:""};
const requests=[];
let cancels=0;
state.reader={available:true,busy:false,readMenu(id){requests.push(id);this.busy=true;return true;},cancel(){cancels++;}};
Object.defineProperty(state,"requested",{get(){return this.requestedId.length>0;}});
vm.createContext(state);
for(const name of ["stillRegistered","closeMenu","startWaiting","openFor","acceptResult"])
    vm.runInContext(extract(name),state);
const data={entries:[{id:7,visible:true,label:"<b>texto literal</b>"},{id:8,visible:false}]};
state.openFor(a,"KMix",100);
assert.equal(state.requestedId,a);
assert.deepEqual(requests,[a]);
assert.equal(state.loading,true);
state.acceptResult(b,data);
assert.equal(state.loading,true);
state.acceptResult(a,data);
assert.equal(state.rows.length,1);
assert.equal(state.rows[0].label,"<b>texto literal</b>");
assert.equal(state.loading,false);
state.reader.busy=false;
state.openFor(a,"KMix",100);
assert.equal(state.requestedId,"");
state.openFor(a,"KMix",100);
state.openFor(b,"Otro",200);
assert.equal(state.requestedId,b);
assert.equal(state.waiting,true);
assert.equal(cancels,1);
state.acceptResult(a,data);
assert.equal(state.rows.length,0);
state.reader.busy=false;
state.startWaiting();
assert.deepEqual(requests,[a,a,b]);
state.closeMenu();
state.acceptResult(b,data);
assert.equal(state.rows.length,0);
assert.equal(state.requestedId,"");
state.reader.busy=false;
state.sourceEntries=[];
state.openFor(a,"KMix",100);
assert.equal(requests.length,3);
state.runtimeActive=false;
state.sourceEntries=[{service:":1.54",objectPath:"/StatusNotifierItem"}];
state.openFor(a,"KMix",100);
assert.equal(requests.length,3);
state.runtimeActive=true;
state.reader.readMenu=()=>false;
state.openFor(a,"KMix",100);
assert.equal(state.requestedId,"");
assert.equal(state.loading,false);
console.log("OK: superficie SNI de solo lectura, cierre y sustitución de solicitudes, datos tardíos, fullscreen y geometría (simulación + revisión estructural).");
