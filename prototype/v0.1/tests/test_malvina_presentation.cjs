// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname,"../package/contents/ui/MalvinaPresentation.js"),"utf8");
const P = new Function(source.replace(/^\.pragma library\s*$/m,"")+"\nreturn {read,modeFor,changeMode,initial,display,artworkFor,changeArtwork};")();
const ids = ["google","duck","yahoo","chatgpt","web-1","ai-2","mail-1"];
for (const id of ids) {
  assert.equal(P.modeFor("",id),"both");
  for (const image of [false,true]) {
    assert.deepEqual(P.display("",id," Google ",image),{mode:"both",showName:true,showIcon:true,iconKind:image?"image":"initial",initial:"G",accessibleName:" Google "});
  }
}
const a = P.changeMode("", "google", "icon", ids);
assert.equal(a.ok,true);
const b = P.changeMode(a.value,"duck","text",ids);
assert.equal(b.ok,true);
assert.equal(P.modeFor(b.value,"google"),"icon");
assert.equal(P.modeFor(b.value,"duck"),"text");
assert.equal(P.modeFor(b.value,"mail-1"),"both");
assert.equal(P.display(b.value,"google","Google",false).iconKind,"initial");
assert.equal(P.display(b.value,"google","Google",true).showName,false);
assert.equal(P.display(b.value,"duck","DuckDuckGo",true).iconKind,"none");
assert.equal(P.display(b.value,"duck","DuckDuckGo",true).showIcon,false);
assert.equal(P.display(b.value,"duck","DuckDuckGo",true).showName,true);
const c=P.changeMode(b.value,"google","both",ids);
assert.equal(P.modeFor(c.value,"duck"),"text");
assert.equal(P.modeFor(c.value,"google"),"both");
for (const invalid of ["{", '{"version":2,"entries":[]}', '{"version":1,"entries":[{"id":"google","mode":"invalid"}]}', '{"version":1,"entries":[{"id":"google","mode":"both"},{"id":"google","mode":"icon"}]}']) {
  assert.equal(P.read(invalid).ok,false);
  assert.equal(P.modeFor(invalid,"google"),"both");
  assert.equal(P.changeMode(invalid,"google","text",ids).ok,false);
}
assert.equal(P.changeMode("", "unknown","both",ids).ok,false);
assert.equal(P.changeMode("", "google","invalid",ids).ok,false);
assert.equal(P.changeMode("", "constructor","both",["constructor"]).ok,false);
const opaque='{"version":1,"entries":[{"id":"web-1","mode":"both","future":"keep"},{"id":"hidden-1","mode":"icon"}],"future":123}';
const d=P.changeMode(opaque,"web-1","text",ids);
assert.deepEqual(JSON.parse(d.value),{version:1,entries:[{id:"web-1",mode:"text",future:"keep"},{id:"hidden-1",mode:"icon"}],future:123});
assert.equal(P.initial("  yahoo"),"Y");
assert.equal(P.initial("école"),"É");
assert.equal(P.initial(""),"?");
assert.equal(P.initial("😀 test"),"😀");
assert.equal(P.read("x".repeat(16385)).ok,false);
console.log("OK: per-provider display modes, default both, initial fallback and non-destructive versioned preferences.");

const key="a".repeat(64);
const art=P.changeArtwork(b.value,"google",{imageKey:key,shape:"circle",fit:"crop",zoom:0.5,panX:0.3,panY:-1},ids);
assert.equal(art.ok,true);
assert.equal(P.modeFor(art.value,"google"),"icon");
assert.deepEqual(P.artworkFor(art.value,"google"),{imageKey:key,shape:"circle",fit:"crop",zoom:0.5,panX:0.3,panY:-1});
assert.deepEqual(P.artworkFor(P.changeMode(art.value,"google","text",ids).value,"google"),P.artworkFor(art.value,"google"));
for (const patch of [{imageKey:"../file"},{shape:"star"},{fit:"invalid"},{zoom:0.1},{zoom:5},{panX:2},{panY:Infinity},{mode:"text"}])
    assert.equal(P.changeArtwork(art.value,"google",patch,ids).ok,false);
assert.equal(P.changeArtwork(art.value,"missing",{shape:"circle"},ids).ok,false);
assert.equal(P.changeArtwork(art.value,"google",{imageKey:""},ids).ok,true);
console.log("OK: encuadre independiente, identificador privado, validación y cambio de modo no destructivo.");
