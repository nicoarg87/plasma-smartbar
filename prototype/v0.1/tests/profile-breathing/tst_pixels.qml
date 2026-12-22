// SPDX-License-Identifier: MIT
// Test-only experiment: never load CachedSurface in the product.
import QtQuick
import QtTest
Item {
    width: 920; height: 64
    SurfaceHost { id: appearance }
    Item {
        id: row; x: 3; y: 2; width: 300; height: 40
        Item { id: grip; x: 20; y: 4; width: 10; height: 30 }
        Item { property bool useTileColor: true; x:40; y:4; width:30; height:30 }
    }
    Rectangle {
        id: a; width: 300; height: 44; color: "#112233"
        SoledadIslandSurface { id: reference; anchors.fill: parent; host: appearance; rowTarget: row; islandTarget: appearance; gripTarget: grip }
    }
    Rectangle {
        id: b; x: 306; width: 300; height: 44; color: a.color
        CachedSurface { id: candidate; anchors.fill: parent; host: appearance; rowTarget: row; islandTarget: appearance; gripTarget: grip }
    }
    Rectangle {
        id: c; x: 612; width: 300; height: 44; color: a.color
        SoledadIslandSurface { id: control; anchors.fill: parent; host: appearance; rowTarget: row; islandTarget: appearance; gripTarget: grip }
    }
    SignalSpy { id: refSpy; target: reference; signalName: "painted" }
    SignalSpy { id: candSpy; target: candidate; signalName: "painted" }
    SignalSpy { id: controlSpy; target: control; signalName: "painted" }
    TestCase {
        name: "BreathingPixels"
        when: windowShown
        function test_matrix() {
            tryVerify(function(){return reference.available && candidate.available && control.available})
            let cases=0, exact=0, baselineExact=0, firstMismatch=null
            // 4 shapes × 4 directions × 2 stop counts × 3 opacities × 4 factors.
            // Alternate backgrounds; a separate solid case checks cutouts.
            for (const shape of ["square","capsule","leftRoundRightSquare","leftSquareRightRound"])
            for (const direction of ["leftRight","rightLeft","topBottom","bottomTop"])
            for (const count of [2,3])
            for (const alpha of [0.25,0.6,1])
            for (const factor of [0.35,0.61,0.83,1]) {
                appearance.soledadShape=shape
                appearance.soledadGradientDirection=direction
                appearance.soledadGradientColorCount=count
                appearance.soledadOpacity=alpha
                appearance.gradientBreathingFactor=factor
                a.color=cases%2 ? "#e8eeff" : "#112233"
                // Ensure a fresh reference and both candidate/control frames.
                refSpy.clear(); candSpy.clear(); controlSpy.clear()
                reference.requestPaint(); candidate.requestPaint(); control.requestPaint()
                tryVerify(function(){return refSpy.count>0 && candSpy.count>0 && controlSpy.count>0})
                wait(30)
                const pa=grabImage(a), pb=grabImage(b), pc=grabImage(c)
                compare(pa.width, 300); compare(pa.height,44)
                verify(!Qt.colorEqual(pa.pixel(150,22),a.color), "empty reference")
                verify(pa.equals(pc),"identical baseline instances differ")
                ++baselineExact
                if(pa.equals(pb)) ++exact
                else if(firstMismatch===null) {
                    let different=0, maxChannel=0
                    for(let y=0;y<pa.height;y++) for(let x=0;x<pa.width;x++) {
                        const u=pa.pixel(x,y),v=pb.pixel(x,y)
                        if(!Qt.colorEqual(u,v)) {
                            ++different
                            maxChannel=Math.max(maxChannel,Math.round(255*Math.max(
                                Math.abs(u.r-v.r),Math.abs(u.g-v.g),Math.abs(u.b-v.b),Math.abs(u.a-v.a))))
                        }
                    }
                    firstMismatch={shape:shape,direction:direction,count:count,alpha:alpha,factor:factor,different:different,maxChannel:maxChannel}
                }
                ++cases
            }
            appearance.soledadGradientEnabled=false
            appearance.soledadShape="square"
            reference.requestPaint(); candidate.requestPaint(); control.requestPaint()
            wait(80)
            const solid=grabImage(a)
            verify(solid.equals(grabImage(b)), "solid cutouts changed")
            verify(Qt.colorEqual(solid.pixel(58,21),a.color),"tray cutout missing")
            verify(Qt.colorEqual(solid.pixel(28,21),a.color),"grip cutout missing")
            appearance.soledadGradientEnabled=true
            appearance.soledadOpacity=.6
            wait(100)
            refSpy.clear(); candSpy.clear()
            for(let i=0;i<20;i++) {
                appearance.gradientBreathingFactor=i%2 ? .62 : .8
                wait(50)
            }
            verify(refSpy.count>=18, "reference did not repaint")
            compare(candSpy.count,0)
            console.log("BREATH_PIXELS "+JSON.stringify({cases:cases,baselineExact:baselineExact,candidateExact:exact,firstMismatch:firstMismatch,
                referencePaints:refSpy.count,candidatePaints:candSpy.count,solidCutouts:true,
                backend:reference.GraphicsInfo.api===GraphicsInfo.OpenGL?"opengl":reference.GraphicsInfo.api===GraphicsInfo.Software?"software":"other"}))
        }
    }
}
