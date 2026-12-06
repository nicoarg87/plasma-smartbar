"use strict";
// Regresión para el puente experimental: no acredita funcionamiento Qt/KWin.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const base = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(base,"package/contents/ui/RealActiveWindow.js"),"utf8");
const bar = fs.readFileSync(path.join(base,"package/contents/ui/SmartBarContent.qml"),"utf8");
const preview = fs.readFileSync(path.join(base,"preview_redimensionable.qml"),"utf8");
const main = fs.readFileSync(path.join(base,"package/contents/ui/main.qml"),"utf8");
const menu = fs.readFileSync(path.join(base,"package/contents/ui/SoledadGripMenu.qml"),"utf8");
const chip = fs.readFileSync(path.join(base,"package/contents/ui/SoledadRealTaskChip.qml"),"utf8");
const profilesSource = fs.readFileSync(path.join(base,"package/contents/ui/SoledadPositionProfiles.js"),"utf8");
const nativeHost = fs.readFileSync(path.join(base,"preview_soledad_input_mask.qml"),"utf8");
assert(source.startsWith(".pragma library\n"));
const api = {};
vm.runInNewContext(source.replace(/^\.pragma library\s*/, ""),api);
const steam={appId:"com.valvesoftware.Steam",appName:"Steam",maximized:true,
             fullscreen:false,known:true};
const viewer={appId:"org.qt-project.qml6",appName:"qml6",maximized:false,
              fullscreen:false,known:true};
const snapshot = (value)=>JSON.parse(JSON.stringify(value));
assert.deepEqual(snapshot(api.rememberExternal(steam,viewer,viewer.appId)),steam);
assert.deepEqual(snapshot(api.rememberExternal(steam,null,viewer.appId)),steam);
assert.equal(api.rememberExternal(steam,{...steam,maximized:false},viewer.appId).maximized,false);
assert.equal(api.rememberExternal(steam,{...steam,appId:"com.brave.Browser"},viewer.appId).appId,"com.brave.Browser");
assert.equal(api.rememberExternal(null,viewer,viewer.appId).known,false);
// La ficha seleccionada gana al último foco externo: nunca guardar Brave
// por tocar Steam, aunque Brave haya sido la última ventana maximizada.
const wrongTarget = api.profileTarget("com.valvesoftware.Steam","Steam",{
    appId:"com.brave.Browser",appName:"Brave",known:true,
    maximized:true,fullscreen:false});
assert.equal(wrongTarget.appId,"com.valvesoftware.Steam");
assert.equal(wrongTarget.appName,"Steam");
assert.equal(wrongTarget.eligible,false);
assert.equal(wrongTarget.explicitlySelected,true);
const correctTarget = api.profileTarget("com.valvesoftware.Steam","Steam",steam);
assert.equal(correctTarget.eligible,true);
assert.equal(api.profileTarget("com.valvesoftware.Steam","Steam",{
    ...steam,maximized:false}).eligible,false);
assert.equal(api.profileTarget("com.valvesoftware.Steam","Steam",{
    ...steam,fullscreen:true}).eligible,false);
assert.equal(api.profileTarget("","Steam",steam).eligible,false);
assert.equal(api.profileTarget("","",steam).appId,"com.valvesoftware.Steam");
for(const expected of [
    'realTrackedAppId: previewWindow.useRealWindowTasks',
    'realTrackedMaximized: previewWindow.useRealWindowTasks',
    'realPositionProfilesJson: previewWindow.realPositionProfilesJson',
    'soledadRealPositionProfilesV1',
    'RealActiveWindow.rememberExternal(',
    'bar.applyRealPositionProfile()',
    'onRequestRealPositionProfilesChange: function(json)'
]) assert(preview.includes(expected),"Falta integración visor: "+expected);
for(const expected of [
    'function applyRealPositionProfile()',
    'function saveRealPositionProfile()',
    'function deleteRealPositionProfile()',
    'function saveDemoPositionProfile()',
    'function deleteDemoPositionProfile()',
    'demoWindowControlsEnabled && usingRealTasks &&',
    'SoledadPositionProfiles.validAppId(realProfileTarget.appId).length > 0',
    'function selectRealTaskApp(appId, appName)',
    'readonly property var realProfileTarget: RealActiveWindow.profileTarget(',
    'storeRealPositionFor(realProfileTarget.appId, islandOffset)',
    'forgetRealPositionFor(realProfileTarget.appId)'
]) assert(bar.includes(expected),"Falta integración SO: "+expected);
// Ambas filas reutilizan la misma ficha modular y conservan identidad.
assert.equal((bar.match(/delegate: SoledadRealTaskChip\s*\{/g)||[]).length,2);
assert(chip.includes('readonly property string appId: String(model.AppId || "")'));
assert(chip.includes("host.activateRealTask(index, appId, appName,"));
assert(bar.includes("function activateRealTask(taskRow, appId, appName, taskActive, windowUuid)"));
assert(bar.includes("selectRealTaskApp(appId, appName)"));
for(const expected of [
    'enabled: host.realProfileContextReady',
    'host.realProfileTarget.appName +',
    '"Restablecer " + host.realProfileTarget.appName',
    'host.saveRealPositionProfile()',
    'host.deleteRealPositionProfile()',
    'visible: !host.usingRealTasks'
]) assert(menu.includes(expected),"Falta integración menú: "+expected);
// Guardar explícitamente por ID válido y aplicar automáticamente son contratos distintos.
const profiles = {};
vm.runInNewContext(profilesSource.replace(/^\.pragma library\s*/, ""),profiles);
assert.equal(profiles.validAppId(wrongTarget.appId),steam.appId);
for(const invalid of ["","__proto__","constructor","prototype","bad\u0000id"])
    assert.equal(profiles.validAppId(invalid),"");
const saved = profiles.saveProfile('{"com.brave.Browser":127}',wrongTarget.appId,210,900);
assert.deepEqual(JSON.parse(saved),{"com.brave.Browser":127,"com.valvesoftware.Steam":210});
const restore = profiles.removeProfile(saved,steam.appId);
assert.deepEqual(JSON.parse(restore),{"com.brave.Browser":127});
const apply = bar.split("function applyRealPositionProfile() {")[1].split("function saveRealPositionProfile()")[0];
assert(apply.includes("if (realTrackedFullscreen) return"));
assert(apply.includes("if (!realAnyVisibleMaximized)"));
assert(apply.includes("if (autoReturnRight)"));
assert(apply.includes("if (!realTrackedKnown || !realTrackedMaximized) return"));
assert(apply.includes("moveGrip.dragTarget.active"));
assert(!/requestRealPositionProfilesChange|storeRealPositionFor/.test(apply));
assert(nativeHost.includes("RealActiveWindow.topmostMaximizedProfile("));
assert(nativeHost.includes('if (currentTop.kind === "hold")'));
assert(nativeHost.includes("if (bar.autoReturnRight && !bar.draggingIslandGrip)"));
assert(!bar.includes('onClicked: console.log("SO solo lectura: "'));
const from = bar.indexOf('    // Última aplicación EXTERNA,');
const to = bar.indexOf('    property var realTaskModel:',from);
assert(from>0 && to>from);
const isolated = bar.slice(from,to);
assert(!/requestActivate\s*\(|requestClose\s*\(|requestToggle\w+\s*\(/.test(isolated),
    "La memoria real no debe activar/cerrar/minimizar ventanas KDE");
assert(!main.includes("soledadRealPositionProfilesV1") &&
       !main.includes("realTrackedAppId"),
       "El panel KDE no debe adoptar aún la integración experimental");
console.log("OK: Steam elegida ≠ Brave con último foco, guardado explícito por ID y aplicación automática condicionada, KDE aislado.");
