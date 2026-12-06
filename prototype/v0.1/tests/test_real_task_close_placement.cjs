"use strict";
// Contrato estático: la preferencia taskCloseMode gobierna miniaturas reales.
// No modifica KDE ni ejecuta QML/Wayland.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(base, name), "utf8");
const bar = read("package/contents/ui/SmartBarContent.qml");
const host = read("preview_soledad_input_mask.qml");
const single = read("package/contents/ui/LayerShellTaskThumbnail.qml");
const group = read("package/contents/ui/LayerShellTaskGroupPicker.qml");
const editor = read("package/contents/ui/SoledadSettings.qml");
const styles = read("package/contents/ui/SoledadTaskStylesPage.qml");
const chip = read("package/contents/ui/SoledadRealTaskChip.qml");
const runtime = read("package/contents/ui/RuntimeAppearance.js");
const island = read("package/contents/ui/IslandButton.qml");

assert.match(editor,/SoledadTaskStylesPage\s*\{\s*settingsTarget: settings/);
assert(styles.includes('["both", "preview", "chip"]'));
assert.match(styles,/page.settingsTarget.taskCloseMode = \["both", "preview", "chip"\]\[i\]/);
assert(runtime.includes('"taskCloseMode"'), "La preferencia debe sincronizarse");
for (const component of [single, group]) {
    assert(component.includes('property string taskCloseMode: "both"'));
    assert(component.includes('taskCloseMode !== "chip"'));
    assert(component.includes("signal closeWindow(string uuid)"));
}
assert.equal((host.match(/taskCloseMode: bar\.taskCloseMode/g)||[]).length, 2);
assert(host.includes('bar.taskCloseMode === "chip"'));
assert(host.includes("onTaskCloseModeChanged:"));
for (const mode of ["right", "center"]) {
    assert.match(bar,new RegExp('model: root\\.positionMode === "'+mode+'" && root\\.soExpanded &&\\s*root\\.usingRealTasks \\? root\\.realTaskModel : null\\s*delegate: SoledadRealTaskChip \\{\\s*host: root'));
}
assert.match(chip,/taskTrailingControlWidth: \(taskCloseVisible \? 30 : 0\) \+ \(taskAudioVisible \? 30 : 0\)/);
assert.match(chip,/taskCloseVisible: host.realTaskActivationEnabled &&\s*host.taskCloseMode !== "preview" &&\s*taskWindowIds.length > 0/);
assert.match(chip,/onTaskCloseRequested: \{\s*host.requestRealTaskClose\(\s*Array.from\(taskWindowIds, function\(uuid\) \{\s*return String\(uuid\)/);
assert(island.includes("signal taskCloseRequested()"));
assert(island.includes("property bool taskCloseVisible: false"));
assert(island.includes('text: "×"'));
assert(island.includes("onClicked: control.taskCloseRequested()"));
assert(island.includes("z: 10"));
assert(island.includes("fontSizeMode: control.inheritIslandFill ? Text.FixedSize : Text.Fit"),
       "La fuente SO no debe reducirse al faltar espacio");
assert(!bar.includes("id: closeRealTaskChip"), "No dejar ToolButton duplicado");
assert(island.includes("+ taskTrailingControlWidth"),
       "El ancho extra debe sumarse al tamaño natural de ficha");
assert(island.includes("+ control.taskTrailingControlWidth"),
       "El texto respeta espacio de la X");
assert(island.includes("parent.width - control.taskTrailingControlWidth"),
       "El icono no crece al agregar X");
assert.equal((chip.match(/host\.taskCloseMode !== "preview" &&/g)||[]).length, 1);
assert.equal((chip.match(/host\.requestRealTaskClose\(/g)||[]).length, 1);
assert(bar.includes("signal requestRealTaskClose(var windowUuids)"));
assert(host.includes("onRequestRealTaskClose: function(uuids)"));
assert(host.includes("probe.closeRealWindowUuid(String(uuids[i]))"));
assert.equal((chip.match(/host\.taskCloseMode !== "chip" &&/g)||[]).length, 1);
assert(single.includes("preview.selectWindow(preview.windowUuid)"));
assert(group.includes("chooser.selectWindow(option.uuid)"));
assert(host.includes("kdeWindows.requestClose(kdeWindows.index(i, 0))"));
console.log("OK: modo de X compartido (both/preview/chip), sin alterar selección y cierre KDE por UUID; validar en CachyOS.");
