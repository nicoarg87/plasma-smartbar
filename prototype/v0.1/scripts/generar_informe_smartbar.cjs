#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Recibe exclusivamente evidencia estructurada por stdin y emite JSON local.
// No abre archivos del usuario ni URLs; no guarda ni envía informes.
const {buildReport}=require("./diagnostico_informe.cjs");
const MAX_BYTES=65536;
async function main() {
    if(process.argv.length!==2) {
        console.error("Uso: proporcionar un objeto JSON por stdin; salida local JSON.");
        process.exitCode=2;
        return;
    }
    let size=0;
    const chunks=[];
    for await (const chunk of process.stdin) {
        size+=chunk.length;
        if(size>MAX_BYTES) {
            console.error("Evidencia demasiado grande; no se generó informe.");
            process.exitCode=2;
            return;
        }
        chunks.push(chunk);
    }
    let input;
    try {input=JSON.parse(Buffer.concat(chunks).toString("utf8"));}
    catch (_) {
        console.error("Evidencia JSON inválida; no se generó informe.");
        process.exitCode=2;
        return;
    }
    if(!input || typeof input!=="object" || Array.isArray(input)) {
        console.error("La evidencia debe ser un objeto JSON.");
        process.exitCode=2;
        return;
    }
    console.log(JSON.stringify(buildReport(input),null,2));
}
main().catch(()=>{
    console.error("No se pudo generar el informe local.");
    process.exitCode=1;
});
