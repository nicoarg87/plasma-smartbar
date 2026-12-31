// SPDX-License-Identifier: MIT
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const host=read("preview_soledad_input_mask.qml");
// The established placement formulas and guards remain unchanged; only the
// conversion to the native QMargins type is replaced, through EB25's factory.
const expected=[
  [
    "LayerShellTaskThumbnail",
    "taskThumbnail",
    "Math.max(0, Math.round(leftOffset)), Math.max(48, Math.round(topOffset)), 0, 0"
  ],
  [
    "LayerShellTaskGroupPicker",
    "groupPicker",
    "Math.max(0, Math.round(leftOffset)), Math.max(48, Math.round(topOffset)), 0, 0"
  ],
  [
    "LayerShellTraySecondary",
    "traySecondary",
    "Math.round(leftOffset), Math.max(0, Math.round(topOffset)), 0, 0"
  ],
  [
    "LayerShellSniMenu",
    "trayMenu",
    "Math.round(Math.max(0, Math.min(Screen.width - width, centerX - width / 2))), Math.max(0, Math.round(topOffset)), 0, 0"
  ]
];
for(const [name,id,formula] of expected){
    const qml=read("package/contents/ui/"+name+".qml");
    assert.equal((qml.match(/required property var marginFactory\b/g)||[]).length,1,name);
    assert.equal((qml.match(/LayerShell\.Window\.margins:/g)||[]).length,1,name);
    assert(qml.includes("LayerShell.Window.margins: marginFactory.create("+formula+")"),name);
    assert(host.includes("SmartBar."+name+" {\n        id: "+id+"\n        marginFactory: smartbarLauncherMargins"),name);
}
console.log("Cuatro superficies flotantes: fórmulas preservadas e inyección de QMargins compartida.");

// Same shared factory is injected by the native host before either root is loaded.
const cpp=read("native_probes/soledad_input_mask_main.cpp");
const inject=cpp.indexOf('engine.rootContext()->setContextProperty("smartbarLauncherMargins", &launcherMargins);');
assert(inject>=0 && inject<cpp.indexOf("engine.load("));
for(const island of ["soledad","malvina"]){
    const host=read("preview_"+island+"_input_mask.qml");
    assert.equal((host.match(/LayerShell\.Window\.margins:/g)||[]).length,1,island);
    assert(host.includes("LayerShell.Window.margins: smartbarLauncherMargins.create(0, 0, 0, 0)"),island);
}
console.log("Anfitriones Soledad y Malvina: margen fijo cero con tipo nativo antes de cargar Window.");
