// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const ui=path.resolve(__dirname,"../package/contents/ui");
const helper=fs.readFileSync(path.join(ui,"LauncherFavorites.js"),"utf8");
const ctx={};vm.runInNewContext(helper.replace(/^\.pragma library\s*/,""),ctx);
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
const ids=["brave.desktop","org.kde.konsole.desktop"];
same(ctx.parse(JSON.stringify([...ids,ids[0],"../evil.desktop","/tmp/x.desktop","evil;sh.desktop","x.txt",{}])),ids);
same(ctx.parse("{"),[]);
same(ctx.parse("{}"),[]);
same(ctx.change(ids,ids[0],true),ids);
same(ctx.change(ids,ids[0],false),[ids[1]]);
same(ctx.change(ids,"../bad.desktop",true),ids);
assert.equal(ctx.normalize(Array.from({length:600},(_,i)=>"app"+i+".desktop")).length,512);
const catalog=[{desktopId:ids[1],name:"Konsole"},{desktopId:ids[0],name:"Brave",icon:"brave"},{desktopId:ids[0],name:"Duplicate"}];
same(ctx.rows([...ids,"missing.desktop"],catalog),[catalog[1],catalog[0]]);
same(ctx.rows(ids,[catalog[0]]),[catalog[0]]);
const popup=fs.readFileSync(path.join(ui,"SoLauncherPopup.qml"),"utf8");
const store=fs.readFileSync(path.join(ui,"LauncherFavoritesStore.qml"),"utf8");
const menu=fs.readFileSync(path.join(ui,"LauncherFavoriteActions.qml"),"utf8");
assert(popup.includes("if (favoritesOpen) return favoriteRows()"));
assert(popup.includes("return favoriteStore.rows(currentApplications).filter"));
assert(popup.includes('Accessible.name: "Favoritos"'));
for (const bound of ["preferred","minimum","maximum"])
    assert(popup.includes("Layout."+bound+"Height: launcherTitle.implicitHeight"));
assert(popup.includes('text: launcher.favoritesOpen ? "Favoritos" : "Launcher de aplicaciones"'));
assert(popup.includes("readonly property bool showCategoryPanel: !filesMode && !favoritesOpen && selectedCategory.length > 0"));
assert(popup.includes("model: launcher.favoritesOpen ? launcher.favoriteRows()"));
assert(popup.includes("visible: launcher.favoritesOpen && categoryList.count === 0"));
assert(popup.includes("if (launcher.favoritesOpen || searchInput.text.trim())"));
assert(!popup.includes("favoritesCategory") && !popup.includes("effectiveCategoryLayout"));
assert(popup.includes("layoutDirection: launcher.categoryLayout === 0"));
assert(popup.includes("width: filesMode ? FileGeometry.fileWidth(primaryWidth,"));
assert(popup.includes("(showCategoryPanel ? primaryWidth + categoryWidth + 1 : primaryWidth)"));
assert(popup.includes("height: filesMode ? FileGeometry.fileHeight("));
assert(popup.includes("favoritesOpen ? categoryOptions().length : visibleCount"));
assert(popup.includes("favoritesOpen ? 0 : heightOnFileSwitch"));
const rowsExpr=popup.match(/readonly property int rowsToShow: ([^\n]+)/)[1];
const rowsToShow=new Function("maxVisibleSlots","favoritesOpen","categoryOptions","visibleCount","return "+rowsExpr);
for (const count of [0,1,11,512])
    assert.equal(rowsToShow(20,true,()=>Array(11),count),11);
assert.equal(rowsToShow(20,false,()=>Array(11),3),3);
assert.equal(popup.split("LauncherFavoriteActions {").length,3);
assert(popup.includes("launcher.selectApplication(modelData)"));
assert(popup.includes("return showCategoryPanel ? appsForCategory() : categoryOptions()"));
assert(store.includes('category: "plasma-smartbar-v01-launcher-favorites"'));
assert(store.includes('settings.setValue("desktopIds", JSON.stringify(next))'));
assert(store.includes("settings.sync()"));
assert(menu.includes("acceptedButtons: Qt.RightButton"));
assert(menu.includes("favoriteMenu.targetId === actions.desktopId"));
assert(menu.includes('"Añadir a favoritos"') && menu.includes('"Quitar de favoritos"'));
if(process.argv[2]){
    const dir=path.resolve(process.argv[2]);
    fs.mkdirSync(dir,{recursive:true});
    fs.copyFileSync(path.join(ui,"LauncherFavorites.js"),path.join(dir,"LauncherFavorites.js"));
    // Qt <6.5 uses the older QSettings-backed QML adapter only in this fixture.
    const old=process.argv[3]==="legacy";
    const source=old?store.replace("import QtCore","import Qt.labs.settings").replace("location: store.settingsLocation",'fileName: store.settingsLocation.toString().replace(/^file:\\/\\//, "")'):store;
    fs.writeFileSync(path.join(dir,"LauncherFavoritesStore.qml"),source);
    for(const phase of ["write","read"]){
        const body=phase==="write"?`
            compare(JSON.stringify(favorites.ids),"[]")
            verify(favorites.update("brave.desktop",true))
            verify(!favorites.update("brave.desktop",true))
            verify(favorites.update("org.kde.konsole.desktop",true))
            verify(!favorites.update("../bad.desktop",true))
            verify(favorites.update("temporary.desktop",true))
            verify(favorites.update("temporary.desktop",false))
            favorites.writable=false
            verify(!favorites.update("brave.desktop",false))
            compare(JSON.stringify(favorites.ids),'["brave.desktop","org.kde.konsole.desktop"]')
        `:`
            compare(JSON.stringify(favorites.ids),'["brave.desktop","org.kde.konsole.desktop"]')
            const rows=favorites.rows([{desktopId:"org.kde.konsole.desktop",name:"Konsole"},{desktopId:"brave.desktop",name:"Brave actualizado"}])
            compare(rows[0].name,"Brave actualizado")
            compare(rows[1].name,"Konsole")
            compare(favorites.rows([{desktopId:"brave.desktop",name:"Brave"}]).length,1)
            compare(favorites.ids.length,2)
        `;
        fs.writeFileSync(path.join(dir,"tst_"+phase+".qml"),`import QtQuick
import QtTest
Item {
    width: 100; height: 100
    LauncherFavoritesStore {
        id: favorites
        writable: true
        settingsLocation: Qt.resolvedUrl("favorites.ini")
    }
    TestCase {
        name: "LauncherFavorites_`+phase+`"
        when: windowShown
        function test_persistence() {`+body+`}
    }
}
`);
    }
}
console.log("LAUNCHER_FAVORITES: ID seguro, deduplicación, límite, catálogo vivo, alta/baja y contrato de persistencia.");
