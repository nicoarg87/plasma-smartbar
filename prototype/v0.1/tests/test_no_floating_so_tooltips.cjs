"use strict";
// SPDX-License-Identifier: MIT
// Contrato estático: no inicia KDE ni altera el panel del usuario.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(base, "package/contents/ui/" + name), "utf8");
const bar = read("SmartBarContent.qml");
const real = read("SoledadRealTaskChip.qml");
for (const name of ["SoledadRealTaskChip.qml", "DemoTaskChip.qml", "DemoAudioButton.qml"]) {
    const code = read(name);
    const visible = Array.from(code.matchAll(/QQC2\.ToolTip\.visible:\s*([^\n]+)/g), m => m[1].trim());
    assert(visible.length > 0, name + ": faltan comprobaciones de tooltip");
    assert(visible.every(expr => expr === "false"), name + ": hay tooltips flotantes habilitados");
}
for (const mode of ["right", "center"]) {
    for (const chip of ["SoledadRealTaskChip", "DemoTaskChip"]) {
        const model = chip === "SoledadRealTaskChip" ? "root.realTaskModel : null" : "root.demoOpenedApps : []";
        const block = bar.split("Repeater {").find(s =>
            s.includes('model: root.positionMode === "' + mode + '"') &&
            s.includes(model) && s.includes("delegate: " + chip + " {") &&
            s.includes("host: root"));
        assert(block, mode + ": falta conexión del delegado " + chip);
    }
}
assert.equal((bar.match(/delegate: SoledadRealTaskChip\s*\{/g)||[]).length, 2);
assert.equal((real.match(/QQC2\.ToolTip\.text: "Ventana real de KDE:/g)||[]).length, 1);
assert(real.includes('QQC2.ToolTip.text: "Ventana real de KDE: " + appName'));
assert(real.includes("onTaskCloseRequested:"));
assert(real.includes("host.requestRealTaskClose("));
assert(real.includes("host.activateRealTask(index, appId, appName"));
assert(real.includes("host.requestRealTaskPreview("));
assert(real.includes("host.requestRealTaskGroup("));
const thumbnail = read("LayerShellTaskThumbnail.qml");
assert(thumbnail.includes("preview.selectWindow(preview.windowUuid)"));
assert(thumbnail.includes("preview.closeWindow(preview.windowUuid)"));
for (const name of ["SmartBarContent.qml", "IslandButton.qml", "LayerShellTaskThumbnail.qml", "LayerShellTaskGroupPicker.qml", "TaskAudioControls.qml"]) {
    const code = read(name);
    const bindings = Array.from(code.matchAll(/(?:\w+\.)?ToolTip\.visible:\s*([^\n]+)/g), m => m[1].trim());
    assert(bindings.every(expr => expr === "false"), name + ": tooltip habilitado");
    assert(!/\bToolTip\s*\{|\bToolTip\.show\s*\(/.test(code), name + ": tooltip independiente");
}
console.log("OK: ayudas emergentes SO desactivadas; ambos modos, miniaturas, selección y cierre conectados.");
