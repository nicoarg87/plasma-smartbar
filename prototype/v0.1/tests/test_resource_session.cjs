// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawn,spawnSync}=require("node:child_process");
const {once}=require("node:events");
const {match,readSession,visibilityStart,visibilityFinish}=require("../scripts/resource_session.cjs");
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
            try{child=spawn(process.execPath,["-e","setInterval(()=>{},1000)"],{stdio:["ignore",fd,fd]});}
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
        const log=path.join(dir,"malvina.log");
        const mark=value=>"[2027-01-01 12:00:00.000] info: SmartBar MALVINA isla visible: "+value+"\n";
        const scope="malvina_logical_visibility_from_private_log_not_compositor";
        const evidence=(start,end,changes,classification)=>({scope,stateAtStart:start,stateAtEnd:end,loggedTransitions:changes,classification});
        let before=visibilityStart(targets);
        assert.deepEqual(visibilityFinish(targets,before),evidence(null,null,0,"unknown"));
        fs.appendFileSync(log,mark(false));
        assert.deepEqual(visibilityFinish(targets,before),evidence(null,false,0,"unknown"));
        before=visibilityStart(targets);
        assert.deepEqual(visibilityFinish(targets,before),evidence(false,false,0,"hidden"));
        fs.appendFileSync(log,"private-text-never-returned\n"+mark(true)+mark(false));
        assert.deepEqual(visibilityFinish(targets,before),evidence(false,false,2,"changed"));
        fs.appendFileSync(log,"private-prefix "+mark(true));
        assert.deepEqual(visibilityFinish(targets,visibilityStart(targets)),evidence(false,false,0,"hidden"));
        fs.appendFileSync(log,mark(true));
        before=visibilityStart(targets);
        fs.appendFileSync(log,mark(true));
        assert.deepEqual(visibilityFinish(targets,before),evidence(true,true,0,"visible"));
        fs.appendFileSync(log,"partial");
        assert.equal(visibilityStart(targets),null);
        assert.equal(visibilityFinish(targets,before),null);
        fs.appendFileSync(log,"\n");
        before=visibilityStart(targets);
        fs.chmodSync(log,0o644);
        assert.equal(visibilityFinish(targets,before),null);
        fs.chmodSync(log,0o600);
        fs.appendFileSync(log,"x".repeat(1024*1024)+"\n");
        assert.equal(visibilityFinish(targets,before),null);
        fs.writeFileSync(log,mark(false));
        assert.equal(visibilityFinish(targets,before),null);
        fs.writeFileSync(log,"x".repeat(70*1024)+"\n"+mark(false));
        assert.deepEqual(visibilityFinish(targets,visibilityStart(targets)),evidence(false,false,0,"hidden"));
        before=visibilityStart(targets);
        fs.writeFileSync(log,"y".repeat(70*1024)+"\n"+mark(false));
        assert.equal(visibilityFinish(targets,before),null);
        const prior=visibilityStart(targets);
        fs.renameSync(log,log+".old");
        fs.writeFileSync(log,mark(false),{mode:0o600});
        assert.equal(visibilityStart(targets),null);
        assert.equal(visibilityFinish(targets,prior),null);
        assert.equal(visibilityStart([targets[0],{...targets[1],start:targets[1].start+1n}]),null);
        fs.unlinkSync(log);
        fs.renameSync(log+".old",log);
        console.log("MALVINA_VISIBILITY: hidden, visible, changes, unknown, bounded/private/identity checks passed");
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
