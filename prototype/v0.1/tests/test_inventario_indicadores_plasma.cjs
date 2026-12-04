#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const {inventory,parseIds,parseBus} = require("../scripts/inventario_indicadores_plasma.cjs");
const calls=[];
const rows=inventory((command,args)=>{
    calls.push([command,args]);
    if(command==="kpackagetool6") return "org.kde.plasma.bluetooth\norg.kde.plasma.battery\norg.kde.plasma.bluetooth.other\n";
    if(args[0]==="--system") return "org.bluez 1 bluez\norg.freedesktop.UPower 2 upower\n";
    return "org.freedesktop.Notifications 3 plasmashell\n";
});
assert.equal(rows.length,6);
assert.equal(rows.find(x=>x.label==="Bluetooth").listed,true);
assert.equal(rows.find(x=>x.label==="Bluetooth").running,true);
assert.equal(rows.find(x=>x.label==="Batería").listed,true);
assert.equal(rows.find(x=>x.label==="Notificaciones").running,true);
assert.equal(rows.find(x=>x.label==="Notificaciones").listed,false);
assert.equal(rows.find(x=>x.label==="Portapapeles").running,false);
assert.equal(calls.length,3);
assert.ok(inventory(()=>null).every(x=>x.listed===null&&x.running===null));
assert.equal(parseIds("org.kde.plasma.bluetooth.other").has("org.kde.plasma.bluetooth"),false);
assert.equal(parseBus("org.bluez.other 1").has("org.bluez"),false);
assert.equal(parseBus(null),null);
console.log("OK: inventario de seis componentes, coincidencias exactas, errores y ausencia de consultas privadas.");
