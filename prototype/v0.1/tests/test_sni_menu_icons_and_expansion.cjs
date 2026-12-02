#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.resolve(__dirname,"..");
const read = p => fs.readFileSync(path.join(root,p),"utf8");
const {decodeLayout} = require("../scripts/sni_dbusmenu_layout.js");
const icons = {};
vm.runInNewContext(read("package/contents/ui/SniMenuIcons.js").replace(/^\.pragma library\s*/,""),icons);
const row = (label, icon) => ({type:"(ia{sv}av)",data:[1,{label:{type:"s",data:label},"icon-name":icon},[]]});
const parse = (label,icon) => decodeLayout(JSON.stringify({type:"u(ia{sv}av)",data:[1,[0,{},[row(label,icon)]]]})).entries[0];
assert.equal(icons.iconName(parse("_Silenciar",{type:"s",data:"audio-volume-muted-symbolic"})),"audio-volume-muted-symbolic");
for (const [label,expected] of [["_Silenciar","audio-volume-muted"],["Desilenciar","audio-volume-high"],["Mostrar la ventana del mezclador","audio-volume-high"],["Seleccione el canal maestro...","audio-volume-medium"],["_Configurar KMix...","configure"],["Quit","application-exit"],["Incierto",""]]) {
    assert.equal(icons.iconName(parse(label,{type:"s",data:""})),expected);
}
for (const bad of [{type:"s",data:"/tmp/icon.svg"},{type:"s",data:"https://host/a"},{type:"ay",data:[1,2]},{type:"s",data:"a".repeat(129)}]) {
    const item=parse("_Silenciar",bad);
    assert.equal(item.iconName,"");
    assert.equal(icons.iconName(item),"audio-volume-muted");
}
assert.equal(icons.iconName({type:"separator",iconName:"configure"}),"");
assert.equal(icons.fallbackIconName({label:"Mostrar la ventana del mezclador",iconName:"missing-icon"}),"audio-volume-high");
const grip=read("package/contents/ui/SoledadGripMenu.qml");
assert.match(grip,/text: "Autocontraer cajón SO al elegir ventana"[\s\S]*?}\s*}\s*QQC2\.MenuItem\s*\{\s*text: "Autocontraer bandeja al usar un icono"\s*checkable: true\s*checked: host\.autoCollapseTray\s*onTriggered: host\.requestAutoCollapseTrayChange\(!host\.autoCollapseTray\)/);
const bar=read("package/contents/ui/SmartBarContent.qml");
const host=read("preview_soledad_input_mask.qml");
const qml=read("package/contents/ui/LayerShellSniMenu.qml");
assert.match(qml,/source: SniMenuIcons.iconName\(modelData\)/);
assert.match(qml,/fallback: SniMenuIcons.fallbackIconName\(modelData\)/);
assert.match(qml,/textFormat: Text.PlainText/);
assert.match(host,/onRequestAutoCollapseTrayChange: function\(newValue\)/);
assert.match(host,/demoAutoCollapseTray: newValue === true/);
assert.match(bar,/function ensureExpansionFits\(\) \{[\s\S]*?Qt.callLater\(root.applyExpansionFit\)/);
assert.match(bar,/if \(autoCollapseTray === true\)\s*trayExpanded = SystemTrayController.afterIconSelection/);
const state={trayExpanded:true,autoCollapseTray:false,console:{log(){}},SystemTrayController:{afterIconSelection(open,auto){return open && !auto;}}};
vm.createContext(state);
const begin=bar.indexOf("    function completeTraySelection()");
const end=bar.indexOf("\n    }",begin)+6;
vm.runInContext(bar.slice(begin,end),state);
state.completeTraySelection();
assert.equal(state.trayExpanded,true);
state.autoCollapseTray=true;
state.completeTraySelection();
assert.equal(state.trayExpanded,false);
console.log("OK: iconos de tema seguros, respaldos semánticos, autocontracción explícita y ajuste diferido.");
