"use strict";
// SPDX-License-Identifier: MIT
// Ensayo completo del supervisor real con binario y compilación sintéticos.
// Nunca inicia Qt, toca el panel ni utiliza preferencias del equipo.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const {spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,"..");
function scenario(mode,exit,reason,reportExpected,generatorFailure=false) {
    const temp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-cierre-"));
    try {
        const bin=path.join(temp,"bin"), scripts=path.join(temp,"scripts");
        const state=path.join(temp,"state"), logs=path.join(state,"plasma-smartbar/ensayos");
        const ui=path.join(temp,"package/contents/ui");
        for(const dir of [bin,scripts,logs,ui]) fs.mkdirSync(dir,{recursive:true});
        const prefs=path.join(logs,"appearance-runtime.json"), catalog=path.join(ui,".smartbar-app-catalog-preview.json");
        fs.writeFileSync(prefs,"preferencias-sinteticas");
        fs.writeFileSync(catalog,"catalogo-sintetico");
        fs.copyFileSync(path.join(root,"probar_islas_juntas.sh"),path.join(temp,"probar.sh"));
        fs.writeFileSync(path.join(scripts,"probe_kwin_highlight.sh"),"exit 0\n");
        for(const f of ["informe_supervisor.cjs","diagnostico_informe.cjs","diagnostico_metadatos.cjs","diagnostico_procedencia.cjs","diagnostico_proveedores.cjs","revisar_informe_local.cjs","ver_diagnostico_local.cjs"]) fs.copyFileSync(path.join(root,"scripts",f),path.join(scripts,f));
        if(generatorFailure) fs.writeFileSync(path.join(scripts,"informe_supervisor.cjs"),'process.stdout.write("partial"); process.exitCode=9;\n');
        function executable(file,body) {fs.writeFileSync(file,"#!/bin/bash\n"+body+"\n",{mode:0o700});}
        executable(path.join(bin,"c++"),"exit 0");
        executable(path.join(bin,"cmake"),'if [[ "$1" == -S ]]; then mkdir -p "$4"; cp "$FAKE_ISLAND" "$4/smartbar_input_mask_probe"; fi\nexit 0');
        const island=path.join(temp,"island");
        executable(island,[
            'printf "SmartBar Qt runtime: 6.12.0\\n"',
            'printf "log-sintetico %s\\n" "$1"',
            'if [[ "$1" == *soledad* ]]; then',
            '  sleep .2',
            '  case "$FAKE_MODE" in',
            '    normal) exit 0 ;;',
            '    failure) exit 42 ;;',
            '    ambiguous) exit 143 ;;',
            '    interrupt) kill -INT "$PPID"; exec sleep 3 ;;',
            '    terminate) kill -TERM "$PPID"; exec sleep 3 ;;',
            '  esac',
            'fi',
            'exec sleep 3'
        ].join("\n"));
        const launchEnv={...process.env,PATH:bin+":"+process.env.PATH,XDG_SESSION_TYPE:"wayland",WAYLAND_DISPLAY:"synthetic",XDG_STATE_HOME:state,TMPDIR:temp,FAKE_MODE:mode,FAKE_ISLAND:island,SMARTBAR_ENABLE_REAL_TRAY:"0"};
        const result=spawnSync("bash",[path.join(temp,"probar.sh")],{env:launchEnv,encoding:"utf8",timeout:10000});
        assert.equal(result.status,exit,JSON.stringify(result));
        assert.ok(result.stdout.includes("finalizacion="+reason),result.stdout);
        const session=fs.readFileSync(path.join(logs,"ultima_sesion.txt"),"utf8").trim();
        assert.equal(fs.readFileSync(path.join(session,"inicio-supervisor.txt"),"utf8"),"started-v1\n");
        assert.equal(fs.readFileSync(path.join(session,"fin-supervisor.txt"),"utf8"),"finished-v1\n");
        const report=path.join(session,"informe-local.json");
        assert.equal(fs.existsSync(report),reportExpected);
        assert.ok(!fs.readdirSync(session).some(x=>x.startsWith(".informe-")));
        assert.equal(fs.readFileSync(prefs,"utf8"),"preferencias-sinteticas");
        assert.equal(fs.readFileSync(catalog,"utf8"),"catalogo-sintetico");
        for(const log of ["soledad.log","malvina.log"]) assert.ok(fs.readFileSync(path.join(session,log),"utf8").includes("log-sintetico"));
        assert.ok(!fs.readdirSync(temp).some(x=>x.startsWith("smartbar-juntas.")));
        if(reportExpected) {
            const data=JSON.parse(fs.readFileSync(report,"utf8"));
            assert.equal(data.incident.scope,"soledad");
            assert.equal(data.environment.qtVersion,"6.12.0");
            assert.equal(data.versionEvidence.qt,"island_runtime");
            assert.equal(data.environment.revision,null);
            assert.equal(data.buildEvidence.artifactSha256,require("node:crypto").createHash("sha256").update(fs.readFileSync(island)).digest("hex"));
            assert.equal(data.buildEvidence.checkoutRevision,null);
            assert.equal(data.buildEvidence.exactExecutedRevision,null);
            assert.ok(!JSON.stringify(data).includes("log-sintetico"));
            assert.equal(data.incident.exitCode,mode==="failure"?42:null);
            assert.equal(data.incident.signal,null);
            assert.equal(data.supervisorObservation.waitStatus,mode==="failure"?42:143);
            assert.equal(fs.statSync(report).mode&0o777,0o600);
        }
        if(generatorFailure) assert.ok(result.stderr.includes("informe local no disponible"),result.stderr);
        if(reportExpected||generatorFailure) {
            assert.ok(result.stdout.includes("revisar_informe_local.cjs "+path.basename(session)));
            assert.ok(result.stdout.includes("ver_diagnostico_local.cjs "+path.basename(session)));
            // Abrir explícitamente la sesión ofrecida, sin escritorio real.
            const viewer=path.join(scripts,"ver_diagnostico_local.cjs");
            const env={...process.env,XDG_STATE_HOME:state,DISPLAY:"",WAYLAND_DISPLAY:""};
            const view=spawnSync(process.execPath,[viewer,path.basename(session)],{env,encoding:"utf8",timeout:5000});
            assert.equal(view.status,0,view.stderr);
            assert.ok(view.stderr.includes("Visor gráfico no disponible"));
            assert.equal(view.stdout.includes("Informe local (JSON completo)"),reportExpected);
            assert.ok(!view.stdout.includes("log-sintetico"));
            const detail=spawnSync(process.execPath,[viewer,path.basename(session),"--logs"],{env,encoding:"utf8",timeout:5000});
            assert.equal(detail.status,0,detail.stderr);
            assert.ok(detail.stdout.includes("log-sintetico"));
            const {review}=require("../scripts/revisar_informe_local.cjs");
            const local=review(logs,path.basename(session),false);
            assert.equal(local.status,0);
            assert.equal(local.text.includes("Informe local (JSON completo)"),reportExpected);
            assert.ok(!local.text.includes("log-sintetico"));
            assert.ok(review(logs,path.basename(session),true).text.includes("log-sintetico"));
        } else {
            assert.ok(!result.stdout.includes("revisar_informe_local.cjs"));
            assert.ok(!result.stdout.includes("ver_diagnostico_local.cjs"));
        }
        const marker=path.join(session,"fallo-local.txt");
        assert.equal(fs.existsSync(marker),reportExpected||generatorFailure);
        if(fs.existsSync(marker)) {
            assert.equal(fs.readFileSync(marker,"utf8"),"failure\n");
            assert.equal(fs.statSync(marker).mode&0o777,0o600);
        }
        const oldFiles=new Map(fs.readdirSync(session).map(name=>[name,fs.readFileSync(path.join(session,name))]));
        const second=spawnSync("bash",[path.join(temp,"probar.sh")],{
            env:{...launchEnv,FAKE_MODE:"normal"},encoding:"utf8",timeout:10000});
        assert.equal(second.status,0,JSON.stringify(second));
        assert.equal(second.stdout.includes("diagnóstico de la sesión anterior disponible"),reportExpected||generatorFailure);
        assert.equal(second.stdout.includes("revisar_informe_local.cjs "+path.basename(session)),reportExpected||generatorFailure);
        assert.equal(second.stdout.includes("decidir_informe_local.cjs "+path.basename(session)),reportExpected);
        assert.equal(second.stdout.includes("Informe estructurado no disponible"),generatorFailure);
        assert.ok(!second.stdout.includes("log-sintetico"));
        assert.notEqual(fs.readFileSync(path.join(logs,"ultima_sesion.txt"),"utf8").trim(),session);
        for(const [name,bytes] of oldFiles) assert.deepEqual(fs.readFileSync(path.join(session,name)),bytes);
        assert.deepEqual(fs.readdirSync(session).sort(),[...oldFiles.keys()].sort());
    } finally {fs.rmSync(temp,{recursive:true,force:true});}
}
scenario("normal",0,"normal_exit",false);
scenario("interrupt",130,"interrupted",false);
scenario("terminate",143,"terminated",false);
scenario("failure",7,"unexpected_exit",true);
scenario("ambiguous",7,"ambiguous_exit",true);
scenario("failure",7,"unexpected_exit",false,true);
console.log("Cierre integral: seis escenarios, acceso al visor, logs, preferencias, limpieza y degradación aprobados.");
