"use strict";
// Contrato aprobado: launcher de programas cierra tras selección;
// cajón SO de ventanas permanece abierto salvo preferencia habilitada.
// Archivos no participa del cierre por selección de programas.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname,"..");
const read = p => fs.readFileSync(path.join(base,p),"utf8");
const bar = read("package/contents/ui/SmartBarContent.qml");
const popup = read("package/contents/ui/SoLauncherPopup.qml");
const shell = read("package/contents/ui/LayerShellLauncherWindow.qml");
const host = read("preview_soledad_input_mask.qml");
const settings = read("package/contents/ui/SoledadSettings.qml");
const demo = read("preview_redimensionable.qml");
const runtime = read("package/contents/ui/RuntimeAppearance.js");
const gripMenu = read("package/contents/ui/SoledadGripMenu.qml");
const launcherHost = read("package/contents/ui/SoledadLauncherHost.qml");
const config = read("package/contents/config/main.xml");
const behavior = read("package/contents/ui/SoledadBehaviorPage.qml");
const plasmoid = read("package/contents/ui/main.qml");
const sync = read("package/contents/ui/SoledadSettingsSync.js");
const api = new Function(runtime.replace(/^\.pragma library\s*/, "") +
    "\nreturn {applyToBar,captureChanges,themeToPatch,visualKeys,editorNames};")();

for (const key of ["autoCollapseSO","autoCollapseTray"]) {
    const entry = config.match(new RegExp('<entry name="' + key + '" type="Bool">([\\s\\S]*?)</entry>'));
    assert(entry, "Conservar clave KConfig " + key);
    assert(entry[1].includes("<default>false</default>"), key + ": desactivada por defecto");
    assert(bar.includes("property bool " + key + ": false"));
    assert(settings.includes("property bool " + key + ": false"));
    const demoKey = "demo" + key.charAt(0).toUpperCase() + key.slice(1);
    assert(demo.includes("property bool " + demoKey + ": false"));
    assert(behavior.includes("onClicked: settings." + key + " = false"));
    assert(behavior.includes("checked: settings." + key));
    assert(sync.includes("settings." + key + " = host." + key));
    assert(plasmoid.includes(key + ": Plasmoid.configuration." + key));
    assert(plasmoid.includes("Plasmoid.configuration." + key + " = newValue"));
    for (const value of [undefined, false, true]) {
        const target = {[key]:false};
        const saved = value === undefined ? {} : {[demoKey]:value};
        assert.equal(api.applyToBar(target,saved),value === undefined ? 0 : 1);
        assert.equal(target[key],value === undefined ? false : value);
    }
    for (const value of [false,true]) {
        const editor = {baselineLoaded:true,lastAppliedSettings:{[key]:!value},
            [key]:value,preferenceCopy:(k,v)=>v};
        assert.deepEqual(api.captureChanges(editor),{[demoKey]:value});
    }
}
const theme={version:1};
for (const key of api.visualKeys) theme[api.editorNames[key] || key]=true;
const patch=api.themeToPatch(theme);
assert(patch);
assert(!Object.prototype.hasOwnProperty.call(patch,"demoAutoCollapseSO"));
assert(!Object.prototype.hasOwnProperty.call(patch,"demoAutoCollapseTray"));


// Cajón SO (ventanas abiertas), optativo y persistente.
assert(bar.includes("property bool autoCollapseSO: false"));
assert(settings.includes("property bool autoCollapseSO: false"));
assert(demo.includes("property bool demoAutoCollapseSO: false"));
assert(gripMenu.includes('text: "Autocontraer cajón SO al elegir ventana"'));
assert(gripMenu.includes("checked: host.autoCollapseSO"));
assert(/onTriggered:\s*\{[\s\S]*?host\.requestAutoCollapseSOChange\(!host\.autoCollapseSO\)/.test(gripMenu));
assert(host.includes("onRequestAutoCollapseSOChange: function(newValue)"));
assert(host.includes("JSON.stringify({demoAutoCollapseSO: newValue})"));
assert(runtime.includes('"autoCollapseSO"'));
assert(bar.includes("if (realTaskActivationDispatched && autoCollapseSO)"));
assert.equal((host.match(/if \(bar\.autoCollapseSO\) \{\s*console\.log\("SmartBar SO cierre: selección miniatura (?:individual|grupo)"\)\s*bar\.soExpanded = false\s*\}/g)||[]).length,2);

// Launcher de instaladas: cerrar siempre sin depender de preferencias viejas.
assert(!bar.includes("autoCollapseLauncher"));
assert(!runtime.includes('"autoCollapseLauncher"'));
assert(!host.includes("onRequestAutoCollapseLauncherChange"));
assert(!bar.includes('text: "Autocontraer launcher al elegir aplicación"'));
assert(launcherHost.includes("autoCollapseOnSelection: true"));
assert(popup.includes("property bool autoCollapseOnSelection: true"));
assert(popup.includes("function selectApplication(entry)"));
assert(popup.includes('launchDesktopEntry(String(entry.desktopId))'));
assert.equal((popup.match(/if \(autoCollapseOnSelection\) close\(\)/g)||[]).length,2);
assert(launcherHost.includes("onLaunchDesktopEntry: function(desktopId)"));
assert(launcherHost.includes("onAppSelected: function(name, realCatalog)"));
assert(launcherHost.includes("host.closeInstalledLauncher()"));
assert(launcherHost.includes('console.log("SmartBar launcher: aplicación elegida; caja cerrada")'));
assert(bar.includes("function closeInstalledLauncher()"));
assert(bar.includes("launcherRequestedOpen = false"));
assert(bar.includes("installedAppsPopup.close()"));
assert(bar.includes("launcherRequestedOpen = true"));
assert(bar.includes("? launcherRequestedOpen : installedAppsPopup.visible"));
assert(shell.includes("ownerBar.installedLauncherPopupVisible"));
assert(launcherHost.includes("onRequestDismiss: host.closeInstalledLauncher()"));

// Archivos: navegar/abrir carpeta no equivale a elegir una aplicación.
const openSelected = popup.split("function openSelected() {")[1].split("function chooseApplications()")[0];
assert(openSelected.includes("selectedFiles.length === 1 && selectedFiles[0].isDir"));
assert(openSelected.includes("navigateFolder(selectedFiles[0].url)"));
assert(openSelected.includes("localFileActions.openFiles(FileSelection.urls(selectedFiles))"));
assert(!/close\(|selectApplication\(|appSelected\(/.test(openSelected));
const openFolder = popup.split("function openCurrentFolderInManager() {")[1].split("readonly property url homeFolder")[0];
assert(openFolder.includes("if (!filesMode) return"));
assert(openFolder.includes('folderUrl.startsWith("file:///")'));
assert(openFolder.includes("localFileActions.openFolder(launcher.currentFolder)"));
assert(openFolder.includes("Qt.openUrlExternally(launcher.currentFolder)"));
assert(!/close\(|selectApplication\(|appSelected\(/.test(openFolder));
assert(/if \(launcher\.filesMode\) \{\s*if \(launcher\.selectedFiles.length\) launcher\.openSelected\(\)\s*else if \(launcher\.fileResultsRequested\) launcher\.openCurrentFolderInManager\(\)\s*\}\s*else launcher\.activateKeyboard\(\)/.test(popup));


// Separación real de las rutas al pulsar SO.
assert(bar.includes("function triggerSOButton(leftClick, wasOpenAtPress)"));
assert(bar.includes("function toggleOpenWindowsFromSO()"));
assert(bar.includes('console.log("SmartBar SO: launcher cerrado desde botón; cajón sin cambios")'));
assert(bar.includes("closeInstalledLauncher()\n            return"));
assert(bar.includes("const launch = leftClick === soLeftClickOpensLauncher"));

// No contraer inmediatamente por cero pasajero en el TasksModel de KDE.
assert(bar.includes("id: verifyEmptySoModel"));
assert(bar.includes("interval: 450"));
assert(bar.includes("if (soWindowCount === 0) verifyEmptySoModel.restart()"));
assert(bar.includes("else verifyEmptySoModel.stop()"));
assert(bar.includes("if (root.soWindowCount !== 0 || !root.soExpanded ||"));
assert(bar.includes('console.log("SmartBar SO cierre: modelo estable sin ventanas")'));

// Registro útil para discernir preferencia guardada de cierre externo.
assert(bar.includes('onSoExpandedChanged: console.log("SmartBar SO cambio cajón:"'));
assert(bar.includes('console.log("SmartBar SO selección ficha:", appName,'));
assert(gripMenu.includes('console.log("SmartBar SO casilla cajón: solicitar",'));
assert(host.includes('"coincide =", bar.autoCollapseSO === newValue'));
assert(host.includes('SmartBar SO cierre: selección miniatura individual'));
assert(host.includes('SmartBar SO cierre: selección miniatura grupo'));
console.log("OK: launcher se cierra al seleccionar programa; cajón SO y Archivos independientes.");
