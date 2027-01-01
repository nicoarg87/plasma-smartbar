// SPDX-License-Identifier: MIT
"use strict";
// Execute the actual QML event handlers and timers, with deterministic time.
// No Qt rendering or physical pointer assertions in this Node test.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const host=read("package/contents/ui/SmartBarContent.qml");
const island=read("package/contents/ui/MalvinaRuntimeIsland.qml");
function block(src,marker,start=0) {
    const i=src.indexOf(marker,start);
    assert(i>=0,"Missing production handler: "+marker);
    const opening=src.indexOf("{",i);let depth=0;
    for(let j=opening;j<src.length;++j) {
        if(src[j]==="{")++depth;
        else if(src[j]==="}"&&--depth===0)return src.slice(opening+1,j);
    }
    throw Error("Unclosed production handler: "+marker);
}
function timer(id){return block(host,"onTriggered:",host.indexOf("id: "+id));}
const hover=Function("host","hideTimerTarget","revealTimerTarget","hovered",block(island,"onHoveredChanged:"));
const reveal=Function("root","malvinaHotspot",timer("malvinaRevealTimer"));
const hide=Function("root","malvinaHotspot",timer("malvinaHideTimer"));
const popup=host.includes("onMalvinaPopupActiveChanged:")
    ? Function("root","malvinaHotspot","malvinaHideTimer","console","with(root){"+block(host,"onMalvinaPopupActiveChanged:")+"}")
    : ()=>{}; // original without a transition: fail on behavior, not missing marker
const expr=(key)=> {
    const m=host.match(new RegExp("readonly property bool "+key+":\\s*([\\s\\S]*?)(?=\\n    (?:readonly property|property|function|on[A-Z]|Timer|//))"));
    assert(m,key);return Function("state","with(state){return ("+m[1].trim()+")}");
};
const visible=expr("malvinaActuallyVisible");
const breathing=expr("malvinaGradientBreathingActive");
let cases=0;
function scenario(overrides={}) {
    let time=0,hideAt=null,revealAt=null,restarts=0;
    const pointer={hovered:false};
    const h={visible:true,autoRevealBlocked:false,launcherIslandVisible:true,
        autoHideMalvina:true,malvinaHoverRevealed:false,malvinaPopupActive:false,
        malvinaDismissedAfterSearch:false,malvinaDismissRearmed:false,malvinaVisibilityCue:false,
        shortcutSoledadReveal:false,malvinaGradientEnabled:true,malvinaGradientBreathingEnabled:true,
        malvinaGradientBreathingIntensity:.6,...overrides};
    h.root=h;Object.defineProperty(h,"malvinaActuallyVisible",{get:()=>visible(h)});
    const spot={hoverTarget:pointer};
    const ht={restart(){hideAt=time+250;restarts++},stop(){hideAt=null}};
    const rt={restart(){revealAt=time+600},stop(){revealAt=null}};
    const tick=(ms)=>{const end=time+ms;
        while((hideAt!==null&&hideAt<=end)||(revealAt!==null&&revealAt<=end)){
            if(revealAt!==null&&revealAt<=end&&(hideAt===null||revealAt<=hideAt)){
                time=revealAt;revealAt=null;reveal(h,spot);
            }else{time=hideAt;hideAt=null;hide(h,spot)}
        }time=end;
    };
    return {h,release:()=>ht.stop(),tick,visible:()=>visible(h),breathing:()=>breathing(h),
      restarts:()=>restarts,pending:()=>hideAt!==null,
      move(v){pointer.hovered=v;hover(h,ht,rt,v)},
      popup(v){h.malvinaPopupActive=v;popup(h,spot,ht,{log(){}})}
    };
}
// Defect: ordinary hover reveals, popup opens, pointer leaves while popup active,
// close (Escape/focus loss/settings) occurs without a new pointer event.
for(const route of ["Escape","focus loss","settings","popup close"]){
    const a=scenario();a.move(true);a.tick(599);assert(!a.visible());a.tick(1);assert(a.visible());
    a.popup(true);a.move(false);a.tick(1500);assert(a.visible(),route+": popup must stay visible");
    a.popup(false);assert(a.pending(),route+": closure must arm one shot");
    a.tick(249);assert(a.visible());a.tick(1);assert(!a.visible()&&!a.breathing(),route+": stale reveal");
    assert.equal(a.restarts(),1);a.tick(60000);assert.equal(a.restarts(),1);cases++;
}
// Original failure also occurs when a pending hide times out during popup:
const b=scenario();b.move(true);b.tick(600);b.move(false);b.tick(100);b.popup(true);
b.tick(1500);assert(b.visible());b.popup(false);b.tick(250);assert(!b.visible());cases++;
// Pointer re-enters during delay: no disappearance under active pointer.
const c=scenario();c.move(true);c.tick(600);c.popup(true);c.move(false);c.popup(false);
c.tick(100);c.move(true);c.tick(1500);assert(c.visible());c.move(false);c.tick(250);
assert(!c.visible());cases++;
// Close under pointer must not hide until actual exit.
const d=scenario();d.move(true);d.tick(600);d.popup(true);d.popup(false);d.tick(2500);
assert(d.visible()&&!d.pending());d.move(false);d.tick(250);assert(!d.visible());cases++;
// Reopen during hide delay, then close, requires fresh margin.
const e=scenario();e.move(true);e.tick(600);e.popup(true);e.move(false);e.popup(false);e.tick(100);
e.popup(true);e.tick(1000);assert(e.visible());e.popup(false);e.tick(249);assert(e.visible());
e.tick(1);assert(!e.visible());cases++;
// Global opening without a hover latch should close immediately, no extra wakeup.
const f=scenario();f.popup(true);assert(f.visible());f.popup(false);
assert(!f.visible()&&!f.pending());assert.equal(f.restarts(),0);cases++;
// Always-visible, disabled and fullscreen guards preserved.
for(const opts of [{autoHideMalvina:false},{launcherIslandVisible:false},{autoRevealBlocked:true}]){
    const a=scenario(opts);a.popup(true);a.popup(false);a.tick(2500);assert(!a.pending());
    assert.equal(a.visible(),opts.autoHideMalvina===false);cases++;
}
// Distinct legitimate cues do not latch: hiding a stale hover does not end a cue.
for(const k of ["shortcutSoledadReveal","malvinaVisibilityCue"]){
    const a=scenario();a.move(true);a.tick(600);a.popup(true);a.move(false);a.h[k]=true;
    a.popup(false);a.tick(250);assert(a.visible()&&!a.h.malvinaHoverRevealed);
    a.h[k]=false;assert(!a.visible());cases++;
}
console.log("MALVINA_AUTOHIDE_AFTER_POPUP="+cases+"/"+cases+" executed production QML handlers (deterministic Node model)");
