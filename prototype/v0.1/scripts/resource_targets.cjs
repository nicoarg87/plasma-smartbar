"use strict";
// SPDX-License-Identifier: MIT
// Select the unique running pair from a checkout or selected installation, not by
// name fragments. Never signal processes or output command lines/paths/PIDs.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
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
function installedSelection(dataHome=process.env.XDG_DATA_HOME||path.join(os.homedir(),".local/share")){
    if(!path.isAbsolute(dataHome))throw Error("ruta XDG inválida");
    const root=path.join(dataHome,"plasma-smartbar-experimental");
    function privateDir(dir){
        const st=fs.lstatSync(dir);
        if(!st.isDirectory()||st.uid!==process.getuid()||(st.mode&0o077)!==0)
            throw Error("directorio de instalación inválido");
    }
    privateDir(root);
    const fd=fs.openSync(path.join(root,"selection.json"),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
    let state;
    try{
        const st=fs.fstatSync(fd);
        if(!st.isFile()||st.uid!==process.getuid()||(st.mode&0o077)!==0||st.size<1||st.size>4096)
            throw Error("selección inválida");
        const buf=Buffer.alloc(4097);
        let n=0,k;
        while(n<buf.length&&(k=fs.readSync(fd,buf,n,buf.length-n,null))>0)n+=k;
        if(n!==st.size)throw Error("selección modificada");
        state=JSON.parse(buf.toString("utf8",0,n));
    }finally{fs.closeSync(fd);}
    const valid=v=>typeof v==="string"&&/^[a-f0-9]{40}$/.test(v);
    if(!state||Object.keys(state).sort().join(",")!=="current,previous"||!valid(state.current)||
        (state.previous!==null&&!valid(state.previous)))throw Error("selección inválida");
    const releases=path.join(root,"releases"),release=path.join(releases,state.current);
    privateDir(releases);privateDir(release);
    const dir=path.join(fs.realpathSync(release),"prototype/v0.1");
    const expected={};
    for(const label of ["soledad","malvina"]){
        const file=path.join(dir,"preview_"+label+"_input_mask.qml");
        if(fs.realpathSync(file)!==file||!fs.lstatSync(file).isFile())throw Error("QML no verificable");
        expected[label]=file;
    }
    const bin=path.join(dir,"bin",probe);
    if(fs.realpathSync(bin)!==bin||!fs.lstatSync(bin).isFile())throw Error("binario no verificable");
    const st=fs.statSync(bin,{bigint:true});
    return {revision:state.current,expected,build:st.dev+":"+st.ino};
}
function selectInstalled(candidates,selection){
    // Refuse all other SmartBar pairs, including stale releases and checkout
    // sessions. Never silently measure one of two visible islands.
    const islands=candidates.filter(c=>c&&c.executable===probe&&
        /^preview_(soledad|malvina)_input_mask\.qml$/.test(path.basename(c.qml)));
    if(islands.length!==2||islands.some(c=>c.build!==selection.build))
        throw Error("instalación ausente, duplicada o distinta");
    return selectTargets(islands,selection.expected);
}
function discoverTargets(readProcess,selection=null){
    const expected=selection?selection.expected:{
        soledad:fs.realpathSync(path.join(__dirname,"../preview_soledad_input_mask.qml")),
        malvina:fs.realpathSync(path.join(__dirname,"../preview_malvina_input_mask.qml"))
    };
    const candidates=[];
    for(const name of fs.readdirSync("/proc")){
        if(!/^[1-9][0-9]*$/.test(name))continue;
        const c=readCandidate(Number(name),readProcess);
        if(c)candidates.push(c);
    }
    return selection?selectInstalled(candidates,selection):selectTargets(candidates,expected);
}
module.exports={readCandidate,selectTargets,discoverTargets,installedSelection,selectInstalled};
