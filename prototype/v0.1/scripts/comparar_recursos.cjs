#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Offline descriptive comparison; never infer causal savings or loaded source.
const fs=require("node:fs");
const validNumber=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const scenarios=new Set(["idle","launcher","tray","playback","fullscreen","startup"]);
const labels=["soledad","malvina"];
const sha=(v,n)=>typeof v==="string"&&v.length===n&&/^[a-f0-9]+$/.test(v)?v:null;
function validate(r){
    if(!r||![1,2,3].includes(r.schemaVersion)||!scenarios.has(r.scenario)||
        !integer(r.requestedIntervalMs)||r.requestedIntervalMs<100||r.requestedIntervalMs>5000||
        !r.environment||r.environment.platform!=="linux"||typeof r.environment.arch!=="string"||
        !integer(r.environment.clockTicksPerSecond)||!r.environment.clockTicksPerSecond||
        !integer(r.environment.pageSizeBytes)||!r.environment.pageSizeBytes||
        !Array.isArray(r.processes)||r.processes.length!==2)throw Error("informe incompatible");
    const byLabel={};
    for(const p of r.processes){
        if(!p||!labels.includes(p.label)||byLabel[p.label]||!integer(p.samples)||p.samples<2||p.samples>61||
            !validNumber(p.durationMs)||p.durationMs<=0||
            !["cpuMeanPercent","cpuPeakIntervalPercent","rssMeanBytes","rssPeakBytes"].every(k=>validNumber(p[k]))||
            p.cpuPeakIntervalPercent+0.001<p.cpuMeanPercent||p.rssPeakBytes<p.rssMeanBytes)
            throw Error("muestra inválida o incompleta");
        byLabel[p.label]=p;
    }
    if(byLabel.soledad.samples!==byLabel.malvina.samples)throw Error("muestras desiguales");
    return byLabel;
}
function delta(a,b){
    return {before:a,after:b,change:b-a,relativePercent:a===0?null:(b-a)*100/a};
}
function fullPss(p){return p.pssSamples===p.samples&&validNumber(p.pssMeanBytes);}
function engines(p){
    const g=p.gpu;
    if(!g||g.supportedSamples!==p.samples||g.omittedFdinfoReads!==0||
       g.unmatchedEngineIntervals!==0||g.counterRegressions!==0||
       !Array.isArray(g.engines)||!g.engines.length)return null;
    const out=new Map();
    for(const e of g.engines){
        if(!e||typeof e.engine!=="string"||!/^[a-zA-Z0-9_-]{1,64}$/.test(e.engine)||out.has(e.engine)||
           !validNumber(e.busyMs)||!integer(e.matchedIntervals)||e.matchedIntervals<p.samples-1||
           e.matchedIntervals%(p.samples-1)!==0)return null;
        out.set(e.engine,e);
    }
    return out;
}
function gpuComparison(a,b){
    const x=engines(a),y=engines(b);
    if(!x||!y||x.size!==y.size)return null;
    const rows=[];
    for(const [engine,e] of x){
        const f=y.get(engine);
        if(!f||e.matchedIntervals!==f.matchedIntervals)return null;
        rows.push({engine,busyMsPerSecond:delta(e.busyMs*1000/a.durationMs,f.busyMs*1000/b.durationMs)});
    }
    return rows;
}
function energy(r,n){
    const e=r.energy;
    if(!e||e.scope!=="package_zones_not_processes"||e.supportedSamples!==n||
       e.omittedReads!==0||e.unmatchedZoneIntervals!==0||e.discontinuities!==0||
       !Array.isArray(e.zones)||e.zones.length!==1)return null;
    const z=e.zones[0];
    return z&&z.matchedIntervals===n-1&&validNumber(z.meanWatts)&&validNumber(z.energyJoules)&&
        validNumber(z.observedDurationMs)&&z.observedDurationMs>0?z.meanWatts:null;
}
function provenance(r){
    const executableSha256=sha(r.provenance?.executableSha256,64),launch=r.provenance?.launch;
    return {executableSha256,
    launchCheckoutRevision:executableSha256&&launch?.artifactSha256===executableSha256&&
        launch.scope==="launch_record_matched_to_pair_not_loaded_source"?sha(launch.checkoutRevision,40):null,
    checkoutRevision:r.provenance?.checkoutScope==="clean_checkout_observed_at_sample_boundaries_not_loaded_source"?
        sha(r.provenance.checkoutRevision,40):null,
    installedSelectionRevision:executableSha256&&r.targetSelection==="unique_installed_smartbar_pair_same_executable"&&
        r.provenance?.installedSelectionScope==="selected_release_paths_and_inode_at_boundaries_not_loaded_source"?
        sha(r.provenance.installedSelectionRevision,40):null,
    exactExecutedRevision:null};}
function compare(before,after){
    const a=validate(before),b=validate(after);
    if(before.scenario!==after.scenario||before.requestedIntervalMs!==after.requestedIntervalMs||
       a.soledad.samples!==b.soledad.samples||
       ["platform","arch","clockTicksPerSecond","pageSizeBytes"].some(k=>before.environment[k]!==after.environment[k]))
        throw Error("condiciones de muestreo incompatibles");
    const processes=labels.map(label=>{
        const x=a[label],y=b[label];
        return {label,cpuMeanPercent:delta(x.cpuMeanPercent,y.cpuMeanPercent),
            cpuPeakIntervalPercent:delta(x.cpuPeakIntervalPercent,y.cpuPeakIntervalPercent),
            rssMeanBytes:delta(x.rssMeanBytes,y.rssMeanBytes),
            pssMeanBytes:fullPss(x)&&fullPss(y)?delta(x.pssMeanBytes,y.pssMeanBytes):null,
            drmBusyMsPerSecond:gpuComparison(x,y)};
    });
    return {schemaVersion:1,scenario:before.scenario,comparison:"descriptive_not_controlled",
        provenance:{before:provenance(before),after:provenance(after)},processes,
        combinedCpuMeanPercent:delta(a.soledad.cpuMeanPercent+a.malvina.cpuMeanPercent,
            b.soledad.cpuMeanPercent+b.malvina.cpuMeanPercent),
        combinedPssMeanBytes:labels.every(k=>fullPss(a[k])&&fullPss(b[k]))?
            delta(a.soledad.pssMeanBytes+a.malvina.pssMeanBytes,b.soledad.pssMeanBytes+b.malvina.pssMeanBytes):null,
        packageMeanWatts:{before:energy(before,a.soledad.samples),after:energy(after,b.soledad.samples)},
        limitations:["Mismo escenario declarado no acredita misma carga, hardware, sesión, configuración ni revisión ejecutada.",
            "installedSelectionRevision conserva la selección instalada observada en ambos extremos, no acredita los archivos QML cargados ni el manifiesto.",
            "CPU: porcentaje de un núcleo lógico; RSS no se suma como memoria física única. PSS requiere cobertura completa.",
            "DRM: tiempo por motor/cliente observado, no utilización global; se omiten comparaciones con cobertura desigual.",
            "Energía: valores descriptivos de una única zona package por informe; identidad de zona entre informes no acreditada, sin delta ni atribución por proceso.",
            "null significa dato no comparable o no disponible; base cero no admite variación relativa."]};
}
function readReport(file){
    const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NONBLOCK);
    try{
        const stat=fs.fstatSync(fd);
        if(!stat.isFile()||stat.size<1||stat.size>1048576)throw Error("archivo inválido");
        const data=Buffer.alloc(stat.size+1);let n=0;
        while(n<data.length){const k=fs.readSync(fd,data,n,data.length-n,null);if(!k)break;n+=k;}
        if(n!==stat.size)throw Error("archivo modificado");
        return JSON.parse(data.toString("utf8",0,n));
    }finally{fs.closeSync(fd);}
}
if(require.main===module){
    try{
        if(process.argv.length!==4)throw Error("argumentos");
        console.log(JSON.stringify(compare(readReport(process.argv[2]),readReport(process.argv[3])),null,2));
    }catch{console.error("Comparación rechazada: informes ausentes, inválidos o incompatibles.");process.exitCode=2;}
}
module.exports={compare};
