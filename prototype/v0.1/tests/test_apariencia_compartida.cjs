"use strict";
// Regresión NO nativa: aparienciaV1 del visor -> dos islas; aplicar solo
// campos cambiados; conservar perfiles, temas y consentimiento sin pisarlos.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const js=read("package/contents/ui/RuntimeAppearance.js")
    .split("\n").slice(1).join("\n");
const api=new Function(js+"\nreturn {visualKeys,editorNames,savedKey,parse,applyToBar,captureChanges,themeToPatch};")();
const source=read("package/contents/ui/SmartBarContent.qml");
const bridge=read("package/contents/ui/RuntimeAppearanceBridge.qml");
const native=read("native_probes/soledad_input_mask_main.cpp");
const runner=read("probar_islas_juntas.sh");
const reader=read("scripts/leer_apariencia_playa.qml");
const importer=read("scripts/importar_apariencia_conjunta.cjs");
const probes=["preview_soledad_input_mask.qml","preview_malvina_input_mask.qml"].map(read);

assert(api.visualKeys.length>60,"Recuperar colores, degradados, geometrías y cajón");
const editorQml=read("package/contents/ui/SoledadSettings.qml");
const viewerQml=read("preview_redimensionable.qml");
// Preferencias funcionales nuevas del ensayo, no del visor histórico.
const runtimeAudioKeys = ["taskAudioIndicatorEnabled","taskAudioMuteEnabled","taskAudioVolumeEnabled"];
const runtimeMotionKeys = ["launcherListMotion","launcherCarouselMotion","trayIconMotion"];
for(const key of api.visualKeys) {
    const editorKey=api.editorNames[key] || key;
    const matches=(code,property)=>code.split("\n").some(line=>
        line.includes("property ") && line.includes(" "+property+":"));
    assert(matches(source,key),"Falta propiedad destino SmartBar: "+key);
    assert(matches(editorQml,editorKey),"Falta propiedad del editor: "+editorKey);
    if (runtimeAudioKeys.includes(key)) {
        assert(!matches(viewerQml,api.savedKey(key)), "No atribuir audio al visor histórico");
        const bar = {[key]:true};
        assert.equal(api.applyToBar(bar,{[api.savedKey(key)]:false}),1);
        assert.equal(bar[key],false);
        assert.equal(api.applyToBar(bar,{[api.savedKey(key)]:"true"}),1);
        assert.equal(bar[key],false,"Sin coerción de cadenas");
        assert.equal(api.applyToBar(bar,{[api.savedKey(key)]:true}),1);
        assert.equal(bar[key],true);
        const editor={baselineLoaded:true,lastAppliedSettings:{[key]:true},[key]:false,preferenceCopy:(k,v)=>v};
        assert.deepEqual(api.captureChanges(editor),{[api.savedKey(key)]:false});
    } else if (runtimeMotionKeys.includes(key)) {
        assert(!matches(viewerQml,api.savedKey(key)), "Amplificación solo en el perfil del ensayo");
        const bar = {[key]:true};
        assert.equal(api.applyToBar(bar,{[api.savedKey(key)]:false}),1);
        assert.equal(api.applyToBar(bar,{[api.savedKey(key)]:"true"}),0);
        assert.equal(bar[key],false);
        assert.equal(api.applyToBar(bar,{[api.savedKey(key)]:true}),1);
        const editor={baselineLoaded:true,lastAppliedSettings:{[key]:true},[key]:false,preferenceCopy:(k,v)=>v};
        assert.deepEqual(api.captureChanges(editor),{[api.savedKey(key)]:false});
    } else assert(matches(viewerQml,api.savedKey(key)),
           "Falta clave de apariencia guardada: "+api.savedKey(key));
}
for(const p of ["malvinaShape","soledadOpacity","malvinaOpacity",
    "soledadGradientEnabled","malvinaGradientEnabled","launcherIconsWithNames",
    "taskDisplayMode","soLogoShape","soActivityStyle"])
    assert(api.visualKeys.includes(p),"Apariencia omitida: "+p);
for(const p of ["positionMode","launcherIslandVisible",
    "autoHideMalvina","malvinaAllowChatGpt"])
    assert(!api.visualKeys.includes(p),"No alterar posiciones/permisos: "+p);
assert.equal(api.savedKey("launcherIconsWithNames"),"demoLauncherIconsWithNames");
assert.equal(api.savedKey("taskDisplayMode"),"demoTaskDisplayMode");
const appearance={
    demoMalvinaShape:"leftTip", demoMalvinaOpacity:0.4,
    demoMalvinaGradientEnabled:true, demoLauncherIconsWithNames:true,
    demoTaskDisplayMode:"both", demoOutlineConfig:{malvina:{style:"solid"}},
    demoLauncherIslandVisible:false, demoAutoReturnRight:false,
    demoMalvinaAllowChatGpt:true
};
const completeTheme = {version:1};
for (const key of api.visualKeys) completeTheme[api.editorNames[key] || key] = true;
const themePatch = api.themeToPatch(completeTheme);
assert(themePatch);
for (const key of [...runtimeAudioKeys,...runtimeMotionKeys]) assert(!Object.hasOwn(themePatch,api.savedKey(key)),"El tema no modifica preferencias funcionales");
for (const key of ["panelHeight","soledadHeight","malvinaHeight"]) {
    assert(api.visualKeys.includes(key));
    assert(!Object.hasOwn(themePatch,api.savedKey(key)), "La altura personal no pertenece al tema");
}
const fakeBar={malvinaShape:"rounded",malvinaOpacity:0.9,
    malvinaGradientEnabled:false,launcherIconsWithNames:false,
    taskDisplayMode:"icon",outlineConfig:{},launcherIslandVisible:true,
    autoReturnRight:true,malvinaAllowChatGpt:false};
assert.equal(api.applyToBar(fakeBar,appearance),7);
assert.equal(fakeBar.malvinaShape,"leftTip");
assert.equal(fakeBar.malvinaOpacity,0.4);
assert.equal(fakeBar.malvinaGradientEnabled,true);
assert.equal(fakeBar.launcherIconsWithNames,true);
assert.equal(fakeBar.taskDisplayMode,"both");
assert.equal(fakeBar.launcherIslandVisible,true,
    "No apagar Malvina desde la apariencia histórica");
assert.equal(fakeBar.autoReturnRight,false,
    "La opción explícita de retorno sí debe aplicarse en el ensayo");
assert.equal(fakeBar.malvinaAllowChatGpt,false,
    "No cambiar consentimientos IA");
const baseline={launcherIconsWithNames:false,malvinaShape:"rounded",
    malvinaOpacity:0.9,taskDisplayMode:"icon"};
const editor={baselineLoaded:true,lastAppliedSettings:baseline,
    launcherIconsWithNames:true,malvinaShape:"rounded",
    malvinaOpacity:0.9,taskDisplayMode:"icon",
    preferenceCopy:(key,value)=>value};
const patch=api.captureChanges(editor);
assert.deepEqual(patch,{demoLauncherIconsWithNames:true},
    "Aplicar solo debe guardar controles modificados");
assert.equal(api.parse(JSON.stringify(patch)).demoLauncherIconsWithNames,true);
assert.equal(api.parse("{malformed"),null);

assert(source.includes("requestRuntimeAppearancePatch(JSON.stringify(diff))"));
assert(source.includes("RuntimeAppearance.captureChanges(soledadSettings)"));
assert(source.includes("RuntimeAppearance.unmappedChanges(soledadSettings)"));
assert(source.includes("runtimeLastAppearanceCommitOk"));
assert(source.includes("soledadSettings.runtimeApplyFailed = true"));
assert(source.includes("RuntimeAppearance.applyToBar(root, diff)"));
assert(bridge.includes("return false") && bridge.includes("return true"),
       "Aplicar debe comunicar éxito o fallo real");
assert(source.includes("onSettingsApplied: {"));
assert(source.includes("SmartBar Aplicar: intento de persistencia"),
       "No ocultar Aplicar si no escribió nada");
assert(source.includes("SmartBar Aplicar: sin línea base"),
       "No confirmar si no se capturó el estado anterior");
assert(bridge.includes("RuntimeAppearance.applyToBar(target,parsed)"));
assert(bridge.includes("RuntimeAppearance.parse(backend.readAppearanceJson())"),
       "La confirmación requiere releer el perfil guardado");
assert(bridge.includes("JSON.stringify(saved[key]) !== JSON.stringify(changes[key])"),
       "Verificar los valores escritos, no solo el éxito de QSaveFile");
assert(bridge.includes("backend.saveAppearancePatch(patchJson)"));
assert(bridge.includes("backend.readAppearanceJson()"));
assert(bridge.includes("interval: 1750"));
for(const probe of probes) {
    assert(probe.includes("SmartBar.RuntimeAppearanceBridge {"));
    assert(probe.includes("runtimeAppearanceEnabled: smartbarContinuousMode"));
    assert(probe.includes("onRequestRuntimeAppearancePatch: function(json)"));
}
// QSettings de las dos islas debe tener organización/app antes de engine.load.
for (const field of ["setOrganizationName(", "setOrganizationDomain(", "setApplicationName("])
    assert(native.includes(field), "Falta identidad Qt para Settings: " + field);
assert(native.indexOf("setApplicationName(") < native.indexOf("engine.load("),
       "QSettings se inicializa al cargar QML: identidad obligatoria antes");
// El orden Web/IA de Malvina debe sobrevivir reinicios del ensayo conjunto.
const malvinaProbe=probes[1];
assert(malvinaProbe.includes("plasma-smartbar-v01-malvina-layer-probe-order"));
for (const key of ["webFirstV1","webOrderV1","aiOrderV1"]) {
    assert(malvinaProbe.includes('value("'+key+'"'),
           "Malvina no recupera "+key);
    assert(malvinaProbe.includes('setValue("'+key+'"'),
           "Malvina no guarda "+key);
}
assert(malvinaProbe.includes("malvinaOrderSettings.sync()"));
// Los tres buscadores canónicos deben respetar ocultar y deshabilitar,
// ambas opciones distintas, guardadas al pulsar Aplicar.
for (const key of ["googleEnabledV1","duckEnabledV1","yahooEnabledV1","hiddenWebV1","hiddenAiV1"]) {
    assert(malvinaProbe.includes(key),
           "Falta clave declarada "+key);
    if (key.startsWith("hidden"))
        assert(malvinaProbe.includes('malvinaWebSettings.value("'+key+'"'),
               "Falta recuperación de "+key);
    else
        assert(malvinaProbe.includes('storedWebEnabled("'+key+'")'),
               "Falta recuperación de "+key);
    assert(malvinaProbe.includes('malvinaWebSettings.setValue("'+key+'"'),
           "Falta persistencia de "+key);
}
for (const signal of ["onRequestMalvinaWebEnabledChange","onRequestMalvinaExtrasChange"]) {
    assert(malvinaProbe.includes(signal), "Malvina no recibe "+signal);
}
assert(malvinaProbe.includes("malvinaWebSettings.sync()"));
for (const prop of ["malvinaWebGoogleEnabled: probe.testGoogleEnabled",
                   "malvinaWebDuckEnabled: probe.testDuckEnabled",
                   "malvinaWebYahooEnabled: probe.testYahooEnabled",
                   "malvinaHiddenWeb: probe.testHiddenWeb"]) {
    assert(malvinaProbe.includes(prop), "Malvina no aplica "+prop);
}
assert(malvinaProbe.includes("if (smartbarContinuousMode) {"),
       "El modo aislado debe seguir sin escritura del orden");
assert(malvinaProbe.includes('validOrder(value, ["duck","yahoo","google"])'),
       "Validar prioridad Web recuperada");
assert(malvinaProbe.includes('validOrder(value, ["chatgpt","claude","gemini"])'),
       "Validar prioridad IA recuperada");
assert(native.includes("Q_INVOKABLE QString readAppearanceJson() const"));
assert.match(native,/readAppearanceJson\(\) const\s*\{[\s\S]*?readAppearanceProfileBytes\(path, bytes\) != AppearanceReadState::Valid/);
const readProfile=read("native_probes/appearance_profile_read.h");
assert.match(readProfile,/O_NOFOLLOW \| O_NONBLOCK/);
assert.match(readProfile,/::fstat\(fd, &st\).*S_ISREG\(st.st_mode\)/);
assert.match(readProfile,/readAppearanceForMerge[\s\S]*?readAppearanceProfileBytes\(path, raw\)/);
assert(native.includes("Q_INVOKABLE bool saveAppearancePatch("));
const store=read("native_probes/appearance_profile_store.h");
assert(native.includes('#include "appearance_profile_store.h"'));
assert(native.includes('return saveAppearanceProfilePatch(qEnvironmentVariable("SMARTBAR_SHARED_APPEARANCE_PATH"), text);'));
assert(store.includes("QSaveFile out(path)"));
assert(store.includes("out.setDirectWriteFallback(false)"));
assert(store.includes("out.commit()"));
assert(store.indexOf("AppearancePatch::validPatch(patch)") < store.indexOf("QLockFile lock("));
assert(store.indexOf("readAppearanceForMerge(path, current)") < store.indexOf("QSaveFile out(path)"));
assert(native.includes('qEnvironmentVariable("SMARTBAR_SHARED_APPEARANCE_PATH")'));
assert(reader.includes('saved.value("appearanceV1", "")'));
assert(importer.includes('fs.writeFileSync(destination,json,'));
assert(importer.includes('flag:"wx"'));
assert(runner.includes('APPEARANCE_FILE="$LOG_ROOT/appearance-runtime.json"'));
assert(runner.includes('node "$HERE/scripts/importar_apariencia_conjunta.cjs"'));
assert(runner.includes('SMARTBAR_SHARED_APPEARANCE_PATH="$APPEARANCE_FILE"'));
// SO: el clic en ficha real NO puede quedar limitado a seleccionar perfiles.
const soProbe=probes[0];
const launcherQml=read("package/contents/ui/SoLauncherPopup.qml");
const chip=read("package/contents/ui/SoledadRealTaskChip.qml");
const launcherHost=read("package/contents/ui/SoledadLauncherHost.qml");
const demoChip=read("package/contents/ui/DemoTaskChip.qml");
assert(source.includes("signal requestRealTaskActivation(int taskRow, bool taskActive, string windowUuid)"));
assert.equal((source.match(/delegate: SoledadRealTaskChip\s*\{\s*host: root/g)||[]).length,2);
for (const mode of ["right","center"]) assert(new RegExp('model: root.positionMode === "'+mode+'"[^;]{0,180}delegate: SoledadRealTaskChip').test(source),"Falta delegado real en "+mode);
assert(source.includes("requestRealTaskActivation(taskRow, taskActive === true, String(windowUuid"));
assert(source.includes("SoledadLauncherHost {") && launcherHost.includes("SoLauncherPopup {"));
assert.equal(chip.split("host.activateRealTask(index, appId, appName, model.IsActive === true && model.IsMinimized !== true, previewUuid)").length - 1, 1,
       "Ambos delegados SO deben activar la ventana KDE desde su clic");
assert.equal(chip.split("host.requestHideRealTaskPreview(previewUuid)").length - 1, 2,
       "Ambos delegados deben cerrar la miniatura en hover-out y clic");
assert(source.includes("if (realTaskActivationDispatched && autoCollapseSO)"));
assert(soProbe.includes("realTaskActivationEnabled: smartbarContinuousMode"));
assert(soProbe.includes("groupedKdeWindows.requestActivate("));
assert(soProbe.includes("groupedKdeWindows.index(taskRow, 0)") && soProbe.includes("groupedKdeWindows.requestActivate(target)"));
assert(!probes[1].includes("onRequestRealTaskActivation:"),
       "Malvina no debe controlar fichas SO");
assert(launcherQml.includes("lastChosenApplication = entry.name"),
       "La selección simulada debe producir respuesta visual");
assert(launcherQml.includes("Seleccionada (simulación): "));
assert(launcherHost.includes("host.selectDemoApp(name)") && demoChip.includes("chip.host.selectDemoApp(chip.appName)"),
       "La maqueta conserva la selección de ventanas ficticias");
assert(launcherHost.includes("host.requestLaunchDesktopEntry(desktopId)"),
       "El launcher KDE conserva el lanzamiento real autorizado");
// Miniaturas: UUID efímero de una ventana real; ningún audio ni captura al arrancar.
const thumbnailHost=read("package/contents/ui/LayerShellTaskThumbnail.qml");
assert(source.includes("signal requestRealTaskPreview(string windowUuid, string appLabel, real left)"));
assert(source.includes("signal requestHideRealTaskPreview(string windowUuid)"));
assert(chip.includes("taskWindowIds.length === 1 ? String(taskWindowIds[0]) : \"\""),
       "Un grupo de ventanas NO permite escoger UUID arbitrario");
assert(chip.includes("interval: 420"), "El screencast no comienza sin demora hover");
assert(chip.includes("host.realTrackedFullscreen ||"),
       "El hover de miniaturas debe bloquearse en fullscreen");
assert(soProbe.includes("if (bar.realTrackedFullscreen) {") &&
       soProbe.includes("groupPicker.closePicker()"),
       "El selector agrupado debe cerrarse al detectar fullscreen");
assert(soProbe.includes("SmartBar.LayerShellTaskThumbnail"));
assert(soProbe.includes("onRequestRealTaskPreview:"));
assert(soProbe.includes("onRequestHideRealTaskPreview:"));
assert(soProbe.includes("onRealTrackedFullscreenChanged:"));
// Dos handlers onSoExpandedChanged en el mismo SmartBarContent impiden
// cargar TODO el QML ("Property value set multiple times").
assert.equal(soProbe.split("onSoExpandedChanged:").length - 1, 1,
       "Unificar cambios de mascara y cierre de miniatura en un unico handler");
assert(soProbe.includes("onSoExpandedChanged: {\n            // Actualizar la máscara"));
assert(soProbe.includes("probe.refreshInputRegion()"));
assert(thumbnailHost.includes("TaskManager.ScreencastingRequest"));
assert(thumbnailHost.includes("KPipeWire.PipeWireSourceItem"));
assert(thumbnailHost.includes("LayerShell.Window.exclusionZone: -1"));
assert(thumbnailHost.includes("width: 246") &&
       thumbnailHost.includes("height: 166"),
       "Miniatura SO debe medir 246×166 tras reducción del 25%");
assert.equal(chip.split("const maxLeft = Math.max(0, host.width - 246)").length - 1, 1,
       "Centrado y límites del hover en ambos modos SO");
assert.equal(chip.split("local + realTaskChip.width / 2 - 123").length - 1, 1,
       "Ambos modos SO deben centrar la miniatura reducida");
assert(!source.includes("root.width - 328") && !chip.includes("host.width - 328") && !thumbnailHost.includes("width: 328"),
       "No dejar posiciones o tamaños antiguos");
assert(thumbnailHost.includes("uuid: preview.visible ? preview.windowUuid : \"\""),
       "No pedir captura mientras esté oculta");
assert(thumbnailHost.includes("nodeId: preview.visible ? request.nodeId : 0"));
assert(thumbnailHost.includes("signal cursorEntered()") &&
       thumbnailHost.includes("signal cursorExited()"),
       "La miniatura individual debe avisar entrada y salida de cursor");
assert(thumbnailHost.includes("HoverHandler") &&
       thumbnailHost.includes("if (cursorInside) cursorEntered()") &&
       thumbnailHost.includes("else cursorExited()") &&
       thumbnailHost.includes("visible && (panelHover.hovered || audioInteractionActive)"),
       "No ocultar la miniatura mientras el cursor se encuentra en ella");
assert(soProbe.includes("onCursorEntered: thumbnailDismiss.stop()"));
assert(soProbe.includes("onCursorExited: if (taskThumbnail.requested) thumbnailDismiss.restart()"));
assert(soProbe.includes("id: thumbnailDismiss") &&
       soProbe.includes("interval: 650"),
       "Tiempo de transición entre ficha y miniatura individual");
// Selector visual de grupos: una ventana individual se busca por UUID actual.
const groupPicker = read("package/contents/ui/LayerShellTaskGroupPicker.qml");
assert.equal(chip.split("host.requestRealTaskGroup(").length - 1, 1,
       "Las dos disposiciones SO deben abrir selector de ventanas agrupadas");
assert.equal(chip.split("host.activateRealTask(index, appId, appName, model.IsActive === true && model.IsMinimized !== true, previewUuid)").length - 1, 1,
       "Las tareas no agrupadas conservan su activación directa");
assert(chip.includes("if (isGrouped && taskWindowIds.length > 1"));
assert(soProbe.includes("SmartBar.LayerShellTaskGroupPicker"));
assert(soProbe.includes("taskModel: kdeWindows"),
       "El selector utiliza TasksModel sin agrupación");
assert(soProbe.includes("String(row.windowUuids[0]) === uuid"),
       "Activación de una ventana individual por UUID actual");
assert(soProbe.includes("kdeWindows.requestActivate(kdeWindows.index(found, 0))"));
assert(/if \(bar\.autoCollapseSO\) \{[\s\S]{0,200}bar\.soExpanded = false/.test(soProbe));
assert.equal(soProbe.split("onSoExpandedChanged:").length - 1, 1,
       "El selector no debe duplicar handlers QML existentes");
assert(soProbe.includes("onRealTrackedFullscreenChanged:"));
assert(groupPicker.includes("LayerShell.Window.exclusionZone: -1"));
assert(groupPicker.includes("LayerShell.Window.KeyboardInteractivityOnDemand"));
assert(groupPicker.includes("TaskManager.ScreencastingRequest"));
assert(groupPicker.includes("KPipeWire.PipeWireSourceItem"));
assert(groupPicker.includes("chooser.groupUuids.indexOf(uuid) >= 0"),
       "No capturar ventanas ajenas al grupo");
assert(groupPicker.includes("onClicked: {"));
assert(groupPicker.includes("chooser.selectWindow(option.uuid)"));
assert.equal(chip.split("host.requestHideRealTaskGroup()").length - 1, 3,
       "Los dos chips deben mantener y soltar panel con hover y clic individual");
assert.equal(chip.split("host.requestRealTaskGroup(").length - 1, 1);
assert(chip.includes("if (isGrouped && taskWindowIds.length > 1) return"),
       "Clic grupal no debe activar ventana arbitraria ni abrir selector");
assert(chip.includes("realTaskChip.isGrouped && realTaskChip.taskWindowIds.length > 1"),
       "El hover de grupo, no el clic, abre las miniaturas");
assert(soProbe.includes("onRequestHideRealTaskGroup: if (!groupPicker.cursorInside) groupDismiss.restart()"));
assert(soProbe.includes("onCursorEntered: groupDismiss.stop()"));
assert(soProbe.includes("onCursorExited: if (groupPicker.requested) groupDismiss.restart()"));
assert(soProbe.includes("interval: 650"), "Tiempo para pasar de SO al panel");
assert(groupPicker.includes('layoutMode: String(layoutSettings.value("orientation", "horizontal"))'),
       "Horizontal predeterminado sin modificar preferencias anteriores");
assert(groupPicker.includes('layoutSettings.setValue("orientation", value)'),
       "Preferencia de orientación persistente");
assert(groupPicker.includes("columns: chooser.isVertical ? 1 :"));
assert(groupPicker.includes("contentWidth: chooser.isVertical ? width :"),
       "Desplazamiento horizontal con muchas miniaturas");
assert(groupPicker.includes('text: "Miniaturas verticales"'));
assert(groupPicker.includes("acceptedButtons: Qt.RightButton"));
assert(groupPicker.includes("HoverHandler"));
console.log("OK: apariencia, activación SO, miniatura y selector experimental de grupos");
