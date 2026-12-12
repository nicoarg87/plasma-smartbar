#!/usr/bin/env node
"use strict";
// Protección del primer corte SNI en la vista Soledad.
// Validación estructural: Qt/Wayland aún debe comprobarse en CachyOS.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const ui = path.join(root, "package", "contents", "ui");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const bar = fs.readFileSync(path.join(ui, "SmartBarContent.qml"), "utf8");
const preview = read("preview_soledad_input_mask.qml");
const real = fs.readFileSync(path.join(ui, "SystemTrayRealView.qml"), "utf8");
const demo = fs.readFileSync(path.join(ui, "SystemTrayView.qml"), "utf8");
const cmake = read("native_probes/CMakeLists.txt");
const native = read("native_probes/soledad_input_mask_main.cpp");
const bridge = read("native_probes/status_notifier_bridge.cpp");
const header = read("native_probes/status_notifier_bridge.h");

assert.match(bar, /property bool useRealSystemTray: false/);
assert.match(bar, /property var realSystemTrayEntries: \[\]/);
assert.match(bar, /readonly property var demoTray: SystemTrayModel\.demoEntries\(\)/);
assert.match(bar, /SystemTrayView\s*\{[\s\S]*?expanded: root\.trayExpanded && !root\.useRealSystemTray/);
assert.match(bar, /SystemTrayRealView\s*\{[\s\S]*?expanded: root\.trayExpanded && root\.useRealSystemTray/);
assert.match(real, /Repeater\s*\{/);
assert.match(real, /model: expanded \? sourceEntries : pinnedEntries/);
assert.match(real, /delegate: IslandButton\s*\{/);
assert.match(real, /iconSource: itemIcon/);
assert.match(real, /preferredButtonWidth: 40/);
assert.match(real, /property bool menuReadEnabled: false/);
assert.match(real, /enabled: trayItem\.modelData\.provider === "native-network"[\s\S]*?realTray\.menuReadEnabled/);
assert.match(real, /acceptedButtons: Qt\.RightButton/);
assert.match(real, /onTapped: trayItem\.requestReadOnlyMenu\(\)/);
// Única excepción autorizada: reconsulta local, nunca acción SNI.
const localRecovery = "onClicked: if (modelData.recoveryOnly) realTray.recoveryRequested(modelData.provider)";
assert.equal(real.split(localRecovery).length, 2);
assert.doesNotMatch(real.replace(localRecovery, ""), /onClicked:|qdbus|QProcess|RegisterStatusNotifier/);
assert.match(demo, /Bandeja simulada/);
assert.match(preview, /useRealSystemTray: smartbarContinuousMode \|\| smartbarRealTrayRequested/);
assert.match(native, /qEnvironmentVariableIsSet\("SMARTBAR_ENABLE_REAL_TRAY"\)/);
assert.match(native, /qEnvironmentVariableIntValue\("SMARTBAR_ENABLE_REAL_TRAY"\) == 1 : continuous/);
assert.match(native, /setContextProperty\("smartbarRealTrayRequested", enableRealTray\)/);
// Ejecutar la expresión real de selección QML para todas las combinaciones.
// La disponibilidad y pérdida del watcher no pueden habilitar la maqueta.
const vm=require("node:vm");
const mode=preview.match(/^\s*useRealSystemTray:\s*(.+)$/m)[1];
for(const continuous of [false,true]) for(const requested of [false,true])
    for(const available of [false,true]) for(const enabled of [false,true]){
        const actual=vm.runInNewContext(mode,{smartbarContinuousMode:continuous,
            smartbarRealTrayRequested:requested,smartbarSni:{available,enabled}});
        assert.equal(actual,continuous||requested);
    }
assert.match(preview, /realSystemTrayEntries: Array.from\(smartbarSni\.entries\)/);
assert.match(native, /qEnvironmentVariableIntValue\("SMARTBAR_ENABLE_REAL_TRAY"\) == 1/);
assert.match(native, /preview_soledad_input_mask\.qml/);
assert.match(native, /engine\.rootContext\(\)->setContextProperty\("smartbarSni", &sni\)/);
assert.match(native, /engine\.addImageProvider\(QStringLiteral\("smartbar-sni"\)/);
assert.match(cmake, /target_sources\(smartbar_input_mask_probe PRIVATE[\s\S]*?status_notifier_bridge\.cpp/);
assert.match(cmake, /if\(TARGET Qt6::DBus\)/);
assert.match(cmake, /SMARTBAR_HAS_DBUS=1/);
assert.match(cmake, /smartbar_sni_readonly_probe EXCLUDE_FROM_ALL/);
assert.match(header, /Q_PROPERTY\(QVariantList entries READ entries NOTIFY entriesChanged\)/);
assert.match(bridge, /StatusNotifierItemRegistered/);
assert.match(bridge, /StatusNotifierItemUnregistered/);
assert.match(bridge, /NewIcon/);
assert.match(bridge, /NewStatus/);
assert.match(bridge, /QIcon::fromTheme/);
assert.match(bridge, /m_connectedSignals = desiredConnections/);
// QDBusConnection::connect/disconnect no son métodos const en Qt 6.
// La conexión local debe ser mutable tanto en el constructor como al publicar.
assert.equal((bridge.match(/QDBusConnection bus = QDBusConnection::sessionBus\(\);/g) || []).length, 2);
assert.doesNotMatch(bridge, /const QDBusConnection bus = QDBusConnection::sessionBus\(\);/);
assert.doesNotMatch(bridge, /RegisterStatusNotifierHost|RegisterStatusNotifierItem|\.call\(.*Activate|\.call\(.*ContextMenu|QProcess|startDetached|registerService\(/);
console.log("OK: bandeja real SNI opcional/de solo lectura, demo conservada, sin acciones ni panel KDE.");
