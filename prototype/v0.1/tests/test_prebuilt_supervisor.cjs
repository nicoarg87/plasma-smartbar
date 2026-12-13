"use strict";
// SPDX-License-Identifier: MIT
// Execute the real supervisor against disposable children; never start Qt/KDE.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {spawnSync}=require("node:child_process");
const source=fs.readFileSync(path.join(__dirname,"../probar_islas_juntas.sh"),"utf8");
const root=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-prebuilt-"));
const script=path.join(root,"probar.sh"),bin=path.join(root,"bin/smartbar_input_mask_probe");
const state=path.join(root,"state"),logroot=path.join(state,"plasma-smartbar/ensayos");
const fake=path.join(root,"tools"),ui=path.join(root,"package/contents/ui");
const marker=path.join(root,"compiler-called");
function put(file,body,mode=0o600){fs.writeFileSync(file,body,{mode});}
function run(extra=[],env={}){
    return spawnSync("bash",[script,"--prebuilt",...extra],{encoding:"utf8",timeout:6000,env:{
        ...process.env,HOME:root,XDG_STATE_HOME:state,TMPDIR:root,
        XDG_SESSION_TYPE:"wayland",WAYLAND_DISPLAY:"synthetic",PATH:fake+":"+process.env.PATH,
        SMARTBAR_TEST_COMPILER_MARKER:marker,...env}});
}
try {
    for(const dir of [path.dirname(bin),fake,ui,logroot,path.join(root,"scripts")])fs.mkdirSync(dir,{recursive:true,mode:0o700});
    put(script,source);
    put(path.join(fake,"cmake"),"#!/bin/bash\ntouch \"$SMARTBAR_TEST_COMPILER_MARKER\"\nexit 99\n",0o700);
    put(path.join(fake,"c++"),"#!/bin/bash\ntouch \"$SMARTBAR_TEST_COMPILER_MARKER\"\nexit 99\n",0o700);
    put(path.join(root,"scripts/probe_kwin_highlight.sh"),"exit 0\n");
    for(const name of ["revisar_informe_local.cjs","resource_session.cjs"])put(path.join(root,"scripts",name),"process.exit(0);\n");
    fs.copyFileSync(path.join(__dirname,"../scripts/diagnostico_procedencia.cjs"),path.join(root,"scripts/diagnostico_procedencia.cjs"));
    put(path.join(logroot,"appearance-runtime.json"),'{"demoSoledadOpacity":0.6}\n');
    put(path.join(ui,".smartbar-app-catalog-preview.json"),"[]\n");
    assert.equal(run().status,3,"missing binary");
    put(bin,"#!/bin/bash\nprintf '%s\\n' \"$1\"\ncase \"$1\" in *soledad*) sleep .25;; *) sleep .6;; esac\n",0o700);
    const original=fs.readFileSync(bin);
    assert.equal(run(["--unknown"]).status,2);
    assert.equal(run([],{XDG_SESSION_TYPE:"x11"}).status,2);
    const real=bin+".real";fs.renameSync(bin,real);fs.symlinkSync(real,bin);
    assert.equal(run().status,3,"symlink binary must fail");fs.unlinkSync(bin);fs.renameSync(real,bin);
    // Holding the exact session lock prevents even an otherwise valid launch.
    const locked=spawnSync("flock",["-n",path.join(logroot,".islas-juntas.lock"),"bash",script,"--prebuilt"],{
        encoding:"utf8",timeout:6000,env:{...process.env,HOME:root,XDG_STATE_HOME:state,TMPDIR:root,XDG_SESSION_TYPE:"wayland",WAYLAND_DISPLAY:"synthetic",PATH:fake+":"+process.env.PATH,SMARTBAR_TEST_COMPILER_MARKER:marker}});
    assert.equal(locked.status,6,JSON.stringify(locked));
    const good=run();
    assert.equal(good.status,0,JSON.stringify(good));
    assert.ok(good.stdout.includes("Usando puente Qt precompilado"));
    const session=fs.readFileSync(path.join(logroot,"ultima_sesion.txt"),"utf8").trim();
    assert.ok(fs.readFileSync(path.join(session,"soledad.log"),"utf8").includes("preview_soledad_input_mask.qml"));
    assert.ok(fs.readFileSync(path.join(session,"malvina.log"),"utf8").includes("preview_malvina_input_mask.qml"));
    assert.ok(!fs.existsSync(path.join(session,"compilacion.log")));
    assert.ok(!fs.existsSync(marker),"compiler was called");
    assert.deepEqual(fs.readFileSync(bin),original,"prebuilt executable preserved");
    assert.equal(fs.readFileSync(path.join(logroot,"appearance-runtime.json"),"utf8"),'{"demoSoledadOpacity":0.6}\n');
    assert.equal(fs.readFileSync(path.join(ui,".smartbar-app-catalog-preview.json"),"utf8"),"[]\n");
    assert.ok(!fs.readdirSync(root).some(s=>s.startsWith("smartbar-juntas.")));
    // A PATH containing dirname but no flock: fail before creating a session.
    const minimal=path.join(root,"minimal");fs.mkdirSync(minimal);
    fs.symlinkSync("/usr/bin/dirname",path.join(minimal,"dirname"));
    const noLock=spawnSync("/bin/bash",[script,"--prebuilt"],{encoding:"utf8",timeout:5000,env:{
        ...process.env,HOME:root,XDG_STATE_HOME:path.join(root,"missing-lock-state"),PATH:minimal,
        XDG_SESSION_TYPE:"wayland",WAYLAND_DISPLAY:"synthetic"}});
    assert.equal(noLock.status,3,JSON.stringify(noLock));
    assert.ok(!fs.existsSync(path.join(root,"missing-lock-state")));
    console.log("PREBUILT_SUPERVISOR: real isolated children, no compile, lock, missing/symlink binary, private profile preserved");
}finally{fs.rmSync(root,{recursive:true,force:true});}
