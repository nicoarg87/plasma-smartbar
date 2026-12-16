"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict");
const {selectTargets,readCandidate,installedSelection,selectInstalled}=require("../scripts/resource_targets.cjs");
const {readProcess,sample}=require("../scripts/medir_recursos.cjs");
const expected={soledad:"/checkout/preview_soledad_input_mask.qml",malvina:"/checkout/preview_malvina_input_mask.qml"};
const a={pid:123,start:10n,build:"1:100",executable:"smartbar_input_mask_probe",qml:expected.soledad};
const b={pid:124,start:20n,build:"1:100",executable:"smartbar_input_mask_probe",qml:expected.malvina};
const other={...a,pid:125,qml:"/other/preview_soledad_input_mask.qml"};
assert.deepEqual(selectTargets([b,other,a],expected),[{pid:123,start:10n,label:"soledad"},{pid:124,start:20n,label:"malvina"}]);
for(const rows of [[a],[b],[a,b,{...a,pid:127}],[a,{...b,build:"1:101"}],[a,{...b,pid:123}],[a,{...b,executable:"unrelated"}],[other,b],[a,{...b,start:undefined}]])
    assert.throws(()=>selectTargets(rows,expected));
assert.equal(readCandidate(process.pid,readProcess),null,"ordinary Node process is not SmartBar");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-installed-targets-"));
try{
    const revision="a".repeat(40),root=path.join(temp,"plasma-smartbar-experimental");
    const dir=path.join(root,"releases",revision,"prototype/v0.1");
    fs.mkdirSync(path.join(dir,"bin"),{recursive:true,mode:0o700});
    for(const label of ["soledad","malvina"])fs.writeFileSync(path.join(dir,"preview_"+label+"_input_mask.qml"),"fixture");
    fs.writeFileSync(path.join(dir,"bin/smartbar_input_mask_probe"),"fixture");
    const state=path.join(root,"selection.json");
    fs.writeFileSync(state,JSON.stringify({current:revision,previous:null}),{mode:0o600});
    const selection=installedSelection(temp);
    assert.equal(selection.revision,revision);
    const x={...a,qml:selection.expected.soledad,build:selection.build};
    const y={...b,qml:selection.expected.malvina,build:selection.build};
    assert.deepEqual(selectInstalled([x,y],selection),[{pid:123,start:10n,label:"soledad"},{pid:124,start:20n,label:"malvina"}]);
    for(const rows of [[x],[x,y,other],[x,y,a,b],[x,{...y,build:"1:999"}],[x,{...y,qml:b.qml}],[x,{...y,pid:x.pid}]])
        assert.throws(()=>selectInstalled(rows,selection));
    fs.chmodSync(state,0o644);assert.throws(()=>installedSelection(temp));
    fs.chmodSync(state,0o600);
    fs.writeFileSync(state,JSON.stringify({current:"../bad",previous:null}));assert.throws(()=>installedSelection(temp));
    fs.unlinkSync(state);fs.symlinkSync(path.join(dir,"preview_soledad_input_mask.qml"),state);assert.throws(()=>installedSelection(temp));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
(async()=>{
    const targets=selectTargets([a,b],expected);
    await assert.rejects(sample(targets,"idle",{count:2,intervalMs:100,hz:100,pageSize:4096,read:()=>({start:999n,ticks:0n,rss:1n})}),/identidad modificada/);
    console.log("RESOURCE_TARGETS exact_pair=pass ambiguity_rejected=pass foreign_checkout_rejected=pass different_binary_rejected=pass reused_pid_rejected=pass own_node_excluded=pass");
})().catch(e=>{console.error(e);process.exitCode=1;});
