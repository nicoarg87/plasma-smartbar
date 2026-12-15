// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const ui=path.resolve(__dirname,"../package/contents/ui");
function load(file,params,args,names) {
    const src=fs.readFileSync(path.join(ui,file),"utf8").replace(/^\.pragma library\s*$/m,"").replace(/^\.import .*$/gm,"");
    return new Function(...params,src+"\nreturn {"+names.join(",")+"};")(...args);
}
const U=load("MalvinaUrlPolicy.js",[],[],["validHttpsUrl"]);
const S=load("MalvinaSlots.js",["UrlPolicy"],[U],["ids","extras","add","order"]);
const D=load("MalvinaProviderStore.js",["Slots","UrlPolicy"],[S,U],["read","write","defaults"]);
const base=D.read("");
assert.equal(base.ok,true);
assert.equal(base.data.fullWebOrder,"");
assert(base.data.names.every(x=>/^(Buscador web|Asistente IA) [123]$/.test(x)));
const names=base.data.names.slice();names[0]="Mi buscador";
const renamed=D.write("",{names});assert.equal(renamed.ok,true);
assert.equal(D.read(renamed.value).data.names[0],"Mi buscador");
const a=S.add("web","[]","Otro","https://example.com/?q={query}","");
const order=S.order("web",a.value,"duck,yahoo,google","").join(",");
const extended=D.write(renamed.value,{web:a.value,fullWebOrder:order});
assert.equal(extended.ok,true);
assert.equal(D.read(extended.value).data.fullWebOrder,order);
assert.equal(D.write(extended.value,{fullWebOrder:"duck,yahoo,google"}).ok,false);
assert.equal(D.write(extended.value,{urls:["https://example.com/"]}).ok,false);
assert.equal(D.write('{"version":2}',{names}).ok,false);
assert.equal(D.write("{",{names}).ok,false);
const host=fs.readFileSync(path.resolve(__dirname,"../preview_malvina_input_mask.qml"),"utf8");
assert(host.includes('category: "plasma-smartbar-v01-malvina-layer-probe-providers"'));
assert(host.includes("malvinaPresentation: probe.testExtendedModel.presentation"));
assert(host.includes("malvinaExtraMail: probe.testExtendedModel.mail"));
assert(host.includes("malvinaProviderSettings.setValue"));
assert(host.includes("malvinaGoogleName: probe.testProviderModel.names[0]"));
assert(host.includes("if (smartbarContinuousMode)"));
console.log("OK: nombres genéricos, URLs y proveedores editables, orden completo, versiones futuras intactas.");
