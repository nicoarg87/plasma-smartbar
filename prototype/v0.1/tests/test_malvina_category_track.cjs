// SPDX-License-Identifier: MIT
// Verificación de la nueva pista; no inicia KDE ni una sesión de correo.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ui = path.resolve(__dirname,"../package/contents/ui");
const s = fs.readFileSync(path.join(ui,"MalvinaSearch.qml"),"utf8");
const tab = fs.readFileSync(path.join(ui,"MalvinaCategoryTab.qml"),"utf8");
function method(name) {
    const start=s.indexOf("    function "+name+"(");
    assert(start>=0);
    let depth=0;
    const brace=s.indexOf("{",start);
    for(let i=brace;i<s.length;i++) {
        if(s[i]==="{") depth++;
        if(s[i]==="}" && --depth===0) return s.slice(start,i+1);
    }
    throw Error(name);
}
assert(s.includes("categoryOrder: webFirst ? [1,2,3] : [2,1,3]"));
assert(s.includes("model: search.visibleProviderIds"));
assert(s.includes("selected: search.visibleSection === modelData"));
assert(s.includes("taskDisplayMode: presentation.mode"));
assert(s.includes("providerColumns: 3"));
assert(s.includes("Math.ceil(visibleProviderIds.length / providerColumns)"));
assert(s.includes("Math.min(optionsAvailableWidth, optionsBaseWidth)"));
assert(s.includes("x: search.optionsLeftOffset"));
assert(!s.includes("id: providerScroll"));
assert(s.includes("(categoryTrack.width - 2 * categoryTrack.spacing) / 3"));
assert(s.includes("(providersRow.width - 2 * providersRow.spacing) / 3"));
assert(s.includes("anchors.centerIn: parent"));
assert(s.includes("providerRows ? search.providerGridHeight"));
assert(s.includes("const d = x*x + y*y"));
assert(s.includes("providerLabelMetrics.advanceWidth"));
for(let n=0;n<=10;n++) {
    const rows=Math.ceil(n/3);
    assert.equal(rows, n===0?0:n<=3?1:n<=6?2:n<=9?3:4);
}
assert(tab.includes("anchors.centerIn: parent"));
assert(!s.includes('text: "Aplicaciones (maqueta)"'));
assert(tab.includes("property bool canReorder"));
assert(tab.includes("Canvas {"));
let calls=[];
const move=new Function("webFirst","webOrder","aiOrder","applyOrder",
    method("reorderCategory")+"\nreturn reorderCategory;")(true,"a","b",(...args)=>calls.push(args));
move(3,0); move(1,2); move(1,0); assert.equal(calls.length,0);
move(2,0); assert.deepEqual(calls,[[false,"a","b"]]);
let state=new Function("firstEnabledWebIndex","orderedAiIds","orderedMailIds","enabledFor","activeEditorFocus",
    "let currentSection=0, webIndex=0, aiIndex=0,mailIndex=-1,navigationSection=1,navigationIndex=2;\n"+
    method("selectCategory")+"\nreturn {selectCategory,get:()=>[currentSection,webIndex,aiIndex,navigationSection,navigationIndex]};")(
    ()=>1,["a","b"],["m"],id=>id==="b" || id==="m",()=>{});
state.selectCategory(2); assert.deepEqual(state.get(),[2,0,1,0,0]);
state.selectCategory(1); assert.deepEqual(state.get(),[1,1,1,0,0]);
state.selectCategory(3); assert.deepEqual(state.get(),[3,1,1,0,0]);
assert(s.includes('if (!id || !enabledFor(id)) return'));
assert(s.includes('requestOpenUrl(url)'));
assert(!s.includes('if (query.length || !id'));
console.log("OK: pista horizontal, prioridad izquierda, inicial, Mail tercera sin envío.");
