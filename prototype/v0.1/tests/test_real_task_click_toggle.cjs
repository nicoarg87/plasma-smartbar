"use strict";
// Contrato estático: alternar activar/minimizar sin afectar grupos ni KDE instalado.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(base, file), "utf8");
const ui = read("package/contents/ui/SmartBarContent.qml");
const chip = read("package/contents/ui/SoledadRealTaskChip.qml");
const host = read("preview_soledad_input_mask.qml");
assert(ui.includes("signal requestRealTaskActivation(int taskRow, bool taskActive, string windowUuid)"));
assert(ui.includes('requestRealTaskActivation(taskRow, taskActive === true, String(windowUuid || ""))'));
assert.equal((ui.match(/delegate: SoledadRealTaskChip\s*\{\s*host: root/g)||[]).length, 2);
assert.equal((chip.match(/host\.activateRealTask\(index, appId, appName, model\.IsActive === true && model\.IsMinimized !== true, previewUuid\)/g)||[]).length, 1);
assert.equal((chip.match(/if \(isGrouped && taskWindowIds\.length > 1\) return/g)||[]).length, 1);
assert(chip.indexOf("if (isGrouped && taskWindowIds.length > 1) return") < chip.indexOf("host.activateRealTask("));
assert(chip.includes('readonly property string appId: String(model.AppId || "")'));
assert(ui.includes("if (realTaskActivationDispatched && autoCollapseSO)"));
for (const marker of [
    "onRequestRealTaskActivation: function(taskRow, taskActive, windowUuid)",
    "row.windowUuids.length === 1",
    "String(row.windowUuids[0]) === windowUuid",
    "property string lastSoActivatedUuid:",
    "probe.lastSoActivatedUuid === windowUuid",
    "probe.lastSoActivatedUuid = singleFound ? windowUuid :",
    "probe.lastSoActivatedUuid = \"\"",
    "isMinimized = row.taskMinimized",
    "kdeWindows.requestToggleMinimized(kdeWindows.index(i, 0))",
    "groupedKdeWindows.requestActivate(target)",
    "bar.realTaskActivationDispatched = true",
    "if (!smartbarContinuousMode || bar.realTrackedFullscreen"
]) assert(host.includes(marker), "Falta protección de alternancia: " + marker);
assert(host.indexOf("if (canMinimize)") < host.indexOf("kdeWindows.requestToggleMinimized(kdeWindows.index(i, 0))"));
assert(host.includes("TaskManager.TasksModel.GroupApplications"));
assert(host.includes("String(windowUuids[0]) !== probe.lastSoActivatedUuid"),
       "Cambiar de ventana activa debe invalidar la última activación SO");
console.log("OK: clic SO activa tareas inactivas y minimiza solo ventana única activa; requiere prueba en CachyOS.");
