#!/usr/bin/env node
// SPDX-License-Identifier: MIT
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui = "package/contents/ui/";
const cpp = read("native_probes/native_applet_access.cpp");
const policy = {};
vm.runInNewContext(read(ui+"SystemTrayPlacement.js").replace(/^\.pragma library\s*/,""),policy);
const ids = Array.from(cpp.matchAll(/\{"(org\.[^"]+)", "/g), m => m[1]);
assert.equal(ids.length,17);
assert.equal(new Set(ids).size,17);
const items = ids.map(itemId => ({provider:"native-applet", itemId, objectPath:"/", service:"smartbar.local.applet"}));
assert.equal(new Set(items.map(policy.identity)).size,17);
assert.equal(policy.partition(items,{}).secondary.length,17);
const moved=policy.move(items,{},items[0],"primary");
assert.ok(moved.ok);
assert.equal(policy.partition(items,JSON.parse(JSON.stringify(moved.preferences))).primary[0],items[0]);
const ordered=policy.move(items,moved.preferences,items[16],"secondary",policy.identity(items[1]));
assert.ok(ordered.ok);
assert.equal(policy.partition(items,ordered.preferences).secondary[0],items[16]);
assert.match(cpp,/QIODevice::ReadOnly/);
assert.doesNotMatch(cpp,/QIODevice::WriteOnly|loader\.load\(|loader\.instance\(/);
assert.match(cpp,/QStringLiteral\("kcm_notifications"\)/);
assert.match(cpp,/QStringLiteral\("merkuro-contact"\)/);
assert.match(cpp,/QProcess::startDetached\(command.first\(\), command.mid\(1\)\)/);
assert.match(read("native_probes/CMakeLists.txt"),/native_applet_access.cpp/);
assert.match(read("native_probes/soledad_input_mask_main.cpp"),/smartbarNativeApplets/);
for (const file of ["SystemTrayRealView.qml","LayerShellTraySecondary.qml"]) {
    assert.match(read(ui+file),/nativeAppletRequested\(String\(/);
}
assert.match(read("preview_soledad_input_mask.qml"),/Array.from\(smartbarNativeApplets.entries\)/);
console.log("OK: catálogo, identidad, orden, traslado y acceso aislado.");
