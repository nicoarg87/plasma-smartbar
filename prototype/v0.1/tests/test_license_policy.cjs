#!/usr/bin/env node
"use strict";
// Regresión de política documental/licencias. Solo lectura: sin KDE, Qt ni red.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"../../..");
const load = file => fs.readFileSync(path.join(root,file),"utf8");

const license = load("LICENSE");
assert(license.startsWith("MIT License"),"El archivo LICENSE oficial debe ser MIT");
const metadata = JSON.parse(load("prototype/v0.1/package/metadata.json"));
assert.equal(metadata.KPlugin.License,"MIT",
             "Los metadatos de Plasma no pueden declarar una licencia distinta");

const manifest = JSON.parse(load(
    "prototype/v0.1/package/contents/ui/assets/wallpapers/manifest.json"));
assert.equal(manifest.assets.length,3);
assert.deepEqual(manifest.assets.map(asset=>asset.theme),["day","sunset","night"]);
for (const asset of manifest.assets) {
    assert.equal(asset.license,"CC0-1.0",
                 "Todo wallpaper original debe declarar la licencia CC0 1.0");
    assert.match(asset.sha256,/^[a-f0-9]{64}$/i,"Preservar hashes exactos");
    assert(asset.width>0 && asset.height>0 && asset.bytes>0);
}
const policy = load("docs/LICENCIAS_RECURSOS_GRAFICOS.md");
assert(policy.includes("Creative Commons CC0 1.0 Universal"));
assert(policy.includes("los tres wallpapers PNG"));
assert(policy.includes("MIT"));
assert(policy.includes("Golden Dog") && policy.includes("excluido"),
       "No dar por autorizadas marcas o recursos de terceros por accidente");

for (const file of [
    ".github/pull_request_template.md",
    "README.md",
    "ROADMAP.md",
    "docs/CONSTITUCION_TECNICA.md",
    "docs/MANUAL_MAESTRO.md",
    "docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md"
]) {
    const text = load(file);
    // Excepción estricta: la plantilla niega expresamente la vigencia de GPL.
    // Cualquier otra mención sigue siendo revisada por la comprobación original.
    const operativeText = file === "docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md"
        ? text.replace(/^- GPL-3\.0 ya no es la licencia general del proyecto\.$/m, "")
        : text;
    assert(!/\bGPL(?:-[0-9.]+)?\b/i.test(operativeText),
        "Referencia obsoleta de licencia en documentación operativa: "+file);
}

const constitution = load("docs/CONSTITUCION_TECNICA.md");
const template = load("docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md");
const continuity = load("docs/CONTINUIDAD_CHATGPT.md");
for (const [name, text] of [
    ["Constitución", constitution], ["Plantilla", template],
    ["Continuidad", continuity], ["Licencias", policy]
]) {
    assert.match(text, /MIT/,
        "La licencia MIT debe estar explícita en " + name);
    assert.match(text, /terceros/i,
        "Los derechos de terceros deben preservarse en " + name);
}
assert.match(constitution, /no sean imágenes/i,
    "La Constitución debe exceptuar explícitamente las imágenes originales");
assert.match(constitution, /Fish/,
    "La Constitución debe exigir comandos interactivos Fish");
assert.match(template, /Fish/,
    "Las instrucciones de ChatGPT deben declarar Fish");
assert.match(continuity, /Fish/,
    "La continuidad debe registrar Fish");
assert.match(template, /`and`/,
    "La plantilla debe mostrar el encadenamiento Fish con and");

const prTemplate = load(".github/pull_request_template.md");
assert(prTemplate.includes("convivencia condicional SO/bandeja"),
    "La plantilla debe exigir la coexistencia condicional de SO y bandeja");
assert(!prTemplate.includes("exclusividad SO/bandeja"),
    "No volver a imponer la exclusión absoluta descartada");
assert(prTemplate.includes("terceros") && prTemplate.includes("licencia"),
    "La plantilla debe revisar las licencias de terceros");
assert.match(prTemplate, /Fish/,
    "La plantilla debe exigir comandos de terminal Fish");
console.log("OK: MIT salvo imágenes, terceros, Fish y convivencia SO/bandeja documentados.");
