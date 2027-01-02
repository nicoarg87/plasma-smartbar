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
        function test_inactive_palette_requests_and_restore() {
            tryVerify(function() { return currentNormal.available && referenceNormal.available })
            let avoided = 0
            let restored = 0
            for (const shape of ["square", "leftTip", "capsule"]) {
                const tip = shape === "leftTip"
                appearance.soledadShape=shape
                appearance.soledadGradientEnabled=false
                appearance.soledadGradientColorCount=2
                appearance.soledadGradientDirection="leftRight"
                appearance.soledadOpacity=0.6
                appearance.gradientBreathingFactor=0.8
                appearance.soledadColor="#111111"
                appearance.soledadGradientEnd="#222222"
                appearance.soledadGradientThird="#333333"
                appearance.displaySoledadColor="#31577a"
                appearance.displaySoledadGradientEnd="#a24530"
                appearance.displaySoledadGradientThird="#36a65c"
                currentSpy.target=tip?currentTip:currentNormal
                referenceSpy.target=tip?referenceTip:referenceNormal
                currentSpy.clear(); referenceSpy.clear()
                currentSpy.target.requestPaint(); referenceSpy.target.requestPaint()
                tryVerify(function(){return currentSpy.count>0 && referenceSpy.count>0})
                wait(60)
                verify(grabImage(currentBox).equals(grabImage(referenceBox)))
                function change(key,value,expectsPaint) {
                    // Let the preceding render finish before testing a single signal.
                    wait(60)
                    const before=grabImage(currentBox)
                    currentSpy.clear(); referenceSpy.clear()
                    verify(appearance[key]!==value,"fixture needs a distinct value: "+key)
                    appearance[key]=value
                    tryVerify(function(){return referenceSpy.count>0})
                    if(expectsPaint) tryVerify(function(){return currentSpy.count>0})
                    wait(60)
                    const after=grabImage(currentBox)
                    verify(after.equals(grabImage(referenceBox)),shape+": "+key+" pixels")
                    if(!expectsPaint) {
                        compare(currentSpy.count,0,shape+": "+key+" redundant paint")
                        verify(before.equals(after),shape+": "+key+" changed visible pixels")
                        avoided++
                    } else {
                        verify(!before.equals(after),shape+": "+key+" did not restore/change pixels")
                        restored++
                    }
                }
                // Saved targets change while the displayed palette stays frozen.
                change("soledadColor","#555555",false)
                change("soledadGradientEnd","#666666",false)
                change("soledadGradientThird","#777777",false)
                // Changes to unused stops and gradient geometry while solid.
                change("displaySoledadGradientEnd","#df9650",false)
                change("displaySoledadGradientThird","#4367df",false)
                change("soledadGradientDirection","bottomTop",false)
                change("soledadGradientColorCount",3,false)
                // A live gradient uses the latest values, not a stale texture.
                change("soledadGradientEnabled",true,true)
                change("soledadGradientColorCount",2,true)
                change("displaySoledadGradientThird","#90d010",false)
                change("soledadGradientColorCount",3,true)
                change("displaySoledadGradientEnd","#e930a0",true)
                change("soledadGradientDirection","topBottom",true)
                change("displaySoledadColor","#d08038",true)
            }
            compare(avoided,24)
            compare(restored,18)
            console.log("SO_PALETTE_QT avoided_cases="+avoided+" visible_restore_cases="+restored+" exact_pixels=true")
        }
        function test_zero_opacity_breathing_and_restore() {
            tryVerify(function() { return currentNormal.available && referenceNormal.available })
            let caseCount=0
            let referencePaints=0
            let currentPaints=0
            for (const shape of ["square","capsule","leftTip","leftRoundRightSquare"]) {
                const tip=shape==="leftTip"
                appearance.soledadShape=shape
                appearance.soledadGradientEnabled=true
                appearance.soledadOpacity=0
                appearance.gradientBreathingFactor=0.5
                currentSpy.target=tip?currentTip:currentNormal
                referenceSpy.target=tip?referenceTip:referenceNormal
                const currentSurface=tip?currentTip:currentNormal
                const referenceSurface=tip?referenceTip:referenceNormal
                currentSpy.clear(); referenceSpy.clear()
                currentSurface.requestPaint(); referenceSurface.requestPaint()
                tryVerify(function(){return currentSpy.count>0 && referenceSpy.count>0})
                wait(40)
                const zero=grabImage(currentBox)
                verify(zero.equals(grabImage(referenceBox)),"zero baseline mismatch")
                verify(Qt.colorEqual(zero.pixel(150,22),currentBox.color),"zero fill is not transparent")
                if(tip) {
                    let hasStroke=false
                    for(let y=0;y<zero.height&&!hasStroke;y++)
                        for(let x=0;x<zero.width&&!hasStroke;x++)
                            hasStroke=!Qt.colorEqual(zero.pixel(x,y),currentBox.color)
                    verify(hasStroke,"tip stroke must remain visible")
                }
                currentSpy.clear(); referenceSpy.clear()
                for(let i=0;i<20;i++) {
                    appearance.gradientBreathingFactor=i%2 ? 0.61 : 0.82
                    wait(50)
                }
                verify(referenceSpy.count>=18,"reference did not repaint")
                compare(currentSpy.count,0)
                referencePaints+=referenceSpy.count
                currentPaints+=currentSpy.count
                verify(zero.equals(grabImage(currentBox)),"zero opacity changed during breathing")
                verify(zero.equals(grabImage(referenceBox)),"reference zero opacity changed")
                currentSpy.clear(); referenceSpy.clear()
                appearance.soledadOpacity=0.6
                tryVerify(function(){return currentSpy.count>0 && referenceSpy.count>0})
                wait(40)
                const restored=grabImage(currentBox)
                verify(restored.equals(grabImage(referenceBox)),"restored phase differs")
                verify(!Qt.colorEqual(restored.pixel(150,22),currentBox.color),"positive opacity did not restore")
                currentSpy.clear(); referenceSpy.clear()
                appearance.gradientBreathingFactor=0.38
                tryVerify(function(){return currentSpy.count>0 && referenceSpy.count>0})
                wait(40)
                verify(grabImage(currentBox).equals(grabImage(referenceBox)),"positive breathing differs")
                ++caseCount
            }
            console.log("SO_SURFACE_ZERO_ALPHA "+JSON.stringify({cases:caseCount,referencePaints:referencePaints,currentPaints:currentPaints,exactRestore:true,tipStroke:true,
                backend:currentNormal.GraphicsInfo.api===GraphicsInfo.OpenGL?"opengl":currentNormal.GraphicsInfo.api===GraphicsInfo.Software?"software":"other"}))
        }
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
            console.log("SO_SURFACE_QT pixel_equivalence_cases=" + cases + " backend=" + (currentNormal.GraphicsInfo.api===GraphicsInfo.OpenGL?"opengl":currentNormal.GraphicsInfo.api===GraphicsInfo.Software?"software":"other"))
        }
    }
}
