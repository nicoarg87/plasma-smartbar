// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const ui=path.resolve(__dirname,"../package/contents/ui");
const read=n=>fs.readFileSync(path.join(ui,n),"utf8");
const wave={};
vm.runInNewContext(read("TrayIconWave.js").replace(/^\.pragma library\s*/,""),wave);
assert.equal(wave.centerAt(19,20,40,44,5),-1);
assert.equal(wave.centerAt(40,20,40,44,5),0);
assert.equal(wave.centerAt(84,20,40,44,5),1);
assert.equal(wave.centerAt(260,20,40,44,5),-1);
assert.equal(wave.centerAt(20,-22,44,44,5),20/44);
assert.equal(wave.centerAt(42,0,40,44,3),0.5);
assert.equal(wave.scaleAt(0,-1),1);
assert.equal(wave.scaleAt(2,2),1.2);
assert.equal(wave.scaleAt(1,2),1.12);
assert.equal(wave.scaleAt(3,2),1.12);
assert.equal(wave.scaleAt(0,2),1);
assert(Math.abs(wave.scaleAt(0,0.5)-1.16)<1e-9);
assert(Math.abs(wave.scaleAt(1,0.5)-1.16)<1e-9);
for(let i=0;i<=400;i++) {
    const v=wave.scaleAt(2,i/100);
    assert(v>=1 && v<=1.2);
    if(i) assert(Math.abs(v-wave.scaleAt(2,(i-1)/100))<0.004);
}
const primary=read("SystemTrayRealView.qml"),secondary=read("LayerShellTraySecondary.qml"),button=read("IslandButton.qml");
assert.match(primary,/TrayIconWave\s*\{[\s\S]*?parent: realTray.parent/);
assert.match(secondary,/TrayIconWave\s*\{[\s\S]*?firstX: -secondaryList.contentX/);
for(const qml of [primary,secondary]) {
    assert.match(qml,/iconVisualScale: [\w.]+\.scaleFor\(index\)/);
    assert.match(qml,/SmoothedAnimation \{ duration: 450; velocity: -1; reversingMode: SmoothedAnimation.Eased \}/);
    assert.match(qml,/preferredButtonWidth: 40/);
}
assert.match(button,/property real iconVisualScale: 1/);
assert.match(button,/id: iconLoader[\s\S]*?scale: Math.max\(1, Math.min\(control.iconVisualScale/);
console.log("TRAY_MAGNIFICATION: continuous center, neighbours, boundaries, scroll and unchanged slot geometry.");
if(process.argv[2]) {
    const dir=path.resolve(process.argv[2]);fs.mkdirSync(dir,{recursive:true});
    for(const n of ["TrayIconWave.js","TrayIconWave.qml","SystemTrayPlacement.js","SystemTrayRealView.qml","IslandButton.qml","TrayIconLabel.js","SystemTrayDrag.qml","OutlineStyle.qml","SoActivityOutline.qml"])
        fs.copyFileSync(path.join(ui,n),path.join(dir,n));
    // Qt CI lacks KDE Kirigami and QtQuick.Effects; substitute ONLY artwork
    // renderer and dormant task icon. Real Button, wave, drag, and taps remain.
    fs.writeFileSync(path.join(dir,"LogoArtwork.qml"),`import QtQuick
Item {
    property url imageUrl: ""
    property bool animateGif: false
    property bool animationAllowed: true
    property bool cacheBundledAnimation: false
    property string cropShape: "square"
    property string fitMode: "fit"
    property real zoom: 1
    property real panX: 0
    property real panY: 0
    property real imageRotation: 0
    property bool loadError: false
    Rectangle { anchors.fill: parent; color: "white" }
}
`);
    fs.writeFileSync(path.join(dir,"TaskAppIcon.qml"),`import QtQuick
Item { property var iconSource; property string fallbackLabel }
`);
    fs.writeFileSync(path.join(dir,"tst_tray_magnification.qml"),`import QtQuick
import QtTest
Item {
    width: 400; height: 150
    property int activated: 0
    property int contexts: 0
    property int volumeRequests: 0
    Row {
        id: row
        x: 20; y: 20; spacing: 4
        Rectangle { width: 40; height: 34; color: "blue" }
        SystemTrayRealView {
            id: tray
            expanded: true
            menuReadEnabled: true
            sourceEntries: [
              {title:"One",provider:"native-network",iconSource:"one.png"},
              {title:"Two",provider:"native-network",iconSource:"two.png"},
              {title:"Three",provider:"native-network",iconSource:"three.png"},
              {title:"KMix",itemId:"KMix",service:"fixture",objectPath:"/fixture",iconSource:"four.png"}
            ]
            onNativeNetworkRequested: activated++
            onMenuReadRequested: contexts++
            onNativeVolumeRequested: volumeRequests++
        }
        Rectangle { width: 40; height: 34; color: "blue" }
    }
    TestCase {
        name: "TrayMagnification"
        when: windowShown
        function test_background_lifecycle() {
            tryCompare(tray,"count",4)
            const button=tray.itemAt(0)
            for(let i=0;i<4;i++) {
                const empty=findChild(tray.itemAt(i),"textBackgroundArtworkLoader")
                verify(empty!==null)
                compare(empty.item,null)
            }
            const loader=findChild(button,"textBackgroundArtworkLoader")
            button.customTextBackgroundImage="fixture.gif"
            tryVerify(function(){return loader.item!==null})
            const instance=loader.item
            verify(instance.imageUrl.toString().endsWith("fixture.gif"))
            compare(instance.animateGif,true)
            compare(instance.cacheBundledAnimation,false)
            compare(loader.visible,false)
            button.customTextMode=true
            tryCompare(loader,"visible",true)
            compare(loader.item,instance)
            compare(loader.width,28)
            compare(loader.height,28)
            button.customTextMode=false
            tryCompare(loader,"visible",false)
            compare(loader.item,instance)
            button.artworkSurfaceExposed=false
            tryCompare(loader,"item",null)
            button.artworkSurfaceExposed=true
            tryVerify(function(){return loader.item!==null})
            button.customTextBackgroundImage=""
            tryCompare(loader,"item",null)
            console.log("TEXT_BACKGROUND_LIFECYCLE: 4 empty backgrounds 4→0; retained on mode change, restored after crop, released on clear")
        }
        function test_wave() {
            tryCompare(tray,"count",4)
            const first=tray.itemAt(0), second=tray.itemAt(1), third=tray.itemAt(2), fourth=tray.itemAt(3)
            const x=second.x, width=row.width, height=row.height
            mouseMove(row,10,17)
            tryCompare(second,"iconVisualScale",1)
            mouseMove(second,20,17)
            wait(110)
            const early=second.iconVisualScale
            verify(early>1 && early<1.2,"central still growing: "+early)
            tryCompare(second,"iconVisualScale",1.2)
            tryCompare(first,"iconVisualScale",1.12)
            tryCompare(third,"iconVisualScale",1.12)
            tryCompare(fourth,"iconVisualScale",1)
            tryCompare(second.contentItem.children[0],"scale",1.2)
            compare(second.width,40)
            compare(second.height,34)
            compare(second.x,x)
            compare(row.width,width)
            compare(row.height,height)
            mouseClick(second)
            compare(activated,1)
            // Continuous through the 4 px spacing.
            mouseMove(row,second.x+42,17)
            tryVerify(function(){return Math.abs(second.iconVisualScale-1.16)<0.001 && Math.abs(third.iconVisualScale-1.16)<0.001})
            mouseClick(fourth,20,17,Qt.LeftButton)
            compare(volumeRequests,1)
            compare(contexts,0)
            mouseClick(fourth,20,17,Qt.RightButton)
            compare(contexts,1)
            compare(volumeRequests,1)
            mouseMove(row,10,17)
            tryCompare(second,"iconVisualScale",1)
            tryCompare(third,"iconVisualScale",1)
            tryCompare(fourth,"iconVisualScale",1)
            mouseMove(second,20,17)
            tryCompare(second,"iconVisualScale",1.2)
            tray.magnificationEnabled = false
            tryCompare(second,"iconVisualScale",1)
            tryCompare(first,"iconVisualScale",1)
            mouseClick(second)
            compare(activated,2)
            tray.magnificationEnabled = true
            mouseMove(row,10,17)
            mouseMove(second,20,17)
            tryCompare(second,"iconVisualScale",1.2)
            console.log("TRAY_MOTION: at110="+early+" center=1.2 neighbors=1.12 slot=40x34")
        }
    }
}
`);
}
