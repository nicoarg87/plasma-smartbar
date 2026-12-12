// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawn,spawnSync}=require("node:child_process");
const {once}=require("node:events");
const {match,readSession}=require("../scripts/resource_session.cjs");
const {readProcess}=require("../scripts/medir_recursos.cjs");
const hash="a".repeat(64),revision="b".repeat(40),boot=fs.readFileSync("/proc/sys/kernel/random/boot_id","utf8").trim();
async function main(){
    const root=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-session-test-"));
    const old=process.env.XDG_STATE_HOME,children=[];
    process.env.XDG_STATE_HOME=root;
    try{
        const dir=path.join(root,"plasma-smartbar/ensayos/sesion-20261212-120000-abcdefgh");
        fs.mkdirSync(dir,{recursive:true,mode:0o700});
        const targets=[];
        for(const label of ["soledad","malvina"]){
            const fd=fs.openSync(path.join(dir,label+".log"),"wx",0o600);
            let child;
            try{child=spawn(process.execPath,["-e","setInterval(()=>{},1000)"],{stdio:["ignore",fd,"ignore"]});}
            finally{fs.closeSync(fd);}
            children.push(child);
            await once(child,"spawn");
            targets.push({label,pid:child.pid,start:readProcess(child.pid).start});
        }
        const writer=spawnSync(process.execPath,[path.join(__dirname,"../scripts/resource_session.cjs"),dir,hash,revision,...targets.map(t=>String(t.pid))],{timeout:5000});
        assert.equal(writer.status,0);
        const file=path.join(dir,"resource-launch.json");
        assert.equal(fs.statSync(file).mode&0o077,0);
        const expected={artifactSha256:hash,checkoutRevision:revision,scope:"launch_record_matched_to_pair_not_loaded_source"};
        assert.deepEqual(readSession(targets,hash),expected);
        const r=JSON.parse(fs.readFileSync(file,"utf8"));
        assert.deepEqual(match(r,targets,hash,boot),expected);
        assert.equal(match(r,targets,hash,"other-boot"),null);
        assert.equal(readSession(targets,"c".repeat(64)),null);
        assert.equal(readSession([{...targets[0],start:targets[0].start+1n},targets[1]],hash),null);
        assert.equal(match({...r,checkoutRevision:"invalid"},targets,hash,boot).checkoutRevision,null);
        fs.chmodSync(file,0o644);assert.equal(readSession(targets,hash),null);
        fs.unlinkSync(file);assert.equal(readSession(targets,hash),null);
        fs.symlinkSync(path.join(dir,"soledad.log"),file);assert.equal(readSession(targets,hash),null);
        console.log("RESOURCE_SESSION: real child identities, boot, hash, private record and fail-closed reads passed");
    }finally{
        for(const child of children)child.kill();
        await Promise.all(children.map(c=>c.exitCode!==null||c.signalCode!==null?Promise.resolve():once(c,"exit")));
        if(old===undefined)delete process.env.XDG_STATE_HOME;else process.env.XDG_STATE_HOME=old;
        fs.rmSync(root,{recursive:true,force:true});
    }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
