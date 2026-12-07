"use strict";
// SPDX-License-Identifier: MIT
// Evidencia local acotada del binario generado y checkout observado.
// No lee preferencias, no guarda nombres de archivos y no transmite.
const fs=require("node:fs");
const crypto=require("node:crypto");
const {spawnSync}=require("node:child_process");
function git(root,args) {
    try {
        const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith("GIT_")));
        const r=spawnSync("git",["--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-C",root,...args],
            {env,encoding:"utf8",timeout:1000,killSignal:"SIGKILL",maxBuffer:4096,stdio:["ignore","pipe","ignore"]});
        return !r.error&&r.status===0?r.stdout.trim():null;
    } catch (_) {return null;}
}
function cleanCheckout(root,run=git) {
    if(run(root,["rev-parse","--show-prefix"])!=="prototype/v0.1/") return null;
    const before=run(root,["rev-parse","--verify","HEAD"]);
    if(!/^[a-f0-9]{40}$/.test(before||"")) return null;
    if(run(root,["status","--porcelain=v1","--untracked-files=normal","--ignore-submodules=none"])!=="") return null;
    return run(root,["rev-parse","--verify","HEAD"])===before?before:null;
}
function artifactDigest(file) {
    let fd;
    try {
        fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NONBLOCK|fs.constants.O_NOFOLLOW);
        const before=fs.fstatSync(fd);
        if(!before.isFile()||before.size<1||before.size>64*1024*1024) return null;
        const hash=crypto.createHash("sha256"), buffer=Buffer.alloc(65536);
        let total=0;
        while(total<before.size) {
            const n=fs.readSync(fd,buffer,0,Math.min(buffer.length,before.size-total),null);
            if(!n) return null;
            hash.update(buffer.subarray(0,n)); total+=n;
        }
        const after=fs.fstatSync(fd);
        if(after.size!==before.size||after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs) return null;
        return hash.digest("hex");
    } catch (_) {return null;}
    finally {if(fd!==undefined) try{fs.closeSync(fd);}catch(_){}}
}
function buildEvidence(hash,checkout) {
    const artifactSha256=typeof hash==="string"&&/^[a-f0-9]{64}$/.test(hash)?hash:null;
    const checkoutRevision=artifactSha256&&typeof checkout==="string"&&/^[a-f0-9]{40}$/.test(checkout)?checkout:null;
    return {artifactSha256,artifactSource:artifactSha256?"generated_binary_before_launch":"unknown",
        checkoutRevision,checkoutSource:checkoutRevision?"same_clean_checkout_observed_before_and_after_build":"unknown",
        exactExecutedRevision:null};
}
if(require.main===module) {
    const [mode,file]=process.argv.slice(2);
    const value=mode==="checkout"?cleanCheckout(file):mode==="artifact"?artifactDigest(file):null;
    if(value) console.log(value);
}
module.exports={cleanCheckout,artifactDigest,buildEvidence};
