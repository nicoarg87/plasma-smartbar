#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const {createDispatcher}=require("../scripts/sni_dbusmenu_dispatch.js");
const identity={service:":1.54",itemPath:"/StatusNotifierItem",menuPath:"/MenuBar"};
const registeredId="org.kde.kmix/StatusNotifierItem";
const row={id:7,label:"_Silenciar",enabled:true,visible:true,submenu:false,type:""};
const original={...identity,revision:3,entries:[row]};
const fresh=(patch={},idPatch={},revision=3)=>({identity:{...identity,...idPatch},layout:{revision,entries:[{...row,...patch}]}});
(async()=>{
    const calls=[];
    const send=async args=>{calls.push(args);return true;};
    const dispatch=answer=>createDispatcher(async id=>{assert.equal(id,registeredId);return answer;},send);
    assert.equal(await dispatch(fresh())(registeredId,original,7),true);
    assert.deepEqual(calls[0],["call",":1.54","/MenuBar","com.canonical.dbusmenu","Event","isvu","7","clicked","i","0","0"]);
    for(const answer of [null,fresh({enabled:false}),fresh({visible:false}),fresh({submenu:true}),fresh({type:"separator"}),fresh({type:"custom"}),fresh({label:"Otro"}),fresh({}, {service:":1.55"}),fresh({}, {menuPath:"/Otro"}),fresh({}, {itemPath:"/Otro"}),fresh({}, {},4),{identity,layout:{revision:3,entries:[]}}]){
        assert.equal(await dispatch(answer)(registeredId,original,7),false);
    }
    assert.equal(await dispatch(fresh())(registeredId,original,8),false);
    assert.equal(await dispatch(fresh())(registeredId,{...original,entries:[{...row,enabled:false}]},7),false);
    assert.equal(await dispatch(fresh())(registeredId,original,"7"),false);
    assert.equal(calls.length,1);
    let count=0;
    assert.equal(await createDispatcher(async()=>fresh(),async()=>{count++;return false;})(registeredId,original,7),false);
    assert.equal(count,1);
    console.log("OK: despacho SNI, 17 escenarios, destino fijo, revalidación y ningún reintento.");
})().catch(e=>{console.error(e);process.exitCode=1;});
