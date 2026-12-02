#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Proceso de acción de una sola ejecución. Instantánea por stdin, no argv.
const {createDispatcher}=require("./sni_dbusmenu_dispatch.js");
async function main() {
    if (process.argv.length !== 4 || !/^[1-9][0-9]{0,9}$/.test(process.argv[3])) {
        process.exitCode=2;
        return;
    }
    let bytes=0;
    const chunks=[];
    for await (const chunk of process.stdin) {
        bytes+=chunk.length;
        if (bytes>100000) { process.exitCode=2; return; }
        chunks.push(chunk);
    }
    let displayed;
    try { displayed=JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch (_) { process.exitCode=2; return; }
    // Cualquier fallo es no confirmado; no reintentar automáticamente.
    process.exitCode=await createDispatcher()(process.argv[2],displayed,Number(process.argv[3])) ? 0 : 4;
}
main().catch(()=>{process.exitCode=4;});
