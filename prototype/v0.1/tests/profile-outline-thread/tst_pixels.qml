// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import "variants" as V

Item {
    width: 460; height: 100
    property int sampleWidth: 120
    property int sampleHeight: 80
    Rectangle { id: a; width:sampleWidth; height:sampleHeight; color:"#112233"
        Loader { id: la; anchors.fill:parent; sourceComponent: original }
    }
    Rectangle { id: b; x:150; width:sampleWidth; height:sampleHeight; color:a.color
        Loader { id: lb; anchors.fill:parent; sourceComponent: original }
    }
    Rectangle { id: c; x:300; width:sampleWidth; height:sampleHeight; color:a.color
        Loader { id: lc; anchors.fill:parent; sourceComponent: threaded }
    }
    Component { id: original; V.Original {} }
    Component { id: threaded; V.Threaded {} }
    SignalSpy { id: sa; target:la.item; signalName:"painted" }
    SignalSpy { id: sb; target:lb.item; signalName:"painted" }
    SignalSpy { id: sc; target:lc.item; signalName:"painted" }
    TestCase {
        name: "OutlineThreadPixels"
        when: windowShown
        property int cases: 0
        property int controls: 0
        property int exact: 0
        property var firstMismatch: null
        function items() { return [la.item,lb.item,lc.item] }
        function loaders() { return [la,lb,lc] }
        function ready() {
            tryVerify(function(){return items().every(function(i){return i && i.available})})
        }
        function paint() {
            ready()
            sa.clear(); sb.clear(); sc.clear()
            for(const i of items()) i.requestPaint()
            tryVerify(function(){return sa.count>0&&sb.count>0&&sc.count>0})
            compare(la.item.renderStrategy, Canvas.Immediate)
            compare(lb.item.renderStrategy, Canvas.Immediate)
            compare(lc.item.renderStrategy, Canvas.Threaded)
            wait(35)
        }
        function check(label,blank) {
            const ref=grabImage(a),control=grabImage(b),actual=grabImage(c)
            verify(ref.equals(control),"reference control mismatch "+label)
            controls++
            if(blank!==undefined) verify(ref.equals(blank),"expected empty "+label)
            if(ref.equals(actual)) exact++
            else if(firstMismatch===null) {
                let differences=0,maxChannel=0
                for(let y=0;y<sampleHeight;y++)
                for(let x=0;x<sampleWidth;x++){
                    const p=ref.pixel(x,y),q=actual.pixel(x,y)
                    const delta=Math.max(Math.abs(p.r-q.r),Math.abs(p.g-q.g),Math.abs(p.b-q.b),Math.abs(p.a-q.a))
                    if(delta>0) differences++
                    maxChannel=Math.max(delta,maxChannel)
                }
                firstMismatch={label:label,differentPixels:differences,maxChannel8Bit:Math.round(maxChannel*255)}
            }
            cases++
        }
        function configure(shape,mode,p) {
            sampleWidth=[120,100,134][p]; sampleHeight=[80,66,75][p]
            a.color=p%2===0?"#112233":"#dddbaa"
            for(const i of items()){
                i.activeForState=true; i.shape=shape; i.effectStyle=mode
                i.allowMotion=true; i.useExternalPulse=false
                i.glowIntensity=[0.7,1,0.13][p]; i.pulseDepth=[0.7,1,0.1][p]
                i.glowSpread=[5,8,1][p]; i.strokeSize=[1,2,0.5][p]
                i.borderMarginX=p===1?1.9:14; i.borderMarginY=p===1?2:11
                i.accentColor=p===2?"#e12266":"#35d7ff"
                i.glowColor=p===2?"#188ac3":"#ffab52"
                i.glowGradient=p%2===0
                i.trailStyle=["solid","dotted","dashed"][p]
                i.phase=[0.11,0.37,0.79][p]; i.pulsePhase=i.phase
            }
        }
        function test_pixels() {
            const backend=a.GraphicsInfo.api===GraphicsInfo.OpenGL?"opengl":
                          a.GraphicsInfo.api===GraphicsInfo.Software?"software":"other"
            verify(backend!=="other")
            wait(80)
            const blank=grabImage(a)
            for(const shape of ["square","taskSquare","taskRounded","rounded","capsule","oval","circle","diamond","heart","star"])
            for(const mode of ["steady","orbit","glow","breathe","orbitGlow"])
            for(let p=0;p<3;p++){
                configure(shape,mode,p); paint()
                if(cases===0) verify(!grabImage(a).equals(blank),"first frame missing")
                check(shape+" "+mode+" "+p)
            }
            configure("capsule","orbitGlow",0);paint()
            for(const i of items()) i.activeForState=false
            wait(80);check("inactive",blank)
            for(const i of items()) i.activeForState=true
            paint();check("reactivated")
            for(const i of items()) i.effectStyle="off"
            wait(80);check("off",blank)
            for(const i of items()) i.effectStyle="breathe"
            paint();check("effect restored")
            for(const l of loaders()) l.visible=false
            wait(80);check("hidden",blank)
            for(const l of loaders()) l.visible=true
            paint();check("reexposed")
            for(const l of loaders()) l.active=false
            wait(80)
            for(const l of loaders()) l.active=true
            tryVerify(function(){return items().every(function(i){return !!i})})
            configure("capsule","orbitGlow",0);paint();check("canvas recreated")
            compare(cases,157);compare(controls,cases)
            console.log("THREAD_PIXEL_RESULT "+JSON.stringify({backend:backend,dpr:a.Screen.devicePixelRatio,cases:cases,controlsExact:controls,candidateExact:exact,firstMismatch:firstMismatch}))
        }
    }
}
