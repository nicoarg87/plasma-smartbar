#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const {snapshot, eligible} = require("../scripts/sni_dbusmenu_action_policy.js");
const identity = {service:":1.54",itemPath:"/StatusNotifierItem",menuPath:"/MenuBar"};
const layout = {revision:3,entries:[
    {id:7,enabled:true,visible:true,submenu:false,type:""},
    {id:8,enabled:false,visible:true,submenu:false,type:""},
    {id:9,enabled:true,visible:false,submenu:false,type:""},
    {id:10,enabled:true,visible:true,submenu:true,type:""},
    {id:11,enabled:true,visible:true,submenu:false,type:"separator"}
]};
const state=snapshot(layout,identity);
const check=(name,fn)=>{fn();console.log("PASS "+name)};
check("opción habilitada con identidad y revisión vigentes",()=>assert.equal(eligible(state,{id:7,revision:3},{...identity,revision:3}),true));
check("denegar opción inhabilitada",()=>assert.equal(eligible(state,{id:8,revision:3},{...identity,revision:3}),false));
check("denegar opción oculta",()=>assert.equal(eligible(state,{id:9,revision:3},{...identity,revision:3}),false));
check("denegar abrir submenú como evento",()=>assert.equal(eligible(state,{id:10,revision:3},{...identity,revision:3}),false));
check("denegar separador",()=>assert.equal(eligible(state,{id:11,revision:3},{...identity,revision:3}),false));
check("denegar ID no anunciado",()=>assert.equal(eligible(state,{id:12,revision:3},{...identity,revision:3}),false));
check("denegar revisión del menú obsoleta",()=>assert.equal(eligible(state,{id:7,revision:3},{...identity,revision:4}),false));
check("denegar revisión del pedido obsoleta",()=>assert.equal(eligible(state,{id:7,revision:2},{...identity,revision:3}),false));
check("denegar identidad de servicio cambiada",()=>assert.equal(eligible(state,{id:7,revision:3},{...identity,service:":1.55",revision:3}),false));
check("denegar objeto de menú cambiado",()=>assert.equal(eligible(state,{id:7,revision:3},{...identity,menuPath:"/Other",revision:3}),false));
check("rechazar identidad inválida",()=>assert.throws(()=>snapshot(layout,{...identity,menuPath:"/Menu/../bad"})));
check("rechazar IDs duplicados",()=>assert.throws(()=>snapshot({revision:3,entries:[layout.entries[0],layout.entries[0]]},identity)));
check("instantánea inmutable",()=>{assert.equal(Object.isFrozen(state.entries[0]),true);assert.equal(Object.isFrozen(state.entries),true)});
check("aceptar tipo DBusMenu standard explícito",()=> {
    const explicit = snapshot({revision:3,entries:[
        {id:20,enabled:true,visible:true,submenu:false,type:"standard"}
    ]}, identity);
    assert.equal(eligible(explicit,{id:20,revision:3},{...identity,revision:3}),true);
});
check("rechazar tipo DBusMenu desconocido o de proveedor",()=> {
    const custom = snapshot({revision:3,entries:[
        {id:21,enabled:true,visible:true,submenu:false,type:"x-vendor-special"}
    ]}, identity);
    assert.equal(eligible(custom,{id:21,revision:3},{...identity,revision:3}),false);
});
check("no activar tipo standard si tiene submenú",()=> {
    const submenu = snapshot({revision:3,entries:[
        {id:22,enabled:true,visible:true,submenu:true,type:"standard"}
    ]}, identity);
    assert.equal(eligible(submenu,{id:22,revision:3},{...identity,revision:3}),false);
});

console.log("Política SNI aislada: 16 pruebas PASS");
