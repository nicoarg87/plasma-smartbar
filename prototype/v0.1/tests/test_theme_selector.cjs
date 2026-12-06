// Selector compacto: un desplegable con Atardecer, Noche, Día y
// temas personales, sin ventanas de tarjetas ni acciones duplicadas.
// Ejecutar: node prototype/v0.1/tests/test_theme_selector.cjs
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const base=path.resolve(__dirname,"..");
const ui=fs.readFileSync(path.join(base,"package/contents/ui/SoledadSettings.qml"),"utf8");
const page=fs.readFileSync(path.join(base,"package/contents/ui/SoledadThemesPage.qml"),"utf8");
const sync=fs.readFileSync(path.join(base,"package/contents/ui/SoledadSettingsSync.js"),"utf8");
const baselineSource=fs.readFileSync(path.join(base,"package/contents/ui/SoledadSettingsBaseline.js"),"utf8");
const bar=fs.readFileSync(path.join(base,"package/contents/ui/SmartBarContent.qml"),"utf8");
const preview=fs.readFileSync(path.join(base,"preview_redimensionable.qml"),"utf8");
const main=fs.readFileSync(path.join(base,"package/contents/ui/main.qml"),"utf8");
const config=fs.readFileSync(path.join(base,"package/contents/config/main.xml"),"utf8");
// El método público QML mantiene el mismo contrato; la implementación pura
// ahora reside en ThemeLibrary.js. Cargar su función como haría el motor QML.
const themeLibrarySource=fs.readFileSync(
    path.join(base,"package/contents/ui/ThemeLibrary.js"),"utf8");
const themeLibraryContext={};
vm.runInNewContext(themeLibrarySource.replace(/^\s*\.pragma library\s*/, ""),themeLibraryContext);
assert.equal(typeof themeLibraryContext.parse,"function");
assert(ui.includes('import "ThemeLibrary.js" as ThemeLibrary'));
assert(ui.includes('return ThemeLibrary.parse(json)'));

assert(page.includes("id: themeSelectorButton"));
assert(page.includes("id: themeOptionsPopup"));
assert(page.includes("id: themeOptionsColumn"));
assert(page.includes("CloseOnPressOutsideParent"));
assert(page.includes('index === 0 ? "Atardecer"'));
assert(page.includes('index === 1 ? "Noche"'));
assert(page.includes('index === 2 ? "Día"'));
assert(page.includes("settings.factoryDayAvailable"));
assert(page.includes("settings.themeImageSource"));
assert(page.includes("QQC2.ScrollBar.vertical"));
assert(!ui.includes("id: themesDropdownButton"));
assert(!ui.includes('text: "Guardar cambios actuales en Día"'));
assert(!ui.includes("function saveCurrentDayTheme("));
assert(page.includes('text: "Crear tema nuevo"'));
assert(page.includes("settings.saveNamedTheme()"));
assert.match(ui, /SoledadThemesPage\s*\{\s*id: themesPage\s*settingsTarget: settings/);
assert(page.includes("readonly property var settings: settingsTarget"));
for (const id of ["themeSelectorButton", "themeOptionsPopup", "themeOptionsColumn"])
    assert.equal((page.match(new RegExp("\\bid: " + id + "\\b", "g")) || []).length, 1);
assert.match(page, /QQC2\.Popup\s*\{\s*id: themeOptionsPopup\s*parent: themeSelectorButton/);
assert.match(page, /onClicked:\s*settings\.saveNamedTheme\(\)/);
assert(!page.includes("id: themesDropdownButton"));
assert(!page.includes('text: "Guardar cambios actuales en Día"'));
assert(!page.includes("function saveCurrentDayTheme("));
for(const s of [ui,bar,main,config,preview])
  assert(s.includes("themeLibraryJson"),"Falta biblioteca de temas");
assert(ui.includes('const themeSlots = ["dayPrevious", "day", "night", "custom", "library"]'));
assert(sync.includes("settings.themeLibraryJson = host.themeLibraryJson"));
assert(bar.includes('import "SoledadSettingsSync.js" as SoledadSettingsSync'));
assert.match(bar, /function syncSettingsFromRoot\(\)\s*\{\s*SoledadSettingsSync\.sync\(root, soledadSettings\)/);
assert(preview.includes('slot === "library" ? "themeLibraryJson"'));
assert(main.includes('slot === "library") Plasmoid.configuration.themeLibraryJson = data'));
assert(config.includes('<entry name="themeLibraryJson" type="String"><default>[]</default></entry>'));

function extract(name) {
    const index=ui.indexOf("    function "+name+"(");
    assert(index>=0,"Falta función "+name);
    const begin=ui.indexOf("{",index);
    let depth=0;
    for(let i=begin;i<ui.length;i++) {
        if(ui[i]==="{")++depth;
        if(ui[i]==="}"&&--depth===0) return ui.slice(index,i+1);
    }
    throw Error("Llaves incompletas "+name);
}
const state={
    themeLibraryJson:"[]",newThemeName:"Día",themeStatus:"",
    pendingThemeChanges:{},baselineLoaded:true,lastAppliedSettings:{},
    editableSettingsKeys:["themeLibraryJson"],editableColorKeys:[],
    alignmentEdited:false,pendingAlignAction:"",
    appliedLabel:{text:""},refreshOutlinePreview(){},
    themeSnapshot(){return JSON.stringify({version:1,logoMode:"custom",filePath:"file:///original.gif"})},
    appliedCount:0
};
state.settings=state;
state.ThemeLibrary=themeLibraryContext;
const baselineContext={};
vm.runInNewContext(baselineSource.replace(/^\s*\.pragma library\s*/, ""),baselineContext);
assert.equal(typeof baselineContext.preferenceCopy,"function");
state.SoledadSettingsBaseline=baselineContext;
state.committedLibraries=[];
const script=[
    extract("preferenceCopy"),extract("captureSettingsBaseline"),
    extract("stageThemeSlot"),extract("parseThemeLibrary"),
    extract("saveNamedTheme"),extract("namedThemeIndex"),extract("dayThemeIndex"),
    'Object.defineProperty(settings,"savedThemeLibrary",{get:function(){return parseThemeLibrary(themeLibraryJson)}})',
    'applyChanges = function(){committedLibraries.push(pendingThemeChanges.library);appliedCount++;captureSettingsBaseline()}',
    'saveNamedTheme()',
    'newThemeName="Noche personalizada";saveNamedTheme()',
    'newThemeName="Día 2";saveNamedTheme()',
    'if(dayThemeIndex()!==0)throw Error("No se halló Día")',
    'if(parseThemeLibrary(themeLibraryJson).length!==3)throw Error("Se perdieron temas")'
].join("\n");
vm.runInNewContext(script,state);
assert.equal(state.appliedCount,3);
assert.equal(JSON.parse(state.themeLibraryJson)[0].name,"Día");
assert.equal(JSON.parse(state.themeLibraryJson)[1].name,"Noche personalizada");
assert.equal(JSON.parse(state.themeLibraryJson)[2].name,"Día 2");
assert.equal(state.committedLibraries.length,3);
for(let i=0;i<3;i++) {
    const saved=JSON.parse(state.committedLibraries[i]);
    assert.equal(saved.length,i+1);
    assert.equal(saved[0].name,"Día");
    assert.equal(saved[0].jsonData,JSON.parse(state.themeLibraryJson)[0].jsonData);
}
assert.equal(state.lastAppliedSettings.themeLibraryJson,state.themeLibraryJson);
assert.deepEqual(Object.keys(state.pendingThemeChanges),[]);
console.log("OK: selector único, Día inmutable por separado y biblioteca personal persistente.");
