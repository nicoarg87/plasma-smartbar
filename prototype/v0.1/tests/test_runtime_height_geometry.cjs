// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const ui="package/contents/ui/";
const js=read(ui+"RuntimeAppearance.js").replace(/^\.pragma library\s*/,"");
const api={};vm.runInNewContext(js,api);
const baseline={panelHeight:48,soledadHeight:44,malvinaHeight:44,soledadRadius:22,soledadShape:"rounded",soledadMinWidth:180};
const editor={...baseline,panelHeight:64,soledadHeight:38,malvinaHeight:60,soledadRadius:12,soledadShape:"leftRoundRightSquare",baselineLoaded:true,lastAppliedSettings:baseline,editableSettingsKeys:Object.keys(baseline),preferenceCopy:(k,v)=>v};
const diff=api.captureChanges(editor);
assert.deepEqual(JSON.parse(JSON.stringify(diff)),{demoPanelHeight:64,demoSoledadHeight:38,demoMalvinaHeight:60,demoSoledadShape:"leftRoundRightSquare",demoSoledadRadius:12});
assert.equal(api.unmappedChanges(editor).length,0);
const bridge=read(ui+"RuntimeAppearanceBridge.qml"),start=bridge.indexOf("    function refresh() {"),end=bridge.indexOf("    Timer {",start);
assert.ok(start>=0&&end>start);
let profile=JSON.stringify({demoSoledadMinWidth:180,demoAutoCollapseTray:false,demoSoledadOpacity:0.6});
const backend={readAppearanceJson:()=>profile,saveAppearancePatch(raw){profile=JSON.stringify({...JSON.parse(profile),...JSON.parse(raw)});return true;}};
const makeBridge=()=>{const ctx=vm.createContext({console:{log(){},warn(){}},RuntimeAppearance:api,target:{...baseline},backend,appearanceActive:true,previousJson:"",warnedMissingProfile:false});vm.runInContext(bridge.slice(start,end),ctx);return ctx;};
const a=makeBridge();assert.equal(a.commitPatch(JSON.stringify(diff)),true);
const b=makeBridge();b.refresh();
for(const ctx of [a,b]){assert.equal(ctx.target.soledadHeight,38);assert.equal(ctx.target.malvinaHeight,60);assert.equal(ctx.target.panelHeight,64);assert.equal(ctx.target.soledadRadius,12);assert.equal(ctx.target.soledadShape,"leftRoundRightSquare");assert.equal(ctx.target.soledadMinWidth,180);}
assert.equal(JSON.parse(profile).demoSoledadOpacity,0.6);assert.equal(JSON.parse(profile).demoAutoCollapseTray,false);
for(const invalid of [null,"42",-1,121,Infinity]){api.applyToBar(b.target,{demoSoledadHeight:invalid});assert.equal(b.target.soledadHeight,38);}
const themed=api.withoutThemeGeometry({demoPanelHeight:48,demoSoledadHeight:44,demoMalvinaHeight:44,demoSoledadRadius:22,demoSoledadColor:"#123456"});
api.applyToBar(b.target,themed);assert.equal(b.target.soledadHeight,38);assert.equal(b.target.soledadRadius,12);
const bar=read(ui+"SmartBarContent.qml"),mal=read(ui+"MalvinaRuntimeIsland.qml");
const exprSo=bar.match(/height: (Math\.max\(32, Math\.min\(root\.fixedHeight - 4, root\.soledadHeight\)\))/)[1];
const exprMa=mal.match(/height: (Math\.max\(32, Math\.min\(host\.fixedHeight - 4, host\.malvinaHeight\)\))/)[1];
for(const v of [32,38,42,44,60,116]){
    const root={fixedHeight:Math.max(48,v+4),soledadHeight:v,malvinaHeight:v};
    assert.equal(vm.runInNewContext(exprSo,{root}),v);
    assert.equal(vm.runInNewContext(exprMa,{host:root}),v);
}
const so=read("preview_soledad_input_mask.qml"),ma=read("preview_malvina_input_mask.qml");
assert.match(so,/height: Math\.ceil\(bar\.trayIslandHeight\)/);
assert.match(so,/x, 0, bar\.actualIslandWidth, bar\.trayIslandHeight/);
assert.match(ma,/height: fixedHeight/);
assert.match(ma,/height: Math\.max\(1, Math\.ceil\(bar\.actualMalvinaHeight\)/);
console.log("Altura explícita: 32/38/42/44/60/116 px, dos bridges simulados y persistencia releída, temas aislados, máscaras ligadas a geometría. No prueba Wayland.");
