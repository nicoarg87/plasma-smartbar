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

/* Evidence from the existing append-only private log, not from KWin pixels.
 * Read only a bounded tail at each measurement boundary, never publish log text.
 * File descriptor identity, ownership, and the old tail must still match. */
const visibilityTailLimit=64*1024, visibilityDeltaLimit=1024*1024;
const marker=/^(?:\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}\] (?:debug|info): (?:qml: )?)?SmartBar MALVINA isla visible: (true|false)\r?$/;
function visibilityMarkers(bytes,skipFirst=false){
    if(bytes.length&&bytes.at(-1)!==10)throw Error("registro incompleto");
    const lines=bytes.toString("utf8").split("\n");
    if(skipFirst)lines.shift();
    return lines.flatMap(line=>{const m=marker.exec(line);return m?[m[1]==="true"]:[];});
}
function readRange(fd,offset,length){
    const buffer=Buffer.alloc(length);
    for(let read=0;read<length;){
        const n=fs.readSync(fd,buffer,read,length-read,offset+read);
        if(!n)throw Error("registro modificado");
        read+=n;
    }
    return buffer;
}
function withMalvinaLog(targets,readProcess,fn){
    let fd;
    try{
        const dir=sessionDir(targets), t=targets.find(x=>x.label==="malvina");
        if(!t||readProcess(t.pid).start!==t.start)throw Error("identidad modificada");
        fd=fs.openSync(path.join(dir,"malvina.log"),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
        const st=fs.fstatSync(fd,{bigint:true});
        const same=s=>s.dev===st.dev&&s.ino===st.ino;
        const mapped=number=>fs.statSync("/proc/"+t.pid+"/fd/"+number,{bigint:true});
        if(!st.isFile()||st.uid!==BigInt(process.getuid())||(st.mode&0o077n)!==0n||
           st.size>BigInt(Number.MAX_SAFE_INTEGER)||st.size<0n||
           !same(mapped(1))||!same(mapped(2)))return null;
        const value=fn(fd,{dev:st.dev,ino:st.ino,size:Number(st.size)});
        if(readProcess(t.pid).start!==t.start||!same(mapped(1))||!same(mapped(2)))return null;
        return value;
    }catch{return null;}finally{if(fd!==undefined)fs.closeSync(fd);}
}
function visibilityStart(targets,readProcess){
    return withMalvinaLog(targets,readProcess,(fd,st)=>{
        const offset=Math.max(0,st.size-visibilityTailLimit);
        const tail=readRange(fd,offset,st.size-offset);
        const states=visibilityMarkers(tail,offset!==0);
        return {dev:st.dev,ino:st.ino,size:st.size,offset,tail,state:states.at(-1)??null};
    });
}
function visibilityFinish(targets,before,readProcess){
    if(!before)return null;
    return withMalvinaLog(targets,readProcess,(fd,st)=>{
        const delta=st.size-before.size;
        if(st.dev!==before.dev||st.ino!==before.ino||delta<0||delta>visibilityDeltaLimit||
           !readRange(fd,before.offset,before.tail.length).equals(before.tail))return null;
        const states=visibilityMarkers(readRange(fd,before.size,delta));
        let state=before.state,changes=0;
        for(const next of states){
            if(state!==null&&next!==state)changes++;
            state=next;
        }
        return {scope:"malvina_logical_visibility_from_private_log_not_compositor",
            stateAtStart:before.state,stateAtEnd:state,loggedTransitions:changes,
            classification:before.state===null?"unknown":changes?"changed":state?"visible":"hidden"};
    });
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
module.exports={match,readSession,visibilityStart,visibilityFinish};
