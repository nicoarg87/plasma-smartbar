// SPDX-License-Identifier: MIT
// Tests of the two adapter boundaries, NOT real input or a shipped helper process.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { createNativeFrameGesture } = require("./t56-frame-gesture/native-frame.cjs");
const { createClientFrameGesture } = require("./t56-frame-gesture/client-frame.cjs");

const policy = new Function(fs.readFileSync(path.join(__dirname,
    "../package/contents/ui/SoledadQuickTaskCycle.js"), "utf8")
    .replace(/^\.pragma library\s*$/m, "") + "\nreturn {wheelStep,nextWindow};")();
const native = { trusted:true, pressOwner:"kwin-decoration", decorationMode:"server", id:"same" };
const client = { trusted:true, pressOwner:"client-decoration", decorationMode:"client", id:"same" };
const press = { type:"press", semanticRegion:"draggable-frame", originUuid:"d1", leftOnly:true, fullscreen:false };
const wheel = { type:"wheel", orientation:"vertical", source:"wheel", delta:120, leftOnly:true, fullscreen:false, dragCommitted:false };
const release = { type:"release" };

function fixture() {
    const calls = [];
    let owner = null;
    const windows = [{uuid:"d1",row:0},{uuid:"d2",row:1},{uuid:"b",row:2}];
    const groups = [{ids:["d1","d2"]},{ids:["b"]}];
    const adapter = {
        snapshot: () => ({groups,windows}),
        claim(id, uuid) { assert.equal(owner,null); owner=id; calls.push(["claim",uuid]); return true; },
        activate(uuid,row) { assert.equal(owner,"same"); assert.equal(windows[row].uuid,uuid); calls.push(["activate",uuid]); return true; },
        end(id,reason) { assert.equal(owner,id); owner=null; calls.push(["end",reason]); }
    };
    const ssd = createNativeFrameGesture(policy,adapter);
    const csd = createClientFrameGesture();
    return {ssd,csd,calls,owner:()=>owner,send:(evt,origin=native)=>ssd.dispatch({...evt,...origin}).consume};
}

let cases=0;
function test(fn){fn();cases++;}
test(()=>{const x=fixture();assert.equal(x.ssd.available,true);assert.equal(x.csd.available,false);assert.equal(x.csd.reason,"cooperative-client-owner-unavailable");});
test(()=>{const ssd=createNativeFrameGesture(policy,null);assert.equal(ssd.available,false);assert.equal(ssd.dispatch({...native,...wheel}).consume,false);});
test(()=>{const ssd=createNativeFrameGesture(policy,{snapshot(){throw Error("unused");}});assert.equal(ssd.available,false);assert.equal(ssd.dispatch({...native,...press}).consume,false);});
for(const event of [press,wheel,release]){
    test(()=>{const x=fixture();assert.equal(x.csd.dispatch({...client,...event}).consume,false);assert.equal(x.csd.dispatch({...native,...event}).consume,false);assert.deepEqual(x.calls,[]);});
}
for(const origin of [client,{...native,decorationMode:"client"},{...native,pressOwner:"client-decoration"},{...native,pressOwner:undefined},{...native,trusted:false}]){
    test(()=>{const x=fixture();assert.equal(x.send(press,origin),false);assert.equal(x.send(wheel),false);assert.deepEqual(x.calls,[]);});
}
test(()=>{const x=fixture();x.send(press);assert.equal(x.send(wheel,client),false);assert.deepEqual(x.calls,[]);assert.equal(x.send(wheel),true);assert.equal(x.send(release,client),false);assert.equal(x.owner(),"same");assert.equal(x.send(wheel),true);assert.equal(x.send(release),true);assert.deepEqual(x.calls,[["claim","d1"],["activate","d2"],["activate","b"],["end","release"]]);});
test(()=>{const x=fixture();x.send(press);assert.equal(x.send(wheel),true);for(const evt of [press,wheel,release]) assert.equal(x.csd.dispatch({...evt,...client}).consume,false);assert.equal(x.send(wheel),true);assert.equal(x.send(release),true);assert.equal(x.owner(),null);});
test(()=>{const x=fixture(), y=fixture();x.send(press);assert.equal(y.send(wheel),false);assert.equal(x.send(wheel),true);assert.equal(y.owner(),null);assert.equal(x.send(release),true);});
test(()=>{const x=fixture();x.send(press);assert.equal(x.send(wheel),true);
    // Separate disposable process, no actual client provider or SmartBar process is started.
    const modulePath=path.join(__dirname,"t56-frame-gesture/client-frame.cjs");
    const child=spawnSync(process.execPath,["-e","require(process.argv[1]).createClientFrameGesture(); process.kill(process.pid, 'SIGKILL');",modulePath],{timeout:3000});
    assert.equal(child.error,undefined);assert.equal(child.signal,"SIGKILL");
    assert.equal(x.send(wheel),true);assert.equal(x.send(release),true);assert.equal(x.owner(),null);
});
console.log(`T56_FRAME_MODULES=${cases}/${cases} mock_scoped_origins disposable_child_failure no_native_input`);
