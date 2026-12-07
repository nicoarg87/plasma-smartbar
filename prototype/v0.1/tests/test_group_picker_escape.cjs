"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const qml = fs.readFileSync(path.join(__dirname,"../package/contents/ui/LayerShellTaskGroupPicker.qml"),"utf8");
assert.match(qml,/^Window \{\s*id: chooser/m);
assert.doesNotMatch(qml,/^\s*Keys\.onEscapePressed:/m);
assert.match(qml,/Shortcut\s*\{\s*sequence: "Escape"\s*context: Qt\.WindowShortcut\s*enabled: chooser\.visible && !orientationMenu\.visible\s*onActivated: chooser\.closePicker\(\)\s*\}/);
assert.match(qml,/function closePicker\(\)\s*\{\s*requested = false\s*groupUuids = \[\]\s*\}/);
assert.match(qml,/visible: runtimeActive && requested && groupUuids\.length > 1/);
assert.match(qml,/LayerShell\.Window\.KeyboardInteractivityOnDemand/);
assert.match(qml,/id: orientationMenu/);
assert.doesNotMatch(qml,/Qt\.ApplicationShortcut|forceActiveFocus\(/);
console.log("Miniaturas agrupadas: Escape local, menú independiente, sin Keys en Window ni cambios de foco forzados.");
