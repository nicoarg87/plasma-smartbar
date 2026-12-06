// Contrato de temas oficiales: tres presets inmutables, selector único y
// ningún botón para sobreescribir Día. Ejecutar con Node >= 18.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const base=path.resolve(__dirname,"..");
const ui=fs.readFileSync(path.join(base,"package/contents/ui/SoledadSettings.qml"),"utf8");
const page=fs.readFileSync(path.join(base,"package/contents/ui/SoledadThemesPage.qml"),"utf8");
const dialog=fs.readFileSync(path.join(base,"package/contents/ui/SoledadFactoryExportDialog.qml"),"utf8");
const allUi=[ui,page,dialog].join("\n");
assert(/SoledadThemesPage\s*\{\s*id: appearancePage/.test(ui) === false);
assert(/SoledadThemesPage\s*\{\s*id: themesPage\s*settingsTarget: settings/.test(ui));
assert(/SoledadFactoryExportDialog\s*\{\s*id: factoryNightExportDialog\s*settingsTarget: settings/.test(ui));
for(const slug of ["Day","Sunset","Night"]) {
    const filename=path.join(base,"package/contents/ui/assets/Factory"+slug+"Theme.js");
    assert(fs.existsSync(filename), "Falta plantilla oficial "+slug);
    assert(ui.includes('import "assets/Factory'+slug+'Theme.js"'), "Falta import "+slug);
    assert(ui.includes("factory"+slug+"Preset"), "Falta preset "+slug);
    assert(ui.includes("factory"+slug+"Available"), "Falta verificar recursos "+slug);
}
assert(page.includes('index === 0 ? "Atardecer"'),"Atardecer primero");
assert(page.includes('index === 1 ? "Noche"'),"Noche segundo");
assert(page.includes('index === 2 ? "Día"'),"Día tercero");
assert(ui.includes("factoryDayAvailable"),"Día debe usar el preset oficial cuando exista");
assert(page.includes('slot = "dayOfficial"'),"La selección de Día debe dar prioridad al original");
assert(ui.includes('slot === "dayOfficial"'),"El perfil oficial debe ser inmutable");
assert(ui.includes("themeDayJson"),"El Atardecer histórico debe preservarse");
assert(ui.includes("themeLibraryJson"),"Preservar biblioteca local");
assert(!allUi.includes('text: "Guardar cambios actuales en Día"'),"No agregar botones de sellado");
assert(!allUi.includes("saveCurrentDayTheme"),"No reintroducir la función rechazada");
assert.equal((allUi.match(/id: themeOptionsPopup\b/g)||[]).length,1,"Mantener desplegable único");
assert(page.includes("CloseOnPressOutsideParent"),"Segundo clic debe cerrar sin reabrir");
assert(page.includes('if (themeOptionsPopup.opened) themeOptionsPopup.close()'));
assert(page.includes('else themeOptionsPopup.open()'));
assert(page.includes('slot = settings.resolvePackPreset("sunset")'));
assert(dialog.includes("readOnly: true") && dialog.includes("factoryNightExportText.copy()"));
assert(!dialog.includes("storeTheme(") && !dialog.includes("stageThemeSlot("));
// Ejecutar la guarda real: ninguna ranura de fábrica ni histórica
// puede alcanzar la captura o el guardado, incluso mediante llamada directa.
const start=ui.indexOf("function storeTheme(slot)");
const end=ui.indexOf("function themeImageSource(",start);
assert(start>=0 && end>start);
const store= new Function("state","slot","with(state){"+ui.slice(start,end)+"\nreturn storeTheme(slot);}");
for(const slot of ["dayOfficial","sunset","night","day"]) {
    const state={themeStatus:"",themeCustomJson:"personal original",
        themeDayJson:"histórico",themeNightJson:"noche histórica",
        themeSnapshot(){throw Error("Captura prohibida");},
        stageThemeSlot(){throw Error("Escritura prohibida");}};
    store(state,slot);
    assert(state.themeStatus.length>0,slot);
    assert.equal(state.themeCustomJson,"personal original");
    assert.equal(state.themeDayJson,"histórico");
    assert.equal(state.themeNightJson,"noche histórica");
}
const writes=[];
const custom={themeStatus:"",themeCustomJson:"",themeSnapshot(){return "nuevo";},
    stageThemeSlot(slot,data){writes.push([slot,data]);}};
store(custom,"custom");
assert.equal(custom.themeCustomJson,"nuevo");
assert.equal(JSON.stringify(writes),JSON.stringify([["custom","nuevo"]]));
const qml=fs.readFileSync(path.join(base,"scripts/leer_temas_locales.qml"),"utf8");
const pack=fs.readFileSync(path.join(base,"scripts/sellar_tres_temas_fabrica.cjs"),"utf8");
assert(qml.includes('category: "plasma-smartbar-v01-preview-appearance"'));
assert(pack.includes("fs.constants.COPYFILE_EXCL"),"No sobrescribir recursos existentes");
assert(pack.includes("No se modificó ningún tema oficial"));
assert(pack.includes('fs.existsSync(manifestPath)'));
assert(pack.includes('var preset = null'));
assert(pack.includes('if (fs.existsSync(item.to)) die('));
assert(pack.includes('{flag:"wx"}'));
assert(pack.indexOf("const outputs=prepare(gather());") < pack.indexOf("fs.copyFileSync(resource.from"));
assert(pack.includes("for (const item of replaced) fs.writeFileSync(item.modulePath,item.old"));
assert(pack.includes("for (const target of created.reverse())"));
assert(pack.includes("themeNightJson")&&pack.includes("themeDayJson"));
for(const name of ["Día","Atardecer","Noche"])assert(pack.includes(name));
console.log("OK: tres temas oficiales inmutables preparados; sin botones extra ni sobrescritura de temas locales.");
