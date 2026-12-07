#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Decisión individual provisional en memoria. No es autorización de transporte:
// no se conoce aún el destinatario/canal definitivo. No se conserva ni se envía.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {createHash}=require("node:crypto");
const {createInterface}=require("node:readline");
const {resolveSession,readLocal,safeText}=require("./revisar_informe_local.cjs");
function snapshot(dir) {
    const data=readLocal(path.join(dir,"informe-local.json"));
    if(!data||data.truncated) return null;
    try {
        const text=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(data.bytes);
        const report=JSON.parse(text);
        if(!report||report.schemaVersion!==1||!report.incident||typeof report.incident!=="object"||Array.isArray(report.incident)) return null;
        return {text,sha256:createHash("sha256").update(data.bytes).digest("hex"),
            hasDetail:report.incident.structuredDetailAvailable===true};
    } catch (_) {return null;}
}
async function decide(root,selector,{show,ask}) {
    const dir=resolveSession(root,selector);
    const denied=(reason)=>({decision:"not_authorized",reason,transportAuthorized:false});
    if(!dir) return denied("session_unavailable");
    const original=snapshot(dir);
    if(!original) return denied("report_unavailable");
    // Mostrar el mismo contenido del que se obtiene la huella, no un resumen.
    // Los controles escapados son solo representación visual de los bytes.
    show("Informe local de SmartBar — contenido completo:\n"+safeText(original.text));
    if(!original.hasDetail) show("Detalle técnico insuficiente: este informe mínimo también puede revisarse.");
    show("SHA-256: "+original.sha256);
    show("Solo se registra una decisión provisional en esta ejecución. No se enviará nada; el canal y destinatario deberán confirmarse posteriormente. Los logs no forman parte de esta decisión.");
    let answer;
    try {answer=await ask("¿Estás de acuerdo con considerar este informe para un futuro envío? Escribí SI para aceptar; cualquier otra respuesta rechaza: ");}
    catch (_) {return denied("cancelled");}
    if(answer!=="SI") return denied("declined");
    // Fijar la sesión original aunque cambie el puntero de la última sesión.
    const currentDir=resolveSession(root,path.basename(dir));
    const current=currentDir===dir?snapshot(currentDir):null;
    if(!current||current.sha256!==original.sha256) return denied("report_changed");
    return {decision:"accepted_for_reviewed_report",session:path.basename(dir),sha256:original.sha256,transportAuthorized:false};
}
function terminalAsk(prompt) {
    return new Promise(resolve=>{
        const rl=createInterface({input:process.stdin,output:process.stdout,terminal:true});
        let finished=false;
        const finish=value=>{if(finished)return;finished=true;rl.close();resolve(value);};
        rl.once("SIGINT",()=>finish(null));
        rl.once("close",()=>finish(null));
        rl.question(prompt,answer=>finish(answer));
    });
}
async function main() {
    const args=process.argv.slice(2);
    if(args.length===1&&args[0]==="--help") {
        console.log("Uso: node prototype/v0.1/scripts/decidir_informe_local.cjs [--ultima|sesion-AAAAMMDD-HHMMSS-XXXXXXXX]");
        return;
    }
    if(args.length>1||!process.stdin.isTTY||!process.stdout.isTTY) {
        console.error("Se requiere una terminal interactiva para revisar y decidir. No se autorizó ni envió nada.");
        process.exitCode=2;return;
    }
    const root=path.join(process.env.XDG_STATE_HOME||path.join(os.homedir(),".local/state"),"plasma-smartbar/ensayos");
    const result=await decide(root,args[0]||"--ultima",{show:text=>console.log(text),ask:terminalAsk});
    if(result.decision==="accepted_for_reviewed_report") console.log("Conformidad provisional con el informe revisado. No se ha enviado nada. No se guardó autorización para envíos futuros.");
    else {
        console.log("Sin autorización. El informe y los registros existentes se conservan. No se ha enviado nada.");
        if(result.reason==="report_changed") console.log("El informe cambió durante la revisión; es necesario revisarlo nuevamente.");
        if(result.reason==="report_unavailable"||result.reason==="session_unavailable") {console.log("Informe o sesión no disponibles; consultá la revisión local.");process.exitCode=2;}
    }
}
if(require.main===module) main().catch(()=>{console.error("No se pudo completar la decisión. No se envió nada.");process.exitCode=2;});
module.exports={decide,snapshot};
