// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Window
import QtTest
import "Scenario.js" as Scenario
import "SoledadBreathingMath.js" as MathPolicy

Rectangle {
    id: root
    width: 640; height: 80
    color: "#112233"
    property bool running: false
    property real phase: 0.3
    property var gifItem: null
    property int phaseChanges: 0
    property int gifFrames: 0
    property int outlinePaints: 0
    property int surfacePaints: 0
    property int sceneFrames: 0

    SurfaceHost {
        id: appearance
        gradientBreathingFactor: MathPolicy.breathingFactor(0.6, Scenario.surface ? root.phase : 0.3)
    }
    Item { id: row; x: 3; y: 2; width: 600; height: 40
        Item { id: grip; x: 20; y: 4; width: 10; height: 30 }
    }
    SoledadIslandSurface {
        id: surface
        x: 10; y: 18; width: 600; height: 44
        host: appearance; rowTarget: row; islandTarget: appearance; gripTarget: grip
    }
    LogoArtwork {
        id: logo
        x: 36; y: 22; width: 104; height: 36
        imageUrl: Qt.resolvedUrl("so-tropical.gif")
        cropShape: "capsule"; fitMode: "stretch"
        animateGif: true
        animationAllowed: root.running && Scenario.gif
    }
    SoActivityOutline {
        id: outline
        x: 22; y: 11; width: 132; height: 58
        shape: "capsule"; activeForState: true; effectStyle: "breathe"
        useExternalPulse: true; externalPulsePhase: Scenario.outline ? root.phase : 0.3
    }
    Connections {
        target: root.gifItem
        function onCurrentFrameChanged() { root.gifFrames++ }
    }
    Connections { target: outline; function onPainted() { root.outlinePaints++ } }
    Connections { target: surface; function onPainted() { root.surfacePaints++ } }
    Connections { target: root.Window.window; function onFrameSwapped() { root.sceneFrames++ } }
    Timer {
        interval: 50; repeat: true
        running: root.running && (Scenario.outline || Scenario.surface)
        onTriggered: {
            root.phase = MathPolicy.nextPhase(root.phase, 0.6, interval/1000)
            root.phaseChanges++
        }
    }
    TestCase {
        name: "JointGraphicsCost"
        when: windowShown
        function test_profile() {
            compare(root.GraphicsInfo.api, GraphicsInfo.OpenGL)
            tryVerify(function() { return logo.ready && outline.available && surface.available }, 10000)
            root.gifItem = findChild(logo,"logoAnimatedSource")
            verify(root.gifItem !== null)
            verify(root.gifItem.frameCount > 1, "GIF must be animated")
            root.running = true
            wait(1500)
            // Visual sanity only; frozen control retains every layer.
            verify(grabImage(logo).pixel(52,18).a > 0, "GIF layer empty")
            verify(grabImage(surface).pixel(300,22).a > 0, "surface empty")
            const ring = grabImage(outline)
            let ink = false
            for(let y=0;y<58&&!ink;y++)
                for(let x=0;x<132&&!ink;x++) ink = ring.pixel(x,y).a > 0
            verify(ink, "outline empty")
            wait(250)
            root.phaseChanges=0; root.gifFrames=0; root.outlinePaints=0; root.surfacePaints=0; root.sceneFrames=0
            console.log("JOINT_BEGIN "+JSON.stringify({gif:Scenario.gif,outline:Scenario.outline,surface:Scenario.surface,
                backend:"opengl",dpr:root.Screen.devicePixelRatio,gifFrameCount:root.gifItem.frameCount,
                logoSize:[logo.width,logo.height],outlineSize:[outline.width,outline.height],surfaceSize:[surface.width,surface.height]}))
            wait(6000)
            const counts={phaseChanges:root.phaseChanges,gifFrames:root.gifFrames,outlinePaints:root.outlinePaints,surfacePaints:root.surfacePaints,sceneFrames:root.sceneFrames}
            console.log("JOINT_DONE "+JSON.stringify(counts))
            root.running = false
            verify((Scenario.outline||Scenario.surface) ? counts.phaseChanges>=95&&counts.phaseChanges<=125 : counts.phaseChanges===0)
            verify(Scenario.gif ? counts.gifFrames>0 : counts.gifFrames===0, "GIF frame count")
            if(Scenario.outline) verify(counts.outlinePaints>=90&&counts.outlinePaints<=127&&Math.abs(counts.outlinePaints-counts.phaseChanges)<=5)
            if(Scenario.surface) verify(counts.surfacePaints>=90&&counts.surfacePaints<=127&&Math.abs(counts.surfacePaints-counts.phaseChanges)<=5)
        }
    }
}
