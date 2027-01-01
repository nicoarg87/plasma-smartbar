// SPDX-License-Identifier: MIT
"use strict";
// Ejecuta funciones reales del host sobre instantáneas sintéticas. El callback
// diferido debe releer los perfiles, no reutilizar una instantánea obsoleta.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const source=fs.readFileSync(path.join(root,"preview_soledad_input_mask.qml"),"utf8");
const fn=name=>{const m=source.match(new RegExp("^    function "+name+"\\([^\\n]*\\) \\{[\\s\\S]*?^    \\}","m"));assert.ok(m,name);return m[0]};
const lib=name=>{const c=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(root,"package/contents/ui",name+".js"),"utf8").replace(/^\.pragma library\s*/,""),c);return c};
const real=lib("RealActiveWindow"), policy=lib("SoledadPositionProfiles");
const row=(id,active,maximized,stackingOrder,fullscreen=false,minimized=false)=>({appId:id,appName:id,active,maximized,stackingOrder,fullscreen,minimized});
const reports=[];
const reportOnly=process.argv.includes("--report-only");
function harness(name,rows,overrides={}) {
    let reads=0, tops=0, scans=0, queue=[], events=[];
    const c=vm.createContext({rows,positionProfilesJson:'{"brave":127,"dolphin":200}',generalOffset:20,
        trackedAppId:"",trackedAppName:"",trackedMaximized:false,trackedFullscreen:false,trackedKnown:false,heldNormalFocusAppId:"",
        lastVisibleIslandOffset:0,lastVisibleIslandKnown:false,lastTopMaximizedSignature:"",
        fullscreenObserved:false,fullscreenSavedIslandOffset:0,fullscreenPriorAppId:"",fullscreenTransitionFocusIds:{},fullscreenFocusSettled:false,fullscreenAnchorHeld:false,fullscreenExited:false,
        anyVisibleMaximized:false,positionTransitionRevision:0,
        bar:{width:1920,actualIslandWidth:300,maxIslandOffset:1300,islandOffset:0,draggingIslandGrip:false,alignRightSelected:true,autoReturnRight:true,
            setIslandOffset(x){this.islandOffset=x;events.push(["offset",x])},ensureExpansionFits(){events.push(["fit"])},applyRealPositionProfile(){events.push(["apply"]) }},
        snapshotRealWindows(){scans++;return c.rows.map(r=>({...r}))},
        SoledadPositionProfiles:{withGeneralBaseline(...args){reads++;return policy.withGeneralBaseline(...args)}},
        RealActiveWindow:{...real,topmostMaximizedProfile(...args){tops++;return real.topmostMaximizedProfile(...args)}},
        console:{log(){}},refreshInputRegion(){events.push(["region"])},logPositionStorage(){events.push(["log"])},
        fullscreenFocusTimer:{stop(){events.push(["stopTimer"])},restart(){events.push(["startTimer"])}},
        scheduleWindowRecheck(reason){events.push(["recheck",reason])},
        Qt:{callLater(cb){if(!queue.includes(cb))queue.push(cb)}},
        kdeWindows:{get count(){return c.rows.length}},
        ...overrides});
    c.probe=c;
    vm.runInContext(["allPositionProfiles","recoverInitialMaximizedAnchor","restoreLastFullscreenPosition","refreshExternalWindow"].map(fn).join("\n"),c);
    function refresh(afterSchedule) {
        const b={reads,tops,scans};
        c.refreshExternalWindow();
        const immediate={reads:reads-b.reads,tops:tops-b.tops,scans:scans-b.scans};
        if(afterSchedule)afterSchedule(c);
        while(queue.length)queue.shift()();
        const outcome={offset:c.bar.islandOffset,tracked:c.trackedAppId,max:c.trackedMaximized,full:c.trackedFullscreen,held:c.fullscreenAnchorHeld,
            known:c.trackedKnown,signature:c.lastTopMaximizedSignature,normalFocus:c.heldNormalFocusAppId,initial:c.lastVisibleIslandKnown,events:events.splice(0)};
        reports.push({name,immediate,outcome,reads:reads-b.reads,scans:scans-b.scans});
        if(!reportOnly) {
            assert.equal(immediate.reads,1,name+": una construcción por snapshot síncrono");
            assert.equal(immediate.tops,1,name+": reutiliza resultado de maximizada superior");
            assert.equal(immediate.scans,1);
        }
        return outcome;
    }
    return {c,refresh};
}
let h=harness("inicio con foco normal",[row("chat",true,false,4),row("brave",false,true,3)]);
let o=h.refresh();assert.equal(o.offset,127);assert.equal(o.tracked,"chat");
h=harness("cambio de perfil antes de callback",[row("brave",true,true,2)],{lastVisibleIslandKnown:true});
o=h.refresh(c=>{c.positionProfilesJson='{"brave":188}'});
assert.equal(o.offset,0);assert(o.events.some(e=>e[0]==="recheck"&&e[1]==="apilamiento cambiado"));
o=h.refresh();assert.equal(o.offset,188);
h=harness("desmaximización con otra maximizada",[row("brave",true,false,3),row("dolphin",false,true,2)],{trackedAppId:"brave",trackedAppName:"brave",trackedMaximized:true,trackedKnown:true,lastVisibleIslandKnown:true});
o=h.refresh();assert.equal(o.offset,200);
h=harness("apilamiento ambiguo",[row("chat",true,false,3),row("brave",false,true,-1),row("dolphin",false,true,-1)]);
o=h.refresh();assert.equal(o.offset,0);assert.equal(o.signature,"hold::0");
h=harness("perfil ausente usa posición general",[row("otro",true,true,1)]);
o=h.refresh();assert.equal(o.offset,20);
h=harness("fullscreen entrada y salida",[row("brave",true,true,1)],{lastVisibleIslandKnown:true});
o=h.refresh();assert.equal(o.offset,127);
h.c.rows=[row("brave",true,true,1,true)];o=h.refresh();assert.equal(o.full,true);assert.equal(o.held,true);
h.c.rows=[row("brave",true,true,1,false)];o=h.refresh();assert.equal(o.full,false);assert.equal(o.offset,127);
if(reportOnly)console.log(JSON.stringify(reports));
else console.log("WINDOW_PROFILE_SNAPSHOT: 9 transiciones; una lectura/selección síncrona y revalidación diferida conservada");
