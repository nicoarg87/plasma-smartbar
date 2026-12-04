#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Inventario no destructivo. No inicia applets ni consulta contenido privado.
const {spawnSync} = require("node:child_process");
const indicators = Object.freeze([
    {id:"org.kde.plasma.networkmanagement", label:"Wi-Fi / redes", bus:"system", service:"org.freedesktop.NetworkManager"},
    {id:"org.kde.plasma.bluetooth", label:"Bluetooth", bus:"system", service:"org.bluez"},
    {id:"org.kde.plasma.clipboard", label:"Portapapeles", bus:"user", service:"org.kde.klipper"},
    {id:"org.kde.plasma.notifications", label:"Notificaciones", bus:"user", service:"org.freedesktop.Notifications"},
    {id:"org.kde.plasma.battery", label:"Batería", bus:"system", service:"org.freedesktop.UPower"},
    {id:"org.kde.plasma.brightness", label:"Brillo", bus:"user", service:"org.kde.Solid.PowerManagement"}
]);
function run(command,args) {
    const result = spawnSync(command,args,{encoding:"utf8",timeout:6000,maxBuffer:1024*1024,
        env:{...process.env,LC_ALL:"C"}});
    return result.status === 0 && !result.error ? result.stdout : null;
}
function parseIds(output) {
    if (typeof output !== "string") return null;
    return new Set(output.split(/\s+/).filter(x => /^org\.kde\.plasma\.[A-Za-z0-9_.-]+$/.test(x)));
}
function parseBus(output) {
    if (typeof output !== "string") return null;
    return new Set(output.split(/\r?\n/).map(line => line.trim().split(/\s+/)[0]).filter(Boolean));
}
function inventory(exec=run) {
    const packages = parseIds(exec("kpackagetool6",["--type","Plasma/Applet","--list"]));
    const buses = {};
    for (const bus of ["user","system"])
        buses[bus] = parseBus(exec("busctl",["--"+bus,"--no-pager","--no-legend","--acquired","list"]));
    return indicators.map(item => ({
        id:item.id, label:item.label,
        listed: packages === null ? null : packages.has(item.id),
        service:item.service,
        running: buses[item.bus] === null ? null : buses[item.bus].has(item.service)
    }));
}
module.exports={inventory,parseIds,parseBus};
if(require.main===module) {
    console.log("SmartBar: inventario de componentes KDE (solo lectura)");
    for (const item of inventory()) {
        const flag = value => value === null ? "no comprobado" : value ? "sí" : "no listado";
        console.log(item.label+" | "+item.id+" | applet: "+flag(item.listed)+
            " | servicio activo: "+flag(item.running));
    }
    console.log("Un applet no listado puede estar compilado o instalado por otra vía; un servicio no activo no demuestra ausencia de hardware.");
}
