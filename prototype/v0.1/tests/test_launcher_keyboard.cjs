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
const keys={Key_Tab:1,Key_Backtab:2,Key_Down:3,Key_Up:4,Key_Return:5,Key_Enter:6,Key_Space:7,Key_F6:8,NoModifier:0};
const launches=[],scrolls=[];
const state={Keyboard,Qt:{...keys,callLater(fn){fn();}},ListView:{Contain:1},visible:true,filesMode:false,favoritesOpen:false,keyboardIndex:-1,selectedCategory:"",expandedCanvas:false,searchInput:{text:"",forceActiveFocus(){}},categoryOptions(){return ["Internet","Oficina","Vacía"]},favoriteRows(){return [{name:"Favorita"}]},favoriteStore:{writable:true},appMatches(){return [{name:"Brave"},{name:"Firefox"}]},appsForCategory(){return state.selectedCategory==="Vacía"?[]:[{name:"Brave"},{name:"Firefox"}]},selectApplication(entry){launches.push(entry.name)},setLauncherFilesMode(next){state.filesMode=next;state.favoritesOpen=false;state.keyboardIndex=-1;state.searchInput.text=""}};
state.launcher=state;
let quickFocus=0;
state.quickAccess={visible:true,entries:[{name:'Brave'}],focusQuickAccess(){quickFocus++;}};
Object.defineProperty(state,"showCategoryPanel",{get(){return !state.filesMode&&!state.favoritesOpen&&!!state.selectedCategory;}});
for(const name of ["categoryList","appsList"])state[name]={get count(){return state.keyboardRows().length;},positionViewAtBeginning(){},positionViewAtIndex(index,mode){assert.equal(mode,1);scrolls.push([name,index]);}};
for(const name of ["keyboardRows","moveKeyboard","revealKeyboard","chooseCategory","activateKeyboard","handleSearchKey","toggleFavorites"]){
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
assert(key("F6"));assert.equal(quickFocus,1);assert(key("F6",true));assert.equal(quickFocus,1);
assert(!key("Space"));assert(!key("Down",false,2));
assert(key("Tab"));assert(state.filesMode);assert(key("F6"));assert.equal(quickFocus,2);assert(!key("Return"));assert(!key("Down"));
assert(key("Tab",true));assert(state.filesMode);
assert(key("Backtab"));assert(!state.filesMode);
state.selectedCategory="";state.keyboardIndex=2;
assert(key("Return"));assert.equal(state.selectedCategory,"Vacía");assert.equal(state.keyboardIndex,-1);
assert(key("Return"));assert.equal(launches.length,2);
state.toggleFavorites();assert(state.favoritesOpen);assert(!state.showCategoryPanel);assert.equal(state.selectedCategory,"");
assert(key("Down"));assert(key("Return"));assert.deepEqual(launches,["Firefox","Brave","Favorita"]);
state.toggleFavorites();assert(!state.favoritesOpen);assert.equal(state.keyboardIndex,-1);
state.toggleFavorites();assert(key("Tab"));assert(!state.favoritesOpen);assert(state.filesMode);
assert(qml.includes("appsModeLabel.implicitWidth +"));
assert(!qml.includes("modeLabelMetrics"), "no dangling width reference");
assert.match(qml,/onCurrentApplicationsChanged: \{\s*keyboardIndex = -1\s*refreshQuickAccess\(\)/);
assert(qml.includes("onSelectedCategoryChanged: keyboardIndex = -1"));
assert(qml.includes("onTextChanged: {\n                    launcher.keyboardIndex = -1"));
assert(qml.includes("Keys.onPressed: function(event) { launcher.handleSearchKey(event) }"));
assert(qml.includes("if (launcher.filesMode) {\n                        if (launcher.selectedFiles.length) launcher.openSelected()"));
assert(qml.includes("if (autoCollapseOnSelection) close()"));
console.log("LAUNCHER_KEYBOARD: navegación acotada, foco visual, scroll, Tab, Enter único y archivos sin cambios; funciones QML en VM.");

if(process.argv[2]){
    const dir=path.resolve(process.argv[2]);
    fs.mkdirSync(dir,{recursive:true});
    fs.copyFileSync(path.join(ui,"LauncherKeyboard.js"),path.join(dir,"LauncherKeyboard.js"));
    fs.copyFileSync(path.join(ui,"LauncherModeLabel.qml"),path.join(dir,"LauncherModeLabel.qml"));
    // Actual production handlers; simulated catalogue and no external launch.
    const functions=["keyboardRows","moveKeyboard","revealKeyboard","chooseCategory","activateKeyboard","handleSearchKey",
        "setLauncherFilesMode","resetAndFocus","focusInput","toggleFavorites"].map(name=>{
        const start=qml.indexOf("    function "+name+"(");
        assert(start>=0,name);
        const end=qml.indexOf("\n    }",start);
        const first=qml.slice(start,qml.indexOf("\n",start));
        return first.trim().endsWith("}")?first:qml.slice(start,end+6);
    }).join("\n");
    const handler=qml.split("\n").find(line=>line.includes("Keys.onPressed: function(event) { launcher.handleSearchKey(event) }"));
    assert(handler);
    fs.writeFileSync(path.join(dir,"tst_launcher_keyboard.qml"),`import QtQuick
import QtQuick.Controls as QQC2
import QtTest
import "LauncherKeyboard.js" as Keyboard
Item {
    id: launcher
    width: 320
    height: 200
    property bool filesMode: false
    property bool favoritesOpen: false
    property int keyboardIndex: -1
    property string selectedCategory: ""
    property bool expandedCanvas: false
    property real widthOnFileSwitch: 0
    property real heightOnFileSwitch: 0
    property bool browseRequested: false
    property string lastChosenApplication: ""
    property string folderActionError: ""
    property url homeFolder: "file:///fixture"
    property url currentFolder: homeFolder
    property string launched: ""
    readonly property bool showCategoryPanel: !filesMode && !favoritesOpen && selectedCategory.length > 0
    onSelectedCategoryChanged: keyboardIndex = -1
    onFilesModeChanged: keyboardIndex = -1
    function categoryOptions() { return ["Internet","Oficina","Multimedia","Sistema","Utilidades","Educación","Juegos","Gráficos"] }
    function appsForCategory() { return [{name:"Primera"},{name:"Segunda"}] }
    QtObject { id: favoriteStore; property bool writable: true }
    QtObject { id: quickAccess; property bool visible: true; property var entries: []; function focusQuickAccess() { return false } }
    function favoriteRows() { return [{name:"Favorita"}] }
    function appMatches() { return [{name:"Resultado"}] }
    function selectApplication(entry) { launched=entry.name }
    `+functions+`
    Row {
        id: modeRow
        x: 8; y: 125; spacing: 5
        LauncherModeLabel { id: appsLabel; text: "Aplicaciones"; selected: !launcher.filesMode; alignLeft: false; onActivated: launcher.setLauncherFilesMode(false) }
        QQC2.Switch { id: modeSwitch; checked: launcher.filesMode; onToggled: launcher.setLauncherFilesMode(checked) }
        LauncherModeLabel { id: filesLabel; text: "Archivos"; selected: launcher.filesMode; onActivated: launcher.setLauncherFilesMode(true) }
    }
    QQC2.TextField {
        id: searchInput
        width: 220
        Keys.priority: Keys.BeforeItem
        `+handler+`
        onTextChanged: {
            launcher.keyboardIndex=-1
            if (!launcher.filesMode && text.length > 0) launcher.selectedCategory=""
        }
    }
    ListView {
        id: categoryList
        y: 48; width: 200; height: 60
        clip: true
        visible: !launcher.filesMode
        model: launcher.favoritesOpen ? launcher.favoriteRows() : (searchInput.text.trim().length ? launcher.appMatches() : launcher.categoryOptions())
        delegate: QQC2.Button {
            required property int index
            required property var modelData
            width: 180; height: 30
            text: typeof modelData==="string" ? modelData : modelData.name
            highlighted: !launcher.showCategoryPanel && launcher.keyboardIndex===index
        }
    }
    ListView {
        id: appsList
        x: 200; y: 48; width: 120; height: 60
        clip: true
        visible: launcher.showCategoryPanel
        model: launcher.appsForCategory()
        delegate: QQC2.Button {
            required property int index
            required property var modelData
            width: 110; height: 30
            text: modelData.name
            highlighted: launcher.showCategoryPanel && launcher.keyboardIndex===index
        }
    }
    TestCase {
        name: "LauncherKeyboardNative"
        when: windowShown
        function test_mode_magnification() {
            launcher.resetAndFocus()
            tryVerify(function(){return searchInput.activeFocus})
            tryCompare(appsLabel, "visualScale", 1.18)
            tryCompare(filesLabel, "visualScale", 1)
            const switchX=modeSwitch.x, rowWidth=modeRow.width
            keyClick(Qt.Key_Tab)
            compare(launcher.filesMode,true)
            wait(110)
            const early=filesLabel.visualScale
            verify(early>1 && early<1.18, "gradual Files scale: "+early)
            tryCompare(filesLabel,"visualScale",1.18)
            tryCompare(appsLabel,"visualScale",1)
            compare(modeSwitch.x,switchX)
            compare(modeRow.width,rowWidth)
            verify(searchInput.activeFocus)
            mouseClick(appsLabel)
            compare(launcher.filesMode,false)
            tryCompare(appsLabel,"visualScale",1.18)
            tryCompare(filesLabel,"visualScale",1)
            compare(modeSwitch.x,switchX)
            compare(modeRow.width,rowWidth)
            console.log("MODE_LABEL_MOTION: at110="+early+" peak="+filesLabel.peakScale)
        }
        function test_navigation() {
            launcher.resetAndFocus()
            tryVerify(function(){return searchInput.activeFocus})
            keyClick(Qt.Key_Tab)
            compare(launcher.filesMode,true)
            verify(searchInput.activeFocus)
            keyClick(Qt.Key_Tab)
            compare(launcher.filesMode,false)
            verify(searchInput.activeFocus)
            keyClick(Qt.Key_Return)
            compare(launcher.launched,"")
            for(let i=0;i<8;i++) keyClick(Qt.Key_Down)
            compare(launcher.keyboardIndex,7)
            tryVerify(function(){return categoryList.contentY>0})
            keyClick(Qt.Key_Up)
            compare(launcher.keyboardIndex,6)
            keyClick(Qt.Key_Return)
            compare(launcher.selectedCategory,"Juegos")
            compare(launcher.keyboardIndex,0)
            keyClick(Qt.Key_Down)
            keyClick(Qt.Key_Return)
            compare(launcher.launched,"Segunda")
            launcher.resetAndFocus()
            launcher.launched=""
            keyClick(Qt.Key_B)
            keyClick(Qt.Key_Space)
            compare(searchInput.text,"b ")
            compare(launcher.launched,"")
            keyClick(Qt.Key_Down)
            keyClick(Qt.Key_Return)
            compare(launcher.launched,"Resultado")
            launcher.toggleFavorites()
            compare(launcher.favoritesOpen,true)
            compare(launcher.showCategoryPanel,false)
            compare(categoryList.count,1)
            verify(searchInput.activeFocus)
            keyClick(Qt.Key_Down)
            keyClick(Qt.Key_Return)
            compare(launcher.launched,"Favorita")
            launcher.toggleFavorites()
            compare(launcher.favoritesOpen,false)
            compare(categoryList.count,8)
            launcher.toggleFavorites()
            keyClick(Qt.Key_Tab)
            compare(launcher.filesMode,true)
            compare(launcher.favoritesOpen,false)
        }
    }
}
`);
}
