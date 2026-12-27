// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui = "package/contents/ui/";
const policy = new Function(read(ui+"SoledadQuickTaskCycle.js").replace(/^\.pragma library\s*$/m,"") + "\nreturn {wheelStep,nextWindow};")();
const {wheelStep,nextWindow} = policy;
const groups = [{ids:["s"],name:"Steam",icon:"steam"},{ids:["d2","d1"],name:"Dolphin",icon:"dolphin"},{ids:["a"],name:"Alacritty",icon:"alacritty"}];
const windows = [{uuid:"s",row:0},{uuid:"d2",row:1,minimized:true},{uuid:"a",row:2},{uuid:"d1",row:3,active:true}];
const next = (previous,steps,g=groups,w=windows) => nextWindow(g,w,previous,steps)?.uuid ?? null;
assert.deepEqual(wheelStep(0,120),{steps:1,remainder:0});
assert.deepEqual(wheelStep(0,-120),{steps:-1,remainder:0});
assert.deepEqual(wheelStep(0,30),{steps:0,remainder:30});
assert.deepEqual(wheelStep(30,90),{steps:1,remainder:0});
assert.deepEqual(wheelStep(60,-60),{steps:0,remainder:0});
assert.deepEqual(wheelStep(0,240),{steps:2,remainder:0});
assert.deepEqual(wheelStep(0,NaN),{steps:0,remainder:0});
// Same program has two independent targets even with a grouped drawer.
assert.equal(next("",1),"s");
assert.equal(next("s",1),"d1");
assert.equal(next("d1",1),"d2");
assert.equal(next("d2",1),"a");
assert.equal(next("a",1),"s");
assert.equal(next("",-1),"a");
assert.equal(next("a",-1),"d2");
assert.equal(next("d2",-1),"d1");
assert.equal(next("d1",-1),"s");
assert.equal(next("s",-1),"a");
assert.equal(next("s",2),"d2");
assert.equal(next("d1",-2),"a");
assert.equal(next("gone",1),"s");
assert.equal(next("gone",-1),"a");
assert.equal(next("d1",1,[groups[1]]),"d2");
assert.equal(next("d2",1,[groups[1]]),"d1");
assert.equal(next("d1",-1,[groups[1]]),"d2");
assert.equal(next("s",1,[]),null);
assert.equal(next("s",0),null);
assert.equal(next("s",1.5),null);
assert.equal(next("s",1,[groups[0]]),"s");
assert.equal(next("d1",1,groups,windows.filter(w=>w.uuid!=="d2")),"a");
assert.equal(next("s",1,groups,windows.filter(w=>w.uuid==="a")),"a");
assert.equal(next("",1,groups,[]),null);
// Order is independent of the active/minimized state and of row/WinIdList reordering.
const reordered = windows.slice().reverse().map((w,row)=>({...w,row,active:!w.active,minimized:!w.minimized}));
const reversedIds = groups.map(g=>({...g,ids:g.ids.slice().reverse()}));
assert.equal(next("d1",1,reversedIds,reordered),"d2");
assert.equal(nextWindow(reversedIds,reordered,"d1",1).row,2);
assert.equal(next("d1",1,[{...groups[1],ids:["d1","d1","d2","d2"]},groups[2]]),"d2");
assert.equal(next("d1",1,[groups[1],{...groups[2],ids:["d2","a"]}]),"d2");
assert.equal(next("d2",1,[groups[1],{...groups[2],ids:["d2","a"]}]),"a");
assert.equal(next("d1",1,groups,[...windows,{uuid:"d2",row:8}]),"a");
assert.deepEqual(nextWindow(groups,windows,"d1",1),{uuid:"d2",row:1,name:"Dolphin",icon:"dolphin"});
const wheel=read(ui+"SoledadQuickTaskWheel.qml"), button=read(ui+"SoledadMainButton.qml"), host=read("preview_soledad_input_mask.qml");
const bar=read(ui+"SmartBarContent.qml");
assert.match(button,/id: soInput[\s\S]*?acceptedButtons: Qt.RightButton[\s\S]*?hoverEnabled: true[\s\S]*?scrollGestureEnabled: false/);
assert.match(button,/onWheel: function\(event\)[\s\S]*?event.accepted = quickWheel.item.handleWheel\(event.angleDelta.y\)/);
assert.match(button,/id: quickWheel/);
assert.doesNotMatch(wheel,/WheelHandler\s*\{/);
assert.match(wheel,/host.quickTaskCycle\(selectedUuid, step.steps\)/);
assert.match(wheel,/onPointerInsideChanged: if \(!pointerInside\) reset\(\)/);
assert.match(wheel,/TaskAppIcon \{/);
const iconOverlay=wheel.slice(wheel.indexOf("    // Temporary icon"));
assert.match(iconOverlay,/Item\s*\{\s*anchors.centerIn: parent/);
assert.doesNotMatch(iconOverlay,/\bRectangle\s*\{|\b(?:color|radius|border\.color|border\.width)\s*:/);
assert.match(iconOverlay,/visible: wheel.operational && wheel.selectedUuid.length > 0/);
assert.match(iconOverlay,/TaskAppIcon\s*\{[\s\S]*?anchors.margins: 1[\s\S]*?iconSource: wheel.selectedIcon/);
assert.match(iconOverlay,/Accessible.name: wheel.selectedName/);

assert.doesNotMatch(wheel,/installedLauncherPopupVisible|targetButton.hovered/);
assert.match(wheel,/realTrackedFullscreen/);
assert.doesNotMatch(wheel,/requestToggleMinimized|requestClose|soExpanded\s*=/);
assert.match(button,/sourceComponent: SoledadQuickTaskWheel/);
assert.match(button,/pointerInside: soInput.containsMouse/);
assert.match(wheel,/property bool pointerInside: false/);
assert.match(button,/host.triggerSOButton\(true,/);
assert.match(button,/host.triggerSOButton\(false,/);
assert.match(button,/host.openInstalledLauncher\("so"\)/);
assert.match(bar,/property var quickTaskCycle: null/);
assert.match(host,/id: quickTaskGroups\s*model: groupedKdeWindows/);
const cycle=host.slice(host.indexOf("function snapshotQuickTaskWindows"),host.indexOf("    // Current scope is read from KDE"));
assert.match(cycle,/if \(bar.positionMode === "right"\) groups.reverse\(\)/);
assert.match(cycle,/String\(current.windowUuids\[0\]\) !== target.uuid/);
assert.match(cycle,/kdeWindows.requestActivate\(kdeWindows.index\(target.row, 0\)\)/);
assert.doesNotMatch(cycle,/requestToggleMinimized|requestClose|soExpanded\s*=|groupedKdeWindows.requestActivate/);
assert.match(host,/quickTaskCycle: smartbarContinuousMode \?/);
assert.match(cycle,/QuickCycle.nextWindow\(groups, windows, previousUuid, steps\)/);
// Execute the actual QML host function with independent grouped and individual model doubles.
const invoke = new Function("QuickCycle","console", `
    let smartbarContinuousMode=true, rejectRow=false;
    const calls=[], bar={positionMode:"center",realTrackedFullscreen:false,selectRealTaskApp:(id,name)=>calls.push(["select",id,name])};
    const probe={lastSoActivatedUuid:""};
    const groups=${JSON.stringify(groups)};
    const rows=${JSON.stringify(windows)}; rows.forEach(w=>{w.windowUuids=[w.uuid];w.appId=w.uuid.startsWith("d")?"dolphin":w.uuid;w.appName=w.appId;});
    // Row indexes remain those of the ungrouped model.
    const quickTaskGroups={count:groups.length,itemAt:i=>({snapshot:()=>groups[i]})};
    let readTarget=0;
    const kdeWindowObservers={count:rows.length,itemAt:i=>rejectRow&&i===1&&++readTarget>1?{windowUuids:["stale"]}:rows[i]};
    const kdeWindows={index:(row,col)=>({row,col}),requestActivate:idx=>calls.push(["activate",rows[idx.row].uuid])};
    ${cycle}
    return {snapshotQuickTaskWindows,snapshotQuickTaskOrder,cycleQuickTask,calls,bar,probe,rows,reject(){rejectRow=true},disable(){smartbarContinuousMode=false}};
`)(policy,{log(){},warn(){}});
assert.deepEqual(invoke.snapshotQuickTaskWindows(), {groups,windows:windows.map(({uuid,row})=>({uuid,row}))});
assert.deepEqual(invoke.snapshotQuickTaskOrder(), {groups:groups.map(({ids})=>({ids})),windows:windows.map(({uuid,row})=>({uuid,row}))});
assert.deepEqual(invoke.calls,[]);
assert.equal(invoke.probe.lastSoActivatedUuid,"");
assert.equal(invoke.cycleQuickTask("d1",1).uuid,"d2");
assert.deepEqual(invoke.calls,[["activate","d2"],["select","dolphin","dolphin"]]);
assert.equal(invoke.probe.lastSoActivatedUuid,"d2");
assert.equal(invoke.cycleQuickTask("d2",-1).uuid,"d1");
assert.equal(invoke.cycleQuickTask("d1",1).uuid,"d2");
invoke.bar.positionMode="right";
assert.equal(invoke.cycleQuickTask("",1).uuid,"a");
invoke.bar.realTrackedFullscreen=true;
assert.equal(invoke.snapshotQuickTaskWindows(),null);
assert.equal(invoke.snapshotQuickTaskOrder(),null);
assert.equal(invoke.cycleQuickTask("d1",1),null);
invoke.bar.realTrackedFullscreen=false;
const beforeRejected=invoke.calls.length;
invoke.reject();
assert.equal(invoke.cycleQuickTask("d1",1),null);
assert.equal(invoke.calls.length,beforeRejected);
invoke.disable();
assert.equal(invoke.snapshotQuickTaskWindows(),null);
assert.equal(invoke.snapshotQuickTaskOrder(),null);
assert.equal(invoke.cycleQuickTask("d1",1),null);
// Execute the actual QML event-processing function with mock host.
const handler=wheel.slice(wheel.indexOf("    function handleWheel("),wheel.indexOf("    // Temporary icon"));
const controller=new Function("Cycle","console", [
 'let operational=true, remainder=0, selectedUuid="", selectedName="", selectedIcon="";',
 'const calls=[]; let reject=false;',
 'const host={quickTaskCycle:(uuid,steps)=>{calls.push([uuid,steps]);return reject?null:{uuid:"next",name:"Brave",icon:"brave"}}};',
 'function reset(){selectedUuid="";selectedName="";selectedIcon="";remainder=0;}',
 handler,
 'return {handleWheel,calls,disable(){operational=false},reject(){reject=true},state(){return [selectedUuid,selectedName,selectedIcon,remainder]}};'
].join("\n"))(policy,{log(){},warn(){}});
assert.equal(controller.handleWheel(30),true);
assert.deepEqual(controller.calls,[]);
assert.equal(controller.handleWheel(90),true);
assert.deepEqual(controller.calls,[["",1]]);
assert.deepEqual(controller.state(),["next","Brave","brave",0]);
assert.equal(controller.handleWheel(-120),true);
assert.deepEqual(controller.calls,[["",1],["next",-1]]);
assert.equal(controller.handleWheel(0),false);
controller.reject();
assert.equal(controller.handleWheel(120),true);
assert.deepEqual(controller.state(),["","","",0]);
controller.disable();
assert.equal(controller.handleWheel(120),false);
console.log("OK: SO wheel input, actual QML event logic, individual windows and verified activation.");
