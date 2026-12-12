"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict");
const {selectTargets,readCandidate}=require("../scripts/resource_targets.cjs");
const {readProcess,sample}=require("../scripts/medir_recursos.cjs");
const expected={soledad:"/checkout/preview_soledad_input_mask.qml",malvina:"/checkout/preview_malvina_input_mask.qml"};
const a={pid:123,start:10n,build:"1:100",executable:"smartbar_input_mask_probe",qml:expected.soledad};
const b={pid:124,start:20n,build:"1:100",executable:"smartbar_input_mask_probe",qml:expected.malvina};
const other={...a,pid:125,qml:"/other/preview_soledad_input_mask.qml"};
assert.deepEqual(selectTargets([b,other,a],expected),[{pid:123,start:10n,label:"soledad"},{pid:124,start:20n,label:"malvina"}]);
for(const rows of [[a],[b],[a,b,{...a,pid:127}],[a,{...b,build:"1:101"}],[a,{...b,pid:123}],[a,{...b,executable:"unrelated"}],[other,b],[a,{...b,start:undefined}]])
    assert.throws(()=>selectTargets(rows,expected));
assert.equal(readCandidate(process.pid,readProcess),null,"ordinary Node process is not SmartBar");
(async()=>{
    const targets=selectTargets([a,b],expected);
    await assert.rejects(sample(targets,"idle",{count:2,intervalMs:100,hz:100,pageSize:4096,read:()=>({start:999n,ticks:0n,rss:1n})}),/identidad modificada/);
    console.log("RESOURCE_TARGETS exact_pair=pass ambiguity_rejected=pass foreign_checkout_rejected=pass different_binary_rejected=pass reused_pid_rejected=pass own_node_excluded=pass");
})().catch(e=>{console.error(e);process.exitCode=1;});
