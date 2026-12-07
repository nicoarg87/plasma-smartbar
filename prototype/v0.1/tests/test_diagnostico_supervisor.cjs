#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Ejecuta el bloque real de espera con hijos desechables, sin iniciar Qt/KDE.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const source = fs.readFileSync(path.join(__dirname,"../probar_islas_juntas.sh"),"utf8");
const start = source.indexOf('FINISHED_PID=""');
const end = source.indexOf('if (( WAIT_STATUS == 0 )); then',start);
assert.ok(start >= 0 && end > start);
const block = source.slice(start,end);
const syntax = spawnSync("bash",["-n"],{input:source,encoding:"utf8",timeout:5000});
assert.equal(syntax.status,0,syntax.stderr);
function run(setup, expected, status) {
    const script = 'set -euo pipefail\n' + setup + '\n' + block +
        '\n[[ "$FINISHED_ISLAND" == "' + expected + '" ]]\n' +
        '[[ "$WAIT_STATUS" == "' + status + '" ]]\n' +
        'if [[ "$FINISHED_ISLAND" == soledad ]]; then [[ -z "$SO_PID" && -n "$MAL_PID" ]]; fi\n' +
        'if [[ "$FINISHED_ISLAND" == malvina ]]; then [[ -z "$MAL_PID" && -n "$SO_PID" ]]; fi\n' +
        'wait || true\n';
    const result = spawnSync("bash",["-c",script],{encoding:"utf8",timeout:5000});
    assert.equal(result.status,0,JSON.stringify(result));
}
run('(sleep .05; exit 42) & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",42);
run('(sleep .3) & SO_PID=$!; (sleep .05; exit 0) & MAL_PID=$!',"malvina",0);
run('(sleep .05; exit 0) & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",0);
run('(sleep .3) & SO_PID=$!; (sleep .05; exit 23) & MAL_PID=$!',"malvina",23);
// 143 por exit explícito y por señal son indistinguibles en wait: no inferir señal.
run('(sleep .05; exit 143) & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",143);
run('(sleep .05; kill -TERM "$BASHPID") & SO_PID=$!; (sleep .3) & MAL_PID=$!',"soledad",143);
console.log("Supervisor: seis casos con Bash real y sintaxis completa aprobados.");
