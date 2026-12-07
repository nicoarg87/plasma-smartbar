"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict");
const {collectMetadata,distributionId,parseVersion}=require("../scripts/diagnostico_metadatos.cjs");
const {reportFromSupervisor}=require("../scripts/informe_supervisor.cjs");
const calls=[];
const inputs={"plasmashell":"plasmashell 6.5.2","kwin_wayland":"kwin 6.5.3","pkg-config":"6.10.1"};
const metadata=collectMetadata({root:"/fixture",read:file=>file==="/etc/os-release"?'NAME="Privado"\nID="cachyos"\nHOME_URL="https://privado"\n':JSON.stringify({KPlugin:{Id:"org.github.nicoarg87.plasmasmartbar.preview",Version:"0.1.0"}}),run:(cmd,args)=>{calls.push([cmd,args]);return inputs[cmd]},session:"wayland",architecture:"x64"});
assert.deepEqual(calls,[["plasmashell",["--version"]],["kwin_wayland",["--version"]],["pkg-config",["--modversion","Qt6Core"]]]);
assert.deepEqual(metadata,{distribution:"cachyos",plasmaVersion:"6.5.2",kwinVersion:"6.5.3",qtVersion:"6.10.1",smartbarVersion:"0.1.0",architecture:"x64",sessionType:"wayland",revision:null});
const report=reportFromSupervisor("unexpected_exit","malvina","42",metadata);
assert.deepEqual(report.environment,metadata);
assert.ok(!JSON.stringify(report).includes("Privado"));
for(const bad of ["ID=x\nID=y","ID=$(touch /tmp/no)","ID=hello world","ID=evil;echo","NAME=foo"]) assert.equal(distributionId(bad),null);
for(const bad of ["6.5.2 /home/private","6.5.2\nmore","abc","6.5.2.1.1"]) assert.equal(parseVersion(bad),null);
const absent=collectMetadata({read:()=>"",run:()=>"",session:"private",architecture:"x64"});
const safe=reportFromSupervisor("unexpected_exit","soledad","1",absent).environment;
for(const k of ["distribution","plasmaVersion","kwinVersion","qtVersion","smartbarVersion","sessionType","revision"]) assert.equal(safe[k],null);
console.log("Metadatos: fuentes, campos permitidos, versiones, privacidad y ausencia de evidencia aprobados.");
