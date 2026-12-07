"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict");
const fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {spawnSync}=require("node:child_process");
const {artifactDigest,cleanCheckout,buildEvidence}=require("../scripts/diagnostico_procedencia.cjs");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-build-"));
try {
    const root=path.join(dir,"prototype/v0.1");
    fs.mkdirSync(root,{recursive:true});
    function git(args) {
        const r=spawnSync("git",["-C",dir,...args],{encoding:"utf8",timeout:5000});
        assert.equal(r.status,0,r.stderr);return r.stdout.trim();
    }
    git(["init","-q"]);git(["config","user.name","Synthetic"]);git(["config","user.email","synthetic@example.invalid"]);
    const file=path.join(root,"source");
    fs.writeFileSync(file,"abc");git(["add","."]);git(["commit","-qm","fixture"]);
    const head=git(["rev-parse","HEAD"]);
    assert.equal(cleanCheckout(root),head);
    assert.equal(cleanCheckout(dir),null);
    assert.equal(artifactDigest(file),"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    fs.writeFileSync(file,"dirty");assert.equal(cleanCheckout(root),null);
    git(["checkout","--","prototype/v0.1/source"]);
    const untracked=path.join(root,"private-name");
    fs.writeFileSync(untracked,"private");assert.equal(cleanCheckout(root),null);
    fs.unlinkSync(untracked);
    assert.equal(cleanCheckout(root),head);
    fs.symlinkSync(file,untracked);assert.equal(artifactDigest(untracked),null);
    assert.equal(artifactDigest(root),null);
    assert.equal(artifactDigest(path.join(root,"missing")),null);
    fs.unlinkSync(untracked);fs.writeFileSync(untracked,"");assert.equal(artifactDigest(untracked),null);
    fs.truncateSync(untracked,64*1024*1024+1);assert.equal(artifactDigest(untracked),null);
    const info=buildEvidence(artifactDigest(file),head);
    assert.equal(info.checkoutRevision,head);assert.equal(info.exactExecutedRevision,null);
    assert.equal(buildEvidence("bad",head).checkoutRevision,null);
    assert.equal(buildEvidence(artifactDigest(file),"private-name").checkoutRevision,null);
    assert.equal(cleanCheckout(root,()=>null),null);
    let n=0;assert.equal(cleanCheckout(root,(_r,args)=>args.includes("--show-prefix")?"prototype/v0.1/":args.includes("status")?"":(++n===1?head:"f".repeat(40))),null);
} finally {fs.rmSync(dir,{recursive:true,force:true});}
console.log("Procedencia: SHA-256 real, Git limpio/sucio, ausencia, límites y revisión no inferida aprobados.");
