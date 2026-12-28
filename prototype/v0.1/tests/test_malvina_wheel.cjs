// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ui = path.join(__dirname, "../package/contents/ui");
const source = fs.readFileSync(path.join(ui,"MalvinaWheel.js"),"utf8");
const W = new Function(source.replace(/^\.pragma library\s*$/m,"")+"\nreturn {step,choice};")();
let cases=0;
function check(actual,expected){assert.deepEqual(actual,expected);cases++}
for(const [delta,expected,rest] of [[-120,1,0],[120,-1,0],[-360,3,0],[360,-3,0],[-30,0,30],[30,0,-30],[-180,1,60],[180,-1,-60],[0,0,0],[NaN,0,0]]) check(W.step(0,delta),{steps:expected,remainder:rest});
check(W.step(90,-30),{steps:1,remainder:0});
check(W.step(-90,30),{steps:-1,remainder:0});
check(W.step(30,30),{steps:0,remainder:0});
check(W.step(30,0),{steps:0,remainder:30});
check(W.step(Infinity,-120),{steps:1,remainder:0});
for(const order of [[1,2,3],[2,1,3],[0,2,4,6,9],[7]]){
  for(let i=0;i<order.length;i++) for(const steps of [-21,-3,-2,-1,1,2,3,21])
    check(W.choice(order,order[i],steps),order[((i+steps)%order.length+order.length)%order.length]);
}
check(W.choice([2,5,9],-1,1),2);
check(W.choice([2,5,9],-1,-1),9);
check(W.choice([2,5,9],-1,2),5);
check(W.choice([2,5,9],-1,-2),5);
check(W.choice([],1,1),undefined);
check(W.choice([1,3],1,0),undefined);
check(W.choice([1,3],1,NaN),undefined);
check(W.choice([1,3],1,0.5),undefined);
// Ejecutar los dos métodos reales QML con doble de entorno; verify llamadas
// de selección exclusivamente, no acceso a URL, preferencias ni texto.
const qml=fs.readFileSync(path.join(ui,"MalvinaSearch.qml"),"utf8");
const block=qml.slice(qml.indexOf("    function wheelCategory("),qml.indexOf("    function reorderCategory("));
assert.ok(block.includes("function wheelProvider("));
const state={expanded:true,options:{visible:true},categoryOrder:[2,1,3],visibleSection:2,navigationSection:0,navigationIndex:0,webIndex:0,aiIndex:0,mailIndex:-1,calls:[]};
state.selectCategory=s=>{state.calls.push(["category",s]);state.visibleSection=s};
state.enabledIndices=s=>s===3?[]:[0,2,5];
state.chooseProvider=(s,i)=>{state.calls.push(["provider",s,i]);state.navigationSection=0};
const methods=new Function("state","Wheel","with(state){"+block+"\nreturn {wheelCategory,wheelProvider};}")(state,W);
methods.wheelCategory(1);check(state.calls.pop(),["category",1]);
methods.wheelCategory(-1);check(state.calls.pop(),["category",2]);
methods.wheelProvider(1);check(state.calls.pop(),["provider",2,2]);
state.navigationSection=2;state.navigationIndex=5;methods.wheelProvider(1);check(state.calls.pop(),["provider",2,0]);
state.visibleSection=3;methods.wheelProvider(1);check(state.calls,[]);
state.expanded=false;methods.wheelCategory(1);methods.wheelProvider(1);check(state.calls,[]);
state.expanded=true;state.options.visible=false;methods.wheelCategory(1);methods.wheelProvider(1);check(state.calls,[]);
check((qml.match(/MalvinaWheelHandler \{/g)||[]).length,2);
console.log("MALVINA_WHEEL_POLICY="+cases+"/"+cases);
