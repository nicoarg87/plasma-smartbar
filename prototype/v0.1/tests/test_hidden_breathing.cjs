// SPDX-License-Identifier: MIT
// Execute the actual QML bindings and tick handler with synthetic visibility.
// Not a Qt renderer, GPU benchmark or wall-clock wakeup measurement.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui = "package/contents/ui/";
const source = read(ui+"SmartBarContent.qml");
const math = {};
vm.runInNewContext(read(ui+"SoledadBreathingMath.js").replace(/^\.pragma library\s*/,""),math);
function binding(name,type="bool") {
    const m=source.match(new RegExp("readonly property "+type+" "+name+":\\s*([\\s\\S]*?)(?=\\n    (?:readonly property|function|Timer))"));
    assert(m,name);
    return m[1].trim();
}
const names=["soledadSurfaceBreathingNeeded","soledadGradientBreathingActive","malvinaGradientBreathingActive","sharedBreathingActive","anyGradientBreathingActive"];
const exprs=Object.fromEntries(names.map(n=>[n,binding(n)]));
assert.match(exprs.soledadGradientBreathingActive,/root\.visible && soledadSurfaceBreathingNeeded && soledadGradientEnabled/);
// The only removed conjunct reconstructs the pre-change active binding.
const baseline=exprs.soledadGradientBreathingActive.replace("soledadSurfaceBreathingNeeded && ","");
assert.equal(baseline,"root.visible && soledadGradientEnabled &&\n        soledadGradientBreathingEnabled && soledadEffectiveBreathingIntensity > 0");
const evaluate=(legacy=false)=>new Function("state",`with(state){${names.map(n=>"const "+n+" = "+(legacy&&n==="soledadGradientBreathingActive"?baseline:exprs[n])+";").join("\n")} return {${names.join(",")}};}`);
const current=evaluate(), previous=evaluate(true);
const timer=source.slice(source.indexOf("id: synchronizedBreathingTimer"),source.indexOf("    property bool malvinaGradientEnabled:"));
const interval=Number(timer.match(/interval: (\d+)/)[1]);
assert.equal(interval,50);
assert.match(timer,/running: root.anyGradientBreathingActive/);
const handler=timer.slice(timer.indexOf("onTriggered: {")+14,timer.lastIndexOf("        }"));
const tick=new Function("root","interval","SoledadBreathingMath",handler);
const state=overrides=>({root:{visible:true},soledadSurfaceExposed:false,soledadSettings:{visible:false},installedAppsPopup:{visible:false},barColorPreviewActive:false,malvinaActuallyVisible:false,soledadGradientEnabled:true,soledadGradientBreathingEnabled:true,soledadEffectiveBreathingIntensity:.6,malvinaGradientEnabled:true,malvinaGradientBreathingEnabled:true,malvinaGradientBreathingIntensity:.6,soledadGradientSyncBreathing:false,malvinaGradientSyncBreathing:false,...overrides});
function run(input,legacy=false) {
    const result=(legacy?previous:current)(input);
    const root={...result,soledadGradientSyncBreathing:input.soledadGradientSyncBreathing,malvinaGradientSyncBreathing:input.malvinaGradientSyncBreathing,sharedBreathingPhase:.12,soledadIndependentBreathingPhase:.34,malvinaIndependentBreathingPhase:.56,soActivityPulseSpeed:.3,soledadGradientBreathingSpeed:.6,malvinaGradientBreathingSpeed:.7};
    let count=0;
    const phases={shared:0,soledad:0,malvina:0};
    for(let i=0;i<60000/interval;i++) {
        if(!root.anyGradientBreathingActive) break;
        const before=[root.sharedBreathingPhase,root.soledadIndependentBreathingPhase,root.malvinaIndependentBreathingPhase];
        tick(root,interval,math); count++;
        if(root.sharedBreathingPhase!==before[0]) phases.shared++;
        if(root.soledadIndependentBreathingPhase!==before[1]) phases.soledad++;
        if(root.malvinaIndependentBreathingPhase!==before[2]) phases.malvina++;
    }
    return {count,phases,root};
}
const idle=state({});
assert.equal(run(idle,true).count,1200);
assert.equal(run(idle).count,0);
assert.equal(run(idle,true).phases.soledad,1200);
assert.equal(run(idle).phases.soledad,0);
for(const syncSo of [false,true]) for(const syncMal of [false,true]){
    const revealed=state({malvinaActuallyVisible:true,soledadGradientSyncBreathing:syncSo,malvinaGradientSyncBreathing:syncMal});
    const before=run(revealed,true),after=run(revealed);
    assert.equal(after.count,before.count);
    assert.equal(after.phases.soledad,0);
    const phase=syncMal?"sharedBreathingPhase":"malvinaIndependentBreathingPhase";
    assert.equal(after.root[phase],before.root[phase],"visible Malvina phase unchanged");
    // Combined view and settings/launcher/colour preview retain existing behaviour.
    for(const override of [{soledadSurfaceExposed:true},{soledadSettings:{visible:true}},{installedAppsPopup:{visible:true}},{barColorPreviewActive:true}]) {
        const input={...revealed,...override};
        assert.deepEqual(run(input).phases,run(input,true).phases);
        assert.equal(run(input).root.soledadIndependentBreathingPhase,run(input,true).root.soledadIndependentBreathingPhase);
    }
}
assert.equal(run(state({root:{visible:false},soledadSurfaceExposed:true,malvinaActuallyVisible:true})).count,0);
assert.equal(run(state({soledadSurfaceExposed:true,soledadEffectiveBreathingIntensity:0})).count,0);
assert.match(source,/property bool soledadSurfaceExposed: true/);
assert.match(read("preview_malvina_input_mask.qml"),/soledadSurfaceExposed: false/);
assert.doesNotMatch(read("preview_soledad_input_mask.qml"),/soledadSurfaceExposed: false/);
console.log("HIDDEN_BREATHING scheduled_ticks_per_minute_before=1200 after=0; hidden_phase_updates_before=1200 after=0; visible_phase_equivalence=pass (synthetic JS)");
