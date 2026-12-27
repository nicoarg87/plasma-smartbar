// SPDX-License-Identifier: MIT
// Tests against the actual SO function and shared policy, with stub model/owner.
// No real KWin input, IPC, activation or installed SmartBar changes.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { sanitizeSnapshot, selectAndRevalidate, MAX_WINDOWS } =
    require("./t56-frame-gesture/so-snapshot.cjs");
const read = rel => fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
const policy = new Function(read("package/contents/ui/SoledadQuickTaskCycle.js")
    .replace(/^\.pragma library\s*$/m, "") + "\nreturn {wheelStep,nextWindow};")();
const qml = read("preview_soledad_input_mask.qml");
const start = "    function snapshotQuickTaskWindows() {";
const end = "\n    // Current scope is read from KDE,";
assert.equal(qml.split(start).length, 2);
assert.equal(qml.split(end).length, 2);
const actualFunction = qml.slice(qml.indexOf(start), qml.indexOf(end));
assert.ok(actualFunction.endsWith("    }\n"));
const quiet = { log() {}, warn() {} };
const allow = () => true;

// Execute the actual production QML JS function with only its model and activation
// dependencies stubbed. Capture the inputs it really passes to nextWindow.
function fromSo(positionMode, groups, rows, previous, steps, mutate) {
    let captured, activated = null;
    const bar = {positionMode, realTrackedFullscreen:false, selectRealTaskApp() {}};
    const quickTaskGroups = {count:groups.length,
        itemAt: i => groups[i] ? {snapshot: () => groups[i]} : null};
    const kdeWindowObservers = {count:rows.length, itemAt: i => rows[i]};
    const kdeWindows = {index:i => i, requestActivate:i => {activated = i;}};
    const QuickCycle = {nextWindow(g,w,p,s) {
        captured = {groups:g, windows:w};
        const target = policy.nextWindow(g,w,p,s);
        if (mutate) mutate(rows,target);
        return target;
    }};
    const fn = new Function("smartbarContinuousMode","bar","quickTaskGroups",
        "kdeWindowObservers","kdeWindows","QuickCycle","probe","console",
        actualFunction + "\nreturn {snapshotQuickTaskWindows,snapshotQuickTaskOrder,cycleQuickTask};");
    const api = fn(true,bar,quickTaskGroups,kdeWindowObservers,kdeWindows,QuickCycle,{},quiet);
    const snapshot = api.snapshotQuickTaskWindows();
    const order = api.snapshotQuickTaskOrder();
    assert.equal(captured,undefined); assert.equal(activated,null);
    const result = api.cycleQuickTask(previous,steps);
    assert.deepEqual(snapshot,captured);
    return {captured,order,result,activated};
}
const row = uuid => ({windowUuids:[uuid],appId:"app",appName:"App"});
const group = ids => ({ids,name:"ignored",icon:"ignored"});
const groups = [group(["d2","d1"]),group(["b"])]; // sorted by SO, not by app ID here
const rows = [row("b"),row("d2"),row("d1")];
const readRow = r => rows[r]?.windowUuids.length === 1 ? rows[r].windowUuids[0] : null;
let cases = 0;
function test(name, fn) { fn(); cases++; console.log("PASS " + name); }
function candidate(raw, current, steps, live=readRow, eligible=allow) {
    return selectAndRevalidate(policy,sanitizeSnapshot(raw,eligible),current,steps,live,eligible);
}

for (const position of ["left","right","center"]) {
    for (const previous of ["d1","d2","b"]) {
        for (const step of [1,-1,3,-4]) {
            test("actual SO " + position + " " + previous + " " + step,() => {
                const actual = fromSo(position,groups,rows.slice(),previous,step);
                assert.ok(actual.result);
                assert.deepEqual(actual.order,{groups:actual.captured.groups.map(({ids})=>({ids})),windows:actual.captured.windows});
                assert.deepEqual(candidate(actual.order,previous,step),
                    {uuid:actual.result.uuid,row:actual.activated});
            });
        }
    }
}
const raw = fromSo("right",groups,rows.slice(),"d1",1).order;
test("real source rejects oversized and invalid rows before exposing order",() => {
    assert.equal(fromSo("right",[group(Array(MAX_WINDOWS+1).fill("d1"))],rows.slice(),"d1",1).order,null);
    assert.equal(fromSo("left",[group(["d1","x".repeat(81)])],rows.slice(),"d1",1).order,null);
    const sparse = Array(MAX_WINDOWS+1).fill(null); sparse[MAX_WINDOWS] = row("d1");
    assert.equal(fromSo("left",[group(["d1"])],sparse,"d1",1).order,null);
});
test("scope owner excludes a window without changing order",() => {
    const allowed = id => id !== "b";
    assert.deepEqual(candidate(raw,"d2",1,readRow,allowed),{uuid:"d1",row:2});
    assert.equal(candidate(raw,"b",1,readRow,allowed),null);
});
test("no metadata or mutable references",() => {
    const mutable = {groups:[{ids:["d1","d2"],name:"private",icon:"private"}],
        windows:[{uuid:"d1",row:2,title:"private"},{uuid:"d2",row:1}]};
    const snap = sanitizeSnapshot(mutable,allow);
    mutable.groups[0].ids.reverse(); mutable.windows[0].uuid="changed";
    assert.deepEqual(snap,{groups:[{ids:["d1","d2"]}],windows:[{uuid:"d1",row:2},{uuid:"d2",row:1}]});
    assert.ok(Object.isFrozen(snap.groups[0].ids) && Object.isFrozen(snap.windows[0]));
});
test("duplicate UUID drops both rows",() => {
    const snap = sanitizeSnapshot({groups:[group(["d1","d2","b"])],
        windows:[{uuid:"d1",row:0},{uuid:"d1",row:1},{uuid:"d2",row:2},{uuid:"b",row:3}]},allow);
    assert.deepEqual(snap.windows.map(w=>w.uuid),["d2","b"]);
    assert.equal(selectAndRevalidate(policy,snap,"d1",1,()=>null,allow),null);
});
test("duplicate index rejects snapshot",() =>
    assert.equal(sanitizeSnapshot({groups,windows:[{uuid:"d1",row:1},{uuid:"d2",row:1}]},allow),null));
test("duplicate group membership preserves shared policy",() => {
    const actual=fromSo("left",[group(["d1","d2"]),group(["d1","b"])],rows.slice(),"d2",1);
    assert.deepEqual(candidate(actual.captured,"d2",1),{uuid:actual.result.uuid,row:actual.activated});
});
test("stale origin cannot start a gesture",() => assert.equal(candidate(raw,"d1",1,r => r===2?"other":readRow(r)),null));
test("stale destination cannot activate",() => {
    const selected=candidate(raw,"d1",1);
    assert.equal(candidate(raw,"d1",1,r => r===selected.row?"other":readRow(r)),null);
});
test("owner eligibility can disappear after snapshot",() => {
    const snap=sanitizeSnapshot(raw,allow), selected=candidate(raw,"d1",1);
    assert.equal(selectAndRevalidate(policy,snap,"d1",1,readRow,id => id!==selected.uuid),null);
});
test("SO itself rejects stale row before activation",() => {
    const actual=fromSo("right",groups,rows.slice(),"d1",1,(r,t)=>{r[t.row]=row("other");});
    assert.equal(actual.result,null); assert.equal(actual.activated,null);
});
test("origin outside source group",() => assert.equal(candidate({groups:[group(["d2"])],windows:raw.windows},"d1",1),null));
test("reject malformed or oversized data",() => {
    for (const bad of [null,{groups:[],windows:null},{groups:[{ids:[123]}],windows:[]},
        {groups:[{ids:Array(MAX_WINDOWS+1).fill("x")}],windows:[]},
        {groups,windows:[{uuid:"x",row:MAX_WINDOWS}]},
        {groups,windows:[{uuid:"x".repeat(81),row:0}]}]) assert.equal(sanitizeSnapshot(bad,allow),null);
});
test("provider failure degrades closed",() => {
    assert.equal(sanitizeSnapshot(raw,()=>{throw Error("provider vanished");}),null);
    assert.equal(candidate(raw,"d1",1,()=>{throw Error("row vanished");}),null);
    assert.equal(candidate(raw,"d1",0),null);
});
test("policy returns impossible row or fails",() => {
    const snap=sanitizeSnapshot(raw,allow);
    assert.equal(selectAndRevalidate({nextWindow:()=>({uuid:"b",row:2})},snap,"d1",1,readRow,allow),null);
    assert.equal(selectAndRevalidate({nextWindow:()=>{throw Error("policy error");}},snap,"d1",1,readRow,allow),null);
});
// Drive the existing SSD owner boundary with ordered data captured from SO.
const {createNativeFrameGesture} = require("./t56-frame-gesture/native-frame.cjs");
const {createClientFrameGesture} = require("./t56-frame-gesture/client-frame.cjs");
const ownerFacts = {trusted:true,pressOwner:"kwin-decoration",decorationMode:"server",id:"press"};
const pressEvent = {...ownerFacts,type:"press",semanticRegion:"draggable-frame",
    originUuid:"d1",leftOnly:true,fullscreen:false};
const wheelEvent = {...ownerFacts,type:"wheel",orientation:"vertical",source:"wheel",
    delta:120,leftOnly:true,fullscreen:false,dragCommitted:false};
test("existing native boundary uses captured SO order, independent CSD",() => {
    const seen = [];
    let owner = null, current = "d1";
    const native = createNativeFrameGesture(policy,{
        snapshot:()=>sanitizeSnapshot(raw,allow),
        claim(id,uuid){assert.equal(uuid,current); owner=id; return true;},
        activate(uuid,row){
            assert.equal(owner,ownerFacts.id);
            assert.equal(readRow(row),uuid);
            seen.push(uuid); current=uuid; return true;
        },
        end(id,reason){assert.equal(id,owner); assert.equal(reason,"release"); owner=null;}
    });
    const client = createClientFrameGesture();
    assert.equal(native.dispatch(pressEvent).consume,false);
    assert.equal(client.dispatch(wheelEvent).consume,false);
    assert.equal(native.dispatch(wheelEvent).consume,true);
    assert.equal(native.dispatch({...wheelEvent,delta:-120}).consume,true);
    assert.equal(native.dispatch({...ownerFacts,type:"release"}).consume,true);
    assert.deepEqual(seen,[fromSo("right",groups,rows.slice(),"d1",1).result.uuid,"d1"]);
    assert.equal(owner,null);
});
test("native boundary refuses stale row before mock activation",() => {
    const seen = [];
    let stale = false;
    const selected = candidate(raw,"d1",1);
    const native = createNativeFrameGesture(policy,{
        snapshot:()=>sanitizeSnapshot(raw,allow),
        claim(){stale=true; return true;},
        activate(uuid,row){
            assert.equal(uuid,selected.uuid);
            if (stale && row===selected.row) return false;
            seen.push(uuid); return true;
        },
        end(id,reason){assert.equal(reason,"activation-rejected");}
    });
    assert.equal(native.dispatch(pressEvent).consume,false);
    assert.equal(native.dispatch(wheelEvent).consume,true);
    assert.deepEqual(seen,[]);
});
console.log("T56_SO_SNAPSHOT=" + cases + "/" + cases + " actual_qml_function_stub_models no_native_input");
