#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Contrato de transporte: no usa bus real ni ejecuta acciones.
const assert = require("node:assert/strict");
const {createReader} = require("../scripts/sni_dbusmenu_reader.js");
const watcher="org.kde.StatusNotifierWatcher", service="org.kde.kmix",
    itemPath="/StatusNotifierItem", menuPath="/MenuBar";
const rawId=service+itemPath;
const layout=JSON.stringify({type:"u(ia{sv}av)",data:[3,[0,{},[
    {type:"(ia{sv}av)",data:[7,{label:{type:"s",data:"Volumen"}},[]]}
]]]});
function mock(opts={}) {
    const calls=[], counts={};
    const query=async (args,timeout)=>{
        assert(timeout>0 && timeout<=2800);
        calls.push(args);
        const key=args.includes("GetNameOwner") ? "owner:"+args.at(-1)
            : args.at(-1)==="RegisteredStatusNotifierItems" ? "members"
            : args.at(-1)==="Menu" ? "menu" : "layout";
        counts[key]=(counts[key]||0)+1;
        const n=counts[key];
        if(opts.override) {
            const result=opts.override(key,n,args);
            if(result!==undefined) return result;
        }
        if(key==="owner:"+watcher) return 's ":1.10"';
        if(key==="owner:"+service || key==="owner::1.54") return 's ":1.54"';
        if(key==="members") {
            assert.equal(args[1],":1.10");
            return 'as 1 "'+(opts.registered||rawId)+'"';
        }
        if(key==="menu") {
            assert.equal(args[1],":1.54");
            assert.equal(args[2],itemPath);
            return 'o "/MenuBar"';
        }
        if(key==="layout") {
            assert.deepEqual(args,["--json=short","call",":1.54",menuPath,
                "com.canonical.dbusmenu","GetLayout","iias","0","1","6",
                "label","enabled","visible","type","children-display","icon-name"]);
            return layout;
        }
        return null;
    };
    return {read:createReader(query),calls};
}
(async()=>{
    let m=mock();
    const ok=await m.read(rawId);
    assert.deepEqual(ok.identity,{service:":1.54",itemPath,menuPath});
    assert.equal(ok.layout.entries[0].label,"Volumen");
    assert.equal(ok.policy.revision,3);
    assert.equal(m.calls.length,9);
    m=mock({registered:":1.54"+itemPath});
    assert.equal((await m.read(":1.54"+itemPath)).identity.service,":1.54");
    for(const [name,override] of [
        ["baja del indicador",(k,n)=>k==="members"&&n===2?'as 0':undefined],
        ["propietario del watcher cambiado",(k,n)=>k==="owner:"+watcher&&n===2?'s ":1.11"':undefined],
        ["propietario del ítem cambiado",(k,n)=>k==="owner:"+service&&n===2?'s ":1.55"':undefined],
        ["menú cambiado",(k,n)=>k==="menu"&&n===2?'o "/Otro"':undefined],
        ["menú ausente",(k)=>k==="menu"?'o "/"':undefined],
        ["layout malformado",(k)=>k==="layout"?"{}":undefined],
        ["timeout",(k)=>k==="layout"?null:undefined],
        ["registro malformado",(k)=>k==="members"?'as 1 "'+rawId+'" basura':undefined],
        ["respuesta demasiado grande",(k)=>k==="layout"?"x".repeat(131073):undefined]
    ]){
        m=mock({override});
        assert.equal(await m.read(rawId),null,name);
        assert(!m.calls.some(a=>a.some(v=>["Event","Activate","ContextMenu","RegisterStatusNotifierHost"].includes(v))));
    }
    m=mock({registered:"org.kde.otro"+itemPath});
    assert.equal(await m.read(rawId),null);
    assert.equal(m.calls.length,2);
    m=mock();
    assert.equal(await m.read("--bad"),null);
    assert.equal(m.calls.length,0);
    console.log("OK: lector SNI aislado, 13 escenarios de identidad, registro, menú y límites; sin acciones.");
})().catch(error=>{console.error(error);process.exitCode=1;});
