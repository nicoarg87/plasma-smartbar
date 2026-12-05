// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui = "package/contents/ui/";
const policy = new Function(read(ui+"SoledadQuickTaskCycle.js").replace(/^\.pragma library\s*$/m,"") + "\nreturn {wheelStep,nextGroup,chooseWindow};")();
const {wheelStep,nextGroup,chooseWindow} = policy;
const groups = [{ids:["s"],name:"Steam"},{ids:["b1","b2"],name:"Brave"},{ids:["a"],name:"Alacritty"}];
assert.deepEqual(wheelStep(0,120),{steps:1,remainder:0});
assert.deepEqual(wheelStep(0,-120),{steps:-1,remainder:0});
assert.deepEqual(wheelStep(0,30),{steps:0,remainder:30});
assert.deepEqual(wheelStep(30,90),{steps:1,remainder:0});
assert.deepEqual(wheelStep(60,-60),{steps:0,remainder:0});
assert.deepEqual(wheelStep(0,240),{steps:2,remainder:0});
assert.deepEqual(wheelStep(0,NaN),{steps:0,remainder:0});
assert.equal(nextGroup(groups,"",1).name,"Steam");
assert.equal(nextGroup(groups,"s",1).name,"Brave");
assert.equal(nextGroup(groups,"b2",1).name,"Alacritty");
assert.equal(nextGroup(groups,"a",1).name,"Steam");
assert.equal(nextGroup(groups,"", -1).name,"Alacritty");
assert.equal(nextGroup(groups,"b1",-1).name,"Steam");
assert.equal(nextGroup(groups,"s",-1).name,"Alacritty");
assert.equal(nextGroup(groups,"s",2).name,"Alacritty");
assert.equal(nextGroup(groups,"gone",1).name,"Steam");
assert.equal(nextGroup(groups.slice(1),"b2",1).name,"Alacritty");
assert.equal(nextGroup([], "",1),null);
assert.equal(nextGroup(groups,"s",0),null);
assert.equal(nextGroup([groups[0]],"s",1).name,"Steam");
const windows = [
 {uuid:"s",active:false,minimized:false,stacking:3},
 {uuid:"b1",active:false,minimized:false,stacking:2},
 {uuid:"b2",active:false,minimized:false,stacking:8},
 {uuid:"a",active:false,minimized:true,stacking:9}
];
assert.equal(chooseWindow(groups[1],windows).uuid,"b2");
assert.equal(chooseWindow(groups[1],windows.map(w=>({...w,active:w.uuid==="b1"}))).uuid,"b1");
assert.equal(chooseWindow(groups[1],windows.map(w=>({...w,stacking:-1}))).uuid,"b1");
assert.equal(chooseWindow(groups[2],windows).uuid,"a");
assert.equal(chooseWindow(groups[1],windows.filter(w=>w.uuid!=="b2")).uuid,"b1");
assert.equal(chooseWindow(groups[1],windows.filter(w=>w.uuid==="s")),null);
assert.equal(chooseWindow(null,windows),null);
const wheel=read(ui+"SoledadQuickTaskWheel.qml"), button=read(ui+"SoledadMainButton.qml"), host=read("preview_soledad_input_mask.qml");
const bar=read(ui+"SmartBarContent.qml");
assert.match(wheel,/acceptedDevices: PointerDevice.Mouse/);
assert.match(wheel,/wheel.host.quickTaskCycle\(wheel.selectedUuid, step.steps\)/);
assert.match(wheel,/onHoveredChanged\(\) \{ if \(!wheel.targetButton.hovered\) wheel.reset\(\)/);
assert.match(wheel,/TaskAppIcon \{/);
assert.match(wheel,/installedLauncherPopupVisible/);
assert.match(wheel,/realTrackedFullscreen/);
assert.doesNotMatch(wheel,/requestToggleMinimized|requestClose|soExpanded\s*=/);
assert.match(button,/sourceComponent: SoledadQuickTaskWheel/);
assert.match(button,/targetButton: button/);
assert.match(wheel,/required property var targetButton/);
assert.match(button,/host.triggerSOButton\(true,/);
assert.match(button,/host.triggerSOButton\(false,/);
assert.match(button,/host.openInstalledLauncher\("so"\)/);
assert.match(bar,/property var quickTaskCycle: null/);
assert.match(host,/id: quickTaskGroups\s*model: groupedKdeWindows/);
const cycle=host.slice(host.indexOf("function cycleQuickTask"),host.indexOf("function audioForWindows"));
assert.match(cycle,/if \(bar.positionMode === "right"\) groups.reverse\(\)/);
assert.match(cycle,/String\(current.windowUuids\[0\]\) !== target.uuid/);
assert.match(cycle,/kdeWindows.requestActivate\(kdeWindows.index\(target.row, 0\)\)/);
assert.doesNotMatch(cycle,/requestToggleMinimized|requestClose|soExpanded\s*=|groupedKdeWindows.requestActivate/);
assert.match(host,/quickTaskCycle: smartbarContinuousMode \?/);
console.log("OK: SO wheel cycles current grouped tasks, activates a verified UUID and preserves click gestures.");
