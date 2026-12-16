"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const {review}=require("../scripts/revisar_informe_local.cjs");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-recover-"));
const root=path.join(temp,"plasma-smartbar/ensayos"),name="sesion-20261216-123456-abcdefgh";
const dir=path.join(root,name),report=path.join(dir,"informe-local.json");
const cli=path.resolve(__dirname,"../scripts/revisar_informe_local.cjs");
const lock=path.join(root,".islas-juntas.lock");
const env={...process.env,XDG_STATE_HOME:temp};
const write=(f,s)=>fs.writeFileSync(path.join(dir,f),s,{mode:0o600});
function run(locked=true){
    const r=locked?spawnSync("bash",["-c",'exec 9>"$1"; flock -n 9 && "$2" "$3" --recuperar-cierre-previo',"_",lock,process.execPath,cli],{env,encoding:"utf8",timeout:5000}):
        spawnSync(process.execPath,[cli,"--recuperar-cierre-previo"],{env,encoding:"utf8",timeout:5000});
    assert.equal(r.status,0,r.stderr);
}
try{
    fs.mkdirSync(dir,{recursive:true,mode:0o700});
    fs.writeFileSync(path.join(root,"ultima_sesion.txt"),dir+"\n",{mode:0o600});
    write("soledad.log","private-content");
    run();assert(!fs.existsSync(report)); // historical session
    write("inicio-supervisor.txt","started-v1\n");
    run(false);assert(!fs.existsSync(report)); // no lock
    const held=spawnSync("flock",["-n",lock,"bash","-c",'exec 9>"$1"; "$2" "$3" --recuperar-cierre-previo',"_",lock,process.execPath,cli],{env,encoding:"utf8",timeout:5000});
    assert.equal(held.status,0,held.stderr);assert(!fs.existsSync(report)); // other open description
    write("fin-supervisor.txt","finished-v1\n");run();assert(!fs.existsSync(report));
    fs.unlinkSync(path.join(dir,"fin-supervisor.txt"));
    write("informe-local.json","existing");run();assert.equal(fs.readFileSync(report,"utf8"),"existing");
    fs.unlinkSync(report);
    run();
    const bytes=fs.readFileSync(report,"utf8"),data=JSON.parse(bytes);
    assert.equal(data.supervisorObservation.reason,"completion_not_recorded");
    assert.equal(data.incident.scope,"unknown");assert.equal(data.incident.signal,null);
    assert.equal(data.incident.signature,null);assert.equal(data.incident.structuredDetailAvailable,false);
    assert.equal(fs.statSync(report).mode&0o777,0o600);
    assert(!bytes.includes("private-content"));assert(!bytes.includes(temp));
    assert(review(root,name).text.includes("Informe local (JSON completo)"));
    assert(!review(root,name).text.includes("private-content"));
    run();assert.equal(fs.readFileSync(report,"utf8"),bytes);
    assert.equal(fs.readFileSync(path.join(dir,"soledad.log"),"utf8"),"private-content");
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log("SUPERVISOR_RECOVERY: informe mínimo desconocido, lock real, sesiones históricas y cierres normales excluidos, sin sobrescritura ni datos privados.");
