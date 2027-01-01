// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const cpp=read("native_probes/global_island_shortcuts.h");
const main=read("native_probes/soledad_input_mask_main.cpp");
const host=read("package/contents/ui/SmartBarContent.qml");
const so=read("preview_soledad_input_mask.qml"),malvina=read("preview_malvina_input_mask.qml");
const focus=read("package/contents/ui/GlobalShortcutFocus.qml");
const launcher=read("package/contents/ui/LayerShellLauncherWindow.qml");
const settings=read("package/contents/ui/SoledadBehaviorPage.qml");
for(const marker of ["KGlobalAccel::setGlobalShortcut(m_action, defaults)","Qt::MetaModifier","Qt::META | Qt::SHIFT | Qt::Key_F23","Qt::META | Qt::SHIFT | Qt::Key_TouchpadOff","Qt::META | Qt::Key_Space","setAutoRepeat(false)","openSoledad","openMalvina","org.plasmasmartbar.Islands","WatchForRegistration","componentDisplayName"]) assert(cpp.includes(marker),marker);
assert(cpp.includes("KGlobalAccel::globalShortcutsByKey(key)") && cpp.includes("SmartBar atajo global recibido:") && cpp.includes("registrationState") && cpp.includes("registrationDetail"));
assert(settings.includes("registrationState") && settings.includes("Atajo ocupado:"));
assert(!/stealShortcutSystemwide|removeAllShortcuts|kglobalshortcutsrc|\/dev\/input|NoAutoloading|startService\(/.test(cpp.replace(/\/\/[^\n]*/g,"")),"No global grabbing/stealing/config writes");
assert(main.indexOf("GlobalIslandShortcuts globalShortcuts(")<main.indexOf("engine.load("));
assert(main.includes("QTimer::singleShot(0, &globalShortcuts, &GlobalIslandShortcuts::start)"));
for(const p of [so,malvina]) {
    assert(p.includes("localShortcutHandling: !smartbarContinuousMode"));
    assert(p.includes("target: smartbarGlobalShortcuts"));
}
assert(so.includes("probe.snapshotRealWindows().some("));
assert(so.includes('bar.openInstalledLauncher("so")'));
assert(so.includes("smartbarGlobalShortcuts.publishSoledadLauncher(true)"));
assert(so.includes("smartbarGlobalShortcuts.publishSoledadLauncher(false)"));
assert(malvina.includes("probe.snapshotFullscreen()"));
assert(malvina.includes("bar.toggleMalvinaFromGlobalShortcut()"));
assert(malvina.includes("onSoledadLauncherVisible(open)"));
// KWin maps both nonzero keyboard roles to acceptsFocus=true. The mapped
// Malvina must start at None, then reacquire focus only on actual opening.
assert(/smartbarContinuousMode && !bar\.malvinaShortcutSearchOpen\s*\? LayerShell\.Window\.KeyboardInteractivityNone\s*:\s*LayerShell\.Window\.KeyboardInteractivityOnDemand/.test(malvina));

assert(settings.includes("globalShortcutBackend.openSettings()"));
for(const p of [malvina,launcher]) assert(p.includes("shortcutFocus.pending ? LayerShell.Window.KeyboardInteractivityExclusive :"));
function fn(src,name){
    let i=src.indexOf("function "+name+"(");assert(i>=0,name);
    const start=src.indexOf("{",i);let n=0;
    for(i=start;i<src.length;i++){if(src[i]==="{")n++;else if(src[i]==="}"&&!--n)return src.slice(start+1,i);}
    throw Error(name+" unclosed");
}
const toggle=new Function("h","malvinaHotspot","malvinaHideTimer","with(h){"+fn(host,"toggleMalvinaFromGlobalShortcut")+"}");
const state={autoRevealBlocked:false,launcherIslandVisible:true,autoHideMalvina:true,malvinaDismissedAfterSearch:true,malvinaDismissRearmed:true};
let opened=0,closed=0,stopped=0,restarted=0;
const searchTarget={expanded:false,focusSearch(){this.expanded=true;opened++},closeSearch(){this.expanded=false;closed++}};
const hotspot={searchTarget,hoverTarget:{hovered:false}},timer={stop(){stopped++},restart(){restarted++}};
assert.equal(toggle(state,hotspot,timer),true);
assert.equal(opened,1);assert.equal(stopped,0);assert.equal(state.malvinaDismissedAfterSearch,false);
assert.equal(toggle(state,hotspot,timer),false);assert.equal(closed,1);assert.equal(restarted,0);
// All closing routes now share the production popup-active transition;
// test_malvina_autohide_after_popup executes that handler and both timers.
assert(host.includes("onMalvinaPopupActiveChanged:"));
assert.equal(state.autoHideMalvina,true);
state.autoRevealBlocked=true;assert.equal(toggle(state,hotspot,timer),false);
state.autoRevealBlocked=false;state.launcherIslandVisible=false;assert.equal(toggle(state,hotspot,timer),false);
assert.equal(opened,1);
let s={pending:false,targetWindow:{visible:true,active:false,requestActivate(){s.requests++}},requests:0,acquires:0,stop:0,restart:0};
s.acquired=()=>s.acquires++;
const deadline={stop(){s.stop++},restart(){s.restart++}};
const cancel=new Function("s","deadline","with(s){"+fn(focus,"cancel")+"}");
s.cancel=()=>cancel(s,deadline);
const req=new Function("s","deadline","with(s){"+fn(focus,"request")+"}");
req(s,deadline);assert.equal(s.pending,true);assert.equal(s.requests,1);assert.equal(s.restart,1);
s.cancel();assert.equal(s.pending,false);
s.targetWindow.active=true;req(s,deadline);assert.equal(s.acquires,1);assert.equal(s.pending,false);
s.targetWindow.visible=false;req(s,deadline);assert.equal(s.acquires,1);
assert(focus.includes("if (root.pending && root.targetWindow.active)"));
assert(focus.includes("if (!root.targetWindow.visible) root.cancel()"));
assert(focus.includes("interval: 1200")&&focus.includes("root.cancel()"));
console.log("GLOBAL_ISLAND_SHORTCUTS: production policy, collision-safe KDE registration, local/global separation and bounded focus policy verified (Node, no native keys)");
