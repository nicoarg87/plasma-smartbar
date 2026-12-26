// SPDX-License-Identifier: MIT
// Isolated policy exercise: no KWin input source is implemented or simulated as real.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createGesture } = require("./t56-frame-gesture/gesture.cjs");
const source = fs.readFileSync(path.join(__dirname, "../package/contents/ui/SoledadQuickTaskCycle.js"), "utf8");
const policy = new Function(source.replace(/^\.pragma library\s*$/m, "") + "\nreturn {wheelStep,nextWindow};")();

function fixture() {
    let groups = [{ ids: ["d2", "d1"], name: "Dolphin", icon: "d" },
        { ids: ["b"], name: "Brave", icon: "b" }];
    let windows = [{ uuid: "b", row: 0 }, { uuid: "d2", row: 1 }, { uuid: "d1", row: 2 }];
    let owner = null, claimAllowed = true, activationAllowed = true;
    const calls = [];
    const adapter = {
        snapshot: () => ({ groups, windows }),
        claim(id, uuid) { calls.push(["claim", id, uuid]); if (!claimAllowed) return false; owner = id; return true; },
        activate(uuid, row) {
            assert.equal(owner, "g1");
            calls.push(["activate", uuid, row]);
            return activationAllowed && windows.some(w => w.uuid === uuid && w.row === row);
        },
        end(id, why) { assert.equal(owner, id); owner = null; calls.push(["end", id, why]); }
    };
    const gesture = createGesture(policy, adapter);
    return {
        calls,
        press: patch => gesture.dispatch({ type:"press", trusted:true, id:"g1", originUuid:"d1", semanticRegion:"draggable-frame", leftOnly:true, fullscreen:false, ...patch }).consume,
        wheel: (delta, patch) => gesture.dispatch({ type:"wheel", trusted:true, id:"g1", leftOnly:true, fullscreen:false, dragCommitted:false, orientation:"vertical", source:"wheel", delta, ...patch }).consume,
        event: (type, patch) => gesture.dispatch({ type, trusted:true, id:"g1", ...patch }).consume,
        owner: () => owner,
        setClaimAllowed: value => { claimAllowed = value; },
        setActivationAllowed: value => { activationAllowed = value; },
        setModel: (g, w) => { groups = g; windows = w; },
        reorder: () => { groups[0].ids.reverse(); windows = windows.slice().reverse().map((w, row) => ({ ...w, row })); }
    };
}

let cases = 0;
function test(fn) { fn(); cases++; }
test(() => { const f=fixture(); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
for (const patch of [{trusted:false},{semanticRegion:"content"},{semanticRegion:"close-button"},{semanticRegion:"unknown"},{semanticRegion:"resize-edge"},{leftOnly:false},{fullscreen:true},{originUuid:""},{id:""}]) {
    test(() => { const f=fixture(); assert.equal(f.press(patch),false); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
}
test(() => { const f=fixture(); assert.equal(f.press(),false); assert.equal(f.event("release"),false); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
test(() => { const f=fixture(); f.press(); f.event("drag-committed"); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
for (const patch of [{leftOnly:false},{fullscreen:true},{dragCommitted:true}]) {
    test(() => { const f=fixture(); f.press(); assert.equal(f.wheel(120,patch),false); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
}
for (const patch of [{trusted:false},{id:"other"},{orientation:"horizontal"},{source:"touchpad"}]) {
    test(() => { const f=fixture(); f.press(); assert.equal(f.wheel(120,patch),false); assert.deepEqual(f.calls,[]); });
}
test(() => { const f=fixture(); f.press(); assert.equal(f.wheel(0),false); assert.equal(f.wheel(NaN),false); assert.deepEqual(f.calls,[]); });
test(() => { const f=fixture(); f.setClaimAllowed(false); f.press(); assert.equal(f.wheel(120),false); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[["claim","g1","d1"]]); assert.equal(f.owner(),null); });
test(() => { const f=fixture(); f.setModel([{ids:["d1"]}],[{uuid:"d1",row:0}]); f.press(); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
test(() => { const f=fixture(); f.press({originUuid:"gone"}); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
test(() => { const f=fixture(); f.press(); assert.equal(f.wheel(120),true); f.reorder(); [120,120,-120,-120].forEach(d=>assert.equal(f.wheel(d),true)); assert.equal(f.event("release"),true); assert.equal(f.owner(),null); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[["claim","g1","d1"],["activate","d2",1],["activate","b",2],["activate","d1",0],["activate","b",2],["activate","d2",1],["end","g1","release"]]); });
test(() => { const f=fixture(); f.press(); assert.equal(f.wheel(30),true); assert.equal(f.wheel(90),true); assert.equal(f.wheel(-240),true); assert.equal(f.event("release"),true); assert.deepEqual(f.calls,[["claim","g1","d1"],["activate","d2",1],["activate","b",0],["end","g1","release"]]); });
test(() => { const f=fixture(); f.press(); assert.equal(f.wheel(-120),true); assert.equal(f.event("release"),true); assert.deepEqual(f.calls,[["claim","g1","d1"],["activate","b",0],["end","g1","release"]]); });
for (const action of ["cancel","drag-committed"]) {
    test(() => { const f=fixture(); f.press(); f.wheel(120); assert.equal(f.event(action),false); assert.equal(f.owner(),null); assert.equal(f.wheel(120),false); assert.equal(f.calls.at(-1)[2],action); });
}
test(() => { const f=fixture(); f.press(); f.wheel(120); assert.equal(f.event("release",{id:"other"}),false); assert.equal(f.owner(),"g1"); assert.equal(f.event("release"),true); });
for (const guard of [{fullscreen:true},{leftOnly:false},{dragCommitted:true}]) {
    test(() => { const f=fixture(); f.press(); f.wheel(120); assert.equal(f.wheel(120,guard),false); assert.equal(f.owner(),null); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls.at(-1),["end","g1","guard"]); });
}
test(() => { const f=fixture(); f.setModel([{ids:["b","d2"]}],[{uuid:"d1",row:0},{uuid:"b",row:1},{uuid:"d2",row:2}]); f.press(); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls,[]); });
test(() => { const f=fixture(); f.press(); f.setActivationAllowed(false); assert.equal(f.wheel(120),true); assert.equal(f.owner(),null); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls.at(-1),["end","g1","activation-rejected"]); });
test(() => { const f=fixture(); f.press(); f.wheel(120); f.setModel([],[]); assert.equal(f.wheel(120),true); assert.equal(f.owner(),null); assert.deepEqual(f.calls.at(-1),["end","g1","activation-rejected"]); });
test(() => { const f=fixture(); f.press(); f.wheel(120); assert.equal(f.press({id:"g2"}),false); assert.equal(f.owner(),null); assert.equal(f.wheel(120),false); assert.deepEqual(f.calls.at(-1),["end","g1","new-press"]); });
console.log(`T56_FRAME_POLICY=${cases}/${cases} simulated_owner_only no_native_input`);
