#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui="package/contents/ui/";
const ctx={};
vm.runInNewContext(read(ui+"SystemTrayPlacement.js").replace(/^\.pragma library\s*/,""),ctx);
const net={provider:"native-network",itemId:"network",service:"org.freedesktop.NetworkManager",objectPath:"/org/freedesktop/NetworkManager"};
const sni={itemId:"network",service:":1.4",objectPath:"/org/freedesktop/NetworkManager"};
const all=[sni,net];
assert.notEqual(ctx.identity(net),ctx.identity(sni));
assert.equal(ctx.partition(all,{}).primary[0],net);
assert.equal(ctx.partition(all,{}).secondary[0],sni);
const moved=ctx.move(all,{},net,"primary");
assert.equal(moved.ok,true);
assert.equal(ctx.partition([{...net},sni],JSON.parse(JSON.stringify(moved.preferences))).primary.length,1);
assert.equal(ctx.identity({...net,itemId:"other"}),"");
const cpp=read("native_probes/native_network_indicator.cpp");
assert.match(cpp,/asyncCall\(message, 3000\)/);
assert.match(cpp,/setAutoStartService\(false\)/);
assert.match(cpp,/generation == m_generation/);
const detection=read("native_probes/network_detection_state.h");
assert.match(cpp,/SmartBarNetwork::observe\(reply.value\(\)\)/);
assert.match(detection,/PrimaryConnectionType/);
assert.match(detection,/QMetaType::UInt/);
assert.match(detection,/QMetaType::QString/);
assert.match(cpp,/QProcess::startDetached\(program, QStringList\{QStringLiteral\("kcm_networkmanagement"\)\}\)/);
assert.doesNotMatch(cpp,/waitForFinished|waitForStarted|QStringLiteral\("Set"\)/);
assert.match(read("native_probes/CMakeLists.txt"),/native_network_indicator.cpp/);
const host=read("preview_soledad_input_mask.qml");
assert.match(host,/sourceEntries: smartbarSni.entries/);
assert.match(host,/concat\(Array.from\(smartbarNativeNetwork.entries\), Array.from\(smartbarNativeBluetooth.entries\), Array.from\(smartbarNativeClipboard.entries\), Array.from\(smartbarNativeApplets.entries\)\)/);
assert.match(host,/onRequestNativeNetwork:/);
assert.match(host,/onNativeNetworkRequested:/);
for (const file of ["SystemTrayRealView.qml","LayerShellTraySecondary.qml"]) {
    assert.match(read(ui+file),/modelData.provider === "native-network" \|\| modelData.provider === "native-bluetooth" \|\| modelData.provider === "native-clipboard" \|\| modelData.provider === "native-applet"\)\) return/);
    assert.match(read(ui+file),/gesturePolicy: TapHandler.DragThreshold/);
}
console.log("OK: proveedor de red, identidad separada, ubicación y ruta de acción.");
