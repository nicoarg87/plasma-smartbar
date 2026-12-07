#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui="package/contents/ui/";
const ctx={};
vm.runInNewContext(read(ui+"SystemTrayPlacement.js").replace(/^\.pragma library\s*/,""),ctx);
const bt={provider:"native-bluetooth",itemId:"bluetooth",service:"org.bluez",objectPath:"/"};
const net={provider:"native-network",itemId:"network",service:"org.freedesktop.NetworkManager",objectPath:"/org/freedesktop/NetworkManager"};
const sni={itemId:"bluetooth",service:":1.4",objectPath:"/"};
const all=[sni,net,bt];
assert.notEqual(ctx.identity(bt),ctx.identity(sni));
assert.notEqual(ctx.identity(bt),ctx.identity(net));
assert.equal(ctx.partition(all,{}).secondary.length,2);
assert.equal(ctx.partition(all,{}).primary[0],net);
const moved=ctx.move(all,{},bt,"primary");
assert.equal(moved.ok,true);
assert.equal(ctx.partition([{...bt},net,sni],JSON.parse(JSON.stringify(moved.preferences))).primary.length,2);
assert.equal(ctx.identity({...bt,objectPath:"/invalid"}),"");
const cpp=read("native_probes/native_bluetooth_indicator.cpp");
assert.match(cpp,/^\s*auto bus = QDBusConnection::systemBus\(\);/m);
assert.doesNotMatch(cpp,/const\s+auto\s+bus\s*=\s*QDBusConnection::systemBus/);
assert.match(cpp,/GetManagedObjects/);
assert.match(cpp,/a\{oa\{sa\{sv\}\}\}/);
assert.match(cpp,/org.bluez.Adapter1/);
const detection=read("native_probes/bluetooth_detection_state.h");
assert.match(detection,/props.value\(QStringLiteral\("Powered"\)\)/);
assert.match(detection,/props.value\(QStringLiteral\("Connected"\)\)/);
assert.match(detection,/value.metaType\(\).id\(\) != QMetaType::Bool/);
assert.match(cpp,/state = observed.state\(\)/);
assert.match(cpp,/state = SmartBarBluetooth::errorState\(reply.errorName\(\)\)/);
assert.match(cpp,/if \(state != SmartBarBluetooth::State::Present\) replaceEntries\(\{\}\)/);
assert.match(cpp,/asyncCall\(message, 3000\)/);
assert.match(cpp,/setAutoStartService\(false\)/);
assert.match(cpp,/generation == m_generation/);
assert.match(cpp,/QStringLiteral\("kcm_bluetooth"\)/);
assert.doesNotMatch(cpp,/waitForFinished|waitForStarted|QStringLiteral\("Set"\)|QStringLiteral\("Address"\)/);
assert.match(read("native_probes/CMakeLists.txt"),/native_bluetooth_indicator.cpp/);
const host=read("preview_soledad_input_mask.qml");
assert.match(host,/sourceEntries: smartbarSni.entries/);
assert.match(host,/Array.from\(smartbarNativeBluetooth.entries\)/);
assert.match(host,/onRequestNativeBluetooth:/);
assert.match(host,/onNativeBluetoothRequested:/);
for (const file of ["SystemTrayRealView.qml","LayerShellTraySecondary.qml"]) {
    assert.match(read(ui+file),/modelData.provider === "native-bluetooth" \|\| modelData.provider === "native-clipboard" \|\| modelData.provider === "native-applet"\)\) return/);
    assert.match(read(ui+file),/nativeBluetoothRequested\(\)/);
    assert.match(read(ui+file),/gesturePolicy: TapHandler.DragThreshold/);
}
const iconProvider = read("native_probes/status_notifier_bridge.cpp");
for (const state of ["off", "on", "connected"]) {
    assert.ok(cpp.includes('QStringLiteral("smartbar-bluetooth-' + state + '")'));
    assert.ok(iconProvider.includes('QStringLiteral("smartbar-bluetooth-' + state + '")'));
}
assert.match(iconProvider,/network-bluetooth-inactive/);
assert.match(iconProvider,/network-bluetooth-activated/);
assert.match(iconProvider,/QPainter painter\(&fallback\)/);
assert.match(iconProvider,/return fallback;/);
console.log("OK: Bluetooth, identidad, traslado, aislamiento y consulta de estado.");
