"use strict";
// SPDX-License-Identifier: MIT
// Execute the actual QML refresh function in Node with real local fixture reads.
// This is not a Qt/Wayland benchmark; no user profile is opened.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const vm=require("node:vm");
const {performance}=require("node:perf_hooks");
const ui=path.join(__dirname,"../package/contents/ui");
const qml=fs.readFileSync(path.join(ui,"RuntimeAppearanceBridge.qml"),"utf8");
const js=fs.readFileSync(path.join(ui,"RuntimeAppearance.js"),"utf8").replace(/^\.pragma library\s*/,"");
const start=qml.indexOf("    function refresh() {");
const end=qml.indexOf("    function commitPatch(",start);
assert.ok(start>=0&&end>start);
assert.match(qml,/interval:\s*1750/);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-appearance-"));
const file=path.join(dir,"fixture.json");
try{
    for(const size of [10000,190000]){
        const counts={reads:0,bytes:0,parses:0,applies:0,writes:0,warnings:0};
        const ctx=vm.createContext({console:{log(){},warn(){counts.warnings++;}}});
        vm.runInContext(js,ctx);
        const runtime={parse(raw){counts.parses++;return ctx.parse(raw);},applyToBar(bar,values){counts.applies++;return ctx.applyToBar(bar,values);}};
        const target=new Proxy({soledadColor:"#000000",soledadOpacity:0.5,autoCollapseTray:true},{
            set(obj,key,value){counts.writes++;obj[key]=value;return true;}
        });
        Object.assign(ctx,{RuntimeAppearance:runtime,target,appearanceActive:true,previousJson:"",warnedMissingProfile:false,backend:{
            readAppearanceJson(){counts.reads++;try{const raw=fs.readFileSync(file,"utf8");counts.bytes+=Buffer.byteLength(raw);return raw;}catch{return "";}}
        }});
        vm.runInContext(qml.slice(start,end),ctx);
        const write=(color)=>fs.writeFileSync(file,JSON.stringify({demoSoledadColor:color,demoSoledadOpacity:0.6,demoAutoCollapseTray:false,padding:"x".repeat(size)}));
        write("#123456");
        ctx.refresh();
        assert.equal(target.soledadColor,"#123456");assert.equal(target.soledadOpacity,0.6);assert.equal(target.autoCollapseTray,false);
        const initial={...counts};
        const iterations=1000;
        const time=performance.now();
        for(let i=0;i<iterations;i++)ctx.refresh();
        const elapsed=performance.now()-time;
        const delta=Object.fromEntries(Object.keys(counts).map(k=>[k,counts[k]-initial[k]]));
        assert.equal(delta.reads,iterations);assert.equal(delta.parses,0);assert.equal(delta.applies,0);assert.equal(delta.writes,0);
        assert.ok(delta.bytes>=size*iterations);
        console.log("APPEARANCE_IDLE "+JSON.stringify({fixtureBytes:fs.statSync(file).size,iterations,elapsedMs:Number(elapsed.toFixed(3)),meanUs:Number((elapsed*1000/iterations).toFixed(3)),...delta}));
        write("#abcdef");ctx.refresh();assert.equal(target.soledadColor,"#abcdef");
        assert.equal(counts.applies,initial.applies+1);
        fs.unlinkSync(file);ctx.refresh();ctx.refresh();
        assert.equal(counts.warnings,1);assert.equal(target.soledadColor,"#abcdef");
        fs.writeFileSync(file,"invalid");ctx.refresh();assert.equal(target.soledadColor,"#abcdef");
        write("#123456");ctx.refresh();assert.equal(target.soledadColor,"#123456");
        assert.equal(counts.applies,initial.applies+2);
    }
}finally{fs.rmSync(dir,{recursive:true,force:true});}
