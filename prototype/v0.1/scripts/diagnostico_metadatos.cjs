"use strict";
// SPDX-License-Identifier: MIT
// Productor acotado, solo metadatos técnicos. No ejecuta shell ni lee logs.
const fs=require("node:fs");
const path=require("node:path");
const {spawnSync}=require("node:child_process");
const version=/^[0-9]{1,6}(?:\.[0-9]{1,6}){0,3}$/;
function readBounded(file) {
    let fd;
    try {
        fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NONBLOCK);
        if(!fs.fstatSync(fd).isFile()) return "";
        const buf=Buffer.alloc(16385);
        let n=0;
        while(n<buf.length) {
            const count=fs.readSync(fd,buf,n,buf.length-n,null);
            if(!count) break;
            n+=count;
        }
        return n<=16384?buf.subarray(0,n).toString("utf8"):"";
    } catch (_) {return "";}
    finally {if(fd!==undefined) try{fs.closeSync(fd);}catch(_){}}
}
function distributionId(text) {
    if(typeof text!=="string") return null;
    const lines=text.split(/\r?\n/).filter(l=>l.startsWith("ID="));
    if(lines.length!==1) return null;
    const match=/^ID=(?:"([a-z0-9_-]+)"|'([a-z0-9_-]+)'|([a-z0-9_-]+))$/.exec(lines[0]);
    return match?(match[1]||match[2]||match[3]):null;
}
function probe(command,args) {
    try {
        const result=spawnSync(command,args,{encoding:"utf8",timeout:500,killSignal:"SIGKILL",maxBuffer:4096,stdio:["ignore","pipe","ignore"]});
        return !result.error&&result.status===0?result.stdout.trim():"";
    } catch (_) {return "";}
}
function parseVersion(text,prefix="") {
    if(typeof text!=="string"||!text.startsWith(prefix)) return null;
    const value=text.slice(prefix.length).trim();
    return version.test(value)?value:null;
}
function collectMetadata({root=path.resolve(__dirname,".."),read=readBounded,run=probe,session=process.env.XDG_SESSION_TYPE,architecture=process.arch}={}) {
    let smartbarVersion=null;
    try {
        const value=JSON.parse(read(path.join(root,"package/metadata.json"))).KPlugin;
        if(value.Id==="org.github.nicoarg87.plasmasmartbar.preview") smartbarVersion=parseVersion(value.Version);
    } catch (_) {}
    const plasmaVersion=parseVersion(run("plasmashell",["--version"]),"plasmashell ");
    const kwinText=run("kwin_wayland",["--version"]);
    const kwinVersion=parseVersion(kwinText,"kwin_wayland ")||parseVersion(kwinText,"kwin ");
    const qtVersion=parseVersion(run("pkg-config",["--modversion","Qt6Core"]));
    // HEAD no demuestra que el árbol compilado estuviera limpio. No declararlo
    // como revisión ejecutada hasta disponer de evidencia de la compilación.
    return {distribution:distributionId(read("/etc/os-release")),plasmaVersion,kwinVersion,
        qtVersion,smartbarVersion,architecture,sessionType:session,revision:null};
}
module.exports={collectMetadata,distributionId,parseVersion,readBounded};
