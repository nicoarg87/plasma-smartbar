"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),crypto=require("node:crypto");
const {spawnSync}=require("node:child_process");
const {decide}=require("../scripts/decidir_informe_local.cjs");
const {review}=require("../scripts/revisar_informe_local.cjs");
async function main() {
    const temp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-consent-"));
    try {
        const root=path.join(temp,"plasma-smartbar/ensayos"),name="sesion-20261207-010203-abcdefgh",other="sesion-20261207-010203-ijklmnop";
        const dir=path.join(root,name), dir2=path.join(root,other);
        for(const d of [dir,dir2]) fs.mkdirSync(d,{recursive:true,mode:0o700});
        const file=path.join(dir,"informe-local.json"),file2=path.join(dir2,"informe-local.json");
        const original=JSON.stringify({schemaVersion:1,incident:{structuredDetailAvailable:false,scope:"soledad"}},null,2)+"\n";
        const write=(f,t)=>fs.writeFileSync(f,t,{mode:0o600});
        write(file,original);write(file2,original);write(path.join(dir,"soledad.log"),"PRIVATE LOG");
        write(path.join(root,"ultima_sesion.txt"),dir+"\n");
        const sha=crypto.createHash("sha256").update(original).digest("hex");
        const out=[];
        const accepted=await decide(root,name,{show:s=>out.push(s),ask:async()=>{assert.ok(out.join("\n").includes(original));assert.ok(out.join("\n").includes(sha));return "SI";}});
        assert.deepEqual(accepted,{decision:"accepted_for_reviewed_report",session:name,sha256:sha,transportAuthorized:false});
        assert.ok(out.join("\n").includes("Detalle técnico insuficiente"));
        assert.ok(!out.join("\n").includes("PRIVATE LOG"));
        for(const answer of ["","NO","si","SI ","S",null,undefined]) {
            const result=await decide(root,name,{show:()=>{},ask:async()=>answer});
            assert.equal(result.decision,"not_authorized");assert.equal(result.transportAuthorized,false);
        }
        assert.equal((await decide(root,name,{show:()=>{},ask:async()=>{throw Error("cancel");}})).reason,"cancelled");
        assert.ok(review(root,name,true).text.includes("PRIVATE LOG"));
        assert.equal(fs.readFileSync(file,"utf8"),original);
        assert.deepEqual(fs.readdirSync(dir).sort(),["informe-local.json","soledad.log"]);
        const changed=await decide(root,name,{show:()=>{},ask:async()=>{write(file,original+" ");return "SI";}});
        assert.equal(changed.reason,"report_changed");assert.equal(changed.transportAuthorized,false);
        write(file,original);
        const pinned=await decide(root,"--ultima",{show:()=>{},ask:async()=>{write(path.join(root,"ultima_sesion.txt"),dir2+"\n");return "SI";}});
        assert.equal(pinned.session,name);
        assert.equal((await decide(root,other,{show:()=>{},ask:async()=>"NO"})).decision,"not_authorized");
        let prompted=false;
        const ask=async()=>{prompted=true;return "SI";};
        fs.unlinkSync(file);assert.equal((await decide(root,name,{show:()=>{},ask})).reason,"report_unavailable");
        fs.symlinkSync(file2,file);assert.equal((await decide(root,name,{show:()=>{},ask})).reason,"report_unavailable");
        fs.unlinkSync(file);write(file,"invalid");assert.equal((await decide(root,name,{show:()=>{},ask})).reason,"report_unavailable");
        write(file,Buffer.from([0xff]));assert.equal((await decide(root,name,{show:()=>{},ask})).reason,"report_unavailable");
        assert.equal(prompted,false);
        write(file,original);
        const cli=spawnSync(process.execPath,[path.join(__dirname,"../scripts/decidir_informe_local.cjs"),name],{input:"SI\n",encoding:"utf8",env:{...process.env,XDG_STATE_HOME:temp},timeout:5000});
        assert.equal(cli.status,2);assert.ok(cli.stderr.includes("terminal interactiva"));assert.ok(!cli.stdout.includes("Conformidad provisional"));
        assert.equal(fs.readFileSync(file,"utf8"),original);
    } finally {fs.rmSync(temp,{recursive:true,force:true});}
    console.log("Consentimiento local: decisión explícita, huella exacta, cambio de informe, rechazo, sesiones y ausencia de transporte aprobados.");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
