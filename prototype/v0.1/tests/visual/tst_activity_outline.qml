// SPDX-License-Identifier: MIT
// Compare both actual outline implementations at deterministic animation phases.
// The CI-only copies have their internal Timer disabled, identically.
import QtQuick
import QtTest
import "current" as Current
import "reference" as Reference

Item {
    width: 260
    height: 80
    Rectangle {
        id: currentBox
        width: 120; height: 80
        color: "#112233"
        Current.SoActivityOutline { id: currentOutline; anchors.fill: parent }
    }
    Rectangle {
        id: referenceBox
        x: 140; width: 120; height: 80
        color: "#112233"
        Reference.SoActivityOutline { id: referenceOutline; anchors.fill: parent }
    }
    SignalSpy { id: currentSpy; target: currentOutline; signalName: "painted" }
    SignalSpy { id: referenceSpy; target: referenceOutline; signalName: "painted" }
    TestCase {
        name: "SoledadOutlinePixels"
        when: windowShown
        function test_exact_strokes() {
            const blank = grabImage(currentBox)
            let cases = 0
            for (const shape of ["square","taskSquare","taskRounded","rounded","capsule","oval","circle","diamond","heart","star"]) {
                for (const effect of ["steady","orbit","glow","breathe","orbitGlow"]) {
                    for (let i = 0; i < 3; ++i) {
                        currentSpy.clear()
                        referenceSpy.clear()
                        for (const item of [currentOutline, referenceOutline]) {
                            item.activeForState = true
                            item.shape = shape
                            item.effectStyle = effect
                            item.allowMotion = true
                            item.useExternalPulse = true
                            item.phase = [0.11,0.37,0.79][i]
                            item.externalPulsePhase = item.phase
                            item.trailStyle = ["solid","dotted","dashed"][i]
                            item.strokeSize = [0.5,1,2][i]
                            item.glowGradient = i !== 1
                            item.glowIntensity = i === 1 ? 0 : 0.7
                            item.borderMarginX = i === 2 ? 1.9 : 14
                            item.borderMarginY = i === 2 ? 2 : 11
                            item.requestPaint()
                        }
                        tryVerify(function() { return currentSpy.count > 0 && referenceSpy.count > 0 })
                        wait(40)
                        const actual = grabImage(currentBox)
                        const expected = grabImage(referenceBox)
                        verify(!actual.equals(blank), "empty image: " + shape + " " + effect)
                        verify(actual.equals(expected), "pixel mismatch: " + shape + " " + effect + " " + i)
                        cases++
                    }
                }
            }
            compare(cases, 150)
            console.log("SO_OUTLINE_QT pixel_equivalence_cases=" + cases + " backend=software deterministic_phases")
        }
    }
}
