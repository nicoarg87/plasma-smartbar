// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import "Scenario.js" as Scenario
import "SoledadBreathingMath.js" as MathPolicy
Rectangle {
    id: root
    width: 640; height: 80; color: "#112233"
    property bool running: false
    property real phase: 0
    property int changes: 0
    property int paints: 0
    SurfaceHost { id: appearance; gradientBreathingFactor: MathPolicy.breathingFactor(.6, root.phase) }
    Item { id: row; x:3; y:2; width:600; height:40; Item { id: grip; x:20; y:4; width:10; height:30 } }
    Loader {
        id: surface; x:10; y:10; width:600; height:44
        sourceComponent: Scenario.mode==="reference" ? normal : cached
    }
    Component { id: normal; SoledadIslandSurface { host: appearance; rowTarget: row; islandTarget: appearance; gripTarget: grip } }
    Component { id: cached; CachedSurface { host: appearance; rowTarget: row; islandTarget: appearance; gripTarget: grip } }
    Connections { target: surface.item; function onPainted() { root.paints++ } }
    Timer {
        interval:50; repeat:true; running:root.running
        onTriggered: { root.phase=MathPolicy.nextPhase(root.phase,.6,interval/1000); root.changes++ }
    }
    TestCase {
        name: "BreathingCost"
        when: windowShown
        function test_measure() {
            tryVerify(function(){return surface.item && surface.item.available})
            const backend=surface.item.GraphicsInfo.api===GraphicsInfo.OpenGL?"opengl":surface.item.GraphicsInfo.api===GraphicsInfo.Software?"software":"other"
            compare(backend,Scenario.backend)
            root.running=true
            wait(1000)
            verify(grabImage(surface).pixel(300,22).a>0,"empty render")
            root.changes=0; root.paints=0
            console.log("BREATH_PROFILE_BEGIN "+JSON.stringify({mode:Scenario.mode,backend:backend,dpr:surface.item.Screen.devicePixelRatio,width:surface.width,height:surface.height}))
            wait(6000)
            const changes=root.changes, paints=root.paints
            console.log("BREATH_PROFILE_DONE "+JSON.stringify({phaseChanges:changes,paints:paints}))
            wait(500)
            root.running=false
            verify(changes>=95)
            verify(Scenario.mode==="reference"?paints>=90:paints===0)
        }
    }
}
