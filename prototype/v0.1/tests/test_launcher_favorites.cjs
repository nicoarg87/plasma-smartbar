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
same(ctx.move(ids,ids[1],ids[0],true),[ids[1],ids[0]]);
same(ctx.move(ids,ids[0],ids[1],false),[ids[1],ids[0]]);
same(ctx.move(ids,ids[0],"missing.desktop",true),ids);
same(ctx.move(ids,ids[0],ids[0],true),ids);
same(ctx.move([ids[0],"offline.desktop",ids[1]],ids[1],ids[0],true),[ids[1],ids[0],"offline.desktop"]);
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
const star=popup.slice(popup.indexOf('objectName: "launcherFavoritesButton"'),popup.indexOf("LauncherQuickAccess {",popup.indexOf('objectName: "launcherFavoritesButton"')));
for(const token of ['text: "Favoritos"','text: "★"','font.bold: true','style: Text.Outline','styleColor: "#14181c"', 'scale: launcher.launcherCarouselMotion && (favoritesButton.hovered || favoritesButton.visualFocus) ? 1.6 : 1','"#ffcf66"','Behavior on scale','duration: 450','velocity: -1','reversingMode: SmoothedAnimation.Eased','horizontalAlignment: Text.AlignHCenter','verticalAlignment: Text.AlignVCenter'])
    assert(star.includes(token), "missing star visibility contract: " + token);
assert(!star.includes('text: "☆"'));
assert(popup.indexOf("id: launcherTitle") < popup.indexOf("id: modeSelector"));
assert(popup.indexOf("id: modeSelector") < popup.indexOf('objectName: "launcherFavoritesButton"'));
const modeRow=popup.slice(popup.indexOf("id: modeSelector"),popup.indexOf("id: searchInput"));
assert(modeRow.indexOf("id: appsModeLabel") < modeRow.indexOf("id: appFileSwitch"));
assert(modeRow.indexOf("id: appFileSwitch") < modeRow.indexOf("id: filesModeLabel"));
assert(modeRow.indexOf("id: filesModeLabel") < modeRow.indexOf('objectName: "launcherFavoritesButton"'));
assert(modeRow.indexOf('objectName: "launcherFavoritesButton"') < modeRow.indexOf("LauncherQuickAccess {"));
assert(star.includes("height: modeSelector.controlHeight"));
assert(star.includes("width: appFileSwitch.implicitHeight"));
assert(!modeRow.includes("labelFactor"));
assert.equal((popup.match(/LauncherFavoriteActions\s*\{[^}]*surfaceColor: launcher\.islandColor[^}]*\}/g)||[]).length,2);
for (const bound of ["preferred","minimum","maximum"])
    assert(popup.includes("Layout."+bound+"Height: implicitHeight"));
assert(popup.includes('text: launcher.favoritesOpen ? "Favoritos" : "Launcher de aplicaciones"'));
assert(popup.includes("readonly property bool showCategoryPanel: !filesMode && !favoritesOpen && selectedCategory.length > 0"));
assert(popup.includes("model: launcher.favoritesOpen ? launcher.favoriteRows()"));
assert(popup.includes("visible: launcher.favoritesOpen && categoryList.count === 0"));
assert(popup.includes("if (launcher.favoritesOpen || searchInput.text.trim())"));
assert(!popup.includes("favoritesCategory") && !popup.includes("effectiveCategoryLayout"));
assert(popup.includes("categoryOnRight: launcher.categoryLayout === 0"));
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
assert(menu.includes("menuComponent.createObject(actions, {targetId: actions.desktopId})"));
assert(menu.includes("if (!actions.enabled || actions.activeMenu)"));
assert(menu.includes("favoriteMenu.destroy()"));
assert(menu.includes("actions.activeMenu = null"));
assert(menu.indexOf("Component {") < menu.indexOf("QQC2.Menu {"));
assert(menu.includes("favoriteMenu.targetId === actions.desktopId"));
assert(menu.includes('"Añadir a favoritos"') && menu.includes('"Quitar de favoritos"'));
for(const token of ["property color surfaceColor:", "readonly property color panelColor: Qt.rgba", "color: favoriteMenu.panelColor", "implicitWidth: Math.max(180,", "font.pixelSize: 14", "implicitHeight: Math.max(34,", 'color: favoriteCommand.enabled ? "#ffffff" : "#d1d5db"'])
    assert(menu.includes(token), "missing menu visibility contract: " + token);
for(const channel of ["r","g","b"])
    assert(menu.includes("0.10 + 0.16 * actions.surfaceColor."+channel));
// The brightest allowed theme channel still has >9:1 white contrast.
const linear = x => x <= .04045 ? x/12.92 : Math.pow((x+.055)/1.055,2.4);
assert(1.05/(linear(.26)+.05)>9);
if(process.argv[2]){
    const dir=path.resolve(process.argv[2]);
    fs.mkdirSync(dir,{recursive:true});
    fs.copyFileSync(path.join(ui,"LauncherFavorites.js"),path.join(dir,"LauncherFavorites.js"));
    // Qt <6.5 uses the older QSettings-backed QML adapter only in this fixture.
    const old=process.argv[3]==="legacy";
    const source=old?store.replace("import QtCore","import Qt.labs.settings").replace("location: store.settingsLocation",'fileName: store.settingsLocation.toString().replace(/^file:\\/\\//, "")'):store;
    fs.writeFileSync(path.join(dir,"LauncherFavoritesStore.qml"),source);
    // Qt <6.8 has only in-scene popups; omit the newer selector in that fixture only.
    const menuSource=process.argv[4]==="legacy-popup"?menu.replace(/^\s*popupType: QQC2\.Popup\.Item\s*$/m,""):menu;
    fs.writeFileSync(path.join(dir,"LauncherFavoriteActions.qml"),menuSource);
    fs.writeFileSync(path.join(dir,"tst_menu_lazy.qml"),"import QtQuick\nimport QtQuick.Controls as QQC2\nimport QtTest\nItem {\n    width: 320; height: 240\n    QtObject {\n        id: favoriteStore\n        property bool writable: true\n        property var ids: []\n        property int updates: 0\n        function contains(id) { return ids.indexOf(id) >= 0 }\n        function update(id, add) {\n            updates++\n            ids = add ? [id] : []\n        }\n    }\n    QQC2.Button {\n        id: button\n        x: 12; y: 12; width: 120; height: 32\n        property int launches: 0\n        text: \"Brave\"\n        onClicked: launches++\n        LauncherFavoriteActions {\n            id: actions\n            anchors.fill: parent\n            entry: ({desktopId: \"brave.desktop\"})\n            store: favoriteStore\n            surfaceColor: \"#ffffff\"\n        }\n    }\n    LauncherFavoriteActions {\n        id: category\n        x: 12; y: 60; width: 120; height: 32\n        entry: \"Internet\"\n        store: favoriteStore\n    }\n    TestCase {\n        name: \"LauncherFavoriteMenuLazy\"\n        when: windowShown\n        function openMenu() {\n            mouseClick(actions, 15, 15, Qt.RightButton)\n            tryVerify(function() { return actions.activeMenu !== null && actions.activeMenu.opened })\n            return actions.activeMenu\n        }\n        function test_lifecycle() {\n            compare(actions.activeMenu, null)\n            compare(category.activeMenu, null)\n            mouseClick(category, 15, 15, Qt.RightButton)\n            compare(category.activeMenu, null)\n            mouseClick(button, 15, 15, Qt.LeftButton)\n            compare(button.launches, 1)\n            compare(actions.activeMenu, null)\n            let menu = openMenu()\n            compare(menu.itemAt(0).text, \"Añadir a favoritos\")\n            tryVerify(function() { return menu.width >= 180 && menu.itemAt(0).height >= 34 })\n            compare(menu.background.color.a, 1)\n            verify(menu.background.color.r <= 0.27 && menu.background.color.g <= 0.27 && menu.background.color.b <= 0.27)\n            compare(menu.itemAt(0).contentItem.text, \"Añadir a favoritos\")\n            compare(menu.itemAt(0).contentItem.color, Qt.rgba(1,1,1,1))\n            verify(menu.itemAt(0).contentItem.width >= menu.itemAt(0).contentItem.paintedWidth)\n            mouseClick(menu.itemAt(0))\n            tryCompare(favoriteStore, \"updates\", 1)\n            tryCompare(actions, \"activeMenu\", null)\n            verify(favoriteStore.contains(\"brave.desktop\"))\n            menu = openMenu()\n            compare(menu.itemAt(0).text, \"Quitar de favoritos\")\n            mouseClick(menu.itemAt(0))\n            tryCompare(favoriteStore, \"updates\", 2)\n            tryCompare(actions, \"activeMenu\", null)\n            verify(!favoriteStore.contains(\"brave.desktop\"))\n            menu = openMenu()\n            actions.entry = ({desktopId: \"other.desktop\"})\n            verify(!menu.itemAt(0).enabled)\n            menu.close()\n            tryCompare(actions, \"activeMenu\", null)\n            compare(favoriteStore.updates, 2)\n            actions.entry = ({desktopId: \"brave.desktop\"})\n            favoriteStore.writable = false\n            mouseClick(button, 15, 15, Qt.RightButton)\n            compare(actions.activeMenu, null)\n            compare(favoriteStore.updates, 2)\n            compare(button.launches, 1)\n        }\n    }\n}\n");
    // Render the production star control in a real Qt row, with a minimal
    // fixture host and the standard Button base (no Plasma dependencies).
    const starStart=popup.lastIndexOf("LauncherActionButton {",popup.indexOf('objectName: "launcherFavoritesButton"'));
    const starEnd=popup.indexOf("LauncherQuickAccess {",starStart);
    assert(starStart>=0 && starEnd>starStart);
    const starSource=popup.slice(starStart,starEnd) .replace("LauncherActionButton {","QQC2.Button {\n                    hoverEnabled: true").replaceAll("favoritesButton","fixtureStar").replace("height: modeSelector.controlHeight","height: appFileSwitch.implicitHeight").replace("padding: 0","anchors.verticalCenter: parent.verticalCenter\n                    padding: 0");
    const fixturePath=path.join(dir,"tst_menu_lazy.qml");
    const originalFixture=fs.readFileSync(fixturePath,"utf8");
    const fixture=originalFixture
        .replace("import QtTest\nItem {\n","import QtTest\nimport QtQuick.Layouts\nItem {\n    id: launcher\n    property bool favoritesOpen: false\n    property bool launcherCarouselMotion: true\n    function toggleFavorites() { favoritesOpen = !favoritesOpen }\n")
        .replace("    TestCase {\n", "    Row {\n        id: fixtureModeRow\n        x: 12; y: 120; width: 285; height: 30; spacing: 5\n        QQC2.Label { id: fixtureAppsLabel; text: \"Aplicaciones\"; width: implicitWidth; height: implicitHeight; anchors.verticalCenter: parent.verticalCenter }\n        QQC2.Switch { id: appFileSwitch; implicitWidth: 58; implicitHeight: 30; width: implicitWidth; height: implicitHeight; anchors.verticalCenter: parent.verticalCenter }\n        QQC2.Label { id: fixtureFilesLabel; text: \"Archivos\"; width: implicitWidth; height: implicitHeight; anchors.verticalCenter: parent.verticalCenter }\n        "+starSource+"\n    }\n    SignalSpy { id: starMotion; target: fixtureStar.contentItem; signalName: \"scaleChanged\" }\n    TestCase {\n")
        .replace("        function test_lifecycle() {","        function test_star_alignment() {\n            favoriteStore.writable = true\n            tryCompare(fixtureStar, \"height\", appFileSwitch.height)\n            compare(fixtureStar.width, appFileSwitch.implicitHeight)\n            compare(fixtureStar.y + fixtureStar.height/2, appFileSwitch.y + appFileSwitch.height/2)\n            compare(fixtureAppsLabel.x, 0)\n            verify(fixtureAppsLabel.x < appFileSwitch.x && appFileSwitch.x < fixtureFilesLabel.x)\n            verify(fixtureFilesLabel.x + fixtureFilesLabel.width <= fixtureStar.x)\n            verify(fixtureStar.x + fixtureStar.width < fixtureModeRow.width)\n            compare(fixtureStar.contentItem.text, \"★\")\n            mouseMove(button,20,15)\n            tryCompare(fixtureStar.contentItem, \"scale\", 1)\n            compare(fixtureStar.contentItem.color, Qt.rgba(1,1,1,1))\n            starMotion.clear()\n            mouseMove(fixtureStar,fixtureStar.width/2,fixtureStar.height/2)\n            wait(110)\n            const early=fixtureStar.contentItem.scale\n            verify(early>1 && early<1.48, \"star must still be growing at 110 ms: \"+early)\n            tryCompare(fixtureStar.contentItem, \"scale\", 1.6)\n            verify(starMotion.count > 1)\n            compare(fixtureStar.contentItem.color, Qt.rgba(1,207/255,102/255,1))\n            compare(fixtureStar.height, 30)\n            const switchX = appFileSwitch.x\n            mouseClick(fixtureStar)\n            verify(launcher.favoritesOpen)\n            compare(fixtureStar.contentItem.color, Qt.rgba(1,207/255,102/255,1))\n            compare(appFileSwitch.x, switchX)\n            mouseClick(fixtureStar)\n            verify(!launcher.favoritesOpen)\n            mouseMove(button,20,15)\n            wait(110)\n            const returnEarly=fixtureStar.contentItem.scale\n            verify(returnEarly>1.12 && returnEarly<1.6, \"star must return gradually: \"+returnEarly)\n            tryCompare(fixtureStar.contentItem, \"scale\", 1)\n            compare(fixtureStar.contentItem.color, Qt.rgba(1,1,1,1))\n            console.log(\"STAR_MOTION: at110=\"+early+\" return110=\"+returnEarly)\n        }\n        function test_lifecycle() {");
    assert(fixture.includes("id: fixtureStar") && fixture.includes("function test_star_alignment()"));
    fs.writeFileSync(fixturePath,fixture);
    for(const phase of ["write","read"]){
        const body=phase==="write"?`
            compare(JSON.stringify(favorites.ids),"[]")
            verify(favorites.update("brave.desktop",true))
            verify(!favorites.update("brave.desktop",true))
            verify(favorites.update("org.kde.konsole.desktop",true))
            verify(favorites.updateQuick("brave.desktop",true))
            verify(!favorites.updateQuick("brave.desktop",true))
            verify(!favorites.updateQuick("missing.desktop",true))
            verify(favorites.updateQuick("dolphin.desktop",true))
            verify(!favorites.contains("dolphin.desktop"))
            verify(!favorites.updateQuick("dolphin.desktop",true))
            verify(favorites.updateQuick("org.kde.konsole.desktop",true))
            verify(favorites.moveQuick("org.kde.konsole.desktop","brave.desktop",true))
            verify(!favorites.moveQuick("org.kde.konsole.desktop","missing.desktop",true))
            verify(!favorites.moveQuick("org.kde.konsole.desktop","brave.desktop",true))
            verify(!favorites.updateQuick("../unsafe.desktop",true))
            verify(!favorites.update("../bad.desktop",true))
            verify(favorites.update("temporary.desktop",true))
            verify(favorites.update("temporary.desktop",false))
            favorites.writable=false
            verify(!favorites.update("brave.desktop",false))
            verify(!favorites.updateQuick("brave.desktop",false))
            verify(!favorites.moveQuick("brave.desktop","org.kde.konsole.desktop",true))
            compare(JSON.stringify(favorites.quickIds),\'["org.kde.konsole.desktop","brave.desktop","dolphin.desktop"]\')
            compare(JSON.stringify(favorites.ids),'["brave.desktop","org.kde.konsole.desktop"]')
        `:`
            compare(JSON.stringify(favorites.ids),'["brave.desktop","org.kde.konsole.desktop"]')
            const rows=favorites.rows([{desktopId:"org.kde.konsole.desktop",name:"Konsole"},{desktopId:"brave.desktop",name:"Brave actualizado"}])
            compare(rows[0].name,"Brave actualizado")
            compare(rows[1].name,"Konsole")
            compare(favorites.rows([{desktopId:"brave.desktop",name:"Brave"}]).length,1)
            compare(favorites.ids.length,2)
            compare(JSON.stringify(favorites.quickIds),\'["org.kde.konsole.desktop","brave.desktop","dolphin.desktop"]\')
            compare(favorites.quickRows([{desktopId:"brave.desktop",name:"Brave actualizado"}])[0].name,"Brave actualizado")
            verify(!favorites.contains("dolphin.desktop"))
            verify(favorites.updateQuick("brave.desktop",false))
            compare(JSON.stringify(favorites.quickIds),\'["org.kde.konsole.desktop","dolphin.desktop"]\')
            compare(favorites.ids.length,2)
        `;
        fs.writeFileSync(path.join(dir,"tst_"+phase+".qml"),`import QtQuick
import QtTest
Item {
    width: 100; height: 100
    LauncherFavoritesStore {
        id: favorites
        writable: true
        catalog: [{desktopId:"brave.desktop"},{desktopId:"org.kde.konsole.desktop"},{desktopId:"dolphin.desktop"}]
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
