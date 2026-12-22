"use strict";
// SPDX-License-Identifier: MIT
// Compare actual stroke commands and the current path/pen at each stroke.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../package/contents/ui/SoActivityOutline.qml"),"utf8");
const guard="if (!(glows && intensity > 0 && margin >= 0.8 && marginY >= 0.8))\n            traceShape(ctx, margin, marginY)";
assert(source.includes(guard));
const haloOld="            const steps = 9\n            for (let i = steps - 1; i >= 0; --i) {\n                const t = i / (steps - 1) // 0: borde de SO; 1: extremo exterior\n                const haloMargin = margin - spread * t\n                const falloff = (1 - t) * (1 - t)\n                const alpha = Math.min(1, intensity * breathing * (0.10 + 0.48 * falloff))\n                const selected = glowGradient\n                    ? Qt.rgba(accentColor.r * (1-t) + glowColor.r*t,\n                              accentColor.g * (1-t) + glowColor.g*t,\n                              accentColor.b * (1-t) + glowColor.b*t, alpha)\n                    : Qt.rgba(glowColor.r, glowColor.g, glowColor.b, alpha)\n                ctx.strokeStyle = selected\n                ctx.lineWidth = 1.8 + 1.7 * (1 - t)\n                traceShape(ctx, Math.max(0.8, haloMargin),\n                           Math.max(0.8, marginY - spread * t))\n                ctx.stroke()\n            }";
const haloNew="            const layers = haloLayers\n            for (let i = 0; i < layers.length; ++i) {\n                const layer = layers[i]\n                const alpha = Math.min(1, intensity * breathing * layer.falloff)\n                ctx.strokeStyle = Qt.rgba(layer.r, layer.g, layer.b, alpha)\n                ctx.lineWidth = layer.lineWidth\n                traceShape(ctx, Math.max(0.8, margin - spread * layer.t),\n                           Math.max(0.8, marginY - spread * layer.t))\n                ctx.stroke()\n            }";
assert(source.includes(haloNew));
const orbitNew="            const perimeter = orbitGeometry.perimeter\n            ctx.setLineDash(orbitGeometry.pattern)";
const orbitOld="            const perimeter = perimeterForShape(margin)\n            ctx.setLineDash(orbitDashPattern(perimeter, stroke))";
assert(source.includes(orbitNew));
const baseline=source.replace(orbitNew,orbitOld).replace(haloNew,haloOld).replace(guard,"traceShape(ctx, margin, marginY)")
    .replace("ctx.lineWidth = stroke + 3\n                ctx.stroke()","ctx.lineWidth = stroke + 3\n                traceShape(ctx, margin, marginY)\n                ctx.stroke()")
    .replace("ctx.lineWidth = Math.max(1, stroke)\n            ctx.stroke()","ctx.lineWidth = Math.max(1, stroke)\n            traceShape(ctx, margin, marginY)\n            ctx.stroke()");
function extract(s,name){
        const start=s.indexOf("function "+name+"("),a=s.indexOf("{",start);
        assert(start>=0);
        let d=1,i=a+1;
        for(;d&&i<s.length;i++){if(s[i]==="{")d++;if(s[i]==="}")d--;}
        assert.equal(d,0);
        return s.slice(start,i);
}
function compile(s){
    const paint=s.slice(s.indexOf("onPaint: {")+10,s.lastIndexOf("\n    }"));
    return new Function("scope","with(scope){"+["traceShape","perimeterForShape","orbitDashPattern"].map(name=>extract(s,name)).join("\n")+"\n"+paint+"}");
}
const before=compile(baseline),after=compile(source);
const geometryBinding=source.match(/readonly property var orbitGeometry: ([^\n]+)\n\s*([^\n]+)/);
assert(geometryBinding);
const getGeometry=new Function("state","with(state){"+
    ["perimeterForShape","orbitDashPattern","buildOrbitGeometry"].map(name=>extract(source,name)).join("\n")+
    "\nreturn "+geometryBinding[1]+geometryBinding[2]+";}");
const buildReferenceGeometry=new Function("state","with(state){"+
    ["perimeterForShape","orbitDashPattern"].map(name=>extract(source,name)).join("\n")+
    "\nconst stroke=Math.max(0.5,Math.min(2,strokeSize));const perimeter=perimeterForShape(borderMarginX-stroke/2-0.5);return {perimeter,pattern:orbitDashPattern(perimeter,stroke)};}");
const haloStart=source.indexOf("function buildHaloLayers(");
const haloEnd=source.indexOf("\n    function traceShape(",haloStart);
assert(haloStart>=0 && haloEnd>haloStart);
const buildHalo=new Function(source.slice(haloStart,haloEnd)+";return buildHaloLayers;")();
assert.match(source,/readonly property var haloLayers: glows \? buildHaloLayers\(accentColor, glowColor, glowGradient\) : \[\]/);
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
    const state={...fixture,orbiting:["orbit","orbitGlow"].includes(effect),pulsing:effect==="breathe",
        glows:["glow","breathe","orbitGlow"].includes(effect),...overrides,getContext(){return ctx;},Qt:{rgba(...x){return x;}}};
    state.haloLayers=overrides.haloLayers || (state.glows?buildHalo(state.accentColor,state.glowColor,state.glowGradient):[]);
    state.orbitGeometry=overrides.orbitGeometry ?? getGeometry(state);
    fn(state);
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

// Reuse a single precomputed palette across an entire active breathing cycle.
const cached=buildHalo(fixture.accentColor,fixture.glowColor,true);
assert.equal(cached.length,9);
for(let i=0;i<1200;i++) {
    const props={externalPulsePhase:i/1200,haloLayers:cached};
    assert.deepEqual(render(after,"breathe",props).strokes,render(before,"breathe",props).strokes);
}
for(const glowGradient of [true,false]) {
    const props={glowGradient,accentColor:{r:.91,g:.12,b:.33},glowColor:{r:.04,g:.82,b:.61}};
    assert.deepEqual(render(after,"breathe",props).strokes,render(before,"breathe",props).strokes);
}
console.log("OUTLINE_HALO_CACHE phase_samples=1200 layers=9 equivalent_strokes; palette changes covered (synthetic JS)");

 
// Reuse the actual derived data across phase-only paints (no synthetic
// claim about Qt binding frequency; that is checked by Qt Quick Test).
let orbitCases=0;
for(const effect of ["orbit","orbitGlow"])
for(const style of ["solid","dotted","dashed"]){
    const state={...fixture,shape:"star",trailStyle:style,trailPercent:85,orbiting:true};
    const geometry=getGeometry(state);
    assert.deepEqual(geometry,buildReferenceGeometry(state));
    for(let i=0;i<1200;i++){
        const props={...state,phase:i/1200};
        assert.deepEqual(render(after,effect,{...props,orbitGeometry:geometry}).strokes,render(before,effect,props).strokes);
        orbitCases++;
    }
    for(const props of [{width:180},{height:90},{shape:"oval"},{strokeSize:2},{borderMarginX:2},{trailPercent:8},{trailStyle:"solid"}]){
        const next={...state,...props};
        assert.deepEqual(getGeometry(next),buildReferenceGeometry(next));
    }
    for(const props of [{orbiting:false},{allowMotion:false},{enabledEffect:false},{width:5},{height:5}]){
        assert.equal(getGeometry({...state,...props}),null);
    }
}
console.log("OUTLINE_ORBIT_CACHE phase_trace_cases="+orbitCases+" builds_per_1200_paints=1200_to_1 (modeled fixed profile); invalidation in Qt test");
