"use strict";
// SPDX-License-Identifier: MIT
// Execute actual QML signal handlers and Canvas command streams with a
// recording context. Not a native render, scheduler or CPU benchmark.
const assert=require("node:assert/strict"), fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..","package","contents","ui",p),"utf8");
const names=["SoledadIslandSurface.qml","SoledadTipBackground.qml"];
const color=(r,g,b)=>({r,g,b});
let cases=0;
for(const name of names){
    const s=read(name);
    const visibility=s.match(/visible: (host\.soledadShape [!=]== "leftTip")/)[1];
    const isVisible=new Function("host","return "+visibility);
    const paintGate=s.match(/function requestVisiblePaint\(\) \{([^\n]+)\}/)[1];
    const gate=new Function("visible","requestPaint",paintGate);
    const handler=s.match(/function onGradientBreathingFactorChanged\(\) \{([\s\S]*?)\}/)[1];
    const tick=new Function("host","canvas",handler);
    const legacy=new Function("host","canvas",handler.replace(" && host.soledadOpacity !== 0","").replace("requestVisiblePaint","requestPaint"));
    assert.match(handler,/host\.soledadOpacity !== 0/);
    const body=s.slice(s.indexOf("onPaint: {")+10,s.lastIndexOf("\n                }"));
    const guard="if (width <= 0 || height <= 0 || !visible) return";
    assert(body.includes(guard));
    const oldBody=body.replace(guard,"");
    const paint=new Function("scope","with(scope){"+body+"}");
    const previous=new Function("scope","with(scope){"+oldBody+"}");
    assert.match(s,/onVisibleChanged: (?:if \(visible\) )?requestVisiblePaint\(\)/);
    // Every explicit paint request is gated, including geometry and color changes.
    assert.equal((s.match(/\brequestPaint\(\)/g)||[]).length,1);
    for(const shape of ["leftTip","square","capsule","leftRoundRightSquare","leftSquareRightRound"]){
        for(const gradient of [false,true]){
            const host={soledadShape:shape,soledadGradientEnabled:gradient,soledadOpacity:.6};
            const visible=isVisible(host);
            let before=0,after=0;
            legacy(host,{requestPaint(){before++;}});
            for(let i=1;i<1200;i++)legacy(host,{requestPaint(){before++;}});
            const canvas={requestVisiblePaint(){gate(visible,()=>after++);}};
            for(let i=0;i<1200;i++)tick(host,canvas);
            assert.equal(before,gradient?1200:0);
            assert.equal(after,gradient&&visible?1200:0);
            let zeroBefore=0,zeroAfter=0,nonzeroAfter=0;
            for(let i=0;i<1200;i++) {
                legacy({...host,soledadOpacity:0},{requestPaint(){zeroBefore++;}});
                tick({...host,soledadOpacity:0},{requestVisiblePaint(){gate(visible,()=>zeroAfter++);}});
                tick({...host,soledadOpacity:.0001},{requestVisiblePaint(){gate(visible,()=>nonzeroAfter++);}});
            }
            assert.equal(zeroBefore,gradient?1200:0);
            assert.equal(zeroAfter,0);
            assert.equal(nonzeroAfter,gradient&&visible?1200:0);
            assert.match(s,/function onSoledadOpacityChanged\(\) \{ canvas.requestVisiblePaint\(\) \}/);
            // Reveal invalidates the texture once, using the latest state.
            let reveal=0;gate(false,()=>reveal++);gate(true,()=>reveal++);
            assert.equal(reveal,1);
            for(const direction of ["leftRight","rightLeft","topBottom","bottomTop"])
            for(const count of [2,3])
            for(const factor of [.4,.7,1]){
                function run(fn,exposed){
                    const trace=[];
                    const ctx=new Proxy({},{
                        get(_,k){return (...args)=>{
                            trace.push([k,...args]);
                            if(k==="createLinearGradient")return {addColorStop(...a){trace.push(["stop",...a]);}};
                        };},
                        set(_,k,v){trace.push(["set",k,typeof v==="object"?"gradient":v]);return true;}
                    });
                    const grip={visible:true,x:20,y:4,width:10,height:30};
                    fn({width:300,height:44,visible:exposed,getContext(){trace.push(["context"]);return ctx;},
                        Qt:{rgba(...args){return args.join(",");}},
                        host:{...host,soledadGradientDirection:direction,soledadGradientColorCount:count,
                            displaySoledadColor:color(.2,.3,.4),displaySoledadGradientEnd:color(.7,.2,.1),
                            displaySoledadGradientThird:color(.1,.4,.8),soledadOpacity:.6,gradientBreathingFactor:factor,
                            trayButtonColorOverride:true,gripButtonColorOverride:true,trayButtonShape:"rounded",gripShape:"square"},
                        islandTarget:{topLeftRadius:20,topRightRadius:0,bottomLeftRadius:20,bottomRightRadius:0},
                        rowTarget:{x:3,y:2,children:[grip,{visible:true,useTileColor:true,x:40,y:4,width:30,height:30}]},gripTarget:grip});
                    return trace;
                }
                if(visible){assert.deepEqual(run(paint,true),run(previous,true));cases++;}
                assert.deepEqual(run(paint,false),[]);
            }
        }
    }
}
console.log("EXCLUSIVE_SO_SURFACE hidden_requests_before=1200 after=0 visible_positive_requests=1200 zero_opacity_requests=0 restored_positive_requests=1200 visible_canvas_trace_cases="+cases+"; synthetic handler and Canvas commands, not actual render count");
