// SPDX-License-Identifier: MIT
// Evaluate actual QML loader conditions; no claim of measured CPU/GPU.
"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui="package/contents/ui/";
const button=read(ui+"IslandButton.qml");
const main=read(ui+"SoledadMainButton.qml");
const artwork=read(ui+"LogoArtwork.qml");
function condition(id) {
    const start=button.indexOf("id: "+id);
    assert(start>=0,id);
    const m=button.slice(start).match(/\n\s+active:\s*([^\n]+(?:\n\s+control\.[^\n]+)?)/);
    assert(m,id);
    return m[1].trim();
}
const loaders=["iconLoader","themeArtworkLoader","activityOutlineLoader"];
const conditions=Object.fromEntries(loaders.map(id=>[id,condition(id)]));
const compile=expr=>new Function("control","return "+expr);
const after=Object.fromEntries(loaders.map(id=>[id,compile(conditions[id])]));
const before=Object.fromEntries(loaders.map(id=>{
    assert(conditions[id].endsWith(" && control.artworkSurfaceExposed"));
    return [id,compile(conditions[id].replace(" && control.artworkSurfaceExposed",""))];
}));
const bg=button.match(/imageUrl: (control\.artworkSurfaceExposed \? control\.customTextBackgroundImage : "")/)[1];
const textBackground=compile(bg);
const activeTextBackground=compile(condition("textBackgroundArtworkLoader"));
assert.match(button,/animationAllowed: control.artworkSurfaceExposed/);
assert.match(button,/property bool artworkSurfaceExposed: true/);
assert.match(main,/artworkSurfaceExposed: host.soledadSurfaceExposed/);
assert.match(read("preview_malvina_input_mask.qml"),/soledadSurfaceExposed: false/);
assert.doesNotMatch(read("preview_soledad_input_mask.qml"),/soledadSurfaceExposed: false/);
assert.match(read(ui+"SmartBarContent.qml"),/property bool soledadSurfaceExposed: true/);
const fixture={iconSource:"tropical.gif",customTextBackgroundImage:"background.gif",previewArtworkEnabled:true,activityActiveForState:true,activityEffect:"breathe"};
let checked=0;
for(const logo of ["", "static.png", "animated.gif"]) for(const transition of [false,true])
for(const enabled of [false,true]) for(const effect of ["off","steady","orbit","glow","breathe","orbitGlow"])
for(const background of ["","background.gif"]){
    const c={...fixture,iconSource:logo,previewArtworkEnabled:transition,activityActiveForState:enabled,activityEffect:effect,customTextBackgroundImage:background,artworkSurfaceExposed:true};
    for(const id of loaders){
        assert.equal(after[id](c),before[id](c),id+" visible equivalence");
        assert.equal(after[id]({...c,artworkSurfaceExposed:false}),false,id+" cropped");
    }
    assert.equal(textBackground(c),background);
    assert.equal(activeTextBackground(c),background.length>0);
    assert.equal(activeTextBackground({...c,artworkSurfaceExposed:false}),false);
    assert.equal(textBackground({...c,artworkSurfaceExposed:false}),"");
    checked++;
}
// The source, snapshot, geometry and visual animation conditions are retained.
assert.match(button,/image: iconSource.toString\(\), animated: iconAnimated/);
assert.match(button,/animationAllowed: iconAnimationEnabled/);
assert.match(main,/iconAnimationEnabled: host.soLogoAnimate && !host.barColorPreviewActive/);
assert.match(artwork,/playing: visible && artwork.visible && artwork.animationAllowed/);
assert.match(button,/Behavior on opacity\s*\{\s*NumberAnimation\s*\{\s*duration: control.previewArtworkDurationMs/);
assert.match(button,/preferredButtonWidth > 0 \? preferredButtonWidth/);
const count=(set,c)=>loaders.filter(id=>set[id](c)).length;
const cropped={...fixture,artworkSurfaceExposed:false};
assert.equal(count(before,cropped),3);
assert.equal(count(after,cropped),0);
assert.equal(count(before,{...cropped,previewArtworkEnabled:false}),2);
assert.equal(count(after,{...cropped,previewArtworkEnabled:false}),0);
console.log("CROPPED_SO_ARTWORK idle_loaders_before=2 after=0 transition_loaders_before=3 after=0 visible_equivalence_cases="+checked+"; QML conditions, not rendered frames.");

assert.equal(activeTextBackground({...fixture,customTextBackgroundImage:"",artworkSurfaceExposed:true}),false);
assert.equal(activeTextBackground({...fixture,customTextBackgroundImage:"fixture.gif",artworkSurfaceExposed:true,customTextMode:false}),true);
console.log("TEXT_BACKGROUND_LAZY: empty background artwork 1 -> 0 per button; source retained when switching mode.");
