"use strict";
// Contrato estático + función de categorías en el popup del ensayo KDE.
// La validación visual de tipografía y disposición final sigue en CachyOS.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const base=path.resolve(__dirname,"..");
const popup=fs.readFileSync(path.join(base,"package/contents/ui/SoLauncherPopup.qml"),"utf8");
const bar=fs.readFileSync(path.join(base,"package/contents/ui/SmartBarContent.qml"),"utf8");
const so=fs.readFileSync(path.join(base,"preview_soledad_input_mask.qml"),"utf8");
const mal=fs.readFileSync(path.join(base,"preview_malvina_input_mask.qml"),"utf8");

const categoryNames=["Internet","Oficina","Multimedia","Sistema","Utilidades",
    "Educación","Juegos","Gráficos","Desarrollo","Ciencia","Otras"];
for(const label of categoryNames)
    assert(popup.includes('"'+label+'"'),"Categoría perdida: "+label);

const fnMatch=popup.match(/function categoryOptions\(\) \{([\s\S]*?)\n    \}/);
assert(fnMatch,"Se perdió la función de categorías");
const categoryOptions=new Function("primaryCategories","moreCategories",
    "realLaunchEnabled","showMoreCategories",
    "return (function categoryOptions(){"+fnMatch[1]+"\n})();");
assert.deepEqual(
    categoryOptions(categoryNames.slice(0,5),categoryNames.slice(5),true,false),
    categoryNames,"La sesión KDE debe mostrar siempre las 11 categorías");
assert.deepEqual(
    categoryOptions(categoryNames.slice(0,5),categoryNames.slice(5),false,false),
    categoryNames,
    "El visor también presenta todas las categorías sin botón adicional");
assert.deepEqual(
    categoryOptions(categoryNames.slice(0,5),categoryNames.slice(5),false,true),
    categoryNames,"La preferencia histórica no oculta categorías");

for(const fragment of [
    "readonly property int sharedColumnWidth:",
    "Math.ceil(maxInstalledTextWidth() + (iconsWithNames ? 58 : 30))",
    "FontMetrics {",
    "installedNameMetrics.advanceWidth",
    "availableScreenWidth",
    "property int primaryWidth: realLaunchEnabled ? sharedColumnWidth : 285",
    "property int categoryWidth: realLaunchEnabled ? sharedColumnWidth : 280",
    "contentItem: LauncherColumns {",
    "expanded: launcher.showCategoryPanel",
    "categoryOnRight: launcher.categoryLayout === 0",
    "Layout.maximumWidth: mainColumn.width",
    "Math.floor((Math.max(320, availableScreenWidth) - 42) / 2)",
    "spacing: launcher.realLaunchEnabled ? 2 : 5",
    "spacing: launcher.realLaunchEnabled ? 2 : 4",
    "height: launcher.realLaunchEnabled ? 30 : 32",
    "height: launcher.realLaunchEnabled ? 30 : 31",
    "QQC2.ToolTip.text: text"
]) assert(popup.includes(fragment),"Falta ajuste de tamaños: "+fragment);
const columns=fs.readFileSync(path.join(base,"package/contents/ui/LauncherColumns.qml"),"utf8");
assert(columns.includes("(width - laneGap) / 2"));
assert.equal((columns.match(/clip: true/g)||[]).length,2);
const widthMatch=popup.match(/readonly property int sharedColumnWidth: ([\s\S]*?)\n    property int primaryWidth:/);
assert(widthMatch);
const columnWidth=new Function("maxInstalledTextWidth","iconsWithNames","availableScreenWidth","return "+widthMatch[1]);
for(const screen of [342,480,800,1920]) {
    for(const measured of [0,50,300,1000]) {
        for(const withIcon of [true,false]) {
            const w=columnWidth(()=>measured,withIcon,screen);
            assert(w>=150 && w<=450);
            assert(2*w+42<=screen);
        }
    }
}
assert(columnWidth(()=>200,true,1920)>columnWidth(()=>200,false,1920));
assert(!popup.includes('text: "Activar Malvina (isla 2)"'),
       "Malvina se administra en Configuración, no desde botones redundantes");
const host=fs.readFileSync(path.join(base,"package/contents/ui/SoledadLauncherHost.qml"),"utf8");
assert(/SoledadLauncherHost\s*\{[\s\S]*?host: root/.test(bar));
assert(host.includes("availableScreenWidth: host.width"),
       "El launcher debe caber en el escritorio real");
assert(popup.includes("model: launcher.appsForCategory()"),
       "No reemplazar el catálogo de apps reales");
assert(popup.includes("launcher.selectApplication(modelData)"),
       "Mantener apertura real y búsquedas");
assert(popup.includes("QQC2.ScrollBar.vertical"),
       "Conservar desplazamiento para nombres/filas que no entren");
// Vigilar la expresión de ancho REAL, no la antigua propiedad sin consumidor.
assert.doesNotMatch(popup,/\bfilesWidth\b/);
const fileGeometrySource=fs.readFileSync(path.join(base,"package/contents/ui/LauncherFileGeometry.js"),"utf8").replace(/^\.pragma library\s*$/m,"");
const FileGeometry=new Function(fileGeometrySource+"\nreturn {fileWidth};")();
const widthBinding=popup.match(/^    width: ([\s\S]*?)\n    height:/m);
assert(widthBinding,"Falta el ancho efectivo del launcher");
const popupWidth=new Function("filesMode","FileGeometry","primaryWidth","categoryWidth","availableScreenWidth","expandedCanvas","showCategoryPanel","return "+widthBinding[1]);
for(const screen of [342,480,800,1920]) {
    for(const measured of [0,50,300,1000]) {
        for(const withIcon of [true,false]) {
            const w=columnWidth(()=>measured,withIcon,screen);
            const expanded=Math.min(screen,2*w+1);
            assert.equal(popupWidth(true,FileGeometry,w,w,screen,false,false),w);
            assert.equal(popupWidth(true,FileGeometry,w,w,screen,true,false),expanded);
            assert.equal(popupWidth(false,FileGeometry,w,w,screen,false,false),w);
            assert.equal(popupWidth(false,FileGeometry,w,w,screen,false,true),2*w+1);
        }
    }
}
assert.equal(popupWidth(true,FileGeometry,285,280,500,true,false),500);
assert.equal(popupWidth(true,FileGeometry,285,280,800,true,false),566);
for(const viewer of [so,mal])
    assert(viewer.includes("launcherAvailableHeight:"),
           "El límite vertical debe depender de la pantalla real");
console.log("OK: 11 categorías, columnas 1:1, filas compactas, búsqueda y Archivos intactos");
