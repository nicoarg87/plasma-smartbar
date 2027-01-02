#!/usr/bin/env node
"use strict";
// Contratos de las tres extracciones; no inicia el visor ni modifica KDE.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const dir = path.resolve(__dirname, "../package/contents/ui");
const read = name => fs.readFileSync(path.join(dir, name), "utf8");
const main = read("SmartBarContent.qml");
const surface = read("SoledadIslandSurface.qml");
const button = read("SoledadMainButton.qml");
const menu = read("SoledadGripMenu.qml");
const grip = read("SoledadGripControl.qml");
assert.match(main, /SoledadIslandSurface\s*\{\s*host: root\s*rowTarget: systemRow\s*islandTarget: systemIsland\s*gripTarget: moveGrip\s*anchors\.fill: parent\s*\}/);
assert.match(main, /SoledadMainButton\s*\{\s*id: soButton\s*host: root\s*islandTarget: systemIsland\s*launcherPopup: installedAppsPopup\s*\}/);
assert.match(main, /SoledadGripControl\s*\{\s*id: moveGrip\s*host: root/);
assert.match(grip, /SoledadGripMenu\s*\{\s*id: gripMenu\s*host: grip\.host\s*gripTarget: grip\s*positionEditor: soPositionEditor\s*clockRevealTimer: clockRevealTimerTarget\s*\}/);
for (const token of [
  "rowTarget.children", "child === gripTarget", "islandTarget.topLeftRadius",
  "ctx.globalCompositeOperation = \"destination-out\"",
  "host.trayButtonColorOverride", "host.gripButtonColorOverride",
  "target: rowTarget", "target: host", "canvas.requestVisiblePaint()",
  "function requestVisiblePaint() { if (visible) requestPaint() }", "onVisibleChanged: requestVisiblePaint()"
]) assert.ok(surface.includes(token), "Superficie: " + token);
for (const token of [
  "required property var host", "required property var islandTarget",
  "required property var launcherPopup", "interval: 400",
  "onReleased: soHoldTimer.stop()", "onCanceled: soHoldTimer.stop()",
  "host.triggerSOButton(true, host.soLauncherOpenOnLeftPress)",
  "host.triggerSOButton(false, host.soLauncherOpenOnRightPress)",
  "host.openInstalledLauncher(\"so\")", "launcherPopup.visible",
  "iconAnimationEnabled:", "activityExternalPulsePhase:"
]) assert.ok(button.includes(token), "Botón SO: " + token);
// No conservar estados de tooltip sin consumidores ni defaults de demo
// o cálculo de geometría que ya no participan en ningún binding.
assert.doesNotMatch(main,/\b(?:soTooltipSuppressed|centerBaseWidth|demoInstalledApps)\b/);
assert.doesNotMatch(button,/\bsoTooltipSuppressed\b|QQC2\.ToolTip\.(?:delay|text)\s*:/);
assert.match(button,/QQC2\.ToolTip\.visible: false/);
assert.match(button,/Accessible\.description: host\.soLeftClickOpensLauncher/);
for (const token of [
  "required property var host", "required property var gripTarget",
  "required property var positionEditor", "required property var clockRevealTimer",
  'import "DemoWindowInstances.js" as DemoWindowInstances',
  "popupType: QQC2.Popup.Window", "parent: gripTarget",
  "x: gripTarget.width - width", "clockRevealTimer.stop()",
  "host.requestAutoCollapseSOChange(", "host.passToNextPackTheme()",
  "host.saveGeneralSoledadPosition()", "host.realProfileContextReady",
  "host.saveRealPositionProfile()", "host.deleteRealPositionProfile()", "positionEditor.openFor(",
  "DemoWindowInstances.initial()"
]) assert.ok(menu.includes(token), "Menú: " + token);
// Ratificación 06/12: no restaurar mediante atajos contextuales retirados.
for (const forbidden of ["host.returnToConfiguredPosition()", "Volver a posición de ",
    "Alinear isla 1 a la derecha ahora", "Centrar isla 1 ahora"])
  assert.ok(!menu.includes(forbidden), "Atajo retirado: "+forbidden);
assert.ok(menu.includes("if (host.realProfileExists)") &&
    menu.includes("host.deleteRealPositionProfile()") &&
    menu.includes("host.saveRealPositionProfile()"));
assert.equal((main.match(/SoledadIslandSurface\s*\{/g) || []).length,1);
assert.equal((main.match(/SoledadMainButton\s*\{/g) || []).length,1);
assert.equal((grip.match(/SoledadGripMenu\s*\{/g) || []).length,1);
for (const child of [surface, button, menu, grip]) {
  assert.doesNotMatch(child, /\broot\./, "No depender del id privado del host");
  assert.doesNotMatch(child, /\bQtCore\.Settings\b/, "No duplicar persistencia");
}
assert.ok(main.includes("moveGrip.menuTarget.close()") && main.includes("soButton.beginArtworkPreview("));
console.log("OK: superficie, botón SO y menú contextual mantienen enlaces y acciones.");
