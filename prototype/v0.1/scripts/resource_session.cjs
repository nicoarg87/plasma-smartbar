"use strict";
// SPDX-License-Identifier: MIT
// Private launch evidence; never emit local PIDs, boot ID or paths in reports.
const fs=require("node:fs"),path=require("node:path");
const digest=(v,n)=>typeof v==="string"&&v.length===n&&/^[a-f0-9]+$/.test(v)?v:null;
const boot=()=>fs.readFileSync("/proc/sys/kernel/random/boot_id","utf8").trim();
function privateDir(dir){
    const st=fs.lstatSync(dir);
    return st.isDirectory()&&st.uid===process.getuid()&&(st.mode&0o077)===0;
}
function sessionDir(targets){
    if(targets.length!==2)throw Error("par inválido");
    const root=fs.realpathSync(path.join(process.env.XDG_STATE_HOME||path.join(process.env.HOME,".local/state"),"plasma-smartbar/ensayos"));
    const dirs=targets.map(t=>{
        const log=fs.readlinkSync("/proc/"+t.pid+"/fd/1");
        if(path.basename(log)!==t.label+".log")throw Error("log distinto");
        const dir=path.dirname(log);
        if(path.dirname(dir)!==root||!/^sesion-[0-9]{8}-[0-9]{6}-[A-Za-z0-9]{8}$/.test(path.basename(dir))||
            !privateDir(dir))throw Error("sesión inválida");
        return dir;
    });
    if(dirs[0]!==dirs[1])throw Error("sesiones distintas");
    return dirs[0];
}
function match(record,targets,hash,bootId){
    if(!record||record.version!==1||record.boot!==bootId||!digest(hash,64)||
       record.artifactSha256!==hash||!Array.isArray(record.targets)||record.targets.length!==2||
       targets.length!==2||new Set(targets.map(t=>t.label)).size!==2||new Set(targets.map(t=>t.pid)).size!==2||
       !targets.every(t=>["soledad","malvina"].includes(t.label)&&Number.isSafeInteger(t.pid)&&t.pid>0&&
           typeof t.start==="bigint"&&t.start>0n&&record.targets.filter(x=>x&&x.label===t.label&&x.pid===t.pid&&x.start===String(t.start)).length===1))
        return null;
    return {artifactSha256:hash,checkoutRevision:digest(record.checkoutRevision,40),
        scope:"launch_record_matched_to_pair_not_loaded_source"};
}
function readSession(targets,hash){
    let fd;
    try{
        fd=fs.openSync(path.join(sessionDir(targets),"resource-launch.json"),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
        const st=fs.fstatSync(fd);
        if(!st.isFile()||st.uid!==process.getuid()||(st.mode&0o077)!==0||st.size<1||st.size>4096)return null;
        const buf=Buffer.alloc(st.size+1);let n=0;
        while(n<buf.length){const k=fs.readSync(fd,buf,n,buf.length-n,null);if(!k)break;n+=k;}
        if(n!==st.size)return null;
        return match(JSON.parse(buf.toString("utf8",0,n)),targets,hash,boot());
    }catch{return null;}finally{if(fd!==undefined)fs.closeSync(fd);}
}
function writeSession(dir,hash,revision,so,mal){
    const {readProcess}=require("./medir_recursos.cjs");
    const targets=[{label:"soledad",pid:Number(so)},{label:"malvina",pid:Number(mal)}].map(t=>({...t,start:readProcess(t.pid).start}));
    if(!digest(hash,64)||sessionDir(targets)!==dir)throw Error("sesión no verificable");
    const record={version:1,boot:boot(),artifactSha256:hash,checkoutRevision:digest(revision,40),
        targets:targets.map(t=>({...t,start:String(t.start)}))};
    fs.writeFileSync(path.join(dir,"resource-launch.json"),JSON.stringify(record)+"\n",{flag:"wx",mode:0o600});
}
if(require.main===module){
    try{if(process.argv.length!==7)throw Error("argumentos");writeSession(...process.argv.slice(2));}
    catch{process.exitCode=1;}
}
module.exports={match,readSession};
