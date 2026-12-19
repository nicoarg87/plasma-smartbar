// SPDX-License-Identifier: MIT
// Current translucent tip vs exact pre-optimization reference in Qt software.
import QtQuick
import QtTest
import "current" as Current
import "reference" as Reference

Item {
    width: 640; height: 100
    QtObject {
        id: appearance
        property string malvinaShape: "square"
        property color malvinaColor: "#31577a"
        property color displayMalvinaColor: "#31577a"
        property color malvinaGradientEnd: "#a24530"
        property color displayMalvinaGradientEnd: "#a24530"
        property color malvinaGradientThird: "#36a65c"
        property color displayMalvinaGradientThird: "#36a65c"
        property color displayOutlineMalvinaColor: "#ede9a0"
        property bool malvinaGradientEnabled: true
        property int malvinaGradientColorCount: 2
        property string malvinaGradientDirection: "leftRight"
        property real malvinaOpacity: 0.6
        property real malvinaGradientBreathingFactor: 1
        property var outlineConfig: ({malvina:{style:"solid",width:2,opacity:0.7}})
    }
    Rectangle {
        id: currentBox
        width: 300; height: 44; color: "#112233"
        Current.MalvinaTipSurface { id: currentTip; anchors.fill: parent; host: appearance }
    }
    Rectangle {
        id: referenceBox
        x: 320; width: 300; height: 44; color: "#112233"
        Reference.MalvinaTipSurface { id: referenceTip; anchors.fill: parent; host: appearance }
    }
    SignalSpy { id: currentSpy; target: currentTip; signalName: "painted" }
    SignalSpy { id: referenceSpy; target: referenceTip; signalName: "painted" }
    TestCase {
        name: "MalvinaTipVisibility"
        when: windowShown
        function compareVisible() {
            tryVerify(function() { return currentSpy.count > 0 && referenceSpy.count > 0 })
            wait(40)
            const actual = grabImage(currentBox)
            const expected = grabImage(referenceBox)
            verify(!Qt.colorEqual(actual.pixel(150,22), currentBox.color), "empty render")
            verify(actual.equals(expected), "Malvina tip pixel mismatch")
        }
        function test_pixels_and_reveal() {
            tryVerify(function() { return currentTip.available && referenceTip.available })
            let cases = 0
            for (const gradient of [true,false])
                for (const direction of ["leftRight","rightLeft","topBottom","bottomTop"])
                    for (const count of [2,3])
                        for (const outline of [true,false]) {
                            appearance.malvinaShape = "square"
                            verify(!currentTip.visible)
                            appearance.malvinaGradientEnabled = gradient
                            appearance.malvinaGradientDirection = direction
                            appearance.malvinaGradientColorCount = count
                            appearance.malvinaGradientBreathingFactor = cases % 2 ? 0.45 : 0.85
                            appearance.malvinaOpacity = cases % 2 ? 0.60 : 0.75
                            appearance.displayMalvinaColor = cases % 2 ? "#31577a" : "#d08038"
                            appearance.outlineConfig = {malvina:{style:outline?"solid":"none",width:2,opacity:0.7}}
                            currentSpy.clear(); referenceSpy.clear()
                            appearance.malvinaShape = "leftTip"
                            compareVisible()
                            cases++
                        }
            compare(cases,32)
            currentBox.visible = false
            referenceBox.visible = false
            verify(!currentTip.visible)
            appearance.displayMalvinaColor = "#2aa5d0"
            appearance.malvinaGradientBreathingFactor = 0.52
            currentSpy.clear(); referenceSpy.clear()
            currentBox.visible = true
            referenceBox.visible = true
            compareVisible()
            console.log("MALVINA_TIP_QT pixel_equivalence_cases="+cases+" ancestor_reveal=pass")
        }
    }
}
