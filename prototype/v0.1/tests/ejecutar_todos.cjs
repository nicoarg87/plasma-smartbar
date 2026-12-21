#!/usr/bin/env node
// SPDX-License-Identifier: MIT
"use strict";
// Ejecuta solamente los tests Node aislados del prototipo.
// No inicia KDE ni modifica el panel o los datos del usuario.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const DEFAULT_TIMEOUT_MS = 60000;
function listTests(testDir) {
    return fs.readdirSync(testDir)
        .filter(name => /^test_[a-z0-9_]+\.cjs$/.test(name))
        .sort();
}
function runSuite(testDir, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const tests = listTests(testDir);
    const results = [];
    for (const file of tests) {
        console.log("\n=== " + file + " ===");
        const result = spawnSync(process.execPath, [path.join(testDir, file)], {
            cwd: path.resolve(testDir, ".."),
            stdio: "inherit",
            shell: false,
            timeout: timeoutMs,
            killSignal: "SIGKILL"
        });
        const ok = !result.error && result.status === 0;
        const timedOut = result.error?.code === "ETIMEDOUT";
        results.push({file, ok, timedOut, status: result.status, signal: result.signal});
        if (!ok) console.error("FALLÓ: " + file +
            (timedOut ? " (límite de " + timeoutMs + " ms)" :
                result.error ? " (" + result.error.message + ")" :
                result.signal ? " (señal " + result.signal + ")" : ""));
    }
    return results;
}
if (require.main === module) {
    if (process.argv.includes("--list")) {
        console.log(listTests(__dirname).join("\n"));
    } else {
        const results = runSuite(__dirname);
        if (!results.length) {
            console.error("No se encontraron pruebas JavaScript.");
            process.exitCode = 1;
        } else {
            const passed = results.filter(r => r.ok).length;
            console.log("\nResultado: " + passed + "/" +
                        results.length + " pruebas sin fallos.");
            process.exitCode = passed !== results.length ? 1 : 0;
        }
    }
}
module.exports = {listTests, runSuite, DEFAULT_TIMEOUT_MS};
