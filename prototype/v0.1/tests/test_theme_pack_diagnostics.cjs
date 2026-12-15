// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const cpp=read("native_probes/theme_pack_diagnostics.h"),main=read("native_probes/soledad_input_mask_main.cpp");
assert(main.indexOf('--diagnose-theme-pack')<main.indexOf('QGuiApplication app(argc, argv)'));
assert(cpp.includes('property("withThemeOpacity")')&&cpp.includes('property("withoutThemeGeometry")'));
assert(cpp.includes("parseAppearancePatch("));
assert(!/QDBus|QProcess|QSaveFile|WriteOnly|applyThemeWallpaper/.test(cpp));
assert(read("native_probes/appearance_profile_store.h").includes("SmartBar temas: campo rechazado="));
const js={};vm.runInNewContext(read("package/contents/ui/RuntimeAppearance.js").replace(/^\.pragma library\s*/,""),js);
const sequence=["day","sunset","night","sunset"];
const patch={demoSoledadOpacity:0.45,demoPanelHeight:60,demoSoledadColor:"#fff"};
const projected=sequence.map(()=>js.withoutThemeGeometry(js.withThemeOpacity(patch,"pack-1")));
assert.equal(projected.length,4);assert.equal(projected[0].demoSoledadOpacity,0.45);
assert(!Object.hasOwn(projected[0],"demoPanelHeight"));
assert.equal(patch.demoPanelHeight,60);
// Reproducir la serialización del visor histórico y comprobar su corrección.
const preview=read("preview_redimensionable.qml");
const start=preview.indexOf("    function collectAppearancePreset()");
const end=preview.indexOf("    function saveAppearancePreset()",start);
assert(start>=0&&end>start);
const fixture={demoShowBackground:false,demoSoTextBackground:"#123456",demoSoledadColor:"#abcdef"};
const collector={appearanceKeys:Object.keys(fixture),previewWindow:fixture};
vm.createContext(collector);
vm.runInContext(preview.slice(start,end),collector);
assert.deepEqual(JSON.parse(collector.collectAppearancePreset()),fixture);
for(const value of ["false","true",false,true,"FALSE","0",0,null]){
    const original={demoShowBackground:value,demoSoledadColor:"#123456",demoSoLogoPath:"file:///private.gif"};
    const before=JSON.stringify(original);
    const expected=value==="false"?false:value==="true"?true:value;
    for(const id of ["playa-24hs","pack-1"]){
        const projected=js.withoutThemeGeometry(js.withThemeOpacity(original,id));
        assert.equal(projected.demoShowBackground,expected);
        assert.equal(projected.demoSoledadColor,original.demoSoledadColor);
        assert.equal(projected.demoSoLogoPath,original.demoSoLogoPath);
        assert.equal(JSON.stringify(original),before);
    }
}
console.log("OK: diagnóstico por etapa, misma proyección y validación, no escribe preferencias.");
