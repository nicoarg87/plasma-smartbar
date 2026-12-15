// Enter en Malvina: confirmación y envío separados, sin red ni KDE.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ui = path.resolve(__dirname,"../package/contents/ui");
const code=fs.readFileSync(path.join(ui,"MalvinaKeyboard.js"),"utf8")
    .replace(/^\.pragma library\s*$/m,"");
const qml=fs.readFileSync(path.join(ui,"MalvinaSearch.qml"),"utf8");
const sandbox={};
vm.runInNewContext(code,sandbox);
assert.equal(sandbox.enterAction(0),"search");
assert.equal(sandbox.enterAction(1),"confirm");
assert.equal(sandbox.enterAction(2),"confirm");
assert(qml.includes('import "MalvinaKeyboard.js" as Keyboard'));
assert(qml.includes('Keyboard.enterAction(navigationSection) === "confirm"'));
assert(qml.includes("confirmCandidate()") && qml.includes("openSelected()"));
assert(qml.includes("if (!event.isAutoRepeat)"),
       "Mantener Enter apretado no debe confirmar y buscar por autorrepetición");
assert(qml.includes("navigationSection = 0") &&
       qml.includes("function chooseProvider(section, index)"),
       "Confirmar proveedor debe devolver el foco al campo");
assert(qml.includes("navigationSection !== 0 && event.key === Qt.Key_Space") &&
       qml.includes("confirmCandidate()"),
       "Espacio sigue disponible para confirmar");
assert(qml.includes("event.modifiers & Qt.ShiftModifier") &&
       qml.includes("addLine()"),
       "Shift+Enter mantiene la edición multilínea");
assert(qml.includes("requestOpenUrl(result.url)"),
       "Solo openSelected remite la URL al navegador elegido por Malvina");
const shared = fs.readFileSync(path.join(ui, "MalvinaRuntimeIsland.qml"),"utf8");
assert(shared.includes("onRequestOpenUrl: function(url)"),
       "El componente compartido recibe la solicitud de apertura");
assert(shared.includes("Qt.openUrlExternally(url)"),
       "Sin puente nativo se conserva navegador predeterminado KDE");
console.log("OK: Enter elige primero y busca después; Espacio y Shift+Enter intactos.");

assert.equal(sandbox.nextSection([2,1,3],2,false),1);
assert.equal(sandbox.nextSection([2,1,3],1,false),3);
assert.equal(sandbox.nextSection([2,1,3],3,false),2);
assert.equal(sandbox.nextSection([1,2,3],1,true),3);
assert.equal(sandbox.nextCandidate([0,1,2,3,4,6],0,3,3),3);
assert.equal(sandbox.nextCandidate([0,1,2,3,4,6],3,3,3),6);
assert.equal(sandbox.nextCandidate([0,1,2,3,4,6],6,-3,3),3);
assert.equal(sandbox.nextCandidate([0,1,2,3,4,6],2,3,3),2);
assert.equal(sandbox.nextCandidate([0,2,3],0,1,3),2);
assert.equal(sandbox.nextCandidate([0,2,3],3,1,3),0);
assert.equal(sandbox.nextCandidate([],0,1,3),-1);
assert(qml.includes("Keyboard.nextSection(categoryOrder,visibleSection,backwards)"));
assert(qml.includes("navigationIndex >= 0"));
assert(!qml.includes("QQC2.ToolTip.visible"));
assert(qml.includes('Accessible.name: "Configuración de Malvina"'));
console.log("OK: Tab cambia categoría visible, flechas de cuadrícula, sin tooltip fuera de superficie.");

// El Canvas de cada ficha puede no haber pintado aún cuando nace oculto.
// Verificar contrato de repintado sin depender de hover, temporizador o tamaño.
const outline=fs.readFileSync(path.join(ui,"OutlineStyle.qml"),"utf8");
assert(outline.includes("onVisibleChanged: if (visible) requestPaint()"));
assert(outline.includes("onAvailableChanged: if (available && visible) requestPaint()"));
assert(outline.includes("if (!visible || width <= 0 || height <= 0) return"));
const button=fs.readFileSync(path.join(ui,"IslandButton.qml"),"utf8");
assert(button.includes("control.inheritIslandFill && control.taskIsActive &&"));
assert(button.includes("control.taskActiveDoubleBorderEnabled"));
assert(qml.includes("search.navigationIndex === index"));
assert(qml.includes("search.visibleSection === modelData"));
for (const enabled of [[0,1,2],[0,2],[1,2,4]]) {
    let at=enabled[0];
    for(let i=1;i<=enabled.length;i++){
        at=sandbox.nextCandidate(enabled,at,1,3);
        assert.equal(at,enabled[i%enabled.length]);
    }
    at=sandbox.nextCandidate(enabled,at,-1,3);
    assert.equal(at,enabled[enabled.length-1]);
}
console.log("OK: recorrido circular y contrato de repintado del contorno al revelar fichas; no es prueba gráfica Qt.");
