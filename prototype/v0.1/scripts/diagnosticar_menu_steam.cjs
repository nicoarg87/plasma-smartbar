#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Diagnóstico local de Steam sin eventos, etiquetas privadas ni cambios de KDE.
const {execFile}=require("node:child_process");
const path=require("node:path");
const {createReader,registered,quoted}=require("./sni_dbusmenu_reader.js");
function query(args, timeout=2800) {
    return new Promise(resolve=>execFile("busctl",["--user","--no-pager","--auto-start=no","--timeout=2s",...args],
        {encoding:"utf8",timeout,maxBuffer:131072},(error,stdout)=>resolve(error?null:stdout.trim())));
}
async function diagnose(ask=query, output=console.log, bridge=null) {
    let list=null;
    for(const watcher of ["org.kde.StatusNotifierWatcher","org.freedesktop.StatusNotifierWatcher"]){
        list=registered(await ask(["get-property",watcher,"/StatusNotifierWatcher",watcher,"RegisteredStatusNotifierItems"]));
        if(list!==null) break;
    }
    if(list===null){output("Steam SNI: watcher no consultable");return 4;}
    if(list.length>32){output("Steam SNI: inventario superior al límite de diagnóstico");return 4;}
    const candidates=await Promise.all(list.map(async item=>{
        for(const iface of ["org.kde.StatusNotifierItem","org.freedesktop.StatusNotifierItem"]){
            const id=quoted(await ask(["get-property",item.service,item.objectPath,iface,"Id"]),"s");
            if(id!==null) return /steam/i.test(id)?item:null;
        }
        return null;
    }));
    const steam=candidates.filter(Boolean);
    output("Steam SNI: indicadores coincidentes="+steam.length);
    if(steam.length!==1){output("Steam SNI: identidad no determinada de forma única");return 4;}
    if(bridge) return bridge(steam[0].key,output);
    let stage="consulta";
    const result=await createReader(ask,s=>{stage=s})(steam[0].key);
    output("Steam SNI: etapa="+stage);
    if(!result) return 4;
    const entries=result.layout.entries;
    output("Steam SNI: opciones="+entries.length+" visibles="+entries.filter(e=>e.visible).length+" submenus="+entries.filter(e=>e.visible&&e.submenu).length);
    return 0;
}
function probeBridge(binary, helper, execute=execFile) {
    return (id, output) => new Promise(resolve=>{
        const qml=path.resolve(__dirname,"../package/contents/ui/LayerShellSniMenu.qml");
        execute(path.resolve(binary),[qml,"--probe",path.resolve(helper),id],
            {encoding:"utf8",timeout:20000,maxBuffer:131072},(error,stdout)=>{
                const line=stdout.trim();
                if(/^Steam Qt: transporte=(?:ok|fallo) opciones=[0-9]{1,2} visibles=[0-9]{1,2} array_original=(?:true|false)$/.test(line) || line==="Steam Qt: transporte=no-disponible") output(line);
                else output("Steam Qt: diagnóstico de transporte no disponible");
                resolve(!error && /^Steam Qt: transporte=ok opciones=[0-9]{1,2} visibles=[0-9]{1,2} array_original=(?:true|false)$/.test(line)?0:4);
            });
    });
}
if(require.main===module) {
    const probe=process.argv.length===5 && process.argv[2]==="--bridge";
    if(process.argv.length!==2 && !probe) process.exitCode=2;
    else diagnose(query,console.log,probe?probeBridge(process.argv[3],process.argv[4]):null)
        .then(code=>{process.exitCode=code;}).catch(()=>{console.log("Steam SNI: diagnóstico no disponible");process.exitCode=4;});
}
module.exports={diagnose,probeBridge};
