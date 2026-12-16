// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict");
const {diagnose,probeBridge}=require("../scripts/diagnosticar_menu_steam.cjs");
const {createReader}=require("../scripts/sni_dbusmenu_reader.js");
const w="org.kde.StatusNotifierWatcher", id=":1.54/StatusNotifierItem";
const layout=JSON.stringify({type:"u(ia{sv}av)",data:[1,[0,{},[{type:"(ia{sv}av)",data:[7,{label:{type:"s",data:"PRIVATE_LABEL"}},[]]}]]]});
function mock(mode){
    const calls=[],out=[];
    let owners=0;
    const ask=async a=>{
        calls.push(a);
        if(a.includes("GetNameOwner")){
            if(a.at(-1)===w) return 's ":1.10"';
            if(mode==="changed"&&++owners>1) return 's ":1.55"';
            return 's ":1.54"';
        }
        if(a.at(-1)==="RegisteredStatusNotifierItems") return mode==="missing-watcher"?null:'as 1 "'+id+'"';
        if(a.at(-1)==="Id") return mode==="not-steam"?'s "other"':'s "Steam"';
        if(a.at(-1)==="Menu") return mode==="no-menu"?'o "/"':'o "/MenuBar"';
        if(a.includes("GetLayout")) return mode==="transport"?null:mode==="decode"?"{}":layout;
        throw Error("unexpected request");
    };
    return {ask,calls,out};
}
(async()=>{
    for(const [mode,stage,code] of [["ok","ok",0],["no-menu","ruta-menu",4],["transport","get-layout",4],["decode","decodificacion",4],["changed","revalidacion",4],["not-steam","identidad no determinada",4],["missing-watcher","watcher no consultable",4]]){
        const m=mock(mode);
        assert.equal(await diagnose(m.ask,s=>m.out.push(s)),code,mode);
        assert(m.out.join("\n").includes(stage),mode);
        assert(!m.out.join("\n").includes("PRIVATE_LABEL"));
        assert(!m.calls.some(a=>a.some(x=>["Event","Activate","ContextMenu","AboutToShow","RegisterStatusNotifierHost"].includes(x))));
        if(code===0) assert(m.out.join("\n").includes("opciones=1 visibles=1 submenus=0"));
    }
    const m=mock("ok");
    assert.equal(await diagnose(m.ask,s=>m.out.push(s),(actual,output)=>{assert.equal(actual,id);output("bridge");return 0;}),0);
    assert(m.out.includes("bridge"));
    assert(!m.calls.some(a=>a.includes("GetLayout")));
    for(const [line,error,expected,code] of [
        ["Steam Qt: transporte=ok opciones=16 visibles=16 array_original=true",null,"Steam Qt: transporte=ok opciones=16 visibles=16 array_original=true",0],
        ["Steam Qt: transporte=fallo opciones=0 visibles=0 array_original=false",Error("exit"),"Steam Qt: transporte=fallo opciones=0 visibles=0 array_original=false",4],
        ["Steam Qt: transporte=no-disponible",null,"Steam Qt: transporte=no-disponible",4],
        ["PRIVATE_LABEL",null,"Steam Qt: diagnóstico de transporte no disponible",4]
    ]){
        const out=[];
        const probe=probeBridge("binary","helper",(_bin,_args,_opts,done)=>done(error,line+"\n"));
        assert.equal(await probe(id,x=>out.push(x)),code);
        assert.deepEqual(out,[expected]);
    }
    let stage;
    assert.equal(await createReader(()=>{throw Error("no query")},s=>{stage=s})("--bad"),null);
    assert.equal(stage,"identificador");
    console.log("OK: diagnóstico Steam, siete escenarios, solo lectura y sin datos de menú privados.");
})().catch(e=>{console.error(e);process.exitCode=1;});
