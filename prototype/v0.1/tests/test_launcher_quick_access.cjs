// SPDX-License-Identifier: MIT
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), vm = require("node:vm");
const ui = path.resolve(__dirname,"../package/contents/ui");
const read = name => fs.readFileSync(path.join(ui,name),"utf8");
const popup = read("SoLauncherPopup.qml"), store = read("LauncherFavoritesStore.qml"),
    strip = read("LauncherQuickAccess.qml"), drag = read("LauncherFavoriteDrag.qml");
const row = popup.slice(popup.indexOf("id: modeSelector"),popup.indexOf("id: searchInput"));
assert.match(row,/objectName: "launcherFavoritesButton"[\s\S]*?LauncherQuickAccess \{[\s\S]*?id: quickAccess/);
assert.match(row,/inlineBudget: Math.max\(0, mainColumn.width/);
assert.match(row,/width: Math.min\(naturalWidth, modeSelector.carouselBudget\)/);
assert.match(row,/minimumCarouselWidth: Math.min\(quickAccess.naturalWidth, 94\)/);
assert(!row.includes("labelFactor"));
assert.match(row,/useWideFilesCarousel: launcher.filesMode && launcher.expandedCanvas/);
assert.match(row,/visible: entries.length > 0 \|\| \(!launcher.filesMode && favoriteStore.writable\)/);
assert.match(row,/onPinRequested: function\(desktopId\) \{ favoriteStore.updateQuick\(desktopId, true\) \}/);
assert.match(row,/onRemoveRequested: function\(desktopId\) \{ favoriteStore.updateQuick\(desktopId, false\) \}/);
assert.match(row,/onLaunchRequested: function\(entry\) \{ launcher.selectApplication\(entry\) \}/);
const dragSources=popup.match(/LauncherFavoriteDrag \{[\s\S]*?\n\s*\}/g);
assert.equal(dragSources.length,2);
for(const source of dragSources) {
    assert.match(source,/enabled: favoriteStore.canPin\(desktopId\)/);
    assert.match(source,/dropTarget: quickAccess/);
}
assert.match(popup,/catalog: launcher.currentApplications/);
assert.match(row,/accepting: !launcher.filesMode && favoriteStore.writable/);
assert.match(row,/entries.length > 0 \|\|/);
assert.match(store,/settings.setValue\("quickDesktopIds", JSON.stringify\(next\)\)/);
assert.match(store,/\(add && !canPin\(id\)\)/);
assert.match(store,/catalog.some\(entry => entry && entry.desktopId === id\)/);
assert.match(strip,/orientation: ListView.Horizontal/);
assert.match(strip,/interactive: false/);
assert.match(strip,/model: strip.displayRows/);
assert.match(strip,/WheelHandler \{/);
assert.match(strip,/animatedScale: strip.magnificationEnabled \? Carousel.waveScale\(shortcut.index, strip.emphasisCenter\) : 0.55/);
assert.match(strip,/Carousel.waveCenter\(mouseX, strip.cellSize, strip.pitch, strip.displayRows.length\)/);
assert.match(strip,/pointer.hoverCenter >= 0 \? pointer.hoverCenter : keyboardSlot/);
assert.match(strip,/Math.abs\(strip.emphasisSlot - index\) === 1/);
assert.match(strip,/Behavior on animatedScale \{[\s\S]*?SmoothedAnimation \{[\s\S]*?duration: 450[\s\S]*?velocity: -1[\s\S]*?reversingMode: SmoothedAnimation.Eased/);
assert.match(strip,/cursorShape: Qt.ArrowCursor/);
assert.match(drag,/cursorShape: Qt.ArrowCursor/);
assert.doesNotMatch(strip,/Qt.OpenHandCursor|Qt.ClosedHandCursor/);
assert.match(strip,/minimumCellSize: 26/);
assert.match(strip,/arrowWidth: overflow \? \(width >= 66 \? 12/);
assert.match(strip,/\(view.width - \(visibleCount - 1\) \* 2\) \/ visibleCount/);
assert.match(strip,/keyboardEmphasis && keyboardSlot >= 0/);
assert.match(strip,/Carousel.reveal\(chosen, firstIndex, entries.length, visibleCapacity/);
assert.match(popup,/event.key === Qt.Key_F6 && quickAccess.visible/);
assert.match(strip,/event.accepted = true/);
assert.match(strip,/objectName: "quickAccessPrevious"/);
assert.match(strip,/objectName: "quickAccessNext"/);
assert.match(drag,/if \(dragging\)\s*dropTarget.acceptDrop/);
assert.match(drag,/onCanceled: resetDrag\(\)/);
assert.match(popup,/width: filesMode \? FileGeometry.fileWidth\(primaryWidth,[\s\S]*?\(showCategoryPanel \? primaryWidth \+ categoryWidth \+ 1 : primaryWidth\)/);
assert.match(popup,/height: filesMode \? FileGeometry.fileHeight/);
assert.match(strip,/moveRequested\(id, target.desktopId, before\)/);
assert.match(row,/favoriteStore.moveQuick\(desktopId, targetId, before\)/);
assert.match(strip,/baseColor: strip.tintColor\(strip.surfaceColor\)/);
assert.match(row,/surfaceGradientEnabled: launcher.islandGradientEnabled/);
const ctx={};
vm.runInNewContext(read("LauncherQuickCarousel.js").replace(/^\.pragma library\s*/,""),ctx);
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
assert.equal(ctx.wrap(-1,6),5);assert.equal(ctx.wrap(6,6),0);assert.equal(ctx.wrap(0,0),-1);
same(ctx.windowRows(["A","B","C"],2,2),["C","A"]);
same(ctx.windowRows(["A","B","C"],-1,10),["C","A","B"]);
same(ctx.windowRows([],0,3),[]);
assert.equal(ctx.reveal(0,2,3,2,1),2);
assert.equal(ctx.reveal(2,0,3,1,-1),2);
assert.equal(ctx.reveal(0,1,3,1,1),0);
assert.equal(ctx.waveCenter(15,30,32,4),0);
assert.equal(ctx.waveCenter(47,30,32,4),1);
assert.equal(ctx.waveCenter(63,30,32,4),1.5);
assert.equal(ctx.waveCenter(0,30,32,4),0);
assert.equal(ctx.waveCenter(125,30,32,4),3);
assert.equal(ctx.waveCenter(0,0,2,0),-1);
assert.equal(ctx.waveScale(0,-1),0.55);
assert.equal(ctx.waveScale(1,1),1);
assert.equal(ctx.waveScale(0,1),0.825);
assert.equal(ctx.waveScale(2,1),0.825);
assert.equal(ctx.waveScale(3,1),0.55);
assert.equal(ctx.waveScale(1,1.02),1);
assert.equal(ctx.waveScale(1,1.5),ctx.waveScale(2,1.5));
assert.ok(ctx.waveScale(1,1.5)>0.825 && ctx.waveScale(1,1.5)<1);
for(let d=0;d<2;d+=0.01) assert.ok(ctx.waveScale(0,d)>=ctx.waveScale(0,d+0.01)-1e-12);
for(let c=0;c<3;c+=0.01) for(let i=0;i<4;i++) {
    const v=ctx.waveScale(i,c);
    assert.ok(v>=0.55 && v<=1);
    assert.ok(Math.abs(v-ctx.waveScale(i,c+0.01))<0.01);
}
if(process.argv[2]){
    const dir = path.resolve(process.argv[2]);
    fs.mkdirSync(dir,{recursive:true});
    const legacy=process.argv[3]==="legacy-popup";
    fs.writeFileSync(path.join(dir,"LauncherQuickAccess.qml"),legacy?strip.replace(/^\s*popupType: QQC2\.Popup\.Item\s*$/m,""):strip);
    fs.writeFileSync(path.join(dir,"LauncherFavoriteDrag.qml"),drag);
    // Opaque synthetic test icon; exercise actual drawn pixels, not only icon.width.
    fs.writeFileSync(path.join(dir,"quick-test-icon.png"),Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAmElEQVR4nO3QMREAIBDAsBeBbLwiAWRkoEP2XuesfX82OkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAO0B9Q3iWbTYSdUAAAAASUVORK5CYII=","base64"));
    for(const name of ["IslandPopupSurface.qml","OutlineStyle.qml","LauncherQuickCarousel.js","LauncherFavorites.js"])
        fs.writeFileSync(path.join(dir,name),read(name));
    fs.writeFileSync(path.join(dir,"tst_quick_access.qml"),`import QtQuick
import QtQuick.Controls as QQC2
import QtTest
import "LauncherFavorites.js" as Favorites
Item {
    id: fixture
    width: 360; height: 260
    property var catalog: [
        {desktopId:"brave.desktop",name:"Brave",iconSource:Qt.resolvedUrl("quick-test-icon.png")},
        {desktopId:"konsole.desktop",name:"Konsole"},
        {desktopId:"dolphin.desktop",name:"Dolphin"},
        {desktopId:"vlc.desktop",name:"VLC"},
        {desktopId:"kate.desktop",name:"Kate"},
        {desktopId:"firefox.desktop",name:"Firefox"}]
    property var pinned: []
    property int budget: 112
    property int launches: 0
    property string lastLaunch: ""
    property int modeToggles: 0
    property bool useStore: false
    property alias quickAccess: bar
    QtObject {
        id: launcher
        property bool filesMode: false
        property bool favoritesOpen: false
        function selectApplication(entry) { fixture.launches++; fixture.lastLaunch=entry.desktopId }
    }
    LauncherFavoritesStore {
        id: favoriteStore
        writable: true
        catalog: fixture.catalog
        settingsLocation: Qt.resolvedUrl("direct-quick.ini")
    }
    SignalSpy { id: scaleSpy; signalName: "scaleChanged" }
    QQC2.TextField { id: searchField; x: 15; y: 65; width: 150; height: 30 }
    function pin(id) {
        if (useStore) {
            favoriteStore.updateQuick(id,true)
            pinned=favoriteStore.quickRows(catalog)
            return
        }
        if (pinned.some(entry => entry.desktopId === id)) return
        const found = catalog.find(entry => entry.desktopId === id)
        if (found) pinned = pinned.concat([found])
    }
    function move(id,targetId,before) {
        const ids = Favorites.move(pinned.map(e => e.desktopId),id,targetId,before)
        pinned = Favorites.rows(ids,catalog)
    }
    LauncherQuickAccess {
        id: bar
        x: 170; y: 20; width: Math.min(fixture.budget, naturalWidth); height: 30
        visible: entries.length > 0 || (!launcher.filesMode && favoriteStore.writable)
        accepting: !launcher.filesMode && favoriteStore.writable
        reorderEnabled: true
        entries: fixture.pinned
        onPinRequested: function(id) { fixture.pin(id) }
        onRemoveRequested: function(id) { fixture.pinned = fixture.pinned.filter(entry => entry.desktopId !== id) }
        onMoveRequested: function(id,targetId,before) { fixture.move(id,targetId,before) }
        onLaunchRequested: function(entry) { fixture.launches++; fixture.lastLaunch = entry.desktopId }
        onReturnFocusRequested: searchField.forceActiveFocus()
        onModeToggleRequested: { fixture.modeToggles++; searchField.forceActiveFocus() }
    }
    QQC2.Button {
        id: source
        x: 15; y: 120; width: 120; height: 30
        text: "Brave"
        onClicked: { fixture.launches++; fixture.lastLaunch = "brave.desktop" }
        LauncherFavoriteDrag {
            id: gesture
            anchors.fill: parent
            desktopId: "brave.desktop"
            dropTarget: bar
            onActivate: { fixture.launches++; fixture.lastLaunch = "brave.desktop" }
        }
    }
    QQC2.Button {
        id: categoryAppRow
        x: 15; y: 165; width: 120; height: 30
        property var modelData: fixture.catalog[2]
        text: modelData.name
        onClicked: launcher.selectApplication(modelData)
        ${dragSources[0]}
    }
    QQC2.Button {
        id: mainAppRow
        x: 15; y: 205; width: 120; height: 30
        property var modelData: fixture.catalog[3]
        text: typeof modelData === "string" ? modelData : modelData.name
        onClicked: launcher.selectApplication(modelData)
        ${dragSources[1]}
    }
    TestCase {
        name: "LauncherQuickAccess"
        when: windowShown
        function names(rows) { return rows.map(entry => entry.name).join(",") }
        function init() {
            fixture.pinned=[]; fixture.launches=0; fixture.lastLaunch=""; fixture.budget=112
            fixture.modeToggles=0; fixture.useStore=false
            launcher.filesMode=false; launcher.favoritesOpen=false
            favoriteStore.writable=true
            searchField.forceActiveFocus()
            mouseMove(searchField,20,10)
        }
        function test_drag_drop_and_click() {
            compare(bar.width,30)
            mouseClick(source,40,15)
            compare(fixture.launches,1)
            compare(fixture.pinned.length,0)
            const dest=gesture.mapFromItem(bar,bar.width/2,bar.height/2)
            mouseDrag(gesture,40,15,dest.x-40,dest.y-15,Qt.LeftButton)
            tryVerify(function(){return fixture.pinned.length===1})
            compare(fixture.pinned[0].desktopId,"brave.desktop")
            compare(fixture.launches,1)
            mouseDrag(gesture,40,15,dest.x-40,dest.y-15,Qt.LeftButton)
            compare(fixture.pinned.length,1)
            compare(fixture.launches,1)
            mouseDrag(gesture,40,15,70,35,Qt.LeftButton)
            compare(fixture.pinned.length,1)
            compare(fixture.launches,1)
            verify(!bar.dropHighlighted)
            const view=findChild(bar,"quickAccessViewport")
            tryCompare(view,"count",1)
            tryVerify(function(){ return view.itemAtIndex(0)!==null })
            mouseClick(view.itemAtIndex(0))
            compare(fixture.launches,2)
            compare(fixture.lastLaunch,"brave.desktop")
            mouseClick(view.itemAtIndex(0),10,10,Qt.RightButton)
            tryVerify(function(){const menu=findChild(bar,"quickAccessRemoveMenu"); return menu && menu.opened})
            const menu=findChild(bar,"quickAccessRemoveMenu")
            compare(fixture.launches,2)
            compare(menu.targetId,"brave.desktop")
            compare(menu.itemAt(0).text,"Quitar acceso")
            tryVerify(function(){return menu.width>=180 && menu.itemAt(0).width>0 && menu.itemAt(0).height>=34})
            mouseClick(menu.itemAt(0))
            tryVerify(function(){return fixture.pinned.length===0})
            compare(fixture.launches,2)
            tryVerify(function(){return !bar.contextMenuGesture})
        }
        function test_direct_pin_from_category_and_lookup() {
            fixture.useStore=true
            for (const id of favoriteStore.quickIds.slice()) favoriteStore.updateQuick(id,false)
            compare(favoriteStore.ids.length,0)
            verify(bar.visible && bar.accepting && !launcher.favoritesOpen)
            compare(bar.width,30)
            function pinFrom(button) {
                const dest=button.mapFromItem(bar,bar.width/2,bar.height/2)
                mouseDrag(button,40,15,dest.x-40,dest.y-15,Qt.LeftButton)
            }
            pinFrom(categoryAppRow)
            tryVerify(function(){return fixture.pinned.length===1})
            compare(favoriteStore.quickIds[0],"dolphin.desktop")
            compare(favoriteStore.ids.length,0)
            pinFrom(mainAppRow)
            tryVerify(function(){return fixture.pinned.length===2})
            compare(names(fixture.pinned),"Dolphin,VLC")
            compare(favoriteStore.ids.length,0)
            compare(fixture.launches,0)
            pinFrom(mainAppRow)
            compare(fixture.pinned.length,2)
            mouseClick(categoryAppRow,40,15)
            compare(fixture.launches,1)
            compare(fixture.lastLaunch,"dolphin.desktop")
            launcher.filesMode=true
            verify(bar.visible && !bar.accepting)
            compare(bar.entries.length,2)
            launcher.filesMode=false
            mainAppRow.modelData="Internet"
            pinFrom(mainAppRow)
            compare(favoriteStore.quickIds.length,2)
            mainAppRow.modelData=fixture.catalog[3]
            favoriteStore.writable=false
            verify(!bar.accepting)
            verify(!favoriteStore.updateQuick("kate.desktop",true))
            favoriteStore.writable=true
            compare(favoriteStore.ids.length,0)
        }
        function test_carousel() {
            fixture.pinned=fixture.catalog.slice()
            tryCompare(bar,"width",112)
            verify(bar.overflow)
            const view=findChild(bar,"quickAccessViewport")
            const next=findChild(bar,"quickAccessNext")
            const previous=findChild(bar,"quickAccessPrevious")
            tryCompare(view,"count",3)
            compare(names(bar.displayRows),"Brave,Konsole,Dolphin")
            verify(next.enabled && previous.enabled)
            mouseClick(previous)
            tryCompare(bar,"firstIndex",5)
            compare(names(bar.displayRows),"Firefox,Brave,Konsole")
            mouseClick(next)
            tryCompare(bar,"firstIndex",0)
            compare(names(bar.displayRows),"Brave,Konsole,Dolphin")
            mouseWheel(view,view.width/2,view.height/2,0,-120)
            tryCompare(bar,"firstIndex",1)
            compare(names(bar.displayRows),"Konsole,Dolphin,VLC")
            for(let i=0;i<5;i++) bar.scrollSteps(1)
            compare(bar.firstIndex,0)
            mouseWheel(view,view.width/2,view.height/2,0,120)
            tryCompare(bar,"firstIndex",5)
            compare(names(bar.displayRows),"Firefox,Brave,Konsole")
            compare(names(fixture.pinned),"Brave,Konsole,Dolphin,VLC,Kate,Firefox")
            compare(bar.width,112)
            fixture.pinned=fixture.catalog.slice(0,1)
            tryCompare(bar,"width",34)
            verify(!bar.overflow)
        }
        function test_keyboard_and_hover() {
            fixture.pinned=fixture.catalog.slice()
            tryCompare(bar,"width",112)
            const view=findChild(bar,"quickAccessViewport")
            tryCompare(view,"count",3)
            tryVerify(function(){return view.itemAtIndex(0)!==null})
            const first=view.itemAtIndex(0)
            mouseMove(first,first.width/2,first.height/2)
            const visual=findChild(first,"quickAccessIcon")
            tryVerify(function(){return first.emphasized && visual.scale===1})
            compare(first.width,bar.cellSize)
            compare(bar.height,30)
            mouseMove(searchField,20,10)
            tryVerify(function(){return !first.emphasized && visual.scale===0.55})
            searchField.forceActiveFocus()
            verify(bar.focusQuickAccess())
            tryVerify(function(){return bar.activeFocus})
            compare(bar.selectedIndex,0)
            tryVerify(function(){return visual.scale===1})
            keyClick(Qt.Key_Left)
            compare(bar.selectedIndex,5)
            tryVerify(function(){const slot=bar.displayRows.findIndex(e=>e.desktopId==="firefox.desktop"); const item=view.itemAtIndex(slot);return item && findChild(item,"quickAccessIcon").scale===1})
            keyClick(Qt.Key_Return)
            compare(fixture.launches,1)
            compare(fixture.lastLaunch,"firefox.desktop")
            keyClick(Qt.Key_Right)
            compare(bar.selectedIndex,0)
            keyClick(Qt.Key_Enter)
            compare(fixture.launches,2)
            compare(fixture.lastLaunch,"brave.desktop")
            keyClick(Qt.Key_F6)
            tryVerify(function(){return searchField.activeFocus})
            verify(bar.focusQuickAccess())
            keyClick(Qt.Key_Tab)
            compare(fixture.modeToggles,1)
            tryVerify(function(){return searchField.activeFocus})
            compare(bar.width,112)
        }
        function test_wave_animation() {
            fixture.budget=157
            fixture.pinned=fixture.catalog.slice()
            const view=findChild(bar,"quickAccessViewport")
            const pointer=findChild(bar,"quickAccessPointer")
            tryCompare(view,"count",4)
            tryVerify(function(){return view.itemAtIndex(3)!==null})
            function visual(i){return findChild(view.itemAtIndex(i),"quickAccessIcon")}
            function at(i){return view.itemAtIndex(i)}
            for(let i=0;i<4;i++) tryCompare(visual(i),"scale",0.55)
            scaleSpy.target=visual(1)
            scaleSpy.clear()
            mouseMove(at(1),at(1).width/2,15)
            wait(110)
            const early=visual(1).scale
            verify(early>0.55 && early<0.90,"growth must still be gradual at 110 ms: "+early)
            wait(115)
            const middle=visual(1).scale
            verify(middle>early && middle<0.99,"growth must progress through another intermediate frame: "+middle)
            tryCompare(visual(1),"scale",1)
            tryCompare(visual(0),"scale",0.825)
            tryCompare(visual(2),"scale",0.825)
            compare(visual(3).scale,0.55)
            verify(scaleSpy.count>1)
            compare(pointer.cursorShape,Qt.ArrowCursor)
            // The visual wave stays live between cells, not just on a hit slot.
            mouseMove(pointer,Math.round(bar.pitch+bar.cellSize+1),15)
            tryVerify(function(){return pointer.hoverSlot===-1 && bar.emphasisCenter>1.4 && bar.emphasisCenter<1.6})
            tryVerify(function(){return visual(1).scale>0.86 && visual(1).scale<0.96 &&
                visual(2).scale>0.86 && visual(2).scale<0.96})
            tryVerify(function(){return Math.abs(visual(1).scale-visual(2).scale)<0.03 &&
                visual(0).scale>0.60 && visual(3).scale>0.60})
            mouseMove(at(1),at(1).width/2,15)
            tryCompare(visual(1),"scale",1)
            mouseMove(searchField,20,10)
            wait(110)
            const returnEarly=visual(1).scale
            verify(returnEarly>0.65 && returnEarly<1,"return must also be gradual: "+returnEarly)
            for(let i=0;i<4;i++) tryCompare(visual(i),"scale",0.55)
            console.log("QUICK_ACCESS_MOTION: at110="+early+" at225="+middle+" return110="+returnEarly)
            verify(bar.focusQuickAccess())
            keyClick(Qt.Key_Right)
            tryCompare(visual(1),"scale",1)
            tryCompare(visual(0),"scale",0.825)
            tryCompare(visual(2),"scale",0.825)
            compare(visual(3).scale,0.55)
            mouseMove(at(0),at(0).width/2,15)
            tryCompare(visual(0),"scale",1)
            keyClick(Qt.Key_Right)
            tryCompare(visual(2),"scale",1)
            tryCompare(visual(1),"scale",0.825)
            tryCompare(visual(3),"scale",0.825)
            compare(bar.width,157)
            compare(bar.height,30)
        }
        function test_reorder() {
            fixture.pinned=fixture.catalog.slice(0,3)
            tryCompare(bar,"visibleCapacity",3)
            const pointer=findChild(bar,"quickAccessPointer")
            mouseDrag(pointer,bar.pitch+15,15,7-(bar.pitch+15),0,Qt.LeftButton)
            tryVerify(function(){return names(fixture.pinned)==="Konsole,Brave,Dolphin"})
            compare(fixture.launches,0)
            mouseDrag(pointer,15,15,2*bar.pitch+25-15,0,Qt.LeftButton)
            tryVerify(function(){return names(fixture.pinned)==="Brave,Dolphin,Konsole"})
            compare(fixture.launches,0)
            mouseDrag(pointer,15,15,0,60,Qt.LeftButton)
            compare(names(fixture.pinned),"Brave,Dolphin,Konsole")
            compare(fixture.launches,0)
            fixture.pinned=fixture.catalog.slice()
            tryCompare(bar,"visibleCapacity",3)
            bar.scrollSteps(-1)
            compare(names(bar.displayRows),"Firefox,Brave,Konsole")
            mouseDrag(pointer,bar.pitch+15,15,7-(bar.pitch+15),0,Qt.LeftButton)
            tryVerify(function(){return names(fixture.pinned)==="Konsole,Dolphin,VLC,Kate,Brave,Firefox"})
            compare(fixture.launches,0)
        }
        function test_reorder_narrow() {
            fixture.budget=66
            fixture.pinned=fixture.catalog.slice()
            tryCompare(bar,"visibleCapacity",1)
            const pointer=findChild(bar,"quickAccessPointer")
            mousePress(pointer,15,15,Qt.LeftButton)
            mouseMove(pointer,pointer.width+6,15,20,Qt.LeftButton)
            tryVerify(function(){return pointer.dragging && bar.firstIndex===1})
            mouseMove(pointer,24,15,20,Qt.LeftButton)
            mouseRelease(pointer,24,15,Qt.LeftButton)
            tryVerify(function(){return names(fixture.pinned)==="Konsole,Brave,Dolphin,VLC,Kate,Firefox"})
            compare(fixture.launches,0)
            compare(bar.width,66)
        }
        function test_visual_density_and_rendered_scale() {
            fixture.budget=157 // Width visible in maintainer's screenshot.
            fixture.pinned=fixture.catalog.slice()
            tryCompare(bar,"width",157)
            const view=findChild(bar,"quickAccessViewport")
            tryCompare(view,"count",4)
            compare(names(bar.displayRows),"Brave,Konsole,Dolphin,VLC")
            tryVerify(function(){return view.itemAtIndex(3)!==null})
            const first=view.itemAtIndex(0), last=view.itemAtIndex(3)
            tryVerify(function(){
                return Math.abs(first.mapToItem(view,0,0).x)<=1 &&
                    Math.abs(last.mapToItem(view,last.width,0).x-view.width)<=1
            }, 3000, "The visible delegates must fill the viewport after Qt polishes the layout")
            compare(bar.height,30)
            // Measure the synthetic icon's actual colored pixel bounds.
            const firstVisual=findChild(first,"quickAccessIcon")
            const firstImage=findChild(firstVisual,"quickAccessSourceImage")
            tryCompare(firstImage,"status",Image.Ready)
            searchField.forceActiveFocus()
            tryVerify(function(){return searchField.activeFocus && !bar.activeFocus})
            // Explicit enter/leave after changing model and geometry. QtTest
            // may coalesce repeated mouseMove at identical scene coordinates.
            mouseMove(first,first.width/2,first.height/2)
            tryCompare(bar,"emphasisSlot",0)
            mouseMove(searchField,33,18)
            tryVerify(function(){return bar.emphasisSlot === -1},3000,
                "hover must clear after real pointer exit")
            tryCompare(firstVisual,"scale",0.55)
            const center=firstVisual.mapToItem(fixture,firstVisual.width/2,firstVisual.height/2)
            function coloredSpan() {
                const img=grabImage(fixture)
                let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
                for(let y=Math.floor(center.y)-19;y<=Math.ceil(center.y)+19;y++)
                    for(let x=Math.floor(center.x)-19;x<=Math.ceil(center.x)+19;x++)
                        if (img.red(x,y)>210 && img.green(x,y)<45 && img.blue(x,y)>110 && img.blue(x,y)<180) {
                            minX=Math.min(x,minX);maxX=Math.max(x,maxX)
                            minY=Math.min(y,minY);maxY=Math.max(y,maxY)
                        }
                return Math.min(maxX-minX+1,maxY-minY+1)
            }
            tryVerify(function(){return !first.emphasized && coloredSpan()>=12},5000,
                "normal magenta pixels at "+center+" source="+firstImage.source+" first="+first.modelData.desktopId)
            const normal=coloredSpan()
            const second=view.itemAtIndex(1)
            mouseMove(second,second.width/2,second.height/2)
            tryCompare(firstVisual,"scale",0.825)
            tryVerify(function(){return first.neighborEmphasized && coloredSpan()>=normal*1.4})
            const neighbor=coloredSpan()
            mouseMove(first,first.width/2,first.height/2)
            tryCompare(firstVisual,"scale",1)
            tryVerify(function(){return first.emphasized && coloredSpan()>=normal*1.5 && coloredSpan()>=26})
            const hover=coloredSpan()
            mouseMove(searchField,20,10)
            tryCompare(firstVisual,"scale",0.55)
            tryVerify(function(){return !first.emphasized && coloredSpan()<=normal+1})
            verify(bar.focusQuickAccess())
            tryVerify(function(){return first.emphasized && coloredSpan()>=normal*1.5})
            console.log("QUICK_ACCESS_PIXELS: normal="+normal+" neighbor="+neighbor+" hover="+hover+" slots="+view.count)
            compare(bar.width,157)
            compare(bar.height,30)
        }
        function test_theme() {
            fixture.pinned=fixture.catalog.slice(0,2)
            const surf=findChild(bar,"quickAccessSurface")
            bar.surfaceColor=Qt.rgba(.5,.25,.1,1)
            bar.surfaceEndColor=Qt.rgba(.1,.3,.8,1)
            bar.borderColor=Qt.rgba(.7,.5,.3,1)
            bar.surfaceGradientEnabled=true
            bar.surfaceGradientCount=3
            bar.surfaceGradientDirection="leftRight"
            bar.surfaceOpacity=.6
            verify(surf.gradientEnabled)
            compare(surf.gradientColorCount,3)
            compare(surf.gradientDirection,"leftRight")
            verify(Math.abs(surf.baseColor.r-(.5*.72+.7*.28))<.01)
            verify(Math.abs(surf.baseColor.g-(.25*.72+.5*.28))<.01)
            verify(Math.abs(surf.endColor.b-(.8*.72+.3*.28))<.01)
            verify(Math.abs(surf.baseOpacity-.68)<.01)
            compare(bar.height,30)
        }
    }
}
`);
}
console.log("LAUNCHER_QUICK_ACCESS: orden persistente, giro circular, realce 50%, paleta y gestos independientes.");
