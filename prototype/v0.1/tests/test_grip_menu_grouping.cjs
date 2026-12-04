#!/usr/bin/env node
// SPDX-License-Identifier: MIT
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const menu = fs.readFileSync(path.join(__dirname,"../package/contents/ui/SoledadGripMenu.qml"),"utf8");
const sections = menu.split(/QQC2\.MenuSeparator\s*\{\s*\}/);
assert.equal(sections.length,5);
assert.match(sections[0],/Configuración de Soledad…/);
assert.match(sections[0],/Pasar al tema siguiente/);
assert.match(sections[1],/Autocontraer cajón SO al elegir ventana/);
assert.match(sections[1],/Autocontraer bandeja al usar un icono/);
assert.match(sections[1],/Volver a la derecha al desmaximizar/);
assert.match(sections[1],/checked: host.autoReturnRight/);
assert.match(sections[1],/host.setAutoReturnRight\(\s*!host.autoReturnRight\)/);
assert.match(sections[2],/Indicadores visibles con bandeja contraída/);
assert.match(sections[2],/icon.source: String\(modelData.iconSource/);
assert.match(sections[2],/ctl.setPinned\(modelData, !ctl.pinned\(modelData\)\)/);
assert.match(sections[3],/Olvidar posición de /);
assert.match(sections[3],/host.saveRealPositionProfile\(\)/);
assert.match(sections[3],/host.deleteRealPositionProfile\(\)/);
assert.match(sections[3],/host.saveGeneralSoledadPosition\(\)/);
assert.match(sections[3],/positionEditor.openFor\(/);
assert.match(sections[3],/host.returnToConfiguredPosition\(\)/);
assert.match(sections[4],/Simular escritorio vacío/);
assert.match(sections[4],/Simular ventana maximizada/);
assert.match(sections[4],/Simular pantalla completa/);
assert.equal((menu.match(/QQC2.MenuItem\s*\{/g)||[]).length,15);
console.log("OK: grupos de Soledad, acciones, casillas y menú de indicadores.");
