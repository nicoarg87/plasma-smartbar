// SPDX-License-Identifier: MIT
"use strict";
// Comprueba los nombres semánticos de los tres controles de la barra y la
// expresión real de QML; no simula que se ejecutó un lector de pantalla.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.resolve(__dirname, "../package/contents/ui");
function value(file, field, host) {
    const source = fs.readFileSync(path.join(dir,file),"utf8");
    const matches = [...source.matchAll(new RegExp("^\\s*Accessible\\."+field+": (.+)$","gm"))];
    assert.equal(matches.length,1,file+": falta etiqueta semántica o está duplicada");
    return vm.runInNewContext(matches[0][1],{host});
}
const so = "SoledadMainButton.qml", tray = "SoledadTrayToggle.qml", grip = "SoledadGripControl.qml";
assert.equal(value(so,"name",{}),"SO — Lanzador y ventanas abiertas");
assert.match(value(so,"description",{soLeftClickOpensLauncher:true}),/^Activar: lanzador de aplicaciones/);
assert.match(value(so,"description",{soLeftClickOpensLauncher:false}),/^Activar: ventanas abiertas/);
assert.equal(value(tray,"name",{trayExpanded:false}),"Expandir bandeja del sistema");
assert.equal(value(tray,"name",{trayExpanded:true,traySecondaryOpen:true}),"Contraer bandeja del sistema");
assert.equal(value(tray,"description",{traySecondaryEnabled:false}),"Fila de indicadores del sistema.");
assert.match(value(tray,"description",{traySecondaryEnabled:true}),/panel secundario/);
assert.equal(value(grip,"name",{}),"Agarre de Soledad");
assert.match(value(grip,"description",{}),/Menú o Mayús\+F10/);
console.log("OK: nombres y descripciones accesibles de SO, bandeja y agarre; 9 contratos");
