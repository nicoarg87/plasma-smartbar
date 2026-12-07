// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const {parseProviderLog,collectProviderObservations}=require("../scripts/diagnostico_proveedores.cjs");
const line=(level,msg)=>"[2026-12-07 12:00:00.000] "+level+": "+msg+"\n";
const log=line("info",'SmartBar Bluetooth: deteccion= "absent"')+
    line("info",'SmartBar redes: deteccion= "absent"')+
    line("info",'SmartBar redes: deteccion= "service_unavailable"')+
    line("warning",'SmartBar audio: estado= "read_timeout"')+
    line("info","SmartBar audio: proveedor de reproducción conectado")+
    line("info",'SmartBar portapapeles: deteccion= "detection_error"')+
    line("warning",'SmartBar audio: estado= "PRIVATE_SECRET"')+
    line("info",'SmartBar redes: deteccion= "present" PRIVATE_SECRET')+
    line("info",'some private text SmartBar Bluetooth: deteccion= "present"')+
    '[2026-12-07 12:00:00.000] info: SmartBar Bluetooth: deteccion= "present"';
const expected=[{scope:"soledad",module:"bluetooth",state:"absent"},
    {scope:"soledad",module:"network",state:"service_unavailable"},
    {scope:"soledad",module:"audio",state:"ready"},
    {scope:"soledad",module:"clipboard",state:"detection_error"}];
assert.deepEqual(parseProviderLog(log,"soledad"),expected);
assert.deepEqual(parseProviderLog(log,"unknown"),[]);
assert.deepEqual(parseProviderLog(line("info",'SmartBar Bluetooth: deteccion= "absent"'),"soledad",true),[]);
const inventory=(a,b,c,d)=>line("info","SmartBar applets: accesos disponibles= "+a+" metadata no disponible= "+b+" metadata invalida= "+c+" sin ejecutable= "+d);
const config=state=>line("info","SmartBar applets: configuracion= "+state);
const sniEnabled=line("info","SmartBar SNI: observador de solo lectura habilitado");
const sniUnavailable=line("warning","SmartBar SNI: Qt6/DBus no disponible; se conserva la bandeja de muestra");
for(const [input,state] of [[inventory(0,0,0,0),"inventory_observed"],[inventory(17,0,0,0),"inventory_observed"],
    [inventory(2,1,0,3),"inventory_limited"],[inventory(1,0,2,0),"inventory_invalid_metadata"],
    [config("unavailable"),"configuration_unavailable"],[config("read_error"),"configuration_read_error"]]) {
    assert.deepEqual(parseProviderLog(input,"soledad"),[{scope:"soledad",module:"applet",state}]);
}
assert.deepEqual(parseProviderLog(inventory(17,1,0,0)+inventory(999,0,0,0)+config("PRIVATE_SECRET"),"soledad"),[]);
assert.deepEqual(parseProviderLog(sniEnabled+sniUnavailable,"soledad"),[{scope:"soledad",module:"sni",state:"observer_unavailable"}]);
assert.deepEqual(parseProviderLog(sniEnabled,"malvina"),[{scope:"malvina",module:"sni",state:"observer_enabled"}]);
assert.deepEqual(parseProviderLog(line("info",'SmartBar applet: apertura solicitada "PRIVATE_ID" false'),"soledad"),[]);
assert.deepEqual(parseProviderLog(line("info","SmartBar SNI: observador de solo lectura habilitado PRIVATE_SECRET"),"soledad"),[]);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-provider-"));
try {
    const file=path.join(tmp,"soledad.log");
    fs.writeFileSync(file,log,{mode:0o600});
    fs.symlinkSync(file,path.join(tmp,"malvina.log"));
    assert.deepEqual(collectProviderObservations(tmp),expected);
    fs.chmodSync(file,0o644);
    assert.deepEqual(collectProviderObservations(tmp),[]);
    fs.chmodSync(file,0o600);
    const cli=path.join(__dirname,"../scripts/informe_supervisor.cjs");
    const run=spawnSync(process.execPath,[cli,"unexpected_exit","soledad","42",tmp],{encoding:"utf8",timeout:5000});
    assert.equal(run.status,0,run.stderr);
    const report=JSON.parse(run.stdout);
    assert.equal(report.incident.module,"process");
    assert.equal(report.incident.exitCode,42);
    assert.deepEqual(report.providerObservations,{source:"bounded_local_log_observations",causalAttribution:false,states:expected});
    assert.doesNotMatch(run.stdout,/PRIVATE_SECRET|some private text|2026-12-07/);
    const normal=spawnSync(process.execPath,[cli,"normal_exit","soledad","0",tmp],{encoding:"utf8",timeout:5000});
    assert.equal(normal.status,0,normal.stderr);
    assert.equal(normal.stdout,"");
    assert.equal(fs.readFileSync(file,"utf8"),log);
} finally {fs.rmSync(tmp,{recursive:true,force:true});}
console.log("Observaciones acotadas: estados cerrados, privacidad, no causalidad y CLI real.");
