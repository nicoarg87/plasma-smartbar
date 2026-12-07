#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Visor local experimental. No autorización, envío, red ni cambios de preferencias.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const {review}=require("./revisar_informe_local.cjs");
const usage="Uso: node prototype/v0.1/scripts/ver_diagnostico_local.cjs [--ultima|sesion-AAAAMMDD-HHMMSS-XXXXXXXX] [--logs]";
function parse(args) {
    if(args.length===1&&args[0]==="--help") return {help:true};
    if(args.length>2||(args.length===2&&args[1]!=="--logs")||
        (args.length&&args[0]!=="--ultima"&&!/^sesion-[0-9]{8}-[0-9]{6}-[A-Za-z0-9]{8}$/.test(args[0]))) return null;
    return {selector:args[0]||"--ultima",logs:args[1]==="--logs"};
}
function showWindow(text,{env=process.env,spawn=spawnSync}={}) {
    if(!env.WAYLAND_DISPLAY&&!env.DISPLAY) return false;
    let dir,fd;
    try {
        // Archivo regular privado, desvinculado antes de escribir el contenido.
        // El descriptor 3 heredado permite leerlo sin datos en argv ni copia persistente.
        dir=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-visor-"));
        const file=path.join(dir,"vista");
        fd=fs.openSync(file,"wx+",0o600);
        fs.unlinkSync(file);
        fs.rmdirSync(dir);dir=undefined;
        fs.writeFileSync(fd,text,"utf8");
        const result=spawn("kdialog",["--title","SmartBar — diagnóstico local","--textbox","/proc/self/fd/3","850","550"],{
            env,stdio:["ignore","ignore","ignore",fd],shell:false
        });
        // Cerrar o cancelar la ventana no es un fallo ni consentimiento.
        return !result.error&&!result.signal&&(result.status===0||result.status===1);
    } catch (_) {return false;}
    finally {
        if(fd!==undefined) try{fs.closeSync(fd);}catch(_){}
        if(dir) try{fs.rmSync(dir,{recursive:true,force:true});}catch(_){}
    }
}
function run(root,args,{display=showWindow,output=console.log,error=console.error}={}) {
    const options=parse(args);
    if(!options){error("Argumentos inválidos. "+usage);return 2;}
    if(options.help){output(usage);return 0;}
    const result=review(root,options.selector,options.logs);
    if(result.status!==0){error(result.text);return result.status;}
    const text=result.text.replace("Agregá --logs para consultar","Volvé a abrir el visor con --logs para consultar");
    if(!display(text)){
        error("Visor gráfico no disponible; se conserva el acceso local por terminal.");
        output(text);
    }
    return 0;
}
if(require.main===module){
    const root=path.join(process.env.XDG_STATE_HOME||path.join(os.homedir(),".local/state"),"plasma-smartbar/ensayos");
    process.exitCode=run(root,process.argv.slice(2));
}
module.exports={parse,showWindow,run};
