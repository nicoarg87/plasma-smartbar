"use strict";
// SPDX-License-Identifier: MIT
// Select the unique running pair launched from this checkout, not by
// name fragments. Never signal processes or output command lines/paths/PIDs.
const fs=require("node:fs"),path=require("node:path");
const probe="smartbar_input_mask_probe";
function readCandidate(pid,readProcess){
    if(!Number.isSafeInteger(pid)||pid<1)return null;
    const dir="/proc/"+pid;
    try{
        if(fs.statSync(dir).uid!==process.getuid())return null;
        if(path.basename(fs.readlinkSync(dir+"/exe"))!==probe)return null;
        const a=readProcess(pid);
        const executable=fs.statSync(dir+"/exe",{bigint:true});
        const fd=fs.openSync(dir+"/cmdline","r");
        let raw;
        try{
            const buf=Buffer.alloc(32769);let n=0;
            while(n<buf.length){const count=fs.readSync(fd,buf,n,buf.length-n,null);if(!count)break;n+=count;}
            if(n>32768)return null;
            raw=buf.toString("utf8",0,n);
        }finally{fs.closeSync(fd);}
        const args=raw.split("\0");
        if(!args[1]||!path.isAbsolute(args[1]))return null;
        const qml=fs.realpathSync(args[1]);
        const b=readProcess(pid),after=fs.statSync(dir+"/exe",{bigint:true});
        if(a.start!==b.start||after.dev!==executable.dev||after.ino!==executable.ino)return null;
        return {pid,start:b.start,qml,build:executable.dev+":"+executable.ino,executable:probe};
    }catch{return null;}
}
function selectTargets(candidates,expected){
    const result=[];
    for(const label of ["soledad","malvina"]){
        const matches=candidates.filter(c=>c&&c.executable===probe&&c.qml===expected[label]&&
            Number.isSafeInteger(c.pid)&&c.pid>0&&typeof c.start==="bigint"&&c.start>0n&&typeof c.build==="string"&&c.build.length>0);
        if(matches.length!==1)throw Error("par SmartBar ausente o ambiguo");
        result.push({...matches[0],label});
    }
    if(result[0].pid===result[1].pid||result[0].build!==result[1].build)
        throw Error("par SmartBar de ejecuciones distintas");
    return result.map(({pid,start,label})=>({pid,start,label}));
}
function discoverTargets(readProcess){
    const expected={
        soledad:fs.realpathSync(path.join(__dirname,"../preview_soledad_input_mask.qml")),
        malvina:fs.realpathSync(path.join(__dirname,"../preview_malvina_input_mask.qml"))
    };
    const candidates=[];
    for(const name of fs.readdirSync("/proc")){
        if(!/^[1-9][0-9]*$/.test(name))continue;
        const c=readCandidate(Number(name),readProcess);
        if(c)candidates.push(c);
    }
    return selectTargets(candidates,expected);
}
module.exports={readCandidate,selectTargets,discoverTargets};
