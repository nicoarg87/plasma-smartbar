#!/usr/bin/env node
"use strict";
// REGRESIÓN SIGABRT (27/11/2026): el decodificador recursivo de
// QDBusArgument abortó Soledad al abrir la bandeja y hacer clic en KMix.
// Mantenerlo desconectado hasta contar con compilación y pruebas nativas.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(base, p), "utf8");
const bridge = read("native_probes/status_notifier_bridge.cpp");
const header = read("native_probes/status_notifier_bridge.h");
const view = read("package/contents/ui/SystemTrayRealView.qml");
const cmake = read("native_probes/CMakeLists.txt");
const reader = read("native_probes/sni_menu_reader.cpp");
const readerHeader = read("native_probes/sni_menu_reader.h");
assert.doesNotMatch(bridge, /readMenuRoot|readMenuNode|beginStructure\(|beginMap\(|beginArray\(|QDBusArgument/);
assert.doesNotMatch(bridge, /GetLayout|com\.canonical\.dbusmenu|KWaylandExtras|ProvideXdgActivationToken/);
assert.doesNotMatch(header, /menuEntries|menuChanged|triggerMenuEntry|requestMenu/);
// Única excepción autorizada: reconsulta local, nunca acción SNI.
const localRecovery = "onClicked: if (modelData.recoveryOnly) realTray.recoveryRequested(modelData.provider)";
assert.equal(view.split(localRecovery).length, 2);
assert.doesNotMatch(view.replace(localRecovery, ""), /QQC2\.Menu\s*\{|Instantiator\s*\{|actionRequested|onClicked:/);
assert.match(view, /property bool menuReadEnabled: false/);
// La habilitación visual también permite proveedores nativos y arrastre;
// el acceso al menú SNI conserva su propia barrera explícita.
assert.match(view, /enabled: [^\n]*\|\| realTray\.menuReadEnabled \|\| \(realTray\.placementController !== null && realTray\.placementController\.operational\)/);
assert.match(view, /if \(!realTray\.menuReadEnabled \|\| \(modelData\.provider === "native-network" \|\| modelData\.provider === "native-bluetooth" \|\| modelData\.provider === "native-clipboard" \|\| modelData\.provider === "native-applet"\)\) return/);
assert.match(view, /if \(!service\.length \|\| !path\.length\) return/);
assert.doesNotMatch(view, /\.activate\(|\.contextMenu\(|\.selectEntry\(/);
assert.match(view, /acceptedButtons: Qt\.RightButton/);
assert.match(view, /onTapped: trayItem\.requestReadOnlyMenu\(\)/);
assert.doesNotMatch(cmake, /KF6WindowSystem|SMARTBAR_HAS_KWAYLAND_ACTIVATION/);
assert.match(cmake, /if\(TARGET Qt6::DBus\)/);
assert.doesNotMatch(reader, /QDBusArgument|beginStructure\(|beginMap\(|beginArray\(|QDBusMessage::createMethodCall/);
assert.match(readerHeader, /QProcess m_process;/);
assert.match(reader, /m_process\.start\(m_node, \{m_script, registeredId\}\)/);
assert.match(reader, /m_process\.start\(m_node, \{m_actionScript, registeredId, QString::number\(id\)\}\)/);
assert.match(reader, /if \(!actionAvailable\(\) \|\| m_busy \|\| m_process\.state\(\) != QProcess::NotRunning \|\|/);
console.log("OK: decoder DBusMenu inseguro aislado; visualización SNI conservada.");
