"use strict";
// Regresión estática del hover real: un único estado derivado, no una prueba Qt.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(base, name), "utf8");
const thumbnail = read("package/contents/ui/LayerShellTaskThumbnail.qml");
const host = read("preview_soledad_input_mask.qml");
const group = read("package/contents/ui/LayerShellTaskGroupPicker.qml");

for (const popup of [thumbnail, group]) {
    assert(popup.includes("readonly property bool cursorInside: visible && (panelHover.hovered || audioInteractionActive)"));
    assert.match(popup, /HoverHandler \{\s*id: panelHover\s*blocking: false/);
    assert.match(popup, /onCursorInsideChanged: \{\s*if \(cursorInside\) cursorEntered\(\)\s*else cursorExited\(\)/);
    assert.doesNotMatch(popup, /cursorInside\s*=\s*(true|false|hovered)/);
    assert(popup.includes("LayerShell.Window.exclusionZone: -1"));
    assert(popup.includes("signal selectWindow(string uuid)"));
}
for (const marker of [
    "MouseArea {",
    "anchors.fill: parent",
    "hoverEnabled: true",
    "acceptedButtons: Qt.LeftButton",
    "preview.selectWindow(preview.windowUuid)",
    "LayerShell.Window.KeyboardInteractivityNone"
]) assert(thumbnail.includes(marker), "Falta captura o selección: " + marker);
for (const marker of [
    "onCursorEntered: thumbnailDismiss.stop()",
    "onCursorExited: if (taskThumbnail.requested) thumbnailDismiss.restart()",
    "if (taskThumbnail.cursorInside) return",
    "if (uuid === taskThumbnail.windowUuid && !taskThumbnail.cursorInside)",
    "thumbnailDismiss.restart()",
    "onRealTrackedFullscreenChanged:",
    "onSelectWindow: function(uuid)",
    "uuid !== taskThumbnail.windowUuid",
    "kdeWindows.requestActivate(kdeWindows.index(found, 0))",
    "if (found < 0)",
    "if (bar.autoCollapseSO) {",
    "onCursorEntered: groupDismiss.stop()",
    "if (groupPicker.cursorInside) return",
    "onRequestHideRealTaskGroup: if (!groupPicker.cursorInside)",
    "if (taskThumbnail.audioInteractionActive || groupPicker.audioInteractionActive) return"
]) assert(host.includes(marker), "Falta política de cierre: " + marker);
const timer=host.slice(host.indexOf("id: thumbnailDismiss"),host.indexOf("id: groupDismiss"));
assert(timer.indexOf("if (taskThumbnail.cursorInside) return") < timer.indexOf("taskThumbnail.requested = false"));
assert(group.includes("chooser.selectWindow(option.uuid)"));
console.log("OK: hover derivado, protección de audio y selección de UUID individual/agrupada; sin ejecución Qt.");
