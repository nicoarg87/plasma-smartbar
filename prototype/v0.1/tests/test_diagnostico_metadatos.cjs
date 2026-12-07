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

const fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {readRuntimeQt}=require("../scripts/diagnostico_metadatos.cjs");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-runtime-"));
try {
    const so=path.join(temp,"soledad.log"), mal=path.join(temp,"malvina.log");
    fs.writeFileSync(so,"SmartBar Qt runtime: 6.12.0\nprivate-user-data\n"+"x".repeat(20000));
    fs.writeFileSync(mal,"private-user-data\nSmartBar Qt runtime: 9.9.9\n");
    assert.equal(readRuntimeQt(temp,"soledad"),"6.12.0");
    assert.equal(readRuntimeQt(temp,"malvina"),null);
    assert.equal(readRuntimeQt(temp,"shared"),null);
    assert.equal(readRuntimeQt(temp,"../private"),null);
    assert.equal(readRuntimeQt(undefined,"soledad"),null);
    fs.writeFileSync(so,"SmartBar Qt runtime: 6.12.0 /home/private\n");
    assert.equal(readRuntimeQt(temp,"soledad"),null);
    fs.unlinkSync(so);
    fs.symlinkSync(mal,so);
    assert.equal(readRuntimeQt(temp,"soledad"),null);
} finally {fs.rmSync(temp,{recursive:true,force:true});}
const native=fs.readFileSync(path.join(__dirname,"../native_probes/soledad_input_mask_main.cpp"),"utf8");
assert.ok(native.indexOf('std::fprintf(stderr, "SmartBar Qt runtime: %s\\n", qVersion())')>0);
assert.ok(native.indexOf('std::fprintf(stderr, "SmartBar Qt runtime: %s\\n", qVersion())')<native.indexOf("QGuiApplication app(argc, argv);"));
console.log("Evidencia Qt: primera línea acotada, ámbito, privacidad, enlaces y ausencia aprobados.");
