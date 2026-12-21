// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const ui=path.resolve(__dirname,"../package/contents/ui");
const read=n=>fs.readFileSync(path.join(ui,n),"utf8");
const popup=read("SoLauncherPopup.qml"),columns=read("LauncherColumns.qml"),host=read("SmartBarContent.qml"),settings=read("SoledadSettings.qml"),behavior=read("SoledadBehaviorPage.qml"),sync=read("SoledadSettingsSync.js");
assert.match(popup,/onQuickIdsChanged: launcher\.refreshQuickAccess\(\)/);
assert.match(popup,/quickAccess\.entries = favoriteStore\.quickRows\(currentApplications\)/);
assert.doesNotMatch(popup,/entries:\s*favoriteStore\.quickRows\(/);
const runtime={};
vm.runInNewContext(read("RuntimeAppearance.js").replace(/^\.pragma library\s*/,""),runtime);
assert.match(popup,/contentItem: LauncherColumns \{/);
assert.match(columns,/primaryWidth: expanded \? Math.max\(0, \(width - laneGap\) \/ 2\)/);
assert.equal((columns.match(/clip: true/g)||[]).length,2);
assert.match(popup,/Binding \{\s*target: action.contentItem\s*property: "scale"/);
assert.equal((popup.match(/magnifyRow: true/g)||[]).length,2);
assert(matchCount("magnificationEnabled: launcher.launcherListMotion")===2);
assert(matchCount("magnificationEnabled: launcher.launcherCarouselMotion")===1);
function matchCount(s){return popup.split(s).length-1}
const names=["launcherListMotion","launcherCarouselMotion","trayIconMotion"];
const state=Object.fromEntries(names.map(k=>[k,true]));
const editor={...state,baselineLoaded:true,lastAppliedSettings:{...state},editableSettingsKeys:names,preferenceCopy:(_,v)=>v};
for(const k of names) {
    assert(host.includes("property bool "+k+": true"));
    assert(settings.includes("property bool "+k+": true"));
    assert(settings.includes('"'+k+'"'));
    assert(sync.includes("settings."+k+" = host."+k));
    assert(behavior.includes("checked: settings."+k));
    assert(runtime.themeBehaviorKeys.includes(k));
    editor[k]=false;
    const key=runtime.savedKey(k);
    const patch=runtime.captureChanges(editor);
    assert.equal(JSON.stringify(patch),JSON.stringify({[key]:false}));
    runtime.applyToBar(state,patch);
    assert.equal(state[k],false);
    runtime.applyToBar(state,{[key]:"true"});
    assert.equal(state[k],false,"reject string");
    for(const other of names.filter(n=>n!==k)) assert.equal(state[other],true);
    runtime.applyToBar(state,{[key]:true});
    editor[k]=true;
}
const theme={version:1};
for(const name of runtime.visualKeys) theme[runtime.editorNames[name]||name]=false;
const patch=runtime.themeToPatch(theme);
assert(patch);
for(const n of names) assert(!(runtime.savedKey(n) in patch),"theme must not change personal motion");
assert.match(read("SystemTrayRealView.qml"),/magnificationEnabled: realTray.magnificationEnabled/);
assert.match(read("LayerShellTraySecondary.qml"),/magnificationEnabled: panel.appearanceHost.trayIconMotion !== false/);
console.log("LAUNCHER_SURFACE_MOTION: stable clipped columns, independent defaults, persistence mapping, strict booleans, themes isolated.");
if(process.argv[2]) {
    const dir=path.resolve(process.argv[2]),legacySettings=process.argv[3]==="legacy",legacyPopup=process.argv[4]==="legacy-popup";
    fs.mkdirSync(dir,{recursive:true});
    const files=["SoLauncherPopup.qml","LauncherColumns.qml","LauncherQuickAccess.qml","LauncherQuickCarousel.js","LauncherModeLabel.qml","LauncherFavoritesStore.qml","LauncherFavorites.js","LauncherFavoriteActions.qml","LauncherFavoriteDrag.qml","LauncherFileSelection.js","LauncherFileGeometry.js","LauncherKeyboard.js","LauncherFileThumbnail.qml","LauncherFileSettingsDialog.qml","IslandPopupSurface.qml","OutlineStyle.qml","SoActivityOutline.qml"];
    for(const n of files){
        let s=read(n);
        if(legacyPopup) {
            s=s.replace(/    popupType: layerSurfaceHosted \? QQC2.Popup.Item :\n[^\n]+\n/,"");
            s=s.replace(/^\s*(?:popup\.)?popupType: QQC2.Popup.Item\s*$/gm,"");
        }
        // Qt 6.4 exposes AnimatedImage.sourceSize read-only. The dormant Files
        // thumbnail is not under test; omit only this assignment in the adapter.
        if(legacyPopup && n==="LauncherFileThumbnail.qml")
            s=s.replace(/(AnimatedImage \{[\s\S]*?)\n\s*sourceSize: Qt.size\(192,144\)/,"$1");
        if(legacySettings && n==="LauncherFavoritesStore.qml") {
            s=s.replace("import QtCore","import Qt.labs.settings").replace("location: store.settingsLocation","fileName: store.settingsLocation.toString().replace(/^file:\\/\\//, \"\")");
        }
        if(legacySettings && n==="SoLauncherPopup.qml")
            s=s.replace("import QtCore\n","").replace("StandardPaths.writableLocation(StandardPaths.HomeLocation)",'Qt.resolvedUrl(".")');
        if(n==="SoLauncherPopup.qml")
            s=s.replace("        id: favoriteStore","        id: favoriteStore\n        settingsLocation: Qt.resolvedUrl(\"fixture-favorites.ini\")");
        fs.writeFileSync(path.join(dir,n),s);
    }
    fs.writeFileSync(path.join(dir,"tst_launcher_surface.qml"),`import QtQuick
import QtTest
Item {
    id: fixture
    width: 1150; height: 880
    property var catalog: Array.from({length: 10}, function(_,i) {
        return {desktopId:"fixture"+i+".desktop", name:i===9 ? "A very long installed application name for maximum launcher column measurement and fixed geometry" : "App "+i, category:"Internet", icon:"applications-internet"}
    })
    SoLauncherPopup {
        id: popup
        parent: fixture
        x: 8; y: 8
        availableScreenWidth: 1150
        popupHeightLimit: 760
        realLaunchEnabled: true
        layerSurfaceHosted: true
        installedApplications: fixture.catalog
        catalogIsReal: true
    }
    TestCase {
        name: "LauncherSurfaceMotion"
        when: windowShown
        function child(name) { return findChild(popup.contentItem,name) }
        function contained(item,lane) {
            const pt=item.mapToItem(lane,0,0)
            verify(pt.x >= -1 && pt.x + item.width <= lane.width + 1,
                item.objectName+" overflows lane: "+pt.x+" + "+item.width+" > "+lane.width)
        }
        function checkHeader() {
            const primary=popup.contentItem.primaryLane
            const mode=child("launcherModeRow"), carousel=child("launcherQuickAccess")
            const search=child("launcherSearchInput")
            const apps=child("launcherAppsModeLabel"), files=child("launcherFilesModeLabel")
            for (const label of [apps,files]) {
                contained(label,primary)
                const glyph=findChild(label,"launcherModeGlyph")
                verify(glyph.width >= glyph.implicitWidth, label.objectName+" text width")
                verify(!glyph.truncated, label.objectName+" text truncated")
                verify(label.width >= label.implicitWidth, label.objectName+" slot narrowed")
            }
            verify(carousel.visible)
            contained(carousel,primary)
            const cp=carousel.mapToItem(primary,0,0), sp=search.mapToItem(primary,0,0)
            verify(cp.y + carousel.height <= sp.y+1, "carousel overlaps search")
            const view=findChild(carousel,"quickAccessViewport")
            tryVerify(function(){return view.itemAtIndex(0)!==null})
            const tile=view.itemAtIndex(0), icon=findChild(tile,"quickAccessIcon")
            verify(icon.width >= 33, "peak icon too small: "+icon.width)
            return carousel.width
        }
        function checkColumns() {
            const c=popup.contentItem, primary=c.primaryLane, category=c.categoryLane
            compare(Math.abs(primary.width-category.width)<0.01,true)
            verify(primary.x+primary.width<=category.x+0.01 || category.x+category.width<=primary.x+0.01)
            compare(primary.height,category.height)
            verify(primary.clip && category.clip)
            contained(child("launcherModeRow"),primary)
            contained(child("launcherQuickAccess"),primary)
            contained(child("launcherSearchInput"),primary)
            contained(child("launcherAppsList"),category)
            checkHeader()
        }
        function populateQuickAccess(bar) {
            // Exercise the real store-to-entries change path rather than replacing it.
            for (const entry of fixture.catalog) bar.pinRequested(entry.desktopId)
            tryVerify(function(){return bar.entries.length===fixture.catalog.length})
        }
        function test_reconcile_entries() {
            popup.open()
            popup.resetAndFocus()
            tryCompare(popup,"opened",true)
            const bar=child("launcherQuickAccess")
            populateQuickAccess(bar)
            tryVerify(function(){return bar.focusQuickAccess()})
            const last=fixture.catalog[fixture.catalog.length-1].desktopId
            bar.selectIndex(bar.entries.length-1,1)
            compare(bar.selectedId,last)
            bar.removeRequested(last)
            tryVerify(function(){return bar.entries.length===fixture.catalog.length-1 && bar.selectedIndex>=0})
            compare(bar.selectedId,bar.entries[0].desktopId)
            bar.pinRequested(last)
            tryVerify(function(){return bar.entries.length===fixture.catalog.length && bar.entries[bar.entries.length-1].desktopId===last})
            console.log("QUICK_ACCESS_ENTRIES: live store updates, remove selected, recover focus, repin")
            popup.close()
        }
        function test_surface() {
            popup.open()
            popup.resetAndFocus()
            tryCompare(popup,"opened",true)
            const carousel=child("launcherQuickAccess"), main=child("launcherCategoryList")
            verify(carousel !== null && main !== null)
            populateQuickAccess(carousel)
            tryVerify(function(){return main.itemAtIndex(0)!==null && carousel.width>0})
            const cat=main.itemAtIndex(0)
            mouseMove(cat,cat.width/2,cat.height/2)
            wait(110)
            const early=cat.rowVisualScale
            verify(early>1 && early<1.14,"gradual row: "+early)
            tryCompare(cat,"rowVisualScale",1.14)
            tryCompare(cat.contentItem,"scale",1.14)
            const originalWidth=cat.width, originalHeight=cat.height
            mouseClick(cat)
            tryCompare(popup,"showCategoryPanel",true)
            tryVerify(function(){return popup.contentItem.categoryLane.width>0})
            wait(120)
            checkColumns()
            verify(Math.abs(cat.width-originalWidth)<=5, "only the standard two-column width adjustment")
            compare(cat.height,originalHeight)
            const apps=child("launcherAppsList")
            tryVerify(function(){return apps.itemAtIndex(0)!==null})
            const app=apps.itemAtIndex(0)
            mouseMove(app,app.width/2,app.height/2)
            tryCompare(app,"rowVisualScale",1.14)
            popup.launcherListMotion=false
            tryCompare(app,"rowVisualScale",1)
            compare(carousel.magnificationEnabled,true)
            const viewport=findChild(carousel,"quickAccessViewport")
            tryVerify(function(){return viewport.itemAtIndex(0)!==null})
            const tile=viewport.itemAtIndex(0), tileIcon=findChild(tile,"quickAccessIcon")
            mouseMove(tile,tile.width/2,tile.height/2)
            tryCompare(tileIcon,"scale",1)
            popup.launcherCarouselMotion=false
            compare(carousel.magnificationEnabled,false)
            tryCompare(tileIcon,"scale",0.55)
            mouseMove(app,app.width/2,app.height/2)
            popup.launcherListMotion=true
            tryCompare(app,"rowVisualScale",1.14)
            compare(carousel.magnificationEnabled,false)
            popup.categoryLayout=1
            wait(120)
            checkColumns()
            // The popup remains a single lane in Files mode.
            popup.setLauncherFilesMode(true)
            tryCompare(popup,"showCategoryPanel",false)
            tryVerify(function(){return popup.contentItem.categoryLane.width===0})
            compare(popup.contentItem.primaryLane.width,popup.contentItem.width)
            wait(100)
            const expandedWidth=checkHeader()
            verify(expandedWidth > 150, "expanded Files must use its spare width")
            verify(!carousel.accepting)
            popup.resetAndFocus()
            popup.setLauncherFilesMode(true)
            wait(100)
            checkHeader()
            popup.setLauncherFilesMode(false)
            wait(100)
            checkHeader()
            console.log("LAUNCHER_SURFACE: row110="+early+" peak=1.14, both orders, fixed lanes, independent motion")
            popup.close()
        }
        function test_tight_header() {
            popup.launcherCarouselMotion=true
            popup.launcherListMotion=true
            popup.primaryWidth=285
            popup.categoryWidth=285
            popup.open()
            popup.resetAndFocus()
            tryCompare(popup,"opened",true)
            const bar=child("launcherQuickAccess")
            populateQuickAccess(bar)
            wait(120)
            const narrowWidth=checkHeader()
            const narrowCount=bar.visibleCount
            const mode=child("launcherModeRow")
            verify(mode.height > mode.controlHeight,"carousel must wrap rather than compress text")
            compare(popup.width,285)
            const view=findChild(bar,"quickAccessViewport")
            const tile=view.itemAtIndex(0), icon=findChild(tile,"quickAccessIcon")
            mouseMove(child("launcherSearchInput"),12,12)
            tryCompare(icon,"scale",0.55)
            mouseMove(tile,tile.width/2,tile.height/2)
            wait(110)
            verify(icon.scale>0.55 && icon.scale<1)
            tryCompare(icon,"scale",1)
            verify(icon.width*icon.scale >= 33)
            const peak=icon.width*icon.scale
            popup.setLauncherFilesMode(true)
            wait(120)
            checkHeader()
            verify(bar.visible && !bar.accepting)
            popup.setLauncherFilesMode(false)
            wait(120)
            checkHeader()
            popup.chooseCategory("Internet")
            wait(120)
            checkColumns()
            popup.setLauncherFilesMode(true)
            wait(120)
            const wide=checkHeader()
            verify(wide>narrowWidth,"expanded Files should expose more shortcuts")
            verify(bar.visibleCount>narrowCount,"expanded Files must show additional slots")
            compare(bar.visibleCount,fixture.catalog.length)
            console.log("LAUNCHER_HEADER: narrow="+narrowWidth+" expanded="+wide+" slots="+narrowCount+"->"+bar.visibleCount+" peak="+peak)
            popup.close()
        }
    }
}
`);
}
