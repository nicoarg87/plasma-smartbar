// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import "Scenario.js" as Scenario
import "variants" as V

Rectangle {
    id: root
    width: 160; height: 100; color: "#112233"
    property bool exposed: false
    property int changes: 0
    property int paints: 0
    Loader {
        id: surface; x: 20; y: 10; width: 120; height: 80
        active: root.exposed
        sourceComponent: Scenario.variant === "noReset" ? noReset : original
        onLoaded: {
            item.shape = "capsule"
            item.effectStyle = Scenario.effect
            item.activeForState = true
        }
    }
    Component { id: original; V.Original {} }
    Component { id: noReset; V.NoReset {} }
    Connections {
        target: surface.item
        function onPulsePhaseChanged() { root.changes++ }
        function onPhaseChanged() { root.changes++ }
        function onPainted() { root.paints++ }
    }
    TestCase {
        name: "OutlineResetCost"
        when: windowShown
        function test_measure() {
            const backend = root.GraphicsInfo.api === GraphicsInfo.OpenGL ? "opengl" :
                            root.GraphicsInfo.api === GraphicsInfo.Software ? "software" : "other"
            compare(backend, Scenario.backend)
            const blank = grabImage(root)
            root.exposed = true
            tryVerify(function() { return surface.item && surface.item.available })
            wait(1250)
            verify(!grabImage(root).equals(blank))
            wait(250)
            root.changes = 0; root.paints = 0
            console.log("RESET_PROFILE_BEGIN " + JSON.stringify({
                variant: Scenario.variant, backend: backend, effect: Scenario.effect,
                dpr: root.Screen.devicePixelRatio, width: surface.width, height: surface.height
            }))
            wait(6000)
            const changes = root.changes, paints = root.paints
            console.log("RESET_PROFILE_DONE " + JSON.stringify({phaseChanges:changes,paints:paints}))
            wait(350)
            root.exposed = false
            verify(changes >= 95 && changes <= 125, "phase changes=" + changes)
            verify(paints >= 90 && paints <= 127 && Math.abs(paints-changes)<=5, "paints="+paints)
        }
    }
}
