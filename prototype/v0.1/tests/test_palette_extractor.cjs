// Prueba de la extracción cromática y del contrato de aplicación.
// Ejecutar: node prototype/v0.1/tests/test_palette_extractor.cjs
// No sustituye la validación gráfica Qt/CachyOS.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "package/contents/ui/PaletteExtractor.js"), "utf8");
const extract = vm.runInNewContext(source + "\nextractDominantColors;", {});

function pixels(groups) {
    const data = [];
    for (const [hex, quantity] of groups) {
        const rgb = [1,3,5].map(i => parseInt(hex.slice(i, i + 2), 16));
        for (let k = 0; k < quantity; k++) data.push(...rgb, 255);
    }
    return data;
}
const swatches = extract(pixels([
    ["#408bcc", 180], ["#3bd7e9", 100], ["#34a464", 70]
]), 3);
assert.equal(swatches.length, 3);
assert.deepEqual(Array.from(swatches, x => x.hex),
                 ["#408bcc", "#3bd7e9", "#34a464"]);
assert(swatches[0].pixels > swatches[1].pixels);
assert(swatches[1].pixels > swatches[2].pixels);
const single = extract(pixels([["#3060bc", 120]]), 3);
assert.equal(single.length, 1, "No inventar tonos si la imagen solo tiene uno");
const noColor = extract([0,0,0,255, 255,255,255,255], 3);
assert.equal(noColor.length, 0, "Evitar crear un color inexistente");
const qml = fs.readFileSync(path.join(root, "package/contents/ui/SoledadSettings.qml"), "utf8");
const appearance = fs.readFileSync(path.join(root, "package/contents/ui/SoledadAppearancePage.qml"), "utf8");
const sampler = fs.readFileSync(path.join(root, "package/contents/ui/SoledadPaletteSampler.qml"), "utf8");
assert(sampler.includes("PaletteExtractor.extractDominantColors(raw, 3)"));
assert(sampler.includes("if (!pending || !isImageLoaded(requestedUrl)) return"));
assert(sampler.includes("requestTargetIsland = appearanceTargetIndex"));
assert(sampler.includes("if (requestTargetIsland === 1)"));
for (const island of ["soledad", "malvina"]) {
    assert(sampler.includes("settings."+island+"Color = first"));
    assert(sampler.includes("settings."+island+"GradientEnd = second"));
    assert(sampler.includes("settings."+island+"GradientThird = third"));
    assert(sampler.includes("settings."+island+"GradientColorCount = 2"));
    assert(sampler.includes("settings."+island+"GradientEnabled = true"));
}
assert(/SoledadPaletteSampler\s*\{\s*id: paletteSampler\s*settingsTarget: settings\s*appearanceTargetIndex: appearancePage.currentTargetIndex/.test(qml));
assert(/SoledadAppearancePage\s*\{\s*id: appearancePage\s*settingsTarget: settings\s*paletteSamplerTarget: paletteSampler/.test(qml));
assert(appearance.includes("required property var paletteSamplerTarget"));
assert.equal((appearance.match(/paletteSamplerTarget\.suggestFromImage\("island"\)/g)||[]).length,2);
assert(!appearance.includes('paletteSampler.suggestFromImage("island")'));
assert(qml.includes("function chooseSampledColor(index, slot)"));
assert(qml.includes("function setIslandHex(slot, raw)"));
assert(appearance.includes("activeHexField.copy()"));
assert(appearance.includes("sampleHexField.copy()"));
assert(appearance.includes('model: ["2 colores (predeterminado)", "3 colores"]'));
assert(appearance.includes('settings.chooseSampledColor(i - 1, slotName)'));
assert(appearance.includes('index === 0 ? "base" : index === 1 ? "end" : "third"'));
assert(appearance.includes('text: "Dirección del degradado"'));
assert(appearance.includes('text: "Activar degradado de la isla seleccionada"'));
for (const old of ["putSuggestedPaletteOnSoledad", "suggestedIslandBase",
                  "suggestIslandFromCurrentOutline"]) {
    assert(![qml, appearance, sampler].some(code => code.includes(old)), "Se encontró código anterior: " + old);
}
console.log("OK: colores dominantes, selección independiente, HEX y degradado.");

assert.match(sampler,/function releaseSampleImage\(\) \{[\s\S]*?pending = false[\s\S]*?requestedUrl = ""[\s\S]*?unloadImage\(previous\)/);
assert.match(sampler,/function suggestFromImage\(mode\) \{\s*releaseSampleImage\(\)/);
assert.match(sampler,/finally \{\s*releaseSampleImage\(\)/);
assert.match(sampler,/sampler\.releaseSampleImage\(\)/);
