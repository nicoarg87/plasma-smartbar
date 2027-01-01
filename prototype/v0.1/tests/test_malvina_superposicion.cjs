"use strict";
// Comprobación estática del ensayo de Malvina LayerTop. La detección
// real de fullscreen y la región Qt requieren prueba nativa en KWin.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(base, p), "utf8");

const qml = read("preview_malvina_input_mask.qml");
const script = read("probar_malvina_superposicion.sh");
const cpp = read("native_probes/soledad_input_mask_main.cpp");
const shared = read("package/contents/ui/SmartBarContent.qml");
const malvinaRuntime = read("package/contents/ui/MalvinaRuntimeIsland.qml");
const viewer = read("preview_redimensionable.qml");
const soledadProbe = read("preview_soledad_input_mask.qml");
const search = read("package/contents/ui/MalvinaSearch.qml");

assert(shared.includes("readonly property bool autoRevealBlocked:"));
const blocking = shared.slice(
    shared.indexOf("readonly property bool autoRevealBlocked:"),
    shared.indexOf("onAutoRevealBlockedChanged:")
);
assert(blocking.includes("!windowStateKnown") &&
       blocking.includes("previewFullscreen") &&
       blocking.includes("hostFullscreen"),
       "Con estado desconocido o fullscreen real, bloquear Malvina");
assert(!blocking.includes("previewMaximized") &&
       !blocking.includes("hostMaximized"),
       "Una ventana maximizada NO debe bloquear Malvina");
assert(shared.includes("launcherIslandVisible &&") &&
       shared.includes("(!autoHideMalvina || malvinaHoverRevealed"),
       "No borrar la distinción activada/autooculta del usuario");
assert(shared.includes("readonly property real actualMalvinaWidth: malvinaHotspot.width") &&
       shared.includes("readonly property real actualMalvinaHeight: malvinaHotspot.height"),
       "Exponer solamente ancho y alto efectivos de Malvina");
assert(viewer.includes("demoLauncherIslandVisible: true") &&
       viewer.includes("demoAutoHideMalvina: true") &&
       viewer.includes("restoreAppearancePreset()"),
       "Conservar ajustes guardados y defaults del visor");
assert(soledadProbe.includes("launcherIslandVisible: false"),
       "El ensayo fijo de Soledad sigue sin duplicar Malvina");

for (const expected of [
    'objectName: "smartbarMalvinaTopProbe"',
    "property bool malvinaMaskProbe: true",
    "visible: false",
    "LayerShell.Window.LayerTop",
    "LayerShell.Window.AnchorTop",
    "LayerShell.Window.AnchorLeft",
    "LayerShell.Window.exclusionZone: -1",
    "LayerShell.Window.KeyboardInteractivityOnDemand",
    "LayerShell.Window.margins: smartbarLauncherMargins.create(0, 0, 0, 0)",
    "width: Math.max(1, Math.ceil(bar.actualMalvinaWidth),",
    "height: Math.max(1, Math.ceil(bar.actualMalvinaHeight),",
    "inputGeometrySignature",
    "onWidthChanged: Qt.callLater(probe.refreshInputRegion)",
    "onHeightChanged: Qt.callLater(probe.refreshInputRegion)",
    "soledadInputMask.setMalvinaInputRegions(",
    "bar.malvinaFieldInputWidth, bar.malvinaFieldInputHeight",
    "bar.malvinaOptionsInputWidth, bar.malvinaOptionsInputHeight",
    "function bridgeReady()",
    "function refreshVisibility()",
    "if (kdeWindows.count === 0 || observedWindows.count < kdeWindows.count)",
    "const full = snapshotFullscreen()",
    "if (full) {",
    "if (visible) visible = false",
    "hostFullscreen: probe.fullscreenDetected",
    "model.IsFullScreen === true",
    "model.IsMinimized === true",
    "onTaskFullScreenChanged: probe.scheduleCheck()",
    "onTaskMinimizedChanged: probe.scheduleCheck()",
    "launcherIslandVisible: true",
    "autoHideMalvina: smartbarContinuousMode",
    'property string testWebOrder: {',
    'property string testAiOrder: {',
    "malvinaWebFirst: probe.testWebFirst",
    "malvinaWebOrder: probe.testWebOrder",
    "malvinaAiOrder: probe.testAiOrder",
    "onRequestMalvinaOrderChange: function(firstWeb, webOrder, aiOrder)",
    "probe.testWebOrder = webOrder",
    "probe.testAiOrder = aiOrder",
    'console.log("SmartBar MALVINA orden temporal:"',
    "interval: 180000",
    "probe.close()"
]) assert(qml.includes(expected), "Falta protección en ensayo: " + expected);

// El Popup puede desplazarse mientras ajusta el Window; el tamaño solicitado
// no debe depender de X/Y efectivos ni la máscara dejar de seguirlos.
const requestedSize = qml.slice(qml.indexOf("width: Math.max(1, Math.ceil(bar.actualMalvinaWidth),"),
                               qml.indexOf("readonly property string inputGeometrySignature:"));
assert(requestedSize.includes("Math.ceil(bar.malvinaRequestedPopupRight)") &&
       requestedSize.includes("Math.ceil(bar.malvinaRequestedPopupBottom)") &&
       !/malvina(Field|Options)Input[XY]/.test(requestedSize),
       "El tamaño del host debe ser independiente de la recolocación efectiva");
for (const required of [
    "fieldDesiredX: 73", "fieldDesiredY: 1",
    "optionsDesiredY: desiredEditorHeight + 6",
    "fieldDesiredX + fieldPopup.width", "fieldDesiredY + fieldPopup.height",
    "optionsLeftOffset + options.width", "optionsDesiredY + options.height",
    "x: search.fieldDesiredX", "y: search.fieldDesiredY",
    "y: search.optionsDesiredY"
]) assert(search.includes(required), "Separar geometría deseada: " + required);
assert(shared.includes("searchTarget.requestedPopupRight") &&
       shared.includes("searchTarget.requestedPopupBottom"));
// La región debe publicarse ya con la geometría QML y revalidarse tras configure.
const refreshChange = qml.match(/onInputGeometrySignatureChanged:\s*\{([\s\S]*?)\n    \}/);
assert(refreshChange, "La firma geométrica debe actualizar la unión de regiones");
const refreshCalls = [];
const refreshProbe = {refreshInputRegion() {refreshCalls.push("refresh");}};
const later = [];
new Function("probe","Qt",refreshChange[1])(refreshProbe,{callLater(fn){later.push(fn);}});
assert.deepEqual(refreshCalls,["refresh"]);
assert.equal(later.length,1);
later[0]();
assert.deepEqual(refreshCalls,["refresh","refresh"]);
// El tamaño nativo puede aún ser el del botón colapsado; el compositor
// recorta la unión exacta de rectángulos a su buffer efectivo.
const maskBegin=cpp.indexOf("Q_INVOKABLE void setMalvinaInputRegions(");
const maskEnd=cpp.indexOf("\nprivate:",maskBegin);
assert(maskBegin>=0 && maskEnd>maskBegin);
const mask=cpp.slice(maskBegin,maskEnd);
assert(!mask.includes("std::min(m_window->width()") && !mask.includes("std::min(m_window->height()"),
       "No recortar el menú nuevo a las dimensiones nativas pendientes");
assert(mask.includes("width <= 0 || height <= 0") &&
       mask.includes("width > 100000 || height > 100000") &&
       mask.includes("if (allowed.isEmpty()) return;"),
       "Conservar rechazo de regiones vacías, inválidas o extremas");
// Estado nativo y editor: antes se usaba KeyboardInteractivityNone y
// setIslandRect que era recortado al ancho colapsado. No basta dibujar el
// campo: debe recibir clic y poder aceptar teclado, aun con popup abierto.
assert(/LayerShell\.Window\.keyboardInteractivity:\s*shortcutFocus\.pending\s*\?\s*LayerShell\.Window\.KeyboardInteractivityExclusive\s*:\s*smartbarContinuousMode\s*&&\s*!bar\.malvinaShortcutSearchOpen\s*\?\s*LayerShell\.Window\.KeyboardInteractivityNone\s*:\s*LayerShell\.Window\.KeyboardInteractivityOnDemand/.test(qml),
       "Sin teclado sólo con editor cerrado en sesión continua; editor abierto a demanda; exclusividad temporal sólo tras atajo explícito");
assert(!qml.includes("soledadInputMask.setIslandRect("),
       "El ensayo Malvina debe incluir las regiones de editor y Web/IA");
for (const text of [
    "fieldRegionVisible: fieldPopup.visible",
    "fieldRegionX: fieldPopup.x",
    "fieldRegionY: fieldPopup.y",
    "fieldRegionWidth: fieldPopup.visible ? fieldPopup.width : 0",
    "fieldRegionHeight: fieldPopup.visible ? fieldPopup.height : 0",
    "optionsRegionVisible: options.visible",
    "optionsRegionWidth: options.visible ? options.width : 0",
    "optionsRegionHeight: options.visible ? options.height : 0",
    "property real optionsViewportWidthOverride: 0",
    "optionsViewportWidthOverride > 0",
    "function focusSearch()",
    "function reorderProvider(section, fromIndex, destinationIndex)",
    'console.log("SmartBar MALVINA gesto reordenar:"',
    "queryInput.forceActiveFocus()"
]) assert(search.includes(text), "Editor debe exponer region sin duplicarse: " + text);
for (const text of [
    "malvinaFieldInputX:", "malvinaFieldInputY:",
    "malvinaFieldInputWidth: malvinaHotspot.searchTarget.fieldRegionWidth",
    "malvinaFieldInputHeight: malvinaHotspot.searchTarget.fieldRegionHeight",
    "malvinaOptionsInputX:", "malvinaOptionsInputY:",
    "malvinaOptionsInputWidth: malvinaHotspot.searchTarget.optionsRegionWidth",
    "malvinaOptionsInputHeight: malvinaHotspot.searchTarget.optionsRegionHeight",
    "property real malvinaOptionsViewportWidth: 0",
    // La vinculación interna a Malvina ahora vive en su módulo.
]) assert(shared.includes(text), "Falta geometria de popup compartido: " + text);
assert(malvinaRuntime.includes("optionsViewportWidthOverride: host.malvinaOptionsViewportWidth"),
       "Mantener límite de anchura del buscador");
// El visor común y el plasmoide procesan RequestMalvinaOrderChange,
// pero este experimento temporal antes dejaba la señal sin receptor.
// Verificar el enlace sin escribir KConfig o preferencias de Qt.
const orderIndex = qml.indexOf("onRequestMalvinaOrderChange: function(");
const orderEnd = qml.indexOf("// Aplicar y sólo Aplicar",orderIndex);
assert(orderEnd > orderIndex);
const orderWindow = qml.slice(orderIndex,orderEnd);
const valid = qml.match(/function validOrder\([^)]*\)\s*\{[\s\S]*?\n    \}/);
assert(valid);
const validOrder = new Function(valid[0]+"\nreturn validOrder;")();
const bodyStart = orderWindow.indexOf("{");
const bodyEnd = orderWindow.lastIndexOf("}");
assert(bodyEnd>bodyStart);
const apply = new Function("probe","smartbarContinuousMode","malvinaOrderSettings","firstWeb","webOrder","aiOrder","console",orderWindow.slice(bodyStart+1,bodyEnd));
for(const continuous of [false,true]) {
    const probe={validOrder,testWebFirst:true,testWebOrder:"duck,yahoo,google",testAiOrder:"chatgpt,claude,gemini"};
    const writes=[];
    let sync=0;
    const storage={setValue(k,v){writes.push([k,v]);},sync(){sync++;}};
    const logs={log(){},warn(){}};
    apply(probe,continuous,storage,false,"google,duck,yahoo","claude,chatgpt,gemini",logs);
    assert.equal(probe.testWebFirst,false);
    assert.equal(probe.testWebOrder,"google,duck,yahoo");
    assert.equal(probe.testAiOrder,"claude,chatgpt,gemini");
    assert.equal(writes.length,continuous?3:0);
    assert.equal(sync,continuous?1:0);
    apply(probe,continuous,storage,true,"google,google,yahoo","gemini,claude,chatgpt",logs);
    assert.equal(probe.testWebFirst,false);
    assert.equal(probe.testWebOrder,"google,duck,yahoo");
    assert.equal(probe.testAiOrder,"claude,chatgpt,gemini");
    assert.equal(writes.length,continuous?3:0);
    assert.equal(sync,continuous?1:0);
}
assert(qml.includes('malvinaOrderSettings.value("webOrderV1", "duck,yahoo,google")'));
assert(qml.includes('malvinaOrderSettings.value("aiOrderV1", "chatgpt,claude,gemini")'));
assert(orderIndex >= 0 &&
       orderWindow.includes("probe.testWebFirst = firstWeb") &&
       orderWindow.includes("probe.testWebOrder = webOrder") &&
       orderWindow.includes("probe.testAiOrder = aiOrder"),
       "La reordenación del ensayo actualiza los tres estados en memoria");
assert(qml.includes("malvinaWebFirst: probe.testWebFirst") &&
       qml.includes("malvinaWebOrder: probe.testWebOrder") &&
       qml.includes("malvinaAiOrder: probe.testAiOrder"),
       "Los valores temporales deben llegar a SmartBarContent");
assert(!qml.includes("Plasmoid.configuration") &&
       !qml.includes("localPreviewSettings.") &&
       !qml.includes("profileSettings."),
       "No escribir KConfig ni preferencias de otros visores");
assert(script.includes("180 segundos") &&
       !script.includes("90 segundos"),
       "El lanzador informa el plazo de 3 minutos del ensayo reversible");
assert(qml.includes("malvinaOptionsViewportWidth: width"),
       "Evitar binding circular del menu LayerShell al propio Window.width");
assert(!qml.includes("malvinaOptionsViewportWidth: probe.width"),
       "Nunca calcular opciones desde ancho dinamico del mismo Window");
for (const text of [
    "Q_INVOKABLE void setMalvinaInputRegions(",
    "includeRect(0, 0, islandWidth, islandHeight);",
    "includeRect(fieldX, fieldY, fieldWidth, fieldHeight);",
    "includeRect(optionsX, optionsY, optionsWidth, optionsHeight);",
    "std::isfinite(x)", "right > left && bottom > top",
    "allowed += QRegion(QRect(",
    "m_window->setMask(allowed);"
]) assert(cpp.includes(text), "Máscara de clic debe cubrir controles y no zona vacía: " + text);

// Regresión de teclado tras reordenar: el DragHandler rehace Repeater
// y el sistema de botones/Popup puede volver a tomar el foco DESPUÉS de
// requestOrderChange. Se necesita foco inmediato y otro diferido.
// Extraer las tres funciones QML reales para probar las dos etapas sin KDE.
function qmlFunction(name) {
    const start = search.indexOf("    function " + name + "(");
    assert(start >= 0, "Falta función real " + name);
    const brace = search.indexOf("{", start);
    let depth = 0;
    for (let i = brace; i < search.length; i++) {
        if (search[i] === "{") depth++;
        if (search[i] === "}" && --depth === 0)
            return search.slice(start, i + 1);
    }
    throw new Error("Función QML incompleta: " + name);
}
const focusQueue = [];
let hasEditorFocus = false;
let orderRequests = 0;
let sentQueries = 0;
const fakeSearch = {expanded:true};
const fakeField = {visible:true};
const fakeInput = {forceActiveFocus() {hasEditorFocus = true;}};
const fakeQt = {callLater(callback) {focusQueue.push(callback);}};
const focusMethods = new Function(
    "search","fieldPopup","queryInput","Qt","requestOrderChange","resetDefault",
    qmlFunction("restoreEditorFocusAfterLayout") + "\n" +
    qmlFunction("activeEditorFocus") + "\n" +
    qmlFunction("applyOrder") +
    "\nreturn {restoreEditorFocusAfterLayout, activeEditorFocus, applyOrder};"
)(
    fakeSearch, fakeField, fakeInput, fakeQt,
    () => {orderRequests++; hasEditorFocus = false;},
    () => {hasEditorFocus = false;}
);
fakeSearch.restoreEditorFocusAfterLayout =
    focusMethods.restoreEditorFocusAfterLayout;
focusMethods.applyOrder(true,"duck,google,yahoo","chatgpt,gemini,claude");
assert.equal(orderRequests,1,"Arrastre debe emitir una solicitud de orden");
assert.equal(hasEditorFocus,true,
             "Restaurar foco tras el reordenamiento en mismo turno");
hasEditorFocus = false; // Qt entrega el foco a la ficha en pointer release
for (const callback of focusQueue.splice(0)) callback();
assert.equal(hasEditorFocus,true,
             "Después de reconstruir el popup el editor recupera el foco");
assert.equal(sentQueries,0,
             "Restaurar foco jamás dispara búsqueda automáticamente");
hasEditorFocus = false;
fakeSearch.expanded = false;
focusMethods.restoreEditorFocusAfterLayout();
assert.equal(hasEditorFocus,false,
             "No robar foco tras cerrar el buscador");
fakeSearch.expanded = true;
fakeField.visible = false;
focusMethods.restoreEditorFocusAfterLayout();
assert.equal(hasEditorFocus,false,
             "No enfocar editor de Popup oculto");
for (const required of [
    "activeEditorFocus()",
    "Qt.callLater(search.restoreEditorFocusAfterLayout)",
    "search.activeEditorFocus()"
]) assert(search.includes(required),
          "Reordenar, elegir y soltar deben devolver foco: " + required);
assert(search.includes("if (Keyboard.enterAction(navigationSection) !== \"confirm\" || confirmCandidate())") &&
       search.includes("confirmCandidate()") &&
       search.includes("openSelected()"),
       "Enter confirma y ejecuta en un gesto");

// El flujo acordado después de un arrastre es:
// Tab → Web/IA, Enter confirma y abre la URL.
// Ejecutar funciones reales del QML con un editor enfocado simulado.
let searchCalls = 0;
const doubleEnter = new Function(
    "search", "fieldPopup", "queryInput", "Qt", "Keyboard",
    "enabledFor", "webIdAt", "aiIdAt", "openSelected", "enabledIndices",
    qmlFunction("restoreEditorFocusAfterLayout") + "\n" +
    qmlFunction("activeEditorFocus") + "\n" +
    "let webIndex = 0, aiIndex = 0, currentSection = 1;" +
    "let navigationSection = 1, navigationIndex = 0;\n" +
    qmlFunction("chooseProvider") + "\n" +
    qmlFunction("confirmCandidate") + "\n" +
    qmlFunction("handleEditorKey") + "\n" +
    "return {" +
      " restoreEditorFocusAfterLayout," +
      " press(event) { handleEditorKey(event); }," +
      " getNavigation() { return navigationSection; }," +
      " getWebIndex() { return webIndex; }" +
    "};"
)(
    fakeSearch, {visible:true},
    {forceActiveFocus() {hasEditorFocus = true;}},
    {callLater(callback) {focusQueue.push(callback);},
     Key_Tab: 9, Key_Backtab: 111, Key_Return: 13,
     Key_Enter: 16777221, Key_Escape: 27, ShiftModifier: 0x02000000},
    {enterAction(section) {return section === 0 ? "search" : "confirm";}},
    () => true, index => ["duck","google","yahoo"][index],
    index => ["chatgpt","gemini","claude"][index],
    () => {searchCalls++;}, () => [0,1,2]
);
fakeSearch.restoreEditorFocusAfterLayout =
    doubleEnter.restoreEditorFocusAfterLayout;
const firstEnter = {key:13,modifiers:0,isAutoRepeat:false,accepted:false};
doubleEnter.press(firstEnter);
assert.equal(firstEnter.accepted,true,"Primer Enter procesado por editor");
assert.equal(doubleEnter.getNavigation(),0,
             "Primer Enter confirma el proveedor y vuelve al campo");
assert.equal(doubleEnter.getWebIndex(),0,
             "El primer proveedor luego del orden es DuckDuckGo");
assert.equal(searchCalls,1,"Primer Enter abre la consulta, sin otro clic");
const repeatedEnter = {key:13,modifiers:0,isAutoRepeat:true,accepted:false};
doubleEnter.press(repeatedEnter);
assert.equal(repeatedEnter.accepted,true,"Autorrepetición procesada");
assert.equal(searchCalls,1,"Autorrepetición no vuelve a abrir");

assert.equal((qml.match(/\bWindow\s*\{/g) || []).length, 1,
    "Una sola ventana Malvina, no banda duplicada");
assert.equal((qml.match(/SmartBar\.SmartBarContent\s*\{/g) || []).length, 1,
    "Reutilizar el contenido existente, sin rediseñar Malvina");
assert(!qml.includes("requestActivate(") &&
       !qml.includes("requestClose(") &&
       !qml.includes("Qt.WindowTransparentForInput") &&
       !qml.includes("profileSettings.setValue(") &&
       !qml.includes("Plasmoid.configuration"),
       "El ensayo no manipula aplicaciones ni preferencias");

const initialMask = cpp.indexOf('QMetaObject::invokeMethod(window, "refreshInputRegion"');
const newProbe = cpp.indexOf('window->property("malvinaMaskProbe").toBool()');
const show = cpp.indexOf("window->show();");
assert(initialMask >= 0 && initialMask < newProbe && newProbe < show,
       "Malvina no debe mostrarse antes de instalar la máscara inicial");
assert(cpp.includes('QMetaObject::invokeMethod(window, "bridgeReady"'),
       "El nuevo visor debe requerir detección KDE antes de mostrar");
assert(cpp.includes("} else {\n        window->show();"),
       "El visor previo de Soledad conserva el mismo flujo nativo");
for (const expected of [
    "XDG_SESSION_TYPE", "WAYLAND_DISPLAY", "mktemp -d",
    "trap cleanup EXIT", "cmake --build", "QT_QPA_PLATFORM=wayland",
    "env -u QT_WAYLAND_SHELL_INTEGRATION QT_QPA_PLATFORM=wayland",
    "preview_malvina_input_mask.qml"
]) assert(script.includes(expected), "Falta guarda en el lanzador: " + expected);
for (const forbidden of [
    "sudo ", "pacman -S", "paru ", "yay ", "plasmapkg", "kpackagetool",
    "kwriteconfig", "qdbus", "systemctl", "pkill", "killall", "git reset"
]) assert(!script.includes(forbidden), "Lanzador invasivo: " + forbidden);
assert(script.includes('env -u QT_WAYLAND_SHELL_INTEGRATION'),
       "No convertir Configuración ni otras ventanas Qt en LayerShell");
assert(qml.includes("LayerShell.Window.anchors:") &&
       qml.includes("LayerShell.Window.layer:"),
       "Malvina conserva su capa por ventana, no por variable global");


console.log("OK: Malvina LayerTop y fullscreen; máscara antes de mostrar; sin tocar preferencias ni panel.");
