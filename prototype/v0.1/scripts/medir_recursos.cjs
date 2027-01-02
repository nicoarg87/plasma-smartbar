#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Opt-in Linux process sampler. No signals, network, configuration or persistent writes.
const fs=require("node:fs");
const {spawnSync}=require("node:child_process");
const {performance}=require("node:perf_hooks");
const {setTimeout:delay}=require("node:timers/promises");
const {readDetail,summarizeDetail}=require("./resource_detail.cjs");
const {readGraphics,summarizeGraphics,readEnergy,summarizeEnergy}=require("./resource_graphics_energy.cjs");
const {discoverTargets,installedSelection}=require("./resource_targets.cjs");
const {cleanCheckout}=require("./diagnostico_procedencia.cjs");
const path=require("node:path");
const scenarios=new Set(["idle","launcher","tray","playback","fullscreen","startup","synthetic"]);
const labels=new Set(["soledad","malvina","synthetic"]);
function parseStat(text) {
    // comm can contain spaces, parentheses and even newlines; use the final closing paren.
    const end=text.lastIndexOf(")");
    if(end<0||!/^\d+ \(/.test(text)) throw Error("stat inválido");
    const fields=text.slice(end+1).trim().split(/\s+/);
    if(fields.length<22||!["R","S","D","T","t","I","W","P"].includes(fields[0])) throw Error("proceso no medible");
    const nums=[fields[11],fields[12],fields[19],fields[21]];
    if(!nums.every(x=>/^\d+$/.test(x))) throw Error("contadores inválidos");
    const [user,system,start,rss]=nums.map(BigInt);
    return {ticks:user+system,start,rss};
}
function readProcess(pid) {
    if(!Number.isSafeInteger(pid)||pid<1) throw Error("PID inválido");
    const dir="/proc/"+pid;
    const before=fs.statSync(dir);
    if(before.uid!==process.getuid()) throw Error("proceso de otro usuario");
    const result=parseStat(fs.readFileSync(dir+"/stat","utf8"));
    const after=fs.statSync(dir);
    if(after.uid!==before.uid||after.ino!==before.ino||after.dev!==before.dev) throw Error("identidad modificada");
    return result;
}
function getconf(key) {
    const r=spawnSync("getconf",[key],{encoding:"utf8",timeout:1000,maxBuffer:1024,stdio:["ignore","pipe","ignore"]});
    const n=Number(r.stdout?.trim());
    if(r.error||r.status!==0||!Number.isSafeInteger(n)||n<=0) throw Error("unidad del kernel no disponible");
    return n;
}
function summarize(samples,hz,pageSize) {
    if(samples.length<2) throw Error("muestras insuficientes");
    const initial=samples[0], last=samples.at(-1);
    const cpu=[],rss=[];
    for(let i=0;i<samples.length;i++){
        const a=samples[i];
        if(a.start!==initial.start) throw Error("identidad modificada");
        const bytes=Number(a.rss)*pageSize;
        if(!Number.isSafeInteger(bytes)||bytes<0) throw Error("RSS inválido");
        rss.push(bytes);
        if(i){
            const b=samples[i-1], elapsed=a.ms-b.ms;
            if(elapsed<=0||a.ticks<b.ticks) throw Error("intervalo inválido");
            cpu.push(Number(a.ticks-b.ticks)*100000/(hz*elapsed));
        }
    }
    const duration=last.ms-initial.ms;
    return {samples:samples.length,durationMs:Math.round(duration),
        cpuMeanPercent:Number((Number(last.ticks-initial.ticks)*100000/(hz*duration)).toFixed(3)),
        cpuPeakIntervalPercent:Number(Math.max(...cpu).toFixed(3)),
        rssMeanBytes:Math.round(rss.reduce((a,b)=>a+b,0)/rss.length),
        rssPeakBytes:Math.max(...rss)};
}
async function sample(targets,scenario,{intervalMs=1000,count=6,read=readProcess,now=()=>performance.now(),sleep=delay,hz=getconf("CLK_TCK"),pageSize=getconf("PAGE_SIZE"),detailed=false,readExtra=pid=>readDetail(pid,parseStat),graphicsEnergy=false,readGpu=pid=>readGraphics(pid,readProcess),readPower=readEnergy}={}) {
    if(!scenarios.has(scenario)||!Array.isArray(targets)||!targets.length||targets.length>2||
       new Set(targets.map(t=>t.label)).size!==targets.length||new Set(targets.map(t=>t.pid)).size!==targets.length||
       !targets.every(t=>labels.has(t.label)&&Number.isSafeInteger(t.pid)&&t.pid>0)||
       !Number.isInteger(intervalMs)||intervalMs<100||intervalMs>5000||!Number.isInteger(count)||count<2||count>61||
       !Number.isSafeInteger(hz)||hz<=0||!Number.isSafeInteger(pageSize)||pageSize<=0) throw Error("parámetros inválidos");
    const series=targets.map(()=>[]);
    const details=targets.map(()=>[]);
    const graphics=targets.map(()=>[]),energy=[];
    for(let i=0;i<count;i++){
        if(i) await sleep(intervalMs);
        for(const [j,t] of targets.entries()){
            const v=read(t.pid);
            if(t.start!==undefined&&v.start!==t.start)throw Error("identidad modificada");
            series[j].push({...v,ms:now()});
            if(detailed){const extra=readExtra(t.pid);if(extra.start!==v.start)throw Error("identidad modificada");details[j].push(extra);}
            if(graphicsEnergy){const gpu=readGpu(t.pid);if(gpu.start!==v.start)throw Error("identidad modificada");graphics[j].push(gpu);}
        }
        if(graphicsEnergy)energy.push({...readPower(),ms:now()});
    }
    return {schemaVersion:graphicsEnergy?3:detailed?2:1,scenario,environment:{platform:process.platform,arch:process.arch,node:process.versions.node,clockTicksPerSecond:hz,pageSizeBytes:pageSize},
        requestedIntervalMs:intervalMs,processes:targets.map((t,j)=>({label:t.label,...summarize(series[j],hz,pageSize),...(detailed?summarizeDetail(details[j],hz):{}),...(graphicsEnergy?{gpu:summarizeGraphics(graphics[j])}:{})})),
        ...(graphicsEnergy?{energy:summarizeEnergy(energy)}:{}),
        limitations:["CPU: porcentaje de un núcleo lógico, puede superar 100%.","RSS: memoria residente por proceso, no sumar como memoria física única.",...(graphicsEnergy?["GPU: tiempo ocupado por motor/cliente DRM observado, no porcentaje global; no sumar motores o procesos como utilización única. Sin pares no hay estimación.","Energía: dominios package completos, NO consumo por PID ni de toda la máquina; no sumar zonas; omite caídas de contador (reinicio/vuelta indeterminados).","Sin medición E/S, latencia de interfaz ni procesos hijos."]:["Sin medición GPU, E/S, latencia de interfaz ni procesos hijos."]),...(detailed?["PSS puede no estar disponible; no extrapolar muestras faltantes.","Hilos: hasta 256 por muestra, ocho principales por CPU acumulada; intervalos observados, sin sumar como CPU total. El muestreo detallado agrega coste de lectura.","categoryHint es sólo un indicio basado en nombres fijos de hilo Qt coincidentes en intervalos observados; no prueba identidad, función, causalidad ni identidad entre mediciones. No se exportan nombres originales ni TID."]:[])]};
}
// Fingerprint the executable actually mapped by the selected processes, not the checkout.
function executableFingerprint(target,read=readProcess){
    const file="/proc/"+target.pid+"/exe";
    const before=read(target.pid);
    if(before.start!==target.start)throw Error("identidad modificada");
    const fd=fs.openSync(file,"r");
    try{
        const stat=fs.fstatSync(fd,{bigint:true});
        if(!stat.isFile()||stat.size<1n||stat.size>268435456n)throw Error("ejecutable no medible");
        const hash=require("node:crypto").createHash("sha256"),buf=Buffer.alloc(65536);
        let size=0n,n;
        while((n=fs.readSync(fd,buf,0,buf.length,null))>0){
            size+=BigInt(n);
            if(size>stat.size)throw Error("ejecutable modificado");
            hash.update(buf.subarray(0,n));
        }
        const after=fs.fstatSync(fd,{bigint:true}),mapped=fs.statSync(file,{bigint:true});
        if(size!==stat.size||after.size!==stat.size||after.mtimeNs!==stat.mtimeNs||
           after.ctimeNs!==stat.ctimeNs||mapped.dev!==stat.dev||mapped.ino!==stat.ino||
           read(target.pid).start!==target.start)throw Error("identidad modificada");
        return hash.digest("hex");
    }finally{fs.closeSync(fd);}
}
function fingerprintPair(targets){
    const fingerprints=targets.map(t=>executableFingerprint(t));
    if(fingerprints.length!==2||fingerprints[0]!==fingerprints[1])throw Error("binarios distintos");
    return fingerprints[0];
}
async function main(){
    const input=process.argv.slice(2);
    let detailed=false,graphicsEnergy=false,smartbar=false,installed=false;
    while(["--detail","--graphics-energy","--smartbar","--installed"].includes(input[0])){
        const option=input.shift();
        if(option==="--detail"){if(detailed)throw Error("opción duplicada");detailed=true;}
        else if(option==="--graphics-energy"){if(graphicsEnergy)throw Error("opción duplicada");graphicsEnergy=true;}
        else if(option==="--installed"){if(installed)throw Error("opción duplicada");installed=true;}
        else{if(smartbar)throw Error("opción duplicada");smartbar=true;}
    }
    if(installed&&!smartbar)throw Error("--installed requiere --smartbar");
    const [scenario,interval,count,...args]=input;
    if(smartbar?args.length!==0:!args.length||args.some(x=>!/^(soledad|malvina|synthetic)=[1-9]\d*$/.test(x)))
        throw Error("Uso: node medir_recursos.cjs [--smartbar [--installed]] [--detail] [--graphics-energy] escenario intervalo_ms muestras [soledad=PID malvina=PID]");
    const selection=installed?installedSelection():null;
    const targets=smartbar?discoverTargets(readProcess,selection):args.map(x=>{const [label,pid]=x.split("=");return {label,pid:Number(pid)};});
    const executableSha256=smartbar?fingerprintPair(targets):null;
    const checkoutBefore=smartbar?cleanCheckout(path.resolve(__dirname,"..")):null;
    const session=smartbar?require("./resource_session.cjs"):null;
    const launchBefore=smartbar?session.readSession(targets,executableSha256):null;
    const visibilityBefore=launchBefore?session.visibilityStart(targets,readProcess):null;
    const report=await sample(targets,scenario,{intervalMs:Number(interval),count:Number(count),detailed,graphicsEnergy});
    const visibilityAfter=visibilityBefore?session.visibilityFinish(targets,visibilityBefore,readProcess):null;
    if(smartbar){
        if(fingerprintPair(targets)!==executableSha256)throw Error("ejecutable modificado durante muestreo");
        if(installed){
            const after=installedSelection();
            if(JSON.stringify(after)!==JSON.stringify(selection)||
                discoverTargets(readProcess,after).some((t,i)=>t.pid!==targets[i].pid||t.start!==targets[i].start))
                throw Error("selección instalada modificada");
        }
        report.targetSelection=installed?"unique_installed_smartbar_pair_same_executable":"unique_smartbar_probe_pair_same_executable";
        const checkoutAfter=cleanCheckout(path.resolve(__dirname,".."));
        const launchAfter=session.readSession(targets,executableSha256);
        const sameLaunch=launchBefore&&JSON.stringify(launchBefore)===JSON.stringify(launchAfter);
        report.provenance={executableSha256,sourceRevision:null,scope:"running_executable_only",
            checkoutRevision:checkoutBefore&&checkoutBefore===checkoutAfter?checkoutBefore:null,
            checkoutScope:"clean_checkout_observed_at_sample_boundaries_not_loaded_source",
            launch:sameLaunch?launchBefore:null,
            ...(installed?{installedSelectionRevision:selection.revision,installedSelectionScope:"selected_release_paths_and_inode_at_boundaries_not_loaded_source"}:{})};
        report.malvinaVisibility=sameLaunch?visibilityAfter:null;
        report.limitations.push("malvinaVisibility refleja estados lógicos registrados, no píxeles del compositor; null/desconocido si falta evidencia. Las transiciones se cuentan por anexos del log entre los límites del muestreo; no acreditan visibilidad física continua.");
        if(installed)report.limitations.push("installedSelectionRevision identifica la selección instalada y rutas/inodo coincidentes en ambos extremos; no acredita contenido QML cargado ni integridad del manifiesto.");
        report.limitations.push("SHA-256 identifica el ejecutable leído antes y después; no acredita revisión Git ni archivos QML cargados. checkoutRevision solo identifica el checkout limpio observado en ambos extremos, no el código ejecutado. launch identifica evidencia local de arranque coincidente con ambos procesos, no QML cargado.");
    }
    console.log(JSON.stringify(report,null,2));
}
if(require.main===module)main().catch(()=>{console.error("Muestreo no disponible o parámetros inválidos; no se publican resultados parciales.");process.exitCode=2;});
module.exports={parseStat,readProcess,summarize,sample,executableFingerprint,fingerprintPair};
