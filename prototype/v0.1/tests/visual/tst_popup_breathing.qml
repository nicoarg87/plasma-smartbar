// SPDX-License-Identifier: MIT
// Actual shared surface, with the four production window bindings mirrored
// verbatim and guarded by the Node regression (no KDE compositor needed).
import QtQuick
import QtTest
import "current" as Current

Item {
    width: 320; height: 360
    QtObject {
        id: appearance
        property real gradientBreathingFactor: 1
        property bool soledadGradientEnabled: true
        property color displaySoledadColor: "#31577a"
        property color displaySoledadGradientEnd: "#a24530"
        property color displaySoledadGradientThird: "#36a65c"
        property int soledadGradientColorCount: 3
        property string soledadGradientDirection: "leftRight"
        property real soledadOpacity: 0.6
        property real soledadRadius: 12
        property color displayOutlineSoColor: "#5d7c90"
        property color displaySoActivityColor: "#35d7ff"
        property color displaySoActivityGlowColor: "#ffab52"
        property color displaySoTextColor: "white"
        property var outlineConfig: ({soledad:{opacity:0.7,width:1,style:"solid"}})
    }
    QtObject { id: preview; property bool visible: false; property var appearanceHost: appearance }
    QtObject { id: chooser; property bool visible: false; property var appearanceHost: appearance }
    QtObject { id: menu; property bool visible: false; property var appearanceHost: appearance }
    QtObject { id: panel; property bool visible: false; property var appearanceHost: appearance }
    Rectangle {
        id: currentBox; width: 140; height: 64; color: "#162638"
        Current.SoledadTaskPreviewSurface {
            id: thumbnail
            anchors.fill: parent
            appearanceHost: appearance
            visible: preview.visible
            breathingExposed: preview.visible
        }
        Current.SoledadTaskPreviewSurface {
            id: group
            anchors.fill: parent
            appearanceHost: appearance
            visible: chooser.visible
            breathingExposed: chooser.visible
        }
        Current.SoledadTaskPreviewSurface {
            id: sni
            anchors.fill: parent
            appearanceHost: appearance
            visible: menu.visible
            breathingFactor: menu.visible && gradientEnabled ? menu.appearanceHost.gradientBreathingFactor : 1
        }
        Current.SoledadTaskPreviewSurface {
            id: secondary
            anchors.fill: parent
            appearanceHost: appearance
            visible: panel.visible
            breathingFactor: panel.visible && gradientEnabled ? panel.appearanceHost.gradientBreathingFactor : 1
        }
    }
    Rectangle {
        id: referenceBox; x: 160; width: 140; height: 64; color: "#162638"
        Current.SoledadTaskPreviewSurface {
            id: reference
            anchors.fill: parent
            appearanceHost: appearance
            // Exact previous unguarded expression.
            breathingFactor: gradientEnabled ? appearanceHost.gradientBreathingFactor : 1
        }
    }
    SignalSpy { id: thumbSpy; target: thumbnail; signalName: "breathingFactorChanged" }
    SignalSpy { id: groupSpy; target: group; signalName: "breathingFactorChanged" }
    SignalSpy { id: sniSpy; target: sni; signalName: "breathingFactorChanged" }
    SignalSpy { id: secondarySpy; target: secondary; signalName: "breathingFactorChanged" }
    SignalSpy { id: referenceSpy; target: reference; signalName: "breathingFactorChanged" }
    TestCase {
        name: "PopupBreathing"
        when: windowShown
        function test_hidden_and_reveal() {
            const spies = [thumbSpy, groupSpy, sniSpy, secondarySpy]
            const windows = [preview, chooser, menu, panel]
            const surfaces = [thumbnail, group, sni, secondary]
            for (const spy of spies) { verify(spy.valid); spy.clear() }
            referenceSpy.clear()
            for (let i=0; i<120; ++i) {
                appearance.gradientBreathingFactor = i % 2 ? 0.7 : 0.4
                compare(reference.breathingFactor, appearance.gradientBreathingFactor)
                for (const item of surfaces) compare(item.breathingFactor, 1)
            }
            compare(referenceSpy.count, 120)
            for (const spy of spies) compare(spy.count, 0)
            let cases=0
            for (let i=0; i<windows.length; ++i) {
                const win=windows[i], item=surfaces[i]
                win.visible=true
                compare(item.breathingFactor, appearance.gradientBreathingFactor)
                for (const alpha of [0.28, 0.54, 1]) {
                    for (const gradient of [true, false]) {
                        appearance.soledadGradientEnabled=gradient
                        appearance.gradientBreathingFactor=alpha
                        compare(item.breathingFactor, reference.breathingFactor)
                        wait(40)
                        const actual=grabImage(currentBox), expected=grabImage(referenceBox)
                        compare(actual.width, expected.width)
                        compare(actual.height, expected.height)
                        verify(!Qt.colorEqual(expected.pixel(70,32), referenceBox.color), "empty reference")
                        verify(actual.equals(expected), "pixel mismatch popup " + i + " alpha " + alpha + " gradient " + gradient)
                        ++cases
                    }
                }
                win.visible=false
                appearance.soledadGradientEnabled=true
                appearance.gradientBreathingFactor=0.8
                compare(item.breathingFactor,1)
            }
            console.log("POPUP_BREATHING hidden_reference_notifications_per_surface=120 hidden_current_notifications_all_four=0 visible_exact_pixel_cases="+cases)
        }
    }
}
