#!/usr/bin/env node
// SPDX-License-Identifier: MIT
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const policy = {};
vm.runInNewContext(read("package/contents/ui/SystemTrayPlacement.js").replace(/^\.pragma library\s*/,""),policy);
const entry = {provider:"native-clipboard",itemId:"clipboard",objectPath:"/klipper",service:"org.kde.klipper"};
assert.equal(policy.partition([entry],{}).secondary[0],entry);
assert.equal(policy.move([entry],{},entry,"primary").ok,true);
const cpp = read("native_probes/native_clipboard_indicator.cpp");
assert.match(cpp,/showKlipperPopupMenu/);
assert.match(cpp,/GetNameOwner/);
assert.doesNotMatch(cpp,/getClipboardContents|getClipboardHistory|clearClipboard|setClipboard/);
assert.match(cpp,/createMethodCall\(m_owner, path/);
assert.match(cpp,/setAutoStartService\(false\)/);
for (const f of ["SystemTrayRealView.qml","LayerShellTraySecondary.qml"]) {
    assert.match(read("package/contents/ui/"+f),/nativeClipboardRequested\(\)/);
}
console.log("OK: Klipper, ubicación, destino único y privacidad.");
