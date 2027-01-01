// SPDX-License-Identifier: MIT
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const ui = name => fs.readFileSync(path.join(__dirname,"../package/contents/ui",name),"utf8");
const art = ui("LogoArtwork.qml"), button = ui("IslandButton.qml"), so = ui("SoledadMainButton.qml");
assert.match(art, /property bool cacheBundledAnimation: false/);
assert.match(button, /property bool iconCacheBundledAnimation: false/);
assert.equal((button.match(/cacheBundledAnimation: control\.iconCacheBundledAnimation/g)||[]).length,1);
assert.match(button,/id: iconLoader[\s\S]*?imageUrl: control\.iconSource\s*animateGif: control\.iconAnimated\s*cacheBundledAnimation: control\.iconCacheBundledAnimation/);
const host = so.match(/iconCacheBundledAnimation:\s*([^\n]+)/)[1];
const cache = art.match(/\n\s*cache:\s*(artwork\.cacheBundledAnimation[^\n]+\n[^\n]+)/)[1];
const enabled = new Function("host","return "+host);
const accept = new Function("artwork","Qt","return "+cache);
const exact = "file:///bundle/ui/assets/so-tropical.gif";
const Qt = {resolvedUrl: p => {assert.equal(p,"assets/so-tropical.gif"); return exact;}};
let cases=0;
for(const mode of ["default","custom","text",undefined])
for(const animateGif of [true,false])
for(const imageUrl of [exact,"file:///custom/so-tropical.gif",exact+"?different","file:///custom/other.gif",""])
for(const mainButton of [true,false]) {
    const cacheBundledAnimation = mainButton && enabled({soLogoMode:mode});
    assert.equal(accept({cacheBundledAnimation,animateGif,imageUrl},Qt),
                 mainButton && mode==="default" && animateGif && imageUrl===exact);
    cases++;
}
assert.match(art,/playing: visible && artwork.visible && artwork.animationAllowed/);
console.log("GIF_CACHE_SCOPE="+cases+" exact bundled primary logo only, no change to playback");
