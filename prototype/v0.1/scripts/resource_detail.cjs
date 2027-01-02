"use strict";
// SPDX-License-Identifier: MIT
// Opt-in proportional memory and thread activity. No raw names, TIDs or paths in report.
// Name hints are deliberately limited to exact known Qt labels, not proof of identity.
const fs=require("node:fs");
const {performance}=require("node:perf_hooks");
function parsePss(text){
    const matches=[...text.matchAll(/^Pss:\s+(\d+) kB\s*$/gm)];
    if(matches.length!==1) return null;
    const bytes=Number(matches[0][1])*1024;
    return Number.isSafeInteger(bytes)?bytes:null;
}
// The already-read stat contains comm between its first opening and final closing
// parentheses. Qt can assign a QThread name on Linux; names can be truncated,
// duplicated or changed. Never return or retain the raw name.
function threadCategoryHint(statText,main=false){
    if(main) return "main";
    const begin=statText.indexOf(" (");
    if(begin<1||!/^\d+$/.test(statText.slice(0,begin)))return "unknown";
    const end=statText.lastIndexOf(")");
    if(end<=begin+2||statText[end+1]!==" ")return "unknown";
    const name=statText.slice(begin+2,end);
    if(name==="QSGRenderThread")return "qt_scenegraph_render_hint";
    if(name==="QQmlThread")return "qt_qml_worker_hint";
    return "unknown";
}
// Accept only the fixed enum, even if a caller supplies fabricated detail rows.
// A name change (or missing hint) makes that thread unknown for the report.
function stableThreadHint(old,next){
    if(next.main===true)return "main";
    const hint=next.categoryHint;
    return old.categoryHint===hint&&
        (hint==="qt_scenegraph_render_hint"||hint==="qt_qml_worker_hint")?hint:"unknown";
}
function readDetail(pid,parseStat){
    const dir="/proc/"+pid;
    const owner=fs.statSync(dir);
    if(owner.uid!==process.getuid()) throw Error("proceso de otro usuario");
    const start=parseStat(fs.readFileSync(dir+"/stat","utf8")).start;
    let pss=null;
    try{pss=parsePss(fs.readFileSync(dir+"/smaps_rollup","utf8"));}catch{}
    const threads=new Map();
    let omitted=0;
    const ids=fs.readdirSync(dir+"/task").filter(x=>/^\d+$/.test(x)).sort((a,b)=>Number(a)-Number(b));
    for(const id of ids.slice(0,256)){
        try{
            const statText=fs.readFileSync(dir+"/task/"+id+"/stat","utf8");
            const v=parseStat(statText),main=Number(id)===pid;
            threads.set(id+":"+v.start,{ticks:v.ticks,ms:performance.now(),main,categoryHint:threadCategoryHint(statText,main)});
        }catch{omitted++;}
    }
    omitted+=Math.max(0,ids.length-256);
    const after=fs.statSync(dir);
    if(after.uid!==owner.uid||after.ino!==owner.ino||after.dev!==owner.dev||
       parseStat(fs.readFileSync(dir+"/stat","utf8")).start!==start)throw Error("identidad modificada");
    return {start,pss,threads,omitted};
}
function summarizeDetail(samples,hz){
    const pss=samples.map(s=>s.pss).filter(x=>Number.isSafeInteger(x)&&x>=0);
    const aggregate=new Map();
    let unmatched=0;
    for(let i=1;i<samples.length;i++){
        const prev=samples[i-1].threads, next=samples[i].threads;
        for(const [key,v] of next){
            const old=prev.get(key);
            if(!old||v.ticks<old.ticks||v.ms<=old.ms){unmatched++;continue;}
            const hint=stableThreadHint(old,v);
            const row=aggregate.get(key)||{main:v.main,ticks:0n,ms:0,intervals:0,categoryHint:hint};
            if(row.categoryHint!==hint)row.categoryHint="unknown";
            row.ticks+=v.ticks-old.ticks;row.ms+=v.ms-old.ms;row.intervals++;
            aggregate.set(key,row);
        }
        for(const key of prev.keys())if(!next.has(key))unmatched++;
    }
    const rows=[...aggregate.values()].sort((a,b)=>a.main===b.main?(a.ticks>b.ticks?-1:a.ticks<b.ticks?1:0):a.main?-1:1);
    const round=x=>Number(x.toFixed(3));
    return {pssSamples:pss.length,pssMeanBytes:pss.length?Math.round(pss.reduce((a,b)=>a+b,0)/pss.length):null,
        pssPeakBytes:pss.length?Math.max(...pss):null,
        threadPeakCount:Math.max(...samples.map(s=>s.threads.size+s.omitted)),
        threadOmittedReads:samples.reduce((a,s)=>a+s.omitted,0),unmatchedThreadIntervals:unmatched,
        observedThreads:rows.length,threads:rows.slice(0,8).map((r,i)=>({role:r.main?"main":"worker",ordinal:i+1,categoryHint:r.categoryHint,
            observedIntervals:r.intervals,observedMs:Math.round(r.ms),cpuMeanPercent:round(Number(r.ticks)*100000/(hz*r.ms))})),
        additionalThreads:Math.max(0,rows.length-8)};
}
module.exports={parsePss,readDetail,summarizeDetail,threadCategoryHint};
