// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import "variants" as V

Item {
    width: 400; height: 80
    Rectangle { id: a; width:120; height:80; color:"#112233"
        V.Original { id: reference; anchors.fill:parent }
    }
    Rectangle { id: b; x:140; width:120; height:80; color:a.color
        V.Original { id: duplicate; anchors.fill:parent }
    }
    Rectangle { id: c; x:280; width:120; height:80; color:a.color
        V.GlobalAlpha { id: candidate; anchors.fill:parent }
    }
    SignalSpy { id: sa; target:reference; signalName:"painted" }
    SignalSpy { id: sb; target:duplicate; signalName:"painted" }
    SignalSpy { id: sc; target:candidate; signalName:"painted" }
    TestCase {
        name: "OutlinePulsePixels"
        when: windowShown
        function test_pixels() {
            const backend=reference.GraphicsInfo.api===GraphicsInfo.OpenGL?"opengl":
                          reference.GraphicsInfo.api===GraphicsInfo.Software?"software":"other"
            verify(backend!=="other")
            let cases=0, controls=0, exact=0, firstMismatch=null
            for(const shape of ["square","taskSquare","taskRounded","rounded","capsule","oval","circle","diamond","heart","star"])
            for(let profile=0;profile<4;profile++)
            for(const phase of [0,0.12,0.25,0.49,0.73,0.98]){
                a.color=profile%2===0?"#112233":"#dddbaa"
                for(const item of [reference,duplicate,candidate]){
                    item.activeForState=true
                    item.effectStyle="breathe"
                    item.allowMotion=true
                    item.useExternalPulse=true
                    item.shape=shape
                    item.glowIntensity=[0.7,1,0.13,0.9][profile]
                    item.pulseDepth=[0.7,1,0.1,0.83][profile]
                    item.glowSpread=[5,8,1,3][profile]
                    item.strokeSize=[1,2,0.5,1.4][profile]
                    item.borderMarginX=profile===3?1.9:14
                    item.borderMarginY=profile===3?2:11
                    item.accentColor=profile===2?"#e12266":"#35d7ff"
                    item.glowColor=profile===2?"#188ac3":"#ffab52"
                    item.glowGradient=profile%2===0
                    item.externalPulsePhase=phase
                }
                sa.clear();sb.clear();sc.clear()
                for(const item of [reference,duplicate,candidate]) item.requestPaint()
                tryVerify(function(){return sa.count>0&&sb.count>0&&sc.count>0})
                wait(35)
                const ref=grabImage(a),control=grabImage(b),actual=grabImage(c)
                verify(ref.equals(control),"control mismatch "+shape+" "+profile+" "+phase)
                controls++
                if(ref.equals(actual)) exact++
                else if(firstMismatch===null) {
                    let differences=0,maxChannel=0
                    for(let y=0;y<80;y++)
                    for(let x=0;x<120;x++){
                        const p=ref.pixel(x,y),q=actual.pixel(x,y)
                        const delta=Math.max(Math.abs(p.r-q.r),Math.abs(p.g-q.g),Math.abs(p.b-q.b),Math.abs(p.a-q.a))
                        if(delta>0) differences++
                        maxChannel=Math.max(delta,maxChannel)
                    }
                    firstMismatch={shape:shape,profile:profile,phase:phase,differentPixels:differences,maxChannel8Bit:Math.round(maxChannel*255)}
                }
                cases++
            }
            compare(cases,240);compare(controls,cases)
            console.log("PULSE_PIXEL_RESULT "+JSON.stringify({backend:backend,dpr:reference.Screen.devicePixelRatio,cases:cases,controlsExact:controls,candidateExact:exact,firstMismatch:firstMismatch}))
        }
    }
}
