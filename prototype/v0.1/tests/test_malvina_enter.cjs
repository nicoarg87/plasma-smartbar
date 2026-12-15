// Enter en Malvina: selección y ejecución en un gesto, sin red ni KDE.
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
assert(qml.includes('Keyboard.enterAction(navigationSection) !== "confirm" || confirmCandidate()'));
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
console.log("OK: Enter confirma y ejecuta; Espacio y Shift+Enter intactos.");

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
assert(qml.includes("entering ? visibleSection : Keyboard.nextSection(categoryOrder,visibleSection,backwards)"));
assert(qml.includes("property color providerFocusColor: islandOutlineColor"));
assert(qml.includes("navigationSection !== 0 ? providerFocusColor : Qt.lighter(islandOutlineColor, 1.7)"));
assert(shared.includes("providerFocusColor: host.displaySoActivityGlowColor"));
assert(qml.includes("navigationSection !== 0 && options.visible"));
assert(qml.includes("0.75 + 0.25 * Math.max(0, Math.min(1, optionsPanelBreathingFactor))"));
assert(qml.includes("taskActiveBorderOpacity: taskIsActive ? search.providerFocusOpacity : 1"));
assert(shared.includes("optionsPanelBreathingFactor: host.malvinaGradientBreathingFactor"));
const appearance=fs.readFileSync(path.join(ui,"RuntimeAppearance.js"),"utf8");
assert(appearance.includes('soActivityGlowColor:"glowColor"'));
const logoPage=fs.readFileSync(path.join(ui,"SoledadLogoPage.qml"),"utf8");
assert(logoPage.includes("glowColorPicker.selectedColor = settings.glowColor"));
assert(logoPage.includes("Malvina usa el color exterior al elegir proveedores con Tab."));

assert(!qml.includes("#ffd27a"));
assert(qml.includes('color: search.visibleSection === 3 ? "#9aa0a8" : "white"'));
assert(qml.includes("cursorVisible: activeFocus && search.navigationSection === 0"));
assert(qml.includes("taskActiveBorderWidth: search.navigationSection === section ? 2.5 : 2"));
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

// Ejercitar funciones reales del QML con entorno y señales simulados.
// No se crean ventanas ni se envía ninguna consulta por red.
const urlPolicy={};
vm.runInNewContext(fs.readFileSync(path.join(ui,"MalvinaUrlPolicy.js"),"utf8")
    .replace(/^\.pragma library\s*$/m,""),urlPolicy);
const urls=[];
const state={
    Keyboard:sandbox,UrlPolicy:urlPolicy,console:{log(){},warn(){}},
    Qt:{Key_Tab:1,Key_Backtab:2,Key_Left:3,Key_Right:4,Key_Up:5,Key_Down:6,
        Key_Space:7,Key_Escape:8,Key_Return:9,Key_Enter:10,ShiftModifier:1},
    queryText:"cerveza",webFirst:false,categoryOrder:[2,1,3],providerColumns:3,
    orderedWebIds:["duck","google","yahoo"],orderedAiIds:["chatgpt","claude","gemini"],
    orderedMailIds:["gmail"],currentSection:0,navigationSection:0,navigationIndex:0,
    webIndex:0,aiIndex:0,mailIndex:-1,aiPrefillAllowed:[true,true,true],
    options:{visible:true,open(){}},queryInput:{forceActiveFocus(){}},
    activeEditorFocus(){},requestOpenUrl(url){urls.push(url);},
    enabledFor(id){return !!id;},
    urlFor(id){return {duck:"https://duckduckgo.com/?q={query}",
      google:"https://www.google.com/search?q={query}",yahoo:"https://search.yahoo.com/search?p={query}",
      chatgpt:"https://chatgpt.com/",claude:"https://claude.ai/new",gemini:"https://gemini.google.com/app",gmail:"https://mail.google.com/"}[id]||"";}
};
Object.defineProperty(state,"visibleSection",{get(){return state.navigationSection||state.currentSection||state.categoryOrder[0];}});
for(const name of ["aiIndexFor","webIdAt","aiIdAt","firstEnabledWebIndex","resetDefault",
    "enabledIndices","moveSection","moveCandidate","chooseProvider","confirmCandidate","openSelected","handleEditorKey"]){
    const re=new RegExp("^    function "+name+"\\([^\\n]*\\)[^\\n]*(?:\\n[\\s\\S]*?^    \\})?","m");
    const match=qml.match(re);
    assert(match,"Función real no encontrada: "+name);
    // Las funciones de una sola línea no requieren buscar el cierre multilínea.
    const first=match[0].split("\n")[0];
    const source=first.trim().endsWith("}")?first:match[0];
    vm.runInNewContext(source,state);
}
function key(name){
    const event={key:state.Qt["Key_"+name],modifiers:0,isAutoRepeat:false,accepted:false};
    state.handleEditorKey(event);
    assert(event.accepted);
}
state.resetDefault();
assert.equal(state.currentSection,2);
assert.equal(state.orderedAiIds[state.aiIndex],"chatgpt");
key("Return");
assert.deepEqual(urls,["https://chatgpt.com/?q=cerveza"]);
urls.length=0;
key("Tab");
assert.equal(state.visibleSection,2);
assert.equal(state.navigationIndex,0);
key("Right");assert.equal(state.orderedAiIds[state.navigationIndex],"claude");
key("Left");assert.equal(state.orderedAiIds[state.navigationIndex],"chatgpt");
key("Tab");
assert.equal(state.visibleSection,1);
assert.equal(state.orderedWebIds[state.navigationIndex],"duck");
key("Right");assert.equal(state.orderedWebIds[state.navigationIndex],"google");
key("Right");assert.equal(state.orderedWebIds[state.navigationIndex],"yahoo");
key("Left");assert.equal(state.orderedWebIds[state.navigationIndex],"google");
assert.equal(urls.length,0);
key("Return");assert.equal(state.webIndex,1);assert.deepEqual(urls,["https://www.google.com/search?q=cerveza"]);
urls.length=0;
key("Tab");assert.equal(state.visibleSection,1);assert.equal(state.navigationIndex,1);
key("Tab");assert.equal(state.visibleSection,3);
assert.equal(state.navigationIndex,0);
key("Return");assert.deepEqual(urls,["https://mail.google.com/"]); // Mail no transmite texto.
assert.equal(state.queryText,"cerveza");
urls.length=0;state.queryText="";key("Return");assert.deepEqual(urls,["https://mail.google.com/"]);
urls.length=0;state.queryText="cerveza";
key("Tab");assert.equal(state.visibleSection,3);
key("Tab");assert.equal(state.visibleSection,2);
key("Right");assert.equal(state.orderedAiIds[state.navigationIndex],"claude");
key("Right");assert.equal(state.orderedAiIds[state.navigationIndex],"gemini");
key("Left");assert.equal(state.orderedAiIds[state.navigationIndex],"claude");
key("Return");assert.equal(state.aiIndex,1);assert.deepEqual(urls,["https://claude.ai/new?q=cerveza"]);
console.log("OK: funciones QML reales con señales simuladas: predeterminado, Tab, flechas y destino confirmado.");

// Web primero y recorrido inverso conservan la categoría inicial.
urls.length=0;state.webFirst=true;state.categoryOrder=[1,2,3];state.resetDefault();
key("Tab");assert.equal(state.visibleSection,1);assert.equal(state.navigationIndex,0);
key("Backtab");assert.equal(state.visibleSection,3);
key("Backtab");assert.equal(state.visibleSection,2);
key("Backtab");assert.equal(state.visibleSection,1);
assert.equal(urls.length,0);
console.log("OK: primer Tab entra en categoría visible, ida/vuelta, Mail con y sin texto.");

// Una categoría sin proveedor válido no ejecuta el anterior; Espacio no envía.
state.orderedMailIds=[];state.resetDefault();key("Tab");key("Tab");key("Tab");
assert.equal(state.visibleSection,3);assert.equal(state.navigationIndex,-1);
key("Return");assert.equal(urls.length,0);
state.resetDefault();key("Tab");key("Right");key("Space");
assert.equal(state.webIndex,1);assert.equal(state.navigationSection,0);assert.equal(urls.length,0);
state.handleEditorKey({key:state.Qt.Key_Return,modifiers:0,isAutoRepeat:true});
assert.equal(urls.length,0);
key("Return");assert.deepEqual(urls,["https://www.google.com/search?q=cerveza"]);
console.log("OK: Enter único, Espacio sin envío, sin candidato no se ejecuta el anterior y Mail sin consulta.");
