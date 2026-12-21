#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Contrato vigente: descubrimiento SNI sin acciones directas en QtDBus.
// Los proveedores nativos tienen gestos propios; la selección DBusMenu
// autorizada permanece aislada y condicionada a revalidación.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const cpp = read("native_probes/status_notifier_bridge.cpp");
const header = read("native_probes/status_notifier_bridge.h");
const view = read("package/contents/ui/SystemTrayRealView.qml");
const bar = read("package/contents/ui/SmartBarContent.qml");
const preview = read("preview_soledad_input_mask.qml");
const menu = read("package/contents/ui/LayerShellSniMenu.qml");
assert.match(view, /delegate:\s*IslandButton\s*\{/);
assert.match(view, /property bool menuReadEnabled: false/);
assert.match(view, /enabled: [^\n]*\|\| realTray\.menuReadEnabled \|\| \(realTray\.placementController !== null && realTray\.placementController\.operational\)/);
const native = /trayItem\.modelData\.provider === "native-network" \|\| trayItem\.modelData\.provider === "native-bluetooth" \|\| trayItem\.modelData\.provider === "native-clipboard" \|\| trayItem\.modelData\.provider === "native-applet"/;
assert.match(view, new RegExp("enabled: !trayItem\\.modelData\\.recoveryOnly && \\(" + native.source + " \\|\\| Placement\\.isVolumeNotifier\\(trayItem\\.modelData\\)\\)\\s+acceptedButtons: Qt\\.LeftButton"));
assert.match(view, /if \(!realTray\.menuReadEnabled \|\| \(modelData\.provider === "native-network" \|\| modelData\.provider === "native-bluetooth" \|\| modelData\.provider === "native-clipboard" \|\| modelData\.provider === "native-applet"\)\) return/);
assert.match(view, /if \(!service\.length \|\| !path\.length\) return/);
assert.match(view, /realTray\.menuReadRequested\(service \+ path, itemTitle, point\.x\)/);
assert.match(view, /acceptedButtons: Qt\.RightButton\s+onTapped: trayItem\.requestReadOnlyMenu\(\)/);
// Única excepción autorizada: reconsulta local, nunca acción SNI.
const localRecovery = "onClicked: if (modelData.recoveryOnly) realTray.recoveryRequested(modelData.provider)";
assert.equal(view.split(localRecovery).length, 2);
assert.doesNotMatch(view.replace(localRecovery, ""), /onClicked:|onActionRequested:|remoteMenu|Instantiator|\.activate\(|\.contextMenu\(|\.selectEntry\(|\.triggerMenuEntry\(/);
assert.doesNotMatch(header, /Q_INVOKABLE\s+bool\s+(?:activate|contextMenu|requestMenu|triggerMenuEntry)\(/);
assert.doesNotMatch(cpp, /QDBusArgument|readMenuRoot|readMenuNode|QStringLiteral\("GetLayout"\)|QStringLiteral\("Event"\)|QStringLiteral\("Activate"\)|QStringLiteral\("ContextMenu"\)|QStringLiteral\("GetAll"\)|QStringLiteral\("Set"\)/);
// Se admite exclusivamente Get asíncrono de propiedades, no métodos de acción.
assert.equal((cpp.match(/QDBusMessage::createMethodCall\(/g)||[]).length,1);
assert.match(cpp,/QDBusMessage::createMethodCall\(service, path,\s*QStringLiteral\("org\.freedesktop\.DBus\.Properties"\), QStringLiteral\("Get"\)\)/);
assert.match(cpp,/bus\.asyncCall\(message, 750\)/);
assert.doesNotMatch(cpp,/\.waitForFinished\(|\.call\(|QDBusInterface|\.property\(/);
assert.match(cpp, /QIcon::fromTheme/);
assert.match(cpp, /StatusNotifierItemRegistered/);
assert.match(cpp, /StatusNotifierItemUnregistered/);
assert.doesNotMatch(bar, /realSystemTrayBackend|requestRealTrayAction/);
assert.match(bar, /property bool realTrayMenuReadEnabled: false/);
assert.match(bar, /menuReadEnabled: root\.realTrayMenuReadEnabled && !root\.realTrackedFullscreen/);
assert.match(bar, /root\.requestRealTrayMenuRead\(registeredId, title, centerX\)/);
assert.match(preview, /realSystemTrayEntries:\s*Array\.from\(smartbarSni\.entries\)\.concat\(/);
assert.doesNotMatch(preview, /realSystemTrayBackend:/);
assert.match(preview, /realTrayMenuReadEnabled: smartbarContinuousMode && smartbarSniMenu\.available/);
assert.match(preview, /reader: smartbarSniMenu\s+appearanceHost: bar\s+sourceEntries: smartbarSni\.entries/);
assert.match(preview, /!bar\.realTrackedFullscreen && smartbarSniMenu\.available/);
assert.match(menu, /if \(!runtimeActive \|\| !requested \|\| loading \|\| selecting \|\|\s*!reader \|\| !reader\.actionAvailable \|\| reader\.busy \|\|\s*!stillRegistered\(requestedId\) \|\| !eligibleRow\(row\)\) return/);
assert.match(menu, /row\.visible === true && row\.enabled === true &&\s*row\.submenu === false && \(row\.type === "" \|\| row\.type === "standard"\)/);
assert.match(menu, /selecting = true\s+if \(!reader\.selectEntry\(requestedId, row\.id\)\)/);
assert.doesNotMatch(menu, /\.activate\(|\.contextMenu\(|\.triggerMenuEntry\(/);
console.log("OK: descubrimiento SNI sin acciones QtDBus directas; selección aislada y condicionada.");

assert.match(view,/Placement\.isVolumeNotifier\(trayItem\.modelData\)[\s\S]*?nativeVolumeRequested\(\)/);
