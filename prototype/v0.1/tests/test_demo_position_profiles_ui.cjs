"use strict";
// Regression de cableado para el ensayo Qt: no sustituye una prueba visual.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const qml = fs.readFileSync(path.join(base, "package/contents/ui/SmartBarContent.qml"), "utf8");
const preview = fs.readFileSync(path.join(base, "preview_redimensionable.qml"), "utf8");
const main = fs.readFileSync(path.join(base, "package/contents/ui/main.qml"), "utf8");
for (const marker of [
    'import "SoledadPositionProfiles.js" as SoledadPositionProfiles',
    'function applyDemoPositionProfile()',
    'function saveDemoPositionProfile()',
    'function deleteDemoPositionProfile()',
    'requestDemoPositionProfilesChange(updated)',
    'if (previewMaximized) applyDemoPositionProfile()',
    'demoWindowControlsEnabled && !usingRealTasks && previewMaximized'
]) assert(qml.includes(marker), "Falta integración: " + marker);
const grip = fs.readFileSync(path.join(base, "package/contents/ui/SoledadGripControl.qml"), "utf8");
const menu = fs.readFileSync(path.join(base, "package/contents/ui/SoledadGripMenu.qml"), "utf8");
assert(/SoledadGripControl\s*\{[\s\S]{0,180}host: root/.test(qml));
assert(/SoledadGripMenu\s*\{[\s\S]{0,180}host: grip.host/.test(grip));
const menuItem = menu.match(/QQC2\.MenuItem\s*\{\s*visible: host.demoProfileContextReady[\s\S]*?\n    \}/);
assert(menuItem, "Falta acción única de perfil ficticio");
assert.equal((menu.match(/visible: host\.demoProfileContextReady/g)||[]).length,1);
assert(/text: host\.demoProfileExists\s*\? "Olvidar posición de " \+ host\.lastDemoSelection\s*: "Fijar esta posición para " \+ host\.lastDemoSelection/.test(menuItem[0]));
assert(/if \(host\.demoProfileExists\)\s*host\.deleteDemoPositionProfile\(\)\s*else\s*host\.saveDemoPositionProfile\(\)/.test(menuItem[0]));
assert(qml.includes('demoOpenedApps.indexOf(lastDemoSelection) >= 0'));
assert(qml.includes('readonly property bool demoProfileExists: demoProfileContextReady &&'));
assert(qml.includes('if (!demoProfileContextReady) return'));
assert(qml.includes('if (!demoProfileExists) return'));
assert(qml.includes('if (!demoWindowControlsEnabled || usingRealTasks ||'));
for (const marker of [
    'soledadDemoPositionProfilesV1',
    'demoPositionProfilesJson: previewWindow.demoPositionProfilesJson',
    'onRequestDemoPositionProfilesChange: function(json)',
    'localPreviewSettings.sync()'
]) assert(preview.includes(marker), "Falta visor: " + marker);
assert(!main.includes('onRequestDemoPositionProfilesChange'),
    "No se permite persistir posiciones ficticias en el applet Plasma");
// El código general puede invocar soledadSettings.requestActivate() para
// enfocar el diálogo de configuración. Verificar solo el código de perfiles,
// sin confundirlo con APIs de TaskManager/KWin.
const begin = qml.indexOf('    // Ensayo local aislado:');
const end = qml.indexOf('    readonly property var demoApps:', begin);
assert(begin >= 0 && end > begin, "No se encontró el bloque aislado de perfiles");
const profilesBlock = qml.slice(begin, end);
assert(!/\b(?:requestActivate|requestClose|requestToggleMinimized)\s*\(/.test(profilesBlock),
    "Los perfiles ficticios no pueden controlar ventanas KDE");
assert(qml.includes('onLastDemoSelectionChanged:'),
    "La selección debe resolver posiciones sin acoplar closeDemoWindow");
const closeStart = qml.indexOf('    function closeDemoWindow(appName)');
const closeEnd = qml.indexOf('    // Cierre individual', closeStart);
assert(closeStart >= 0 && closeEnd > closeStart);
assert(!qml.slice(closeStart, closeEnd).includes('applyDemoPositionProfile('),
    "Cerrar una ficha debe mantener la lógica ficticia independiente de perfiles");
assert(preview.includes('localPreviewSettings.setValue("soledadDemoPositionProfilesV1", json)'));
assert(!main.includes("soledadDemoPositionProfilesV1"));
const policy = fs.readFileSync(path.join(base, "package/contents/ui/SoledadPositionProfiles.js"), "utf8").replace(/^\.pragma library\s*/, "");
const api = new Function(policy + "\nreturn {saveProfile,removeProfile,resolveOffset};")();
const original = '{"Dolphin":25}';
const saved = api.saveProfile(original,"Brave",127,200);
assert.equal(JSON.parse(saved).Brave,127);
assert.equal(JSON.parse(saved).Dolphin,25);
assert.equal(api.resolveOffset(saved,"Brave",true,true,0,200),127);
assert.equal(api.resolveOffset(saved,"Brave",false,true,0,200),0);
assert.equal(api.resolveOffset(saved,"Brave",true,false,0,200),0);
assert.equal(api.resolveOffset(saved,"Brave",true,true,0,100),100);
assert.equal(api.removeProfile(saved,"Brave"),original);
assert.equal(api.saveProfile(original,"__proto__",30,200),null);
console.log("OK: memoria por aplicación conectada al visor y agarre, sin alterar panel KDE.");
