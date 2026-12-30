#!/usr/bin/env node
// SPDX-License-Identifier: MIT
"use strict";
// Opt-in: carga concurrente por ejecutable, sin alterar KDE, audio ni procesos.
// No imprime PIDs, argumentos, rutas, nombres de nodos, títulos ni medios.
const fs=require("node:fs"),path=require("node:path");
const {execFile,spawnSync}=require("node:child_process");
const {performance}=require("node:perf_hooks");
const {setTimeout:delay}=require("node:timers/promises");
const {readProcess}=require("./medir_recursos.cjs");
const groups={
    smartbar_probe:["smartbar_input_mask_probe"],
    brave:["brave","brave-browser","brave-browser-stable"],
    kwin:["kwin_wayland"], spectacle:["spectacle","kde-spectacle"],
    pipewire:["pipewire"], pipewire_pulse:["pipewire-pulse"],
    wireplumber:["wireplumber"], plasmashell:["plasmashell"],
    ffmpeg_independent:["ffmpeg"]
};
const byExecutable=new Map(Object.entries(groups).flatMap(([g,names])=>names.map(n=>[n,g])));
// Debian PipeWire can launch the Pulse server from the same resolved ELF.
// Distinguish only this known executable by exact kernel comm, not argv,
// and do not treat comm as an authorization or trusted identity.
function classifyExecutable(exe,comm){
    const name=path.basename(exe);
    if(name==="pipewire"&&comm==="pipewire-pulse")return "pipewire_pulse";
    return byExecutable.get(name);
}
const round=n=>Number(n.toFixed(3));
const positive=v=>/^[0-9]+$/.test(v)&&Number.isSafeInteger(Number(v));
function systemCpu(raw){
    const fields=raw.split("\n")[0].trim().split(/\s+/);
    if(fields[0]!=="cpu"||fields.length<9||!fields.slice(1,9).every(v=>/^\d+$/.test(v)))
        throw Error("contadores de CPU global inválidos");
    // guest y guest_nice ya están incluidos en user/nice.
    const values=fields.slice(1,9).map(BigInt);
    return {total:values.reduce((a,b)=>a+b,0n),idle:values[3]+values[4]};
}
function readSnapshot(){
    const started=performance.now(), processes=new Map();
    let omitted=0;
    for(const name of fs.readdirSync("/proc")){
        if(!/^[1-9]\d*$/.test(name))continue;
        const dir="/proc/"+name;
        let exe,group,comm;
        try{
            if(fs.statSync(dir).uid!==process.getuid())continue;
            exe=fs.readlinkSync(dir+"/exe");
            group=classifyExecutable(exe);
        }catch{continue;}
        if(!group)continue;
        try{
            if(path.basename(exe)==="pipewire"){
                comm=fs.readFileSync(dir+"/comm","utf8").trim();
                group=classifyExecutable(exe,comm);
            }
            const value=readProcess(Number(name));
            if(fs.readlinkSync(dir+"/exe")!==exe||
               (comm!==undefined&&fs.readFileSync(dir+"/comm","utf8").trim()!==comm))
                throw Error("ejecutable o nombre de tarea cambiado");
            processes.set(name+":"+value.start,{group,ticks:value.ticks});
        }catch{omitted++;}
    }
    const cpu=systemCpu(fs.readFileSync("/proc/stat","utf8")),ms=performance.now();
    return {processes,cpu,ms,scanMs:ms-started,omitted};
}
function summarize(samples,hz){
    if(samples.length<2||!Number.isSafeInteger(hz)||hz<=0)throw Error("muestras inválidas");
    const totalMs=samples.at(-1).ms-samples[0].ms;
    if(totalMs<=0)throw Error("duración inválida");
    const out=Object.fromEntries(Object.keys(groups).map(g=>[g,{ticks:0n,peak:0, pairs:0, maxObserved:0, unmatched:0}]));
    for(let i=0;i<samples.length;i++){
        const cur=samples[i],counts={};
        for(const v of cur.processes.values())counts[v.group]=(counts[v.group]||0)+1;
        for(const [g,n] of Object.entries(counts))out[g].maxObserved=Math.max(out[g].maxObserved,n);
        if(!i)continue;
        const prev=samples[i-1],elapsed=cur.ms-prev.ms,interval={};
        if(elapsed<=0)throw Error("intervalo inválido");
        for(const [key,v] of cur.processes){
            const before=prev.processes.get(key);
            if(!before||before.group!==v.group||v.ticks<before.ticks){out[v.group].unmatched++;continue;}
            const ticks=v.ticks-before.ticks;
            out[v.group].ticks+=ticks;out[v.group].pairs++;
            interval[v.group]=(interval[v.group]||0n)+ticks;
        }
        for(const [key,v] of prev.processes){
            if(!cur.processes.has(key)||cur.processes.get(key).group!==v.group)out[v.group].unmatched++;
        }
        for(const [g,ticks] of Object.entries(interval))
            out[g].peak=Math.max(out[g].peak,Number(ticks)*100000/(hz*elapsed));
    }
    let total=0n,idle=0n,systemIntervals=0;
    for(let i=1;i<samples.length;i++){
        const a=samples[i-1].cpu,b=samples[i].cpu;
        const t=b.total-a.total,d=b.idle-a.idle;
        if(t<=0n||d<0n||d>t)continue;
        total+=t;idle+=d;systemIntervals++;
    }
    return {durationMs:round(totalMs),samples:samples.length,
        maxScanMs:round(Math.max(...samples.map(s=>s.scanMs))),
        omittedKnownProcessReads:samples.reduce((a,s)=>a+s.omitted,0),
        systemBusyPercent:systemIntervals===samples.length-1?round(Number(total-idle)*100/Number(total)):null,
        systemIntervals,
        groups:Object.entries(out).map(([label,v])=>({label,maxObservedProcesses:v.maxObserved,
            matchedProcessIntervals:v.pairs,unmatchedProcessIntervals:v.unmatched,
            observedCpuMeanPercent:v.pairs?round(Number(v.ticks)*100000/(hz*totalMs)):null,
            observedCpuPeakPercent:v.pairs?round(v.peak):null}))};
}
function parsePipewire(raw){
    // Sólo las columnas documentadas ID y ERR; el nombre queda en memoria
    // como parte de una clave efímera para reducir riesgo de reutilización.
    const frames=[];let frame=null,id=-1,err=-1,bad=0;
    for(const line of raw.split(/\r?\n/)){
        const f=line.trim().split(/\s+/);
        if(f.includes("ID")&&f.includes("ERR")&&f.includes("QUANT")&&f.includes("NAME")){
            id=f.indexOf("ID");err=f.indexOf("ERR");frame=new Map();frames.push(frame);continue;
        }
        if(!frame||!positive(f[id]||""))continue;
        if(!positive(f[err]||"")||f.length<=err+1){bad++;continue;}
        const key=f[id]+" "+f.slice(err+1).join(" ");
        if(frame.has(key)){bad++;continue;}
        frame.set(key,Number(f[err]));
    }
    let matched=0,increased=0,regressed=0,unmatched=0,maxDelta=0;
    for(let i=1;i<frames.length;i++){
        const a=frames[i-1],b=frames[i];
        for(const [key,v] of b){
            if(!a.has(key)){unmatched++;continue;}
            const diff=v-a.get(key);
            if(diff<0){regressed++;continue;}
            matched++;
            if(diff>0){increased++;maxDelta=Math.max(maxDelta,diff);}
        }
        for(const key of a.keys())if(!b.has(key))unmatched++;
    }
    return {status:matched>0?"observed":"unavailable",frames:frames.length,matchedNodeIntervals:matched,
        intervalsWithErrIncrease:matched?increased:null,maxErrIncreasePerNodeInterval:matched?maxDelta:null,
        unmatchedNodeIntervals:unmatched,counterRegressions:regressed,unparsedRows:bad};
}
function monitorPipewire(count){
    return new Promise(resolve=>{
        execFile("pw-top",["-b","-n",String(count)],
            {encoding:"utf8",timeout:count*2000+5000,maxBuffer:2*1024*1024,
             env:{...process.env,LC_ALL:"C"}},(error,stdout)=>{
            if(error)return resolve({status:"unavailable",reason:error.code==="ENOENT"?"not_installed":"command_failed_or_timeout"});
            resolve(parsePipewire(stdout));
        });
    });
}
async function sample(phase,count,{read=readSnapshot,sleep=delay,monitor=monitorPipewire,hz}={}){
    if(!["playback","recording"].includes(phase)||!Number.isInteger(count)||count<2||count>61)
        throw Error("Uso: node diagnosticar_carga_grabacion.cjs playback|recording [2..61]");
    if(!hz){
        const r=spawnSync("getconf",["CLK_TCK"],{encoding:"utf8",timeout:1000,maxBuffer:1024,stdio:["ignore","pipe","ignore"]});
        if(r.error||r.status!==0||!positive(r.stdout.trim())||Number(r.stdout.trim())===0)throw Error("CLK_TCK no disponible");
        hz=Number(r.stdout.trim());
    }
    const start=performance.now(),cpu=process.cpuUsage();
    const pipewire=monitor(count),samples=[];
    // Cadencia fija de un segundo, no sondeo desde una isla.
    for(let i=0;i<count;i++){
        if(i)await sleep(Math.max(0,start+i*1000-performance.now()));
        samples.push(read());
    }
    const used=process.cpuUsage(cpu),elapsed=performance.now()-start;
    return {schemaVersion:1,phaseDeclared:phase,intervalMs:1000,
        ...summarize(samples,hz),observerOwnCpuPercent:round((used.user+used.system)*100/(elapsed*1000)),
        pipewire:await pipewire,
        limitations:["Fase declarada por usuario, no acredita captura ni reproducción.",
            "CPU de grupos: porcentaje de un núcleo lógico, sólo intervalos con mismo PID/inicio/ejecutable observado; PipeWire/Pulse con ELF compartido se distingue por nombre de tarea exacto y estable, no es identidad de seguridad; altas/bajas o lecturas omitidas dejan cobertura incompleta. No es una identificación de versión ni del par SmartBar.",
            "CPU global: porcentaje de todos los núcleos; no sumar con porcentajes de grupos. ffmpeg no se atribuye a Spectacle.",
            "PipeWire ERR: aumentos observados por nodo (audio o vídeo), no sumar como número de cortes audibles; no prueba causa. Cambios de nodo/formato, reinicios o formato de pw-top no reconocido reducen cobertura.",
            "No mide GPU, aceleración de códec ni latencia subjetiva; pw-top es un observador adicional con ventana propia aproximadamente concurrente. No publica nombres de procesos ajenos, rutas, IDs ni metadatos."]};
}
if(require.main===module){
    const [phase,count="31",...rest]=process.argv.slice(2);
    if(rest.length){console.error("Argumentos inválidos.");process.exitCode=2;}
    else sample(phase,Number(count)).then(r=>console.log(JSON.stringify(r,null,2))).catch(()=>{
        console.error("Diagnóstico no disponible o parámetros inválidos; sin cambios al escritorio.");process.exitCode=2;
    });
}
module.exports={classifyExecutable,systemCpu,readSnapshot,summarize,parsePipewire,sample};
