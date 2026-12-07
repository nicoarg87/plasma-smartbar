// SPDX-License-Identifier: MIT
"use strict";
// Importador real y funciones JS reales; escritura de Aplicar simulada.
// No utiliza perfiles del mantenedor ni ejecuta KDE.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const js = read("package/contents/ui/RuntimeAppearance.js").replace(/^\.pragma library\s*/m, "");
const api = new Function(js + "\nreturn {captureChanges,applyToBar,parse,themeToPatch};")();
const launcher = read("probar_islas_juntas.sh");
assert.match(launcher,/APPEARANCE_FILE="\$LOG_ROOT\/appearance-runtime\.json"\s*if \[\[ ! -e "\$APPEARANCE_FILE" \]\]; then/);
const qml = read("package/contents/ui/SmartBarContent.qml");
assert.match(qml,/property string soledadShape: "leftRoundRightSquare"/);
assert.match(qml,/topRightRadius: root\.soledadShape === "leftRoundRightSquare" \? 0 : radius/);
assert.match(qml,/bottomRightRadius: root\.soledadShape === "leftRoundRightSquare" \? 0 : radius/);
const editorPage = read("package/contents/ui/SoledadGeometryPage.qml");
assert.match(editorPage,/settings\.soledadShape = \["leftRoundRightSquare","rounded",\s*"square","leftSquareRightRound","leftTip"\]\[i\]/);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-shape-"));
try {
    const profile = path.join(tmp,"appearance-runtime.json");
    const input = path.join(tmp,"source.log");
    const legacy = {demoSoledadShape:"rounded",demoSoledadRadius:22,demoMalvinaShape:"rounded",
        demoSoledadOpacity:0.6,demoMalvinaOpacity:0.6,demoAutoCollapseSO:false,
        demoAutoCollapseTray:false,demoSoledadColor:"#123456",demoMalvinaColor:"#654321",
        demoSoLogoMode:"default",demoSoTextLabel:"SO"};
    fs.writeFileSync(input,"SMARTBAR_PLAYA_FACTORY_CANDIDATE="+JSON.stringify({appearance:JSON.stringify(legacy)})+"\n",{mode:0o600});
    function importProfile() {
        const result = spawnSync(process.execPath,[path.join(root,"scripts/importar_apariencia_conjunta.cjs"),input,profile],{encoding:"utf8",timeout:5000});
        assert.equal(result.status,0,result.stderr);
    }
    importProfile();
    const initial = api.parse(fs.readFileSync(profile,"utf8"));
    assert.deepEqual(initial,legacy);
    const bar = {soledadShape:"leftRoundRightSquare",soledadRadius:22};
    api.applyToBar(bar,initial);
    assert.equal(bar.soledadShape,"rounded","El perfil previo prevalece sobre el valor inicial");
    for (const shape of ["leftRoundRightSquare","square","leftSquareRightRound","leftTip","rounded","leftRoundRightSquare"]) {
        const editor = {baselineLoaded:true,lastAppliedSettings:{soledadShape:bar.soledadShape,soledadRadius:bar.soledadRadius},
            soledadShape:shape,soledadRadius:22,preferenceCopy:(k,v)=>v};
        const patch = api.captureChanges(editor);
        assert.deepEqual(patch,{demoSoledadShape:shape});
        // Simular exclusivamente la mezcla de QSaveFile; no afirmar prueba C++.
        const merged = {...api.parse(fs.readFileSync(profile,"utf8")),...patch};
        fs.writeFileSync(profile,JSON.stringify(merged));
        const bytes = fs.readFileSync(profile);
        importProfile();
        assert.deepEqual(fs.readFileSync(profile),bytes,"No reimportar ni sobrescribir perfil al reiniciar");
        const restarted = {soledadShape:"rounded",soledadRadius:0};
        api.applyToBar(restarted,api.parse(fs.readFileSync(profile,"utf8")));
        assert.equal(restarted.soledadShape,shape);
        assert.equal(restarted.soledadRadius,22);
        assert.deepEqual(merged,{...legacy,demoSoledadShape:shape});
        Object.assign(bar,restarted);
    }
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
console.log("Forma Soledad: cinco variantes, cambios aislados y conservación por importador real; guardado C++ simulado.");
