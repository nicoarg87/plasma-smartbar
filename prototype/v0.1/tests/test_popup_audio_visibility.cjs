// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const host=read("preview_soledad_input_mask.qml");
const fixture=read("tests/visual/tst_popup_audio_visibility.qml");
const policy=new Function(read("package/contents/ui/TaskAudioPolicy.js").replace(/^\.pragma library\s*$/m,"")+"\nreturn {stateForIdentities};")();
const expressions=Array.from(host.matchAll(/^        audioState: (.+)$/gm),m=>m[1]);
assert.equal(expressions.length,2);
const actual=expressions.map(expression=>new Function("probe","taskThumbnail","groupPicker","windowUuid","groupUuids","AudioPolicy","return "+expression));
const reference=[
    (probe,thumb,group,uuid)=>probe.audioForWindows([uuid]),
    (probe,thumb,group,uuid,uuids)=>probe.audioForWindows(uuids)
];
const counters={calls:0,rows:0,streams:0};
let streams=[];
const observerRows=Array.from({length:40},(_,i)=>({windowUuids:["uuid-"+i], appId:"org.app"+i, appPid:100+i}));
const observers={count:observerRows.length,itemAt(i){counters.rows++;return observerRows[i];}};
const provider={get streams(){counters.streams++;return streams;}};
const resolverSrc=host.slice(host.indexOf("    function audioForWindows(uuids)"),host.indexOf("    Repeater {\n        id: kdeWindowObservers"));
const resolver=new Function("smartbarContinuousMode","kdeWindowObservers","smartbarTaskAudio","AudioPolicy",resolverSrc+"\nreturn audioForWindows;")(true,observers,provider,policy);
const probe={audioForWindows(ids){counters.calls++;return resolver(ids);}};
const thumb={visible:false}, group={visible:false};
const empty=policy.stateForIdentities([],[]);
const reset=()=>{counters.calls=counters.rows=counters.streams=0;};
const setStreams=volume=>{streams=[
    {key:"a",appId:"org.app0",pid:100,playing:true,muted:false,writable:true,volume},
    {key:"b",appId:"org.app1",pid:101,playing:false,muted:true,writable:true,volume:20}
];};
reset();
for(let i=0;i<120;i++){
    setStreams(i%101);
    for(const f of reference)assert.deepEqual(f(probe,thumb,group,"",[]),empty);
}
assert.deepEqual(counters,{calls:240,rows:4800,streams:240});
reset();
for(let i=0;i<120;i++){
    setStreams(i%101);
    for(const f of actual)assert.deepEqual(f(probe,thumb,group,"",[],policy),empty);
}
assert.deepEqual(counters,{calls:0,rows:0,streams:0},"closed popups must not resolve, scan or read streams");
for(const expression of expressions)assert(fixture.includes("audioState: "+expression),"Qt fixture must use actual binding");
thumb.visible=group.visible=true;
for(const volume of [0,42,100]){
    setStreams(volume);
    actual.forEach((f,i)=>assert.deepEqual(f(probe,thumb,group,"uuid-0",["uuid-0","uuid-1"],policy),
        reference[i](probe,thumb,group,"uuid-0",["uuid-0","uuid-1"])));
}
thumb.visible=group.visible=false;
setStreams(63);
reset();
actual.forEach(f=>assert.deepEqual(f(probe,thumb,group,"uuid-0",["uuid-0","uuid-1"],policy),empty));
assert.deepEqual(counters,{calls:0,rows:0,streams:0});
thumb.visible=group.visible=true;
assert.equal(actual[0](probe,thumb,group,"uuid-0",[],policy).volume,63);
assert.equal(actual[1](probe,thumb,group,"",["uuid-0","uuid-1"],policy).volume,63);
console.log("POPUP_AUDIO_NODE hidden_before_calls=240 hidden_before_observer_visits=4800 hidden_after_calls=0 hidden_after_observer_visits=0 visible_state_exact=true");
