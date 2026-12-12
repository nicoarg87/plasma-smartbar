// SPDX-License-Identifier: MIT
// Render actual current and fixed-revision reference QML in Qt Quick Test.
// CI prepares the two import directories from exact repository sources.
import QtQuick
import QtTest
import "current" as Current
import "reference" as Reference

Item {
    width: 640
    height: 100
    QtObject {
        id: appearance
        property string soledadShape: "square"
        property color soledadColor: "#31577a"
        property color displaySoledadColor: "#31577a"
        property color soledadGradientEnd: "#a24530"
        property color displaySoledadGradientEnd: "#a24530"
        property color soledadGradientThird: "#36a65c"
        property color displaySoledadGradientThird: "#36a65c"
        property bool soledadGradientEnabled: true
        property int soledadGradientColorCount: 2
        property string soledadGradientDirection: "leftRight"
        property real gradientBreathingFactor: 1
        property real soledadOpacity: 0.6
        property real soledadRadius: 20
        property bool trayExpanded: false
        property bool soExpanded: false
        property bool trayButtonColorOverride: true
        property bool gripButtonColorOverride: true
        property string trayButtonShape: "rounded"
        property string gripShape: "square"
    }
    QtObject {
        id: geometry
        property real topLeftRadius: appearance.soledadShape === "square" ||
            appearance.soledadShape === "leftSquareRightRound" ? 0 : 20
        property real bottomLeftRadius: topLeftRadius
        property real topRightRadius: appearance.soledadShape === "square" ||
            appearance.soledadShape === "leftRoundRightSquare" ? 0 : 20
        property real bottomRightRadius: topRightRadius
    }
    Item {
        id: row
        x: 3
        y: 2
        width: 300
        height: 40
        Item { id: grip; x: 20; y: 4; width: 10; height: 30 }
        Item { property bool useTileColor: true; x: 40; y: 4; width: 30; height: 30 }
    }
    Rectangle {
        id: currentBox
        width: 300; height: 44
        color: "#112233"
        Current.SoledadIslandSurface {
            id: currentNormal
            anchors.fill: parent
            host: appearance; rowTarget: row
            islandTarget: geometry; gripTarget: grip
        }
        Current.SoledadTipBackground {
            id: currentTip
            anchors.fill: parent
            host: appearance
        }
    }
    Rectangle {
        id: referenceBox
        x: 320; width: 300; height: 44
        color: "#112233"
        Reference.SoledadIslandSurface {
            id: referenceNormal
            anchors.fill: parent
            host: appearance; rowTarget: row
            islandTarget: geometry; gripTarget: grip
        }
        Reference.SoledadTipBackground {
            id: referenceTip
            anchors.fill: parent
            host: appearance
        }
    }
    SignalSpy { id: currentSpy; target: currentNormal; signalName: "painted" }
    SignalSpy { id: referenceSpy; target: referenceNormal; signalName: "painted" }
    TestCase {
        name: "ExclusiveSoledadSurfaces"
        when: windowShown
        function test_pixel_equivalence_and_reveal() {
            tryVerify(function() { return currentNormal.available && referenceNormal.available })
            let cases = 0
            for (const shape of ["square", "leftTip", "leftRoundRightSquare", "leftTip",
                                  "leftSquareRightRound", "capsule", "leftTip", "square"]) {
                for (const gradient of [true, false]) {
                    for (const direction of ["leftRight", "rightLeft", "topBottom", "bottomTop"]) {
                        const tip = shape === "leftTip"
                        appearance.soledadShape = shape
                        appearance.soledadGradientEnabled = gradient
                        appearance.soledadGradientDirection = direction
                        appearance.soledadGradientColorCount = cases % 2 ? 2 : 3
                        appearance.gradientBreathingFactor = cases % 2 ? 0.45 : 0.85
                        currentSpy.target = tip ? currentTip : currentNormal
                        referenceSpy.target = tip ? referenceTip : referenceNormal
                        currentSpy.clear()
                        referenceSpy.clear()
                        // Guaranteed invalidation; use the current color/shape after reveal.
                        appearance.soledadOpacity = cases % 2 ? 0.6 : 0.75
                        appearance.displaySoledadColor = cases % 2 ? "#31577a" : "#d08038"
                        tryVerify(function() { return currentSpy.count > 0 && referenceSpy.count > 0 })
                        compare(currentNormal.visible, !tip)
                        compare(currentTip.visible, tip)
                        wait(40)
                        const actual = grabImage(currentBox)
                        const expected = grabImage(referenceBox)
                        compare(actual.width, 300)
                        compare(actual.height, 44)
                        verify(!Qt.colorEqual(actual.pixel(150, 22), currentBox.color),
                               "empty reference region")
                        // The tray/handle holes are exercised INSIDE the canvas.
                        if (!tip) {
                            compare(Qt.colorEqual(actual.pixel(58, 21), currentBox.color), !gradient,
                                    "tray cutout must be present only for solid fill")
                            compare(Qt.colorEqual(actual.pixel(28, 21), currentBox.color), !gradient,
                                    "grip cutout must be present only for solid fill")
                        }
                        verify(actual.equals(expected), "pixel mismatch: " + shape + " " + gradient + " " + direction)
                        cases++
                    }
                }
            }
            compare(cases, 64)
            console.log("SO_SURFACE_QT pixel_equivalence_cases=" + cases + " backend=software")
        }
    }
}
