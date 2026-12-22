// SPDX-License-Identifier: MIT
// Actual production Canvas and Timer; no changes to paint or animation.
import QtQuick
import QtTest
import "Scenario.js" as Scenario
import "current" as Current
import "reference" as Reference

Rectangle {
    id: root
    width: 160; height: 100; color: "#112233"
    property bool exposed: false
    property int changes: 0
    property int paints: 0
    Loader {
        id: surface; x: 20; y: 10; width: 120; height: 80
        active: root.exposed && Scenario.effect !== "off"
        sourceComponent: Scenario.variant === "reference" ? previous : present
        onLoaded: {
            item.shape = Scenario.shape
            item.trailStyle = Scenario.trailStyle
            item.trailPercent = Scenario.trailPercent
            item.effectStyle = Scenario.effect
            item.activeForState = true
        }
    }
    Component { id: present; Current.SoActivityOutline {} }
    Component { id: previous; Reference.SoActivityOutline {} }
    Connections {
        target: surface.item
        function onPhaseChanged() { root.changes++ }
        function onPulsePhaseChanged() { root.changes++ }
        function onPainted() { root.paints++ }
    }
    TestCase {
        name: "OutlineCost"
        when: windowShown
        function test_measure() {
            const backend = root.GraphicsInfo.api === GraphicsInfo.OpenGL ? "opengl" :
                            root.GraphicsInfo.api === GraphicsInfo.Software ? "software" : "other"
            compare(backend, Scenario.backend)
            const blank = grabImage(root)
            root.exposed = true
            if (Scenario.effect !== "off")
                tryVerify(function() { return surface.item && surface.item.available })
            wait(1250)
            const displayed = grabImage(root)
            compare(displayed.equals(blank), Scenario.effect === "off")
            wait(250)
            root.changes = 0; root.paints = 0
            console.log("OUTLINE_PROFILE_BEGIN " + JSON.stringify({
                variant: Scenario.variant, effect: Scenario.effect, shape: Scenario.shape,
                trailStyle: Scenario.trailStyle, trailPercent: Scenario.trailPercent,
                backend: backend, dpr: root.Screen.devicePixelRatio,
                width: surface.width, height: surface.height
            }))
            wait(6000)
            const changes = root.changes, paints = root.paints
            console.log("OUTLINE_PROFILE_DONE " + JSON.stringify({phaseChanges: changes, paints: paints}))
            wait(350)
            root.exposed = false
            const animated = ["breathe","orbit","orbitGlow"].indexOf(Scenario.effect) >= 0
            if (animated) {
                verify(changes >= 95 && changes <= 125, "phase changes=" + changes)
                verify(paints >= 90 && paints <= 127 && Math.abs(paints - changes) <= 5, "paints=" + paints)
            } else {
                compare(changes, 0)
                compare(paints, 0)
            }
        }
    }
}
