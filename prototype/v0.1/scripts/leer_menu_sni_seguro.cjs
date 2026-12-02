#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Adaptador de proceso para el futuro consumidor Qt: una petición, un JSON.
// Solo lectura. Las etiquetas del menú permanecen en el canal local stdout.
const {createReader} = require("./sni_dbusmenu_reader.js");
async function main() {
    if (process.argv.length !== 3) {
        process.exitCode = 2;
        return;
    }
    const result = await createReader()(process.argv[2]);
    if (!result) {
        process.exitCode = 4;
        return;
    }
    // No publicar la instantánea de autorización: el consumidor recibe datos
    // de presentación; cualquier acción futura deberá revalidarse por separado.
    const output = JSON.stringify({identity:result.identity, layout:result.layout});
    if (Buffer.byteLength(output, "utf8") > 131072) {
        process.exitCode = 4;
        return;
    }
    process.stdout.write(output + "\n");
}
main().catch(() => { process.exitCode = 4; });
