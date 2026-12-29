// SPDX-License-Identifier: MIT
"use strict";
// Ejecuta funciones reales de QML/JS aisladas: no prueba el compositor.
const {readFileSync}=require("node:fs");
const {resolve}=require("node:path");
const vm=require("node:vm");
const assert=require("node:assert/strict");
const root=resolve(__dirname,"..");
const read=p=>readFileSync(resolve(root,p),"utf8");
const ui="package/contents/ui/";
const bar=read(ui+"SmartBarContent.qml");
const preview=read("preview_soledad_input_mask.qml");
const layer=read(ui+"LayerShellLauncherWindow.qml");
const active={};
vm.runInNewContext(read(ui+"RealActiveWindow.js").replace(/^\.pragma library\s*/,""),active);
for (const [rows,expected] of [
    [[],false],
    [[{fullscreen:true,minimized:true}],false],
    [[{fullscreen:false,minimized:false}],false],
    [[{fullscreen:true,minimized:false}],true],
    [[{fullscreen:false},{fullscreen:true}],true],
    [null,false]
]) assert.equal(active.hasVisibleFullscreen(rows),expected);
const fallback=preview.slice(preview.indexOf("} else if (trackedKnown) {"),preview.indexOf("const changed = previousId"));
assert.match(fallback,/trackedFullscreen = RealActiveWindow\.hasVisibleFullscreen\(stillThere\)/);
assert(fallback.indexOf("trackedFullscreen = RealActiveWindow.hasVisibleFullscreen(stillThere)")<fallback.indexOf("if (stillThere.length > 0)"));
// Ejecutar también la rama de retención de QML directamente.
const retention="if (trackedKnown) {"+fallback.split("} else if (trackedKnown) {")[1];
for (const [rows,count,expected] of [
    [[],0,false],
    [[{appId:"org.kde.spectacle",fullscreen:true,minimized:true}],1,false],
    [[{appId:"org.kde.spectacle",fullscreen:true,minimized:false}],1,true],
    [[{appId:"other",fullscreen:true,minimized:false}],1,false]
]) {
    const state={rows,kdeWindows:{count},trackedKnown:true,trackedFullscreen:true,
        trackedAppId:"org.kde.spectacle",trackedAppName:"Spectacle",trackedMaximized:false,
        RealActiveWindow:active};
    vm.runInNewContext(retention,state);
    assert.equal(state.trackedFullscreen,expected);
    if(count===0) assert.equal(state.trackedKnown,true,"retener perfil al quedarse sin filas");
}
function extract(name) {
    const start=bar.indexOf("    function "+name+"(");
    const end=bar.indexOf("\n    }",start);
    assert(start>=0&&end>start);
    return bar.slice(start,end+6);
}
const events=[];
const context={launcherRequestedOpen:false,installedLauncherSource:"",realTrackedFullscreen:false,
    installedAppsPopup:{visible:false,resetAndFocus(){events.push("reset")},open(){this.visible=true;events.push("open")},
    focusInput(){events.push("focus")},close(){this.visible=false;events.push("close")}},
    console:{log(){},warn(){}},};
vm.createContext(context);
vm.runInContext(extract("closeInstalledLauncher")+"\n"+extract("openInstalledLauncher"),context);
const ch=bar.match(/onRealTrackedFullscreenChanged:\s*\{([\s\S]*?)\n    \}/);
assert(ch);
const changed=()=>vm.runInContext(ch[1],context);
context.realTrackedFullscreen=true;
context.openInstalledLauncher("so");
assert.equal(context.launcherRequestedOpen,false);
assert.equal(context.installedAppsPopup.visible,false);
assert(!events.includes("open"));
context.realTrackedFullscreen=false;changed();
assert.equal(context.launcherRequestedOpen,false);
context.openInstalledLauncher("so");
assert.equal(context.launcherRequestedOpen,true);
assert.equal(context.installedAppsPopup.visible,true);
context.realTrackedFullscreen=true;changed();
assert.equal(context.launcherRequestedOpen,false);
assert.equal(context.installedAppsPopup.visible,false);
context.realTrackedFullscreen=false;changed();
assert.equal(context.launcherRequestedOpen,false);
context.openInstalledLauncher("so");
context.openInstalledLauncher("so");
assert.equal(context.launcherRequestedOpen,false);
context.openInstalledLauncher("malvina");
assert.equal(context.launcherRequestedOpen,false);
assert.match(layer,/!ownerBar\.realTrackedFullscreen/);
assert.match(layer,/LayerShell\.Window\.layer: LayerShell\.Window\.LayerTop/);
assert.doesNotMatch(layer,/LayerShell\.Window\.LayerOverlay/);
console.log("OK: ausencia/minimización fullscreen, solicitud no latente, alternancia, aislamiento y LayerTop preservado.");
