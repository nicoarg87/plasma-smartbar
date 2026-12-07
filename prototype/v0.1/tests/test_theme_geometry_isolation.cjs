// SPDX-License-Identifier: MIT
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ui = path.join(__dirname,"../package/contents/ui");
const read = name => fs.readFileSync(path.join(ui,name),"utf8");
const api = {};
vm.runInNewContext(read("RuntimeAppearance.js").replace(/^\.pragma library\s*/m,""),api);
const raw = {demoSoledadShape:"rounded",demoMalvinaShape:"square",demoSoledadRadius:9,demoSoledadColor:"#123456",demoSoLogoPath:"file:///test.gif",demoSoLogoShape:"circle",demoSoledadOpacity:0.2};
for (const key of api.themeGeometryKeys) raw[api.savedKey(key)] = "theme-value";
const original=JSON.stringify(raw);
for (const pack of ["playa-24hs","pack-1"]) {
    const patch=api.withoutThemeGeometry(api.withThemeOpacity(raw,pack));
    for (const key of api.themeGeometryKeys) assert(!Object.hasOwn(patch,api.savedKey(key)),key);
    assert.equal(patch.demoSoledadColor,"#123456");
    assert.equal(patch.demoSoLogoPath,"file:///test.gif");
    assert.equal(patch.demoSoLogoShape,"circle");
    assert.equal(patch.demoSoledadOpacity,pack==="playa-24hs"?0.6:0.2);
    const bar={soledadShape:"leftRoundRightSquare",malvinaShape:"rounded",soledadRadius:22,soledadColor:"#000000"};
    api.applyToBar(bar,patch);
    assert.equal(bar.soledadShape,"leftRoundRightSquare");
    assert.equal(bar.malvinaShape,"rounded");
    assert.equal(bar.soledadRadius,22);
    assert.equal(bar.soledadColor,"#123456");
}
assert.equal(JSON.stringify(raw),original);
const editor={baselineLoaded:true,lastAppliedSettings:{soledadShape:"rounded"},soledadShape:"leftRoundRightSquare",preferenceCopy:(k,v)=>v};
assert.equal(api.captureChanges(editor).demoSoledadShape,"leftRoundRightSquare");
const qml=read("SoledadSettings.qml"), bar=read("SmartBarContent.qml");
assert.match(qml,/const key = fields\[i\]\s*if \(RuntimeAppearance\.isThemeGeometryField\(key\)\) continue\s*if \(info\[key\]/);
assert.match(bar,/patch = RuntimeAppearance\.withoutThemeGeometry\(patch\)[\s\S]*?requestRuntimeAppearancePatch\(JSON\.stringify\(patch\)\)/);
assert.match(qml,/soledadShape: soledadShape, malvinaShape: malvinaShape/);
console.log("Temas y packs: geometría personal protegida, paletas, GIF y opacidades conservados; instantáneas históricas intactas.");
