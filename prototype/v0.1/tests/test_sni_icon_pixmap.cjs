// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const cpp=read("native_probes/status_notifier_bridge.cpp");
const h=read("native_probes/sni_icon_pixmap.h");
const dbus=read("native_probes/sni_dbus_icon_pixmap.h");
assert(cpp.includes('QStringLiteral("IconPixmap")'));
assert(dbus.includes('QStringLiteral("a(iiay)")'));
assert(dbus.includes("if (++count > 16) return {}"));
assert(!dbus.includes("GetLayout") && !dbus.includes("beginMap("));
assert(cpp.includes("SmartBarSniIcon::pixmapUrl(value)"));
assert(cpp.includes("m_snapshotMembershipRevision == m_membershipRevision"));
assert(h.includes("width > 128 || height > 128"));
assert(h.includes("bytes.size() != qsizetype(width) * height * 4"));
assert(h.includes("qFromBigEndian<quint32>"));
assert(h.includes("data:image/png;base64,"));
const ui="package/contents/ui/";
const sandbox={};vm.runInNewContext(read(ui+"TrayIconLabel.js").replace(/^\.pragma library\s*/,""),sandbox);
assert.equal(sandbox.fallback({title:"Steam"}),"?");
assert.equal(sandbox.fallback({itemId:"KMix"}),"?");
assert.equal(sandbox.fallback({title:"B1"}),"?");
assert.equal(sandbox.menuAllowed({title:"B1",iconSource:""}),false);
assert.equal(sandbox.menuAllowed({iconSource:"image://smartbar-sni/audio-volume-high"}),true);
assert.equal(sandbox.menuAllowed({iconSource:"data:image/png;base64,AAA"}),true);
assert.equal(sandbox.menuAllowed({recoveryOnly:true,iconSource:"test"}),false);
assert.equal(sandbox.fallback({title:""}),"?");
for(const file of ["SystemTrayRealView.qml","LayerShellTraySecondary.qml"]){
    assert(read(ui+file).includes("TrayIconLabel.fallback(modelData)"));
    assert(!read(ui+file).includes('"•"'));
    assert(read(ui+file).includes("if (!TrayIconLabel.menuAllowed(modelData))"));
}
assert(read(ui+"LayerShellSniMenu.qml").includes("if (!menuArtworkAvailable(id))"));
console.log("OK: alternativa IconPixmap, signo de pregunta y contención de menú sin icono; no prueba renderizada.");
