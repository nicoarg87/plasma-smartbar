// SPDX-License-Identifier: MIT
"use strict";
// Verify production bindings and their real Qt fixture correspond exactly.
// The Qt test measures notifications and compares rendered pixels; not CPU.
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const read = name => fs.readFileSync(path.join(__dirname,"../package/contents/ui",name),"utf8");
const qml = fs.readFileSync(path.join(__dirname,"visual/tst_popup_breathing.qml"),"utf8");
const contracts = [
    ["LayerShellSniMenu.qml","breathingFactor: menu.visible && gradientEnabled ? menu.appearanceHost.gradientBreathingFactor : 1"],
    ["LayerShellTraySecondary.qml","breathingFactor: panel.visible && gradientEnabled ? panel.appearanceHost.gradientBreathingFactor : 1"],
    ["LayerShellTaskThumbnail.qml","breathingExposed: preview.visible"],
    ["LayerShellTaskGroupPicker.qml","breathingExposed: chooser.visible"]
];
for (const [file, binding] of contracts) {
    assert(read(file).includes(binding), file + ": guard in actual Window");
    assert(qml.includes(binding), file + ": Qt fixture must match production");
}
const preview = read("SoledadTaskPreviewSurface.qml");
assert(preview.includes("property bool breathingExposed: true")); // keep default for other callers
assert(preview.includes("breathingFactor: breathingExposed && gradientEnabled ? appearanceHost.gradientBreathingFactor : 1"));
assert.doesNotMatch(preview,/Timer\s*\{/);
console.log("POPUP_BREATHING_BINDINGS: four production window guards verified");
