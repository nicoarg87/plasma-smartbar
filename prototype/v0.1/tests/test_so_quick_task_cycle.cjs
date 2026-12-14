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
const cycle=host.slice(host.indexOf("function cycleQuickTask"),host.indexOf("    // Current scope is read from KDE"));
assert.match(cycle,/if \(bar.positionMode === "right"\) groups.reverse\(\)/);
assert.match(cycle,/String\(current.windowUuids\[0\]\) !== target.uuid/);
assert.match(cycle,/kdeWindows.requestActivate\(kdeWindows.index\(target.row, 0\)\)/);
assert.doesNotMatch(cycle,/requestToggleMinimized|requestClose|soExpanded\s*=|groupedKdeWindows.requestActivate/);
assert.match(host,/quickTaskCycle: smartbarContinuousMode \?/);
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
console.log("OK: SO wheel input, actual QML event logic, current groups and verified activation.");
