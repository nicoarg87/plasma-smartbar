"use strict";
// SPDX-License-Identifier: MIT
// Actual QML binding expressions, not a native scheduler or renderer benchmark.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..","package","contents","ui",p),"utf8");
const source=read("SoledadLauncherHost.qml");
const popupSource=read("SoLauncherPopup.qml");
const pairs=[["islandBreathingFactor","gradientBreathingFactor",1],["selectionPhase","sharedBreathingPhase",0]];
const evaluators=pairs.map(([binding,field,neutral])=>{
    const expr=source.match(new RegExp("^\\s*"+binding+": (.+)$","m"))[1].trim();
    assert.equal(expr,"popup.visible ? host."+field+" : "+neutral);
    return {current:new Function("host","popup","return "+expr),previous:new Function("host","return host."+field),neutral};
});
assert.match(source,/selectionExternalPulse: host.sharedBreathingActive/);
assert.match(popupSource,/breathingFactor: launcher.islandBreathingFactor/);
assert.match(popupSource,/externalPulsePhase: launcher.selectionPhase/);
// Keep global phase progressing, preserve latest value on every reveal.
let oldChanges=0,newChanges=0,visibleCases=0;
for(const {current,previous,neutral} of evaluators){
    let old=previous({gradientBreathingFactor:1,sharedBreathingPhase:0}),value=neutral;
    for(let tick=1;tick<=1200;tick++){
        const phase=(tick*.031)%1;
        const host={gradientBreathingFactor:1-.6*(.5+.5*Math.cos(phase*2*Math.PI)),sharedBreathingPhase:phase};
        const before=previous(host),after=current(host,{visible:false});
        if(before!==old)oldChanges++;
        if(after!==value)newChanges++;
        old=before;value=after;
        assert.equal(after,neutral);
        for(const opened of [false,true]){
            assert.equal(current(host,{visible:true,opened}),before);
            visibleCases++;
        }
        assert.equal(current(host,{visible:false,opened:false}),neutral);
    }
}
assert.equal(oldChanges,2400);
assert.equal(newChanges,0);
assert.equal(visibleCases,4800);
console.log("CLOSED_LAUNCHER_PHASE hidden_value_changes_before="+oldChanges+" after="+newChanges+" visible_binding_cases="+visibleCases+"; synthetic JS, no measured wakeups or CPU");
