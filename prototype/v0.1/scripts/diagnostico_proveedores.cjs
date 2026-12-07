"use strict";
// SPDX-License-Identifier: MIT
// Observaciones de diagnóstico local, no causas de caída ni texto de logs.
const path=require("node:path");
const {readLocal}=require("./revisar_informe_local.cjs");
const providers=Object.freeze({Bluetooth:"bluetooth",redes:"network",portapapeles:"clipboard"});
const states=new Set(["disabled","unknown","present","service_unavailable","detection_error"]);
const audioStates=new Set(["service_lost","service_unavailable","detection_error","connection_timeout","read_timeout","write_timeout"]);
const prefix=/^\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}\] (info|warning): (?:default: )?(SmartBar .*)$/;
function parseProviderLog(text,scope,truncated=false) {
    if(typeof text!=="string"||!["soledad","malvina"].includes(scope)) return [];
    const lines=text.split("\n");
    // No interpretar fragmentos de líneas en los límites del tramo leído.
    if(truncated) lines.shift();
    lines.pop();
    const latest=new Map();
    for(const line of lines) {
        if(line.length>256) continue;
        const m=prefix.exec(line);
        if(!m) continue;
        let module,state;
        const detector=/^SmartBar (Bluetooth|redes|portapapeles): deteccion= "([a-z_]+)"$/.exec(m[2]);
        if(m[1]==="info"&&detector) {
            module=providers[detector[1]]; state=detector[2];
            if(!states.has(state)&&!(module==="bluetooth"&&state==="absent")) continue;
        } else if(m[1]==="info"&&m[2].startsWith("SmartBar applets: ")) {
            module="applet";
            if(m[2]==="SmartBar applets: configuracion= unavailable") state="configuration_unavailable";
            else if(m[2]==="SmartBar applets: configuracion= read_error") state="configuration_read_error";
            else {
                const inventory=/^SmartBar applets: accesos disponibles= (\d{1,2}) metadata no disponible= (\d{1,2}) metadata invalida= (\d{1,2}) sin ejecutable= (\d{1,2})$/.exec(m[2]);
                if(!inventory) continue;
                const counts=inventory.slice(1).map(Number);
                // Current inventory has 17 fixed entries; never copy counts or identifiers.
                if(counts.reduce((sum,n)=>sum+n,0)>17) continue;
                state=counts[2]>0?"inventory_invalid_metadata":counts[1]>0||counts[3]>0?"inventory_limited":"inventory_observed";
            }
        } else if(m[1]==="info"&&m[2]==="SmartBar SNI: observador de solo lectura habilitado") {
            module="sni"; state="observer_enabled";
        } else if(m[1]==="warning"&&m[2]==="SmartBar SNI: Qt6/DBus no disponible; se conserva la bandeja de muestra") {
            // This startup message does not establish whether the bus or the build is missing.
            module="sni"; state="observer_unavailable";
        } else {
            module="audio";
            if(m[1]==="info"&&m[2]==="SmartBar audio: proveedor de reproducción conectado") state="ready";
            else if(m[1]==="warning"&&m[2]==="SmartBar audio: dependency_missing; compilado sin libpulse; controles no disponibles") state="dependency_missing";
            else if(m[1]==="warning"&&m[2]==="SmartBar audio: detection_error (mainloop)") state="detection_error";
            else {
                const a=/^SmartBar audio: estado= "([a-z_]+)"$/.exec(m[2]);
                if(m[1]!=="warning"||!a||!audioStates.has(a[1])) continue;
                state=a[1];
            }
        }
        latest.set(module,{scope,module,state});
    }
    return [...latest.values()];
}
function collectProviderObservations(sessionDir) {
    if(typeof sessionDir!=="string") return [];
    const out=[];
    for(const scope of ["soledad","malvina"]) {
        const data=readLocal(path.join(sessionDir,scope+".log"),true);
        if(data) out.push(...parseProviderLog(data.text,scope,data.truncated));
    }
    return out;
}
module.exports={parseProviderLog,collectProviderObservations};
