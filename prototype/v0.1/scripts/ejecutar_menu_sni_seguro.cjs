#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Proceso de acción de una sola ejecución. Recibe instantánea validada por Qt.
const {createDispatcher}=require("./sni_dbusmenu_dispatch.js");
async function main() {
    if (process.argv.length !== 5 || !/^[1-9][0-9]{0,9}$/.test(process.argv[3]) ||
        Buffer.byteLength(process.argv[4],"utf8") > 100000) {
        process.exitCode=2;
        return;
    }
    let displayed;
    try { displayed=JSON.parse(process.argv[4]); }
    catch (_) { process.exitCode=2; return; }
    // Cualquier fallo es no confirmado; no reintentar automáticamente.
    process.exitCode=await createDispatcher()(process.argv[2],displayed,Number(process.argv[3])) ? 0 : 4;
}
main().catch(()=>{process.exitCode=4;});
