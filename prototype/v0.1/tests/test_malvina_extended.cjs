// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ui = path.resolve(__dirname,"../package/contents/ui");
function load(file,params,values,exports) {
 const source=fs.readFileSync(path.join(ui,file),"utf8").replace(/^\.pragma library\s*$/m,"").replace(/^\.import .*$/gm,"");
 return new Function(...params,source+"\nreturn {"+exports.join(",")+"};")(...values);
}
const Url=load("MalvinaUrlPolicy.js",[],[],["validHttpsUrl"]);
const Slots=load("MalvinaSlots.js",["UrlPolicy"],[Url],["add","remove","extras","order","canonical"]);
const P=load("MalvinaPresentation.js",[],[],["read","changeMode","modeFor","removeMode"]);
const E=load("MalvinaExtended.js",["Presentation","Slots"],[P,Slots],["read","write","validMail","suggestedMail"]);
assert.deepEqual(Slots.canonical("mail"),[]);
assert.equal(Slots.add("unknown","[]","N","https://example.com/","").ok,false);
assert.equal(Slots.add("mail","[]","N","https://example.com/search?q={query}","").ok,false);
const a=Slots.add("mail","[]","Correo personal","https://mail.example.com/","");
assert.equal(a.ok,true);
assert.equal(Slots.extras("mail",a.value)[0].enabled,false);
const b=Slots.add("mail",a.value,"Otro","https://example.org/","");
assert.equal(b.ok,true);
const presentation=P.changeMode("",a.id,"icon",[a.id,b.id]);
const saved=E.write("",presentation.value,b.value);
assert.equal(saved.ok,true);
assert.equal(E.read(saved.value).mail,b.value);
assert.equal(P.modeFor(E.read(saved.value).presentation,a.id),"icon");
assert.equal(P.modeFor(P.removeMode(presentation.value,a.id).value,a.id),"both");
assert.equal(E.write('{"version":2}',presentation.value,b.value).ok,false);
assert.equal(E.write("{",presentation.value,b.value).ok,false);
assert.equal(E.write("",presentation.value,'[{"id":"mail-1","name":"M","url":"http://example.com","enabled":true}]').ok,false);
assert.equal(E.write("",presentation.value,'[{"id":"mail-1","name":"M","url":"https://example.com/?q={query}","enabled":true}]').ok,false);
assert.equal(E.validMail(JSON.stringify([{id:"mail-1",name:"M",url:"https://example.com/",enabled:"true"}])),false);
const opaque=JSON.stringify({...JSON.parse(saved.value),future:42});
assert.equal(JSON.parse(E.write(opaque,presentation.value,b.value).value).future,42);
assert.equal(E.read("").ok,true);
const defaults=Slots.extras("mail",E.read("").mail);
assert.deepEqual(defaults.map(x=>x.name),["Gmail","Yahoo Mail","Proton Mail"]);
assert(defaults.every(x=>x.enabled===false));
assert(E.validMail(E.suggestedMail()));
const empty=E.write("","","[]");assert.equal(E.read(empty.value).mail,"[]");
const page=fs.readFileSync(path.join(ui,"MalvinaProvidersPage.qml"),"utf8");
assert(page.includes('{id:5,name:"Mail"}'));
assert(page.includes('Habilitado · autorizar apertura del correo'));
assert(page.includes('sourceComponent: MalvinaProviderArtworkEditor'));
assert(page.includes('Cargar Gmail, Yahoo Mail y Proton Mail'));
for (const id of ["google","duck","yahoo","chatgpt","claude","gemini"]) {
    assert(page.includes('providerId: "'+id+'"'));
    assert(page.includes('panel.artworkProviderId === "'+id+'"'));
}
assert(page.includes("panel.sectionIndex === 3 || panel.sectionIndex === 5"));
console.log("OK: correo HTTPS manual sin transmisión, preferencias extendidas separadas y versionadas, limpieza de identidad.");
