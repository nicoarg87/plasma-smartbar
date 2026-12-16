"use strict";
// SPDX-License-Identifier: MIT
// Compare actual stroke commands and the current path/pen at each stroke.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../package/contents/ui/SoActivityOutline.qml"),"utf8");
const guard="if (!(glows && intensity > 0 && margin >= 0.8 && marginY >= 0.8))\n            traceShape(ctx, margin, marginY)";
assert(source.includes(guard));
const baseline=source.replace(guard,"traceShape(ctx, margin, marginY)")
    .replace("ctx.lineWidth = stroke + 3\n                ctx.stroke()","ctx.lineWidth = stroke + 3\n                traceShape(ctx, margin, marginY)\n                ctx.stroke()")
    .replace("ctx.lineWidth = Math.max(1, stroke)\n            ctx.stroke()","ctx.lineWidth = Math.max(1, stroke)\n            traceShape(ctx, margin, marginY)\n            ctx.stroke()");
function compile(s){
    const extract=name=>{
        const start=s.indexOf("function "+name+"("),a=s.indexOf("{",start);
        assert(start>=0);
        let d=1,i=a+1;
        for(;d&&i<s.length;i++){if(s[i]==="{")d++;if(s[i]==="}")d--;}
        assert.equal(d,0);
        return s.slice(start,i);
    };
    const paint=s.slice(s.indexOf("onPaint: {")+10,s.lastIndexOf("\n    }"));
    return new Function("scope","with(scope){"+["traceShape","perimeterForShape","orbitDashPattern"].map(extract).join("\n")+"\n"+paint+"}");
}
const before=compile(baseline),after=compile(source);
const fixture={width:120,height:80,shape:"capsule",enabledEffect:true,strokeSize:1,glowIntensity:.7,glowSpread:5,
    borderMarginX:14,borderMarginY:11,pulseDepth:.7,allowMotion:true,useExternalPulse:true,externalPulsePhase:.2,pulsePhase:.3,
    glowGradient:true,accentColor:{r:.2,g:.4,b:.8},glowColor:{r:.8,g:.4,b:.2},trailPercent:22,trailStyle:"solid",phase:.2,taskCornerRadius:7};
function render(fn,effect,overrides={}){
    let paths=0,trace=[],strokes=[],pen={};
    const pathCommands=new Set(["roundedRect","rect","ellipse","arc","moveTo","lineTo","bezierCurveTo","closePath"]);
    const ctx=new Proxy({},{
        get(_,k){return (...args)=>{
            if(k==="beginPath"){paths++;trace=[];}
            else if(k==="stroke")strokes.push(JSON.parse(JSON.stringify({trace,pen})));
            else if(k==="setLineDash")pen.dash=args[0];
            else if(pathCommands.has(k))trace.push([k,...args]);
        };},
        set(_,k,v){pen[k]=v;return true;}
    });
    fn({...fixture,orbiting:["orbit","orbitGlow"].includes(effect),pulsing:effect==="breathe",
        glows:["glow","breathe","orbitGlow"].includes(effect),...overrides,getContext(){return ctx;},Qt:{rgba(...x){return x;}}});
    return {paths,strokes};
}
const counts={};let cases=0;
for(const effect of ["steady","orbit","glow","breathe","orbitGlow"]){
    const old=render(before,effect),now=render(after,effect);
    assert.deepEqual(now.strokes,old.strokes);
    counts[effect]=[old.paths,now.paths,now.strokes.length];
    for(const shape of ["square","taskSquare","taskRounded","rounded","capsule","oval","circle","diamond","heart","star"])
    for(const trailStyle of ["solid","dotted","dashed"])
    for(const options of [{},{glowIntensity:0},{borderMarginX:1.9,borderMarginY:2,strokeSize:2},
        {allowMotion:false},{glowGradient:false,phase:.79,externalPulsePhase:.79,pulseDepth:1}]){
        const props={shape,trailStyle,...options};
        const a=render(before,effect,props),b=render(after,effect,props);
        assert.deepEqual(b.strokes,a.strokes,shape+" "+effect+" "+trailStyle);
        assert(b.paths<=a.paths);
        cases++;
    }
}
assert.deepEqual(counts,{steady:[1,1,1],orbit:[2,1,2],glow:[10,9,10],breathe:[10,9,10],orbitGlow:[12,9,12]});
console.log("OUTLINE_PATHS "+JSON.stringify({cases,counts}));

// A phase-only update must not redraw a mathematically invariant stroke.
const pulseBinding=source.match(/readonly property bool pulseAffectsPixels: ([^\n]+)/)[1];
const affects=new Function("state","with(state){return "+pulseBinding+"}");
const pulseHandler=source.match(/onExternalPulsePhaseChanged: ([^\n]+)/)[1];
const externalTick=new Function("state","with(state){"+pulseHandler+"}");
const timerPaint=source.match(/if \(outline\.orbiting \|\| outline\.pulseAffectsPixels\) outline\.requestPaint\(\)/)[0];
const localPaint=new Function("outline",timerPaint);
for(const overrides of [{allowMotion:false},{pulseDepth:0},{glowIntensity:0}]) {
    const state={pulsing:true,allowMotion:true,pulseDepth:.7,glowIntensity:.7,useExternalPulse:true,visible:true,...overrides};
    state.pulseAffectsPixels=affects(state);
    assert.equal(state.pulseAffectsPixels,false);
    assert.deepEqual(render(after,"breathe",{...overrides,externalPulsePhase:.1}).strokes,
        render(after,"breathe",{...overrides,externalPulsePhase:.7}).strokes);
    let paints=0; state.requestPaint=()=>paints++;
    for(let i=0;i<1200;i++) {externalTick(state);localPaint({...state,orbiting:false});}
    assert.equal(paints,0);
}
for(const visible of [true,false]) {
    let paints=0;
    externalTick({useExternalPulse:true,pulseAffectsPixels:true,visible,requestPaint:()=>paints++});
    assert.equal(paints,visible?1:0);
}
let activePaints=0;
localPaint({orbiting:true,pulseAffectsPixels:false,requestPaint:()=>activePaints++});
localPaint({orbiting:false,pulseAffectsPixels:true,requestPaint:()=>activePaints++});
assert.equal(activePaints,2);
console.log("OUTLINE_STATIC_PULSE no redundant phase paint requests; animated strokes unchanged (synthetic JS)");
