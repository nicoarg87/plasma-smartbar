#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Revisión local de solo lectura. No abre aplicaciones, ni realiza envíos.
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const SESSION=/^sesion-[0-9]{8}-[0-9]{6}-[A-Za-z0-9]{8}$/;
const LOGS=["soledad.log","malvina.log","compilacion.log","kwin-highlight.log","catalogo.log"];
const LIMIT=65536;
function safeText(text) {
    // No permitir secuencias de control de terminal ni controles bidi invisibles.
    return text.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"));
}
function readLocal(file,tail=false) {
    let fd;
    try {
        fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NONBLOCK|fs.constants.O_NOFOLLOW);
        const st=fs.fstatSync(fd);
        if(!st.isFile()||st.uid!==process.getuid()||(st.mode&0o077)!==0) return null;
        if(st.size>LIMIT&&!tail) return null;
        const start=tail?Math.max(0,st.size-LIMIT):0;
        const buf=Buffer.alloc(Math.min(st.size,LIMIT));
        let total=0;
        while(total<buf.length) {
            const n=fs.readSync(fd,buf,total,buf.length-total,start+total);
            if(!n) break;
            total+=n;
        }
        if(total!==buf.length) return null;
        return {text:buf.toString("utf8"),bytes:buf,truncated:start>0};
    } catch (_) {return null;}
    finally {if(fd!==undefined) try{fs.closeSync(fd);}catch(_){}}
}
function resolveSession(root,selector) {
    try {
        const canonical=fs.realpathSync(root);
        let name=selector;
        if(selector==="--ultima") {
            const pointer=readLocal(path.join(canonical,"ultima_sesion.txt"));
            if(!pointer) return null;
            const raw=pointer.text.trim();
            if(!path.isAbsolute(raw)) return null;
            // El puntero solo puede elegir una sesión hija de la raíz de ensayos.
            if(fs.realpathSync(path.dirname(raw))!==canonical) return null;
            name=path.basename(raw);
        }
        if(!SESSION.test(name)) return null;
        const dir=path.join(canonical,name), st=fs.lstatSync(dir);
        if(!st.isDirectory()||st.uid!==process.getuid()||(st.mode&0o077)!==0) return null;
        return dir;
    } catch (_) {return null;}
}
function review(root,selector,showLogs=false) {
    const dir=resolveSession(root,selector);
    if(!dir) return {status:2,text:"No se encontró una sesión privada válida."};
    const out=["SmartBar — revisión local de diagnóstico","No se ha enviado información desde esta herramienta."];
    const data=readLocal(path.join(dir,"informe-local.json"));
    let reportValid=false;
    if(data) {
        try {
            const report=JSON.parse(data.text);
            reportValid=report!==null&&report.schemaVersion===1&&typeof report.incident==="object"&&report.incident!==null;
            if(reportValid) {
                out.push("\n=== Informe local (JSON completo) ===",safeText(data.text));
                if(report.incident.structuredDetailAvailable!==true) out.push("Detalle estructurado insuficiente; consultar registros locales disponibles.");
            }
        } catch (_) {}
    }
    if(!reportValid) out.push("\nInforme local ausente, ilegible o inválido. Los registros técnicos pueden seguir disponibles.");
    out.push("\n=== Registros técnicos privados (no forman parte del informe) ===");
    let count=0;
    for(const name of LOGS) {
        if(!showLogs) {
            // Solo inventario de archivos; no leer sus contenidos sin --logs.
            try {
                const st=fs.lstatSync(path.join(dir,name));
                if(st.isFile()&&st.uid===process.getuid()&&(st.mode&0o077)===0) {out.push(name);count++;}
            } catch (_) {}
            continue;
        }
        const log=readLocal(path.join(dir,name),true);
        if(!log) continue;
        count++;
        out.push("\n--- "+name+(log.truncated?" (últimos 64 KiB)":"")+" ---",safeText(log.text)||"(vacío)");
    }
    if(!count) out.push("No hay registros técnicos disponibles.");
    else if(!showLogs) out.push("Agregá --logs para consultar el tramo final de los registros. Pueden contener datos privados: no compartirlos automáticamente.");
    else out.push("Los archivos originales se conservan completos en la carpeta privada de la sesión.");
    return {status:0,text:out.join("\n")};
}
// Require the inherited session lock. An independent invocation cannot
// recover a live session: flock on another open description will fail.
function recoveryLock(root) {
    try {
        const held=fs.fstatSync(9), expected=fs.lstatSync(path.join(root,".islas-juntas.lock"));
        if(!held.isFile()||!expected.isFile()||held.uid!==process.getuid()||
           held.dev!==expected.dev||held.ino!==expected.ino) return false;
        const result=require("node:child_process").spawnSync("flock",["-n","3"],{
            stdio:["ignore","ignore","ignore",9],timeout:1000
        });
        return !result.error&&result.status===0;
    } catch (_) {return false;}
}
function recoverUnfinished(root) {
    if(!recoveryLock(root)) return false;
    const dir=resolveSession(root,"--ultima");
    if(!dir) return false;
    const started=readLocal(path.join(dir,"inicio-supervisor.txt"));
    if(!started || started.text!=="started-v1\n") return false;
    const finished=path.join(dir,"fin-supervisor.txt");
    // A previous finish marker, even unreadable, makes the evidence
    // inconclusive. Never overwrite an existing incident or infer a signal.
    const exists=file=>{try{fs.lstatSync(file);return true;}catch(e){if(e.code==="ENOENT")return false;throw e;}};
    const reportPath=path.join(dir,"informe-local.json");
    if(exists(finished)||exists(reportPath)) return false;
    const report=require("./diagnostico_informe.cjs").buildReport({
        event:{scope:"unknown",module:"process",code:"unknown"}
    });
    report.supervisorObservation={reason:"completion_not_recorded",waitStatus:null};
    try {
        fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});
    } catch(e) { if(e.code==="EEXIST")return false;throw e; }
    return true;
}
// Consultar únicamente la sesión previa validada, antes de reemplazar el puntero.
function previousFailureNotice(root) {
    const dir=resolveSession(root,"--ultima");
    if(!dir) return "";
    const data=readLocal(path.join(dir,"informe-local.json"));
    let reportValid=false;
    if(data) {
        try {
            const report=JSON.parse(data.text);
            reportValid=report!==null&&report.schemaVersion===1&&report.incident!==null&&
                typeof report.incident==="object"&&!Array.isArray(report.incident);
        } catch (_) {}
    }
    const marker=readLocal(path.join(dir,"fallo-local.txt"));
    if(!reportValid&&(!marker||marker.text!=="failure\n")) return "";
    const name=path.basename(dir);
    const out=["SmartBar: diagnóstico de la sesión anterior disponible (sin envío).",
        "Desde la raíz del repositorio: node prototype/v0.1/scripts/revisar_informe_local.cjs "+name,
        "Visor local opcional: node prototype/v0.1/scripts/ver_diagnostico_local.cjs "+name,
        "Agregá --logs para consultar registros privados."];
    if(reportValid) out.push("Decisión provisional (sin envío): node prototype/v0.1/scripts/decidir_informe_local.cjs "+name);
    else out.push("Informe estructurado no disponible; los registros originales pueden seguir disponibles.");
    return out.join("\n");
}
if(require.main===module) {
    const args=process.argv.slice(2);
    if(args.length===1&&args[0]==="--recuperar-cierre-previo") {
        const root=path.join(process.env.XDG_STATE_HOME||path.join(os.homedir(),".local/state"),"plasma-smartbar/ensayos");
        recoverUnfinished(root);
    } else if(args.length===1&&args[0]==="--aviso-fallo-previo") {
        const root=path.join(process.env.XDG_STATE_HOME||path.join(os.homedir(),".local/state"),"plasma-smartbar/ensayos");
        const notice=previousFailureNotice(root);
        if(notice) console.log(notice);
    } else if(args.length===1&&args[0]==="--help") {
        console.log("Uso: node prototype/v0.1/scripts/revisar_informe_local.cjs [--ultima|sesion-AAAAMMDD-HHMMSS-XXXXXXXX] [--logs]");
    } else if(args.length>2||(args.length===2&&args[1]!=="--logs")||(args.length&&args[0]!=="--ultima"&&!SESSION.test(args[0]))) {
        console.error("Argumentos inválidos. Usá --help.");process.exitCode=2;
    } else {
        const root=path.join(process.env.XDG_STATE_HOME||path.join(os.homedir(),".local/state"),"plasma-smartbar/ensayos");
        const result=review(root,args[0]||"--ultima",args[1]==="--logs");
        console.log(result.text);process.exitCode=result.status;
    }
}
module.exports={review,resolveSession,readLocal,safeText,previousFailureNotice,recoverUnfinished};
