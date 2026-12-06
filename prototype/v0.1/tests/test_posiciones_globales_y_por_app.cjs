"use strict";
// Test sin KDE: modelo de posición general + excepciones sin romper perfiles.
// La UI LayerShell/Wayland debe verificarse aparte en CachyOS.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(base,p), "utf8");
const js = read("package/contents/ui/SoledadPositionProfiles.js")
    .replace(/^\.pragma library\s*/, "");
const profiles = new Function(js + "\nreturn {defaultFromBrave,baselineFromSettings,"+
    "withGeneralBaseline,resolveForApp,saveProfile,removeProfile,resetToGeneral};")();
const source = JSON.stringify({"brave-browser": 270, "steam": 390});
assert.equal(profiles.defaultFromBrave(source), 270,
             "La ubicación existente de Brave debe ser la referencia general");
assert.equal(profiles.baselineFromSettings("", source), 270);
assert.equal(profiles.baselineFromSettings("200", source), 200);
assert.equal(profiles.baselineFromSettings("-2", source), 270);
assert.equal(profiles.baselineFromSettings("invalido", source), 270);
assert.equal(profiles.resolveForApp(source, "org.kde.dolphin", true,270,900),270);
assert.equal(profiles.resolveForApp(source, "steam", true,270,900),390);
assert.equal(profiles.resolveForApp(source, "steam", false,270,900),270);
const withDefault = profiles.withGeneralBaseline(
    [{appId:"steam",maximized:true},{appId:"org.kde.dolphin",maximized:true}],
    source,270);
assert.equal(withDefault.steam,390);
assert.equal(withDefault["org.kde.dolphin"],270);
assert.equal(profiles.defaultFromBrave(source),270,
             "La referencia de Brave no debe alterarse");
const saved = profiles.saveProfile(source,"org.kde.dolphin",540,900);
assert.equal(JSON.parse(saved)["org.kde.dolphin"],540);
assert.equal(JSON.parse(saved).steam,390);
assert.equal(JSON.parse(saved)["brave-browser"],270);
const removed = JSON.parse(profiles.removeProfile(saved,"org.kde.dolphin"));
assert(!Object.hasOwn(removed,"org.kde.dolphin"));
assert.equal(removed.steam,390);

const bar=read("package/contents/ui/SmartBarContent.qml");
const editor=read("package/contents/ui/SoledadPositionEditor.qml");
const menu=read("package/contents/ui/SoledadGripMenu.qml");
const grip=read("package/contents/ui/SoledadGripControl.qml");
const preview=read("preview_soledad_input_mask.qml");
for (const snippet of [
    "signal requestGeneralSoledadOffsetChange(real offset)",
    "function storeRealPositionFor(appId, offset)",
    "function forgetRealPositionFor(appId)",
    "function saveGeneralSoledadPosition()",
    "property bool soLeftClickOpensLauncher: true"
]) assert(bar.includes(snippet),"Falta en SmartBarContent: "+snippet);
assert(menu.includes('text: "Fijar posición para todas las apps"'));
assert(menu.includes("onTriggered: host.saveGeneralSoledadPosition()"));
assert(menu.includes("Personalizar posición por aplicación…"));
assert(grip.includes("SoledadPositionEditor {"));
assert(!bar.includes("id: gripMalvinaVisibility"),
       "No volver a añadir el control duplicado de Malvina");
assert(editor.includes("model: editor.realTasksModel"));
assert(editor.includes("import QtQuick.Layouts"));
assert(!editor.split("\n").some(line =>
    ["QQC2.RowLayout", "QQC2.ColumnLayout", "QQC2.GridLayout",
     "QQC2.StackLayout"].some(type => line.includes(type))),
    "Los Layouts pertenecen a QtQuick.Layouts, no QtQuick.Controls");
assert.equal(editor.split("\n").filter(line => line.trim() === "RowLayout {").length, 2,
             "Los dos paneles horizontales deben usar RowLayout de QtQuick.Layouts");
assert(editor.includes("editor.savedIds"));
assert(editor.includes("positionSlider.value"));
assert(editor.includes("previewRequested(previousOffset)"),
       "Cancelar una vista previa debe restaurar la posición");
assert(preview.includes('profileSettings.value("generalSoledadOffsetV1", "")'));
assert(preview.includes('profileSettings.setValue("generalSoledadOffsetV1", probe.generalOffset)'));
assert(preview.includes("probe.allPositionProfiles(currentRows)"));
assert(preview.includes("bar.setIslandOffset(0)"),
       "Al iniciar sin ventanas maximizadas confirmadas, Soledad debe estar a derecha");
assert(preview.includes('if (currentTop.kind === "none")'),
       "KWin sin maximizadas requiere una rama de retorno explícita");
assert(preview.includes("if (bar.autoReturnRight && !bar.draggingIslandGrip)"),
       "El retorno no debe imponerse con opción apagada ni durante arrastre");
assert(preview.includes("bar.setIslandOffset(0)\n                            bar.alignRightSelected = true"),
       "Sin maximizadas, el retorno no puede aplicar la posición general guardada");
assert(preview.includes("realAnyVisibleMaximized: probe.anyVisibleMaximized"),
       "Compartir estado global de maximizadas con Soledad");
assert(bar.includes("if (!realAnyVisibleMaximized) {"),
       "No usar el perfil de la última app minimizada como posición general");
const activeJs = read("package/contents/ui/RealActiveWindow.js")
    .split("\n").slice(1).join("\n");
const topmost = new Function(activeJs + "\nreturn topmostMaximizedProfile;")();
const profileRows = [
    {appId:"org.kde.dolphin",maximized:true,minimized:false,fullscreen:false,
     stackingOrder:2}
];
const maximized = topmost(profileRows,
    profiles.withGeneralBaseline(profileRows,source,270));
assert.equal(maximized.kind,"profile");
assert.equal(maximized.offset,270);
const minimized = [{...profileRows[0],maximized:true,minimized:true}];
assert.equal(topmost(minimized,
    profiles.withGeneralBaseline(minimized,source,270)).kind,"none",
    "Dolphin minimizada no cuenta como maximizada visible");
const restored = [{...profileRows[0],maximized:false,minimized:false}];
assert.equal(topmost(restored,
    profiles.withGeneralBaseline(restored,source,270)).kind,"none",
    "Dolphin restaurada no cuenta como maximizada");
const behind = [...minimized, {
    appId:"steam",maximized:true,minimized:false,fullscreen:false,
    stackingOrder:4
}];
const secondTop = topmost(behind,
    profiles.withGeneralBaseline(behind,source,270));
assert.equal(secondTop.kind,"profile");
assert.equal(secondTop.offset,390,
             "Si Steam sigue maximizada, no se debe regresar a la derecha");
// Reproducir Brave → fijar general → Dolphin con posición antigua.
const old = JSON.stringify({"brave-browser":270,"org.kde.dolphin":40,"steam":390});
const global = profiles.resetToGeneral(270,900);
assert.equal(global.offset,270);
assert.equal(global.profilesJson,"{}");
for (const id of ["brave-browser","org.kde.dolphin","steam","nueva-app"])
    assert.equal(profiles.resolveForApp(global.profilesJson,id,true,global.offset,900),270);
const newException = profiles.saveProfile(global.profilesJson,"steam",390,900);
assert.equal(profiles.resolveForApp(newException,"steam",true,270,900),390);
assert.equal(profiles.resolveForApp(newException,"org.kde.dolphin",true,270,900),270);
assert.equal(JSON.parse(old)["org.kde.dolphin"],40);
assert.equal(profiles.resetToGeneral(1000,900).offset,900);
assert.equal(profiles.resetToGeneral(NaN,900),null);
assert(preview.includes('profileSettings.setValue("soledadProfilesBeforeGlobalResetV1", probe.positionProfilesJson)'));
assert(preview.includes("probe.positionTransitionRevision++"));
assert(preview.includes("probe.positionProfilesJson = next.profilesJson"));
assert(preview.includes('profileSettings.setValue("soledadRealPositionProfilesV1", next.profilesJson)'));
assert(preview.includes("bar.setIslandOffset(next.offset)"));
// Editar la referencia general no modifica excepciones; restablecer una sola.
const custom = JSON.stringify({"steam":650,"brave-browser":127});
assert.equal(profiles.resolveForApp(custom,"org.kde.dolphin",true,200,900),200);
assert.equal(profiles.resolveForApp(custom,"steam",true,200,900),650);
const restoredSteam = profiles.removeProfile(custom,"steam");
assert.equal(profiles.resolveForApp(restoredSteam,"steam",true,200,900),200);
assert.equal(JSON.parse(restoredSteam)["brave-browser"],127);
assert(editor.includes("text: \"Posición predeterminada\""));
assert(editor.includes("signal generalSaveRequested(real offset)"));
assert(editor.includes("editor.generalSaveRequested(defaultPosition.value)"));
assert(editor.includes("text: \"Restablecer predeterminada\""));
assert(editor.includes("editorScroll.availableWidth"));
assert(editor.includes("editable: true"));
assert(grip.includes("host.storeDefaultSoledadPosition(offset)"));
assert(bar.includes("requestDefaultSoledadOffsetChange(offset)"));
const defaultHandler = preview.split("onRequestDefaultSoledadOffsetChange:")[1].split("onRequestGeneralSoledadOffsetChange:")[0];
assert(defaultHandler.includes('profileSettings.setValue("generalSoledadOffsetV1", probe.generalOffset)'));
assert(!defaultHandler.includes("positionProfilesJson ="));
assert(!defaultHandler.includes("resetToGeneral"));
assert(menu.includes('"Restablecer " + host.realProfileTarget.appName'));
console.log("OK: anclaje general, edición independiente, excepciones y retorno");
