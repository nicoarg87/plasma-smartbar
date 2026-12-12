"use strict";
// SPDX-License-Identifier: MIT
// Optional, read-only Linux counters. No profiling toggles, resets or privileges.
// https://docs.kernel.org/gpu/drm-usage-stats.html
// https://docs.kernel.org/power/powercap/powercap.html
const fs=require("node:fs");
const path=require("node:path");
const maxCounter=(1n<<64n)-1n;
function uint(text){
    if(typeof text!=="string"||!/^[0-9]{1,20}$/.test(text))return null;
    const n=BigInt(text);return n<=maxCounter?n:null;
}
function bounded(file,limit=65536){
    const fd=fs.openSync(file,"r");
    try{
        const buffer=Buffer.alloc(limit+1);let offset=0;
        while(offset<buffer.length){
            const n=fs.readSync(fd,buffer,offset,buffer.length-offset,null);
            if(!n)break;
            offset+=n;
        }
        if(offset>limit)throw Error("counter too large");
        return buffer.toString("utf8",0,offset);
    }finally{fs.closeSync(fd);}
}
function parseDrm(text){
    const fields=new Map(),engines=new Map();
    for(const line of text.split("\n")){
        const m=line.match(/^(drm-driver|drm-client-id|drm-pdev):[ \t]*(\S+)[ \t]*$/);
        if(m){
            if(fields.has(m[1])&&fields.get(m[1])!==m[2])return null;
            fields.set(m[1],m[2]);continue;
        }
        const e=line.match(/^drm-engine-([A-Za-z0-9_-]{1,48}):[ \t]*([0-9]{1,20})[ \t]+ns[ \t]*$/);
        if(e){
            const n=uint(e[2]);
            if(n!==null)engines.set(e[1],engines.has(e[1])&&engines.get(e[1])>n?engines.get(e[1]):n);
        }
    }
    const driver=fields.get("drm-driver"),id=uint(fields.get("drm-client-id")),device=fields.get("drm-pdev")||"";
    if(!driver||!/^[A-Za-z0-9_-]{1,48}$/.test(driver)||id===null||
       (device&&!/^[0-9a-fA-F]{4}:[0-9a-fA-F]{2}:[0-9a-fA-F]{2}\.[0-7]$/.test(device))||!engines.size)return null;
    // The key is private; identical descriptors share a client. Without pdev,
    // the kernel requires a globally unique client ID.
    return {key:JSON.stringify([driver,device.toLowerCase(),String(id)]),engines};
}
function mergeClient(clients,client){
    if(!client)return;
    let target=clients.get(client.key);
    if(!target){target=new Map();clients.set(client.key,target);}
    for(const [engine,n] of client.engines)
        if(!target.has(engine)||n>target.get(engine))target.set(engine,n);
}
function readGraphics(pid,readProcess){
    const before=readProcess(pid),clients=new Map();let omitted=0;
    try{
        const dir="/proc/"+pid+"/fdinfo";
        const fds=fs.readdirSync(dir).filter(x=>/^[0-9]+$/.test(x));
        omitted+=Math.max(0,fds.length-256);
        for(const fd of fds.slice(0,256)){
            try{mergeClient(clients,parseDrm(bounded(path.join(dir,fd))));}
            catch{omitted++;}
        }
    }catch{omitted++;}
    const after=readProcess(pid);
    if(before.start!==after.start)throw Error("identidad modificada");
    return {start:after.start,clients,omitted};
}
function summarizeGraphics(samples){
    let high=new Map(),matched=0,unmatched=0,regressed=0;
    const totals=new Map();
    for(const sample of samples){
        const next=new Map();
        for(const [client,engines] of sample.clients){
            const prev=high.get(client),retained=new Map();
            for(const [name,n] of engines){
                const p=prev?.get(name);
                if(p===undefined){
                    if(high.size||sample!==samples[0])unmatched++;
                    retained.set(name,n);continue;
                }
                if(n<p){regressed++;retained.set(name,p);continue;}
                retained.set(name,n);
                const row=totals.get(name)||{ns:0n,intervals:0};
                row.ns+=n-p;row.intervals++;matched++;totals.set(name,row);
            }
            next.set(client,retained);
        }
        for(const [client,engines] of high)
            for(const name of engines.keys())if(!next.get(client)?.has(name))unmatched++;
        high=next;
    }
    return {supportedSamples:samples.filter(s=>s.clients.size>0).length,
        omittedFdinfoReads:samples.reduce((n,s)=>n+s.omitted,0),matchedEngineIntervals:matched,
        unmatchedEngineIntervals:unmatched,counterRegressions:regressed,
        engines:Array.from(totals,([engine,r])=>({engine,busyMs:Number(r.ns)/1e6,matchedIntervals:r.intervals}))
            .sort((a,b)=>a.engine.localeCompare(b.engine))};
}
// Only top-level package zones. Do not sum zones: different backends can
// expose the same package, and package/child counters overlap.
function readEnergy(root="/sys/class/powercap"){
    const zones=new Map(),candidates=new Set();let omitted=0;
    try{
        const names=fs.readdirSync(root);
        for(const name of names.slice(0,64)){
            if(/^[A-Za-z0-9_-]+:[0-9]+$/.test(name))candidates.add(path.join(root,name));
            else if(/^[A-Za-z0-9_-]+$/.test(name)){
                try{for(const child of fs.readdirSync(path.join(root,name)).slice(0,64))
                    if(/^[A-Za-z0-9_-]+:[0-9]+$/.test(child))candidates.add(path.join(root,name,child));}
                catch{/* optional control type */}
            }
        }
        omitted+=Math.max(0,names.length-64);
    }catch{return {zones,omitted:1};}
    const seen=new Set();
    for(const candidate of candidates){
        if(seen.size>=16){omitted++;continue;}
        try{
            const real=fs.realpathSync(candidate);
            if(seen.has(real))continue;
            const name=bounded(path.join(real,"name"),256).trim();
            if(!/^package-[0-9]+$/.test(name))continue;
            seen.add(real);
            const energy=uint(bounded(path.join(real,"energy_uj"),256).trim());
            const range=uint(bounded(path.join(real,"max_energy_range_uj"),256).trim());
            if(energy===null||range===null||range===0n||energy>=range){omitted++;continue;}
            zones.set(real,{energy,range});
        }catch{omitted++;}
    }
    return {zones,omitted};
}
function summarizeEnergy(samples){
    const totals=new Map();let unmatched=0,discontinuities=0;
    for(let i=1;i<samples.length;i++){
        const a=samples[i-1],b=samples[i],ms=b.ms-a.ms;
        for(const [key,z] of b.zones){
            const prev=a.zones.get(key);
            if(!prev){unmatched++;continue;}
            // A lower value may be wrap OR reset. Never guess which.
            if(ms<=0||z.range!==prev.range||z.energy<prev.energy){discontinuities++;continue;}
            const row=totals.get(key)||{uj:0n,ms:0,intervals:0};
            row.uj+=z.energy-prev.energy;row.ms+=ms;row.intervals++;totals.set(key,row);
        }
        for(const key of a.zones.keys())if(!b.zones.has(key))unmatched++;
    }
    return {scope:"package_zones_not_processes",supportedSamples:samples.filter(s=>s.zones.size>0).length,
        omittedReads:samples.reduce((n,s)=>n+s.omitted,0),unmatchedZoneIntervals:unmatched,discontinuities,
        zones:Array.from(totals.values(),(z,i)=>({label:"package-zone-"+(i+1),matchedIntervals:z.intervals,
            observedDurationMs:Math.round(z.ms),energyJoules:Number(z.uj)/1e6,meanWatts:Number(z.uj)/(1000*z.ms)}))};
}
module.exports={parseDrm,mergeClient,readGraphics,summarizeGraphics,readEnergy,summarizeEnergy};
