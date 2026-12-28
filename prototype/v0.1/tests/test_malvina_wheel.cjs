// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ui = path.join(__dirname, "../package/contents/ui");
const source = fs.readFileSync(path.join(ui,"MalvinaWheel.js"),"utf8");
const W = new Function(source.replace(/^\.pragma library\s*$/m,"")+"\nreturn {step,nextProvider,verticalDelta,middleAction};")();
let cases=0;
function check(actual,expected){assert.deepEqual(actual,expected);cases++}
for(const [delta,expected,rest] of [[-120,1,0],[120,-1,0],[-360,3,0],[360,-3,0],[-30,0,30],[30,0,-30],[-180,1,60],[180,-1,-60],[0,0,0],[NaN,0,0]]) check(W.step(0,delta),{steps:expected,remainder:rest});
check(W.step(90,-30),{steps:1,remainder:0});
check(W.step(-90,30),{steps:-1,remainder:0});
check(W.step(30,30),{steps:0,remainder:0});
check(W.step(30,0),{steps:0,remainder:30});
check(W.step(Infinity,-120),{steps:1,remainder:0});
check(W.verticalDelta(-120,-15),{kind:"angle",units:-120});
check(W.verticalDelta(0,-15),{kind:"pixel",units:-120});
check(W.verticalDelta(0,7.5),{kind:"pixel",units:60});
check(W.verticalDelta(0,0),undefined);
check(W.verticalDelta(NaN,Infinity),undefined);
check(W.verticalDelta(120,NaN),{kind:"angle",units:120});
const g=(section,indices)=>({section,indices});
const p=(section,index)=>({section,index});
for(const groups of [[g(2,[0,1,2]),g(1,[0,1,2]),g(3,[0,2])],[g(1,[0,2]),g(2,[1,4]),g(3,[])],[g(2,[]),g(1,[2,4,9]),g(3,[1])],[g(1,[]),g(2,[7]),g(3,[])]]){
 const flat=groups.flatMap(o=>o.indices.map(i=>p(o.section,i)));
 for(let i=0;i<flat.length;i++) for(const steps of [-21,-9,-3,-2,-1,1,2,3,9,21]){
   const {section,index}=flat[i];
   check(W.nextProvider(groups,section,index,steps),flat[((i+steps)%flat.length+flat.length)%flat.length]);
 }
}
const groups=[g(2,[0,1,2]),g(1,[]),g(3,[0,2])];
check(W.nextProvider(groups,2,2,1),p(3,0));
check(W.nextProvider(groups,3,0,-1),p(2,2));
check(W.nextProvider(groups,1,-1,1),p(3,0));
check(W.nextProvider(groups,1,-1,-1),p(2,2));
check(W.nextProvider(groups,2,-1,1),p(2,0));
check(W.nextProvider(groups,2,-1,-1),p(2,2));
check(W.nextProvider(groups,3,-1,1),p(3,0));
check(W.nextProvider(groups,3,-1,-1),p(3,2));
check(W.nextProvider(groups,99,-1,1),p(2,0));
check(W.nextProvider(groups,99,-1,-1),p(3,2));
check(W.nextProvider([],1,1,1),undefined);
check(W.nextProvider([g(1,[]),g(2,[])],1,1,1),undefined);
for(const steps of [0,NaN,0.5,Infinity]) check(W.nextProvider(groups,2,1,steps),undefined);
// Ejecutar el método real QML con dobles: una sola selección lógica,
// sin confirmación implícita ni apertura y sin mutar orden/datos.
const qml=fs.readFileSync(path.join(ui,"MalvinaSearch.qml"),"utf8");
const block=qml.slice(qml.indexOf("    function wheelNavigate("),qml.indexOf("    function reorderCategory("));
const state={expanded:true,options:{visible:true},categoryOrder:[2,1,3],get visibleSection(){return this.navigationSection||2},navigationSection:0,navigationIndex:0,webIndex:0,aiIndex:2,mailIndex:0,queryInput:{forceActiveFocus(){}}};
state.enabledIndices=s=>s===1?[0,2]:s===2?[0,1,2]:[0,2];
const {wheelNavigate}=new Function("state","Wheel","with(state){"+block+"\nreturn {wheelNavigate};}")(state,W);
wheelNavigate(1);check([state.navigationSection,state.navigationIndex],[1,0]);
wheelNavigate(1);check([state.navigationSection,state.navigationIndex],[1,2]);
wheelNavigate(1);check([state.navigationSection,state.navigationIndex],[3,0]);
wheelNavigate(-1);check([state.navigationSection,state.navigationIndex],[1,2]);
state.expanded=false;wheelNavigate(1);check([state.navigationSection,state.navigationIndex],[1,2]);
state.expanded=true;state.options.visible=false;wheelNavigate(1);check([state.navigationSection,state.navigationIndex],[1,2]);
check((qml.match(/MalvinaWheelHandler \{/g)||[]).length,1);
const input=fs.readFileSync(path.join(ui,"MalvinaWheelHandler.qml"),"utf8");
check((input.match(/acceptedButtons: Qt.MiddleButton/g)||[]).length,1);
check((input.match(/onWheel:/g)||[]).length,1);
assert.match(input,/MouseArea\s*\{/);
assert.match(input,/event\.accepted = true/);
assert.match(input,/onPressed: function\(mouse\)/);
assert.match(input,/onReleased: function\(mouse\)[\s\S]*?if \(confirm\) confirmed\(\)/);
assert.match(input,/preventStealing: true/);
assert.match(input,/onCanceled:[\s\S]*?centralPressed = false/);
assert.match(input,/onDoubleClicked: function\(mouse\) \{ mouse.accepted = false \}/);
assert.match(qml,/onConfirmed: search\.handleMiddleClick\(\)/);
assert.match(qml,/onMiddleSelectedKeyChanged: middleConfirmedKey = ""/);
assert.match(qml,/onNavigationSectionChanged: middleConfirmedKey = ""/);
for (const [section,index,selected,confirmed,expected] of [
 [1,2,"1:duck","1:duck","confirm"], [2,-1,"1:duck","1:duck","ignore"],
 [0,0,"1:duck","","arm"], [0,0,"1:duck","1:duck","execute"],
 [0,0,"3:mail-1","1:duck","arm"], [0,0,"","1:duck","ignore"]
]) check(W.middleAction(section,index,selected,confirmed),expected);
assert.doesNotMatch(input,/\bWheelHandler\s*\{/);
console.log("MALVINA_WHEEL_POLICY="+cases+"/"+cases);
