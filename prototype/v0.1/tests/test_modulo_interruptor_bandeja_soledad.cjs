#!/usr/bin/env node
"use strict";
// Contratos del interruptor de bandeja; no inicia Qt ni modifica el panel KDE.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const dir = path.resolve(__dirname, "../package/contents/ui");
const host = fs.readFileSync(path.join(dir, "SmartBarContent.qml"), "utf8");
const view = fs.readFileSync(path.join(dir, "SoledadTrayToggle.qml"), "utf8");
assert.match(host, /SoledadTrayToggle\s*\{\s*id:\s*trayToggle\s*host:\s*root\s*\}/);
// El ancho natural usa el Row real, no centerBaseWidth (ya sin consumidor).
const widthExpr=host.match(/readonly property real naturalIslandWidth:\s*([^\n]+)/);
assert(widthExpr);
const naturalWidth=new Function("systemRow","soledadShape","return "+widthExpr[1]);
assert.equal(naturalWidth({implicitWidth:140},"square"),152);
assert.equal(naturalWidth({implicitWidth:180},"square"),192);
assert.equal(naturalWidth({implicitWidth:140},"leftTip"),180);
assert.match(host,/Row\s*\{\s*id: systemRow[\s\S]*?SoledadTrayToggle\s*\{[\s\S]*?SoledadMainButton\s*\{/);
assert.match(host,/width: Math\.min\(root\.physicalIslandLimit,\s*root\.centeredPresentation \? root\.naturalIslandWidth\s*: Math\.max\(root\.naturalIslandWidth, root\.soledadMinWidth\)\)/);
assert.match(host,/x: root\.centeredPresentation\s*\? root\.soAnchorCenterX - systemRow\.x -\s*soButton\.x - soButton\.width \/ 2/);
for (const part of [
 "required property var host",
 'text: host.traySecondaryOpen ? "▼" : (host.trayExpanded ? "▶" : "◀")',
 "frameShape: host.trayButtonShape",
 "useTileColor: true",
 "tileColor: host.effectiveTrayButtonColor",
 "tileOpacity: host.soledadGradientEnabled &&",
 "!host.trayButtonColorOverride",
 "? 0 : host.effectiveTrayButtonOpacity",
 "outlineStyle: host.outlineConfig.tray.style",
 "outlineWidth: host.outlineConfig.tray.width",
 "outlineColor: host.displayOutlineTrayColor",
 "outlineOpacity: host.outlineConfig.tray.opacity",
 "onClicked: host.toggleTray()",
 'QQC2.ToolTip.text: "Cajón de sistema: clic izquierdo, fila; derecho, panel secundario"'
]) assert.ok(view.includes(part), "Contrato perdido: " + part);
assert.doesNotMatch(view, /\broot\.|QtCore\.Settings|requestRealTaskClose/);
assert.equal((host.match(/SoledadTrayToggle\s*\{/g) || []).length,1);
const preview = fs.readFileSync(path.resolve(__dirname, "../preview_soledad_input_mask.qml"), "utf8");
assert.match(view,/preferredButtonWidth: 40/);
assert.match(view,/acceptedButtons: Qt.LeftButton \| Qt.RightButton/);
assert.match(view,/preventStealing: true/);
assert.match(view,/propagateComposedEvents: false/);
assert.doesNotMatch(view,/TapHandler\s*\{/);
const dispatch = view.match(/onClicked: function\(mouse\) \{([\s\S]*?)\n                        \}\n                    \}/)[1];
const Qt = {LeftButton:1,RightButton:2};
const trayToggleButton={width:40,height:34,mapToItem(){return {x:20}}};
let primary=true, secondary=false, calls=[];
const mockHost={traySecondaryEnabled:true,toggleTray(){primary=!primary;calls.push("left")},requestTraySecondaryToggle(x){secondary=!secondary;calls.push("right")}};
const click = new Function("mouse","Qt","host","trayToggleButton",dispatch);
click({button:2},Qt,mockHost,trayToggleButton);
assert.equal(primary,true);
assert.equal(secondary,true);
click({button:2},Qt,mockHost,trayToggleButton);
assert.equal(primary,true);
assert.equal(secondary,false);
click({button:1},Qt,mockHost,trayToggleButton);
assert.equal(primary,false);
click({button:2},Qt,mockHost,trayToggleButton);
assert.equal(primary,false);
assert.equal(secondary,true);
mockHost.traySecondaryEnabled=false;
click({button:2},Qt,mockHost,trayToggleButton);
assert.equal(calls.length,4);
assert.doesNotMatch(preview,/onTrayExpandedChanged:\s*\{[\s\S]*?if \(!bar.trayExpanded\) traySecondary.opened = false/);
assert.match(preview,/onRequestTraySecondaryToggle: function\(centerX\) \{\s*trayMenu.closeMenu\(\)\s*const primaryBefore = bar.trayExpanded\s*traySecondary.toggleAt\(centerX\)/);
console.log("OK: bandeja modular sin cambios de interacción, contorno ni reserva de ancho.");
