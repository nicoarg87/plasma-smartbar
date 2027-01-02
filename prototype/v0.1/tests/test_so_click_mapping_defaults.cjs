"use strict";
// MIT — regresión del contrato de gestos SO (issue #32).
// Prueba de fuentes y ejecución aislada de funciones JS reales; no inicia Qt.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const ui = "package/contents/ui/";
const bar = read(ui + "SmartBarContent.qml");
const editor = read(ui + "SoledadSettings.qml");
const behavior = read(ui + "SoledadBehaviorPage.qml");
const xml = read("package/contents/config/main.xml");
const main = read(ui + "main.qml");
const demo = read("preview_redimensionable.qml");
const sync = read(ui + "SoledadSettingsSync.js");
const host = read("preview_soledad_input_mask.qml");
const bridge = read(ui + "RuntimeAppearanceBridge.qml");
const importer = read("scripts/importar_apariencia_conjunta.cjs");
const source = read(ui + "RuntimeAppearance.js");
const api = new Function(source.replace(/^\.pragma library\s*/, "") +
    "\nreturn {savedKey,applyToBar,captureChanges,themeToPatch,visualKeys,editorNames};")();

for (const [name, text, key] of [
    ["QML", bar, "soLeftClickOpensLauncher"],
    ["editor", editor, "soLeftClickOpensLauncher"],
    ["visor", demo, "demoSoLeftClickOpensLauncher"]
]) {
    const matches = [...text.matchAll(new RegExp("property bool " + key + ": (true|false)", "g"))];
    assert.equal(matches.length, 1, name + ": declaración única");
    assert.equal(matches[0][1], "true", name + ": izquierda abre launcher por defecto");
}
const entry = xml.match(/<entry name="soLeftClickOpensLauncher" type="Bool">([\s\S]*?)<\/entry>/);
assert(entry, "KConfig: conservar nombre y tipo de clave");
assert(entry[1].includes("<default>true</default>"), "KConfig: mismo predeterminado");
assert(entry[1].includes("Clic izquierdo SO abre launcher; derecho abre cajón de aplicaciones"));
assert(behavior.includes("Izquierdo: Launcher de aplicaciones · Derecho: Cajón de aplicaciones (predeterminado)"));
assert(!behavior.includes("Launcher de aplicaciones (inicial)"));
assert(behavior.includes("currentIndex: settings.soLeftClickOpensLauncher ? 0 : 1"));
assert(behavior.includes("settings.soLeftClickOpensLauncher = i === 0"));
assert(sync.includes("settings.soLeftClickOpensLauncher = host.soLeftClickOpensLauncher"));
assert(main.includes("soLeftClickOpensLauncher: Plasmoid.configuration.soLeftClickOpensLauncher"));
assert(main.includes("Plasmoid.configuration.soLeftClickOpensLauncher = leftOpensLauncher"));
assert(demo.includes("soLeftClickOpensLauncher: previewWindow.demoSoLeftClickOpensLauncher"));
assert(demo.includes("previewWindow.demoSoLeftClickOpensLauncher = leftOpensLauncher"));
assert(demo.includes('Object.prototype.hasOwnProperty.call(values, key)'));
assert(demo.includes('Object.prototype.hasOwnProperty.call(values, field)'));
assert(host.includes("onRequestRuntimeAppearancePatch: function(json)"));
assert(bridge.includes("RuntimeAppearance.applyToBar(target,parsed)"));
assert(importer.includes('if (fs.existsSync(destination))'));
assert(importer.includes('flag:"wx"'));

// Ejecutar las funciones QML/JS de restauración y despacho en un entorno simulado.
function cut(text, start, end) {
    const a = text.indexOf(start), b = text.indexOf(end, a + start.length);
    assert(a >= 0 && b > a, "Función fuente no encontrada: " + start);
    return text.slice(a,b);
}
const restore = cut(demo, "function restoreAppearancePreset()", "function captureDayFromSavedAppearance()");
for (const value of [undefined, false, true]) {
    const previewWindow = {demoSoLeftClickOpensLauncher: true};
    const raw = JSON.stringify(value === undefined ? {} : {demoSoLeftClickOpensLauncher:value});
    const run = new Function("previewWindow","localPreviewSettings","appearanceKeys",
        "console","let appearanceRestored=false;\n" + restore +
        "\nrestoreAppearancePreset(); return appearanceRestored;");
    assert.equal(run(previewWindow,{value:()=>raw},["demoSoLeftClickOpensLauncher"],{log(){},warn(){}}),true);
    assert.equal(previewWindow.demoSoLeftClickOpensLauncher, value === undefined ? true : value);
}
for (const value of [undefined,false,true]) {
    const target = {soLeftClickOpensLauncher:true};
    const saved = value === undefined ? {} : {demoSoLeftClickOpensLauncher:value};
    assert.equal(api.applyToBar(target,saved),value === undefined ? 0 : 1);
    assert.equal(target.soLeftClickOpensLauncher,value === undefined ? true : value);
}
for (const value of [false,true]) {
    const state = {baselineLoaded:true,lastAppliedSettings:{soLeftClickOpensLauncher:!value},
        soLeftClickOpensLauncher:value,preferenceCopy:(k,v)=>v};
    assert.deepEqual(api.captureChanges(state),{demoSoLeftClickOpensLauncher:value});
    state.lastAppliedSettings.soLeftClickOpensLauncher=value;
    assert.deepEqual(api.captureChanges(state),{});
}
// Un tema visual no puede invertir el gesto guardado.
const snapshot={version:1};
for (const key of api.visualKeys) snapshot[api.editorNames[key] || key]=true;
snapshot.soLeftClickOpensLauncher=false;
const themePatch=api.themeToPatch(snapshot);
assert(themePatch);
assert(!Object.prototype.hasOwnProperty.call(themePatch,"demoSoLeftClickOpensLauncher"));

assert.doesNotMatch(bar,/function (?:toggleSO|dismissSoClock)\s*\(/);
const dispatch=cut(bar,"function toggleOpenWindowsFromSO()","function openMalvinaSettings()");
const execute=new Function("mapping","left","opened","pressed","expanded","tray","count",
    "let soLeftClickOpensLauncher=mapping, launcherRequestedOpen=opened, soExpanded=expanded, "+
    "trayExpanded=tray, soWindowCount=count, demoWindowControlsEnabled=false, usingRealTasks=true, "+
    "installedLauncherSource='so', installedAppsPopup={visible:opened}, lastExpandedMode='', calls=[]; "+
    "const console={log(){}}; function closeInstalledLauncher(){calls.push('close'); launcherRequestedOpen=false; installedAppsPopup.visible=false;} "+
    "function openInstalledLauncher(){calls.push('open'); launcherRequestedOpen=true;} "+
    "function ensureExpansionFits(){calls.push('fit');}\n"+dispatch+
    "\ntriggerSOButton(left,pressed); return {calls,soExpanded,trayExpanded,launcherRequestedOpen};");
for(const mapping of [true,false]) {
    const launch=execute(mapping,mapping,false,false,true,true,3);
    assert.deepEqual(launch,{calls:["open"],soExpanded:true,trayExpanded:true,launcherRequestedOpen:true});
    const drawer=execute(mapping,!mapping,false,false,false,true,3);
    assert.deepEqual(drawer,{calls:["fit"],soExpanded:true,trayExpanded:true,launcherRequestedOpen:false});
    const collapse=execute(mapping,!mapping,false,false,true,true,3);
    assert.deepEqual(collapse,{calls:[],soExpanded:false,trayExpanded:true,launcherRequestedOpen:false});
    for (const left of [true,false]) {
        const close=execute(mapping,left,true,true,true,true,3);
        assert.deepEqual(close,{calls:["close"],soExpanded:true,trayExpanded:true,launcherRequestedOpen:false});
    }
    const empty=execute(mapping,!mapping,false,false,false,true,0);
    assert.deepEqual(empty,{calls:[],soExpanded:false,trayExpanded:true,launcherRequestedOpen:false});
}
// El reloj sólo recorre hora -> fecha -> oculto; otra acción no reinicia el ciclo.
const showClock=cut(bar,"function showSoClock()","    Timer {");
const clockTimer=bar.match(/id: soClockReturnTimer\s*interval: 1000[^\n]*\s*repeat: false\s*onTriggered: \{([\s\S]*?)\n        \}\n    \}/);
assert(clockTimer,"Conservar ciclo del reloj real");
const clockState={soClockTime:"",soClockDate:"",soClockPhase:"off",soClockVisible:false};
const clockCalls=[];
const revealClock=new Function("state","Qt","soClockReturnTimer","with(state){"+showClock+"\nshowSoClock();}");
const tickClock=new Function("root","restart",clockTimer[1]);
const QtClock={formatTime:()=> "12:34",formatDate:()=> "02/01/2027"};
const delay={restart:()=>clockCalls.push("restart")};
revealClock(clockState,QtClock,delay);
assert.deepEqual(clockState,{soClockTime:"12:34",soClockDate:"02/01/2027",soClockPhase:"time",soClockVisible:true});
revealClock(clockState,QtClock,delay);
assert.equal(clockCalls.length,1);
tickClock(clockState,delay.restart);
assert.equal(clockState.soClockPhase,"date");
assert.equal(clockState.soClockVisible,true);
revealClock(clockState,QtClock,delay);
assert.equal(clockCalls.length,2);
tickClock(clockState,delay.restart);
assert.equal(clockState.soClockVisible,false);
assert.equal(clockState.soClockPhase,"off");
assert.equal(clockCalls.length,2);
console.log("OK: predeterminado SO coherente, inversión persistida, temas y cajones independientes.");
