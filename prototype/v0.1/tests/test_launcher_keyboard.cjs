// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const ui=path.resolve(__dirname,"../package/contents/ui");
const qml=fs.readFileSync(path.join(ui,"SoLauncherPopup.qml"),"utf8");
const Keyboard={};
vm.runInNewContext(fs.readFileSync(path.join(ui,"LauncherKeyboard.js"),"utf8").replace(/^\.pragma library\s*/,""),Keyboard);
for(const [index,count,delta,expected] of [[-1,0,1,-1],[-1,3,1,0],[-1,3,-1,2],[0,3,-1,0],[2,3,1,2],[0,3,1,1],[7,3,1,0]]) assert.equal(Keyboard.move(index,count,delta),expected);
assert.equal(Keyboard.selected(["a"],-1),null);
assert.equal(Keyboard.selected(["a"],1),null);
const keys={Key_Tab:1,Key_Backtab:2,Key_Down:3,Key_Up:4,Key_Return:5,Key_Enter:6,Key_Space:7,NoModifier:0};
const launches=[],scrolls=[];
const state={Keyboard,Qt:{...keys,callLater(fn){fn();}},ListView:{Contain:1},visible:true,filesMode:false,keyboardIndex:-1,selectedCategory:"",expandedCanvas:false,searchInput:{text:"",forceActiveFocus(){}},categoryOptions(){return ["Internet","Oficina","Vacía"]},appMatches(){return [{name:"Brave"},{name:"Firefox"}]},appsForCategory(){return state.selectedCategory==="Vacía"?[]:[{name:"Brave"},{name:"Firefox"}]},selectApplication(entry){launches.push(entry.name)},setLauncherFilesMode(next){state.filesMode=next;state.keyboardIndex=-1;state.searchInput.text=""}};
state.launcher=state;
Object.defineProperty(state,"showCategoryPanel",{get(){return !state.filesMode&&!!state.selectedCategory;}});
for(const name of ["categoryList","appsList"])state[name]={get count(){return state.keyboardRows().length;},positionViewAtIndex(index,mode){assert.equal(mode,1);scrolls.push([name,index]);}};
for(const name of ["keyboardRows","moveKeyboard","revealKeyboard","chooseCategory","activateKeyboard","handleSearchKey"]){
    const m=qml.match(new RegExp("^    function "+name+"\\([^\\n]*\\) \\{[\\s\\S]*?^    \\}","m"));
    assert(m,name);vm.runInNewContext(m[0],state);
}
function key(name,repeat=false,modifiers=0){const e={key:keys["Key_"+name],isAutoRepeat:repeat,modifiers,accepted:false};state.handleSearchKey(e);return e.accepted;}
assert(key("Return"));assert.equal(launches.length,0);
assert(key("Down"));assert.equal(state.keyboardIndex,0);
assert(key("Down"));assert.equal(state.keyboardIndex,1);
assert(key("Return"));assert.equal(state.selectedCategory,"Oficina");
assert.equal(state.keyboardIndex,0);
assert(key("Return",true));assert.equal(launches.length,0);
assert(key("Down"));assert.equal(state.keyboardIndex,1);
assert(key("Return"));assert.deepEqual(launches,["Firefox"]);
assert(scrolls.some(([list,index])=>list==="appsList"&&index===1));
state.selectedCategory="";state.searchInput.text="br";state.keyboardIndex=-1;
assert(key("Return"));assert.equal(launches.length,1);
assert(key("Down"));assert(key("Enter"));assert.deepEqual(launches,["Firefox","Brave"]);
assert(!key("Space"));assert(!key("Down",false,2));
assert(key("Tab"));assert(state.filesMode);assert(!key("Return"));assert(!key("Down"));
assert(key("Tab",true));assert(state.filesMode);
assert(key("Backtab"));assert(!state.filesMode);
state.selectedCategory="";state.keyboardIndex=2;
assert(key("Return"));assert.equal(state.selectedCategory,"Vacía");assert.equal(state.keyboardIndex,-1);
assert(key("Return"));assert.equal(launches.length,2);
assert(qml.includes("onCurrentApplicationsChanged: keyboardIndex = -1"));
assert(qml.includes("onSelectedCategoryChanged: keyboardIndex = -1"));
assert(qml.includes("onTextChanged: {\n                    launcher.keyboardIndex = -1"));
assert(qml.includes("Keys.onPressed: function(event) { launcher.handleSearchKey(event) }"));
assert(qml.includes("if (launcher.filesMode) {\n                        if (launcher.selectedFiles.length) launcher.openSelected()"));
assert(qml.includes("if (autoCollapseOnSelection) close()"));
console.log("LAUNCHER_KEYBOARD: navegación acotada, foco visual, scroll, Tab, Enter único y archivos sin cambios; funciones QML en VM.");
