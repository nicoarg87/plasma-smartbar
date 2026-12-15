// SPDX-License-Identifier: MIT
"use strict";
// Run the production helper against a private, simulated Plasma scripting bus.
// No system DBus, no KDE, no private user data.
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const base=path.resolve(__dirname,".."),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-fade-tx-"));
const stub=path.join(tmp,"bin"), desktop=path.join(tmp,"desktop.json");
const id="org.plasma-smartbar.fade",initial="file:///test-original.png";
const env={...process.env,PATH:stub+path.delimiter+process.env.PATH,XDG_DATA_HOME:path.join(tmp,"data"),XDG_STATE_HOME:path.join(tmp,"state"),SMARTBAR_TEST_DESKTOP:desktop};
const backup=path.join(env.XDG_STATE_HOME,"plasma-smartbar/ensayos/wallpaper-playa24hs-original.json");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
function run(...args){return spawnSync(process.execPath,[path.join(base,"scripts/wallpaper_playa_kde.cjs"),...args],{env,encoding:"utf8",timeout:15000})}
function ok(...args){const r=run(...args);assert.equal(r.status,0,r.stderr);return r}
try {
    fs.mkdirSync(stub);
    fs.writeFileSync(desktop,JSON.stringify({id:8,screen:0,plugin:"org.kde.image",groups:{"org.kde.image":{Image:initial,FillMode:2,Color:"#fff"}}}));
    fs.writeFileSync(path.join(stub,"qdbus6"),`#!/usr/bin/env node
const fs=require("node:fs"),vm=require("node:vm"),p=process.env.SMARTBAR_TEST_DESKTOP;
const data=JSON.parse(fs.readFileSync(p));let group="";
const d={id:data.id,screen:data.screen,get wallpaperPlugin(){return data.plugin},set wallpaperPlugin(v){data.plugin=v},set currentConfigGroup(v){group=v[1]},readConfig(k,def){return data.groups[group]?.[k]??def},writeConfig(k,v){(data.groups[group]??={})[k]=v}};
vm.runInNewContext(process.argv[5],{desktopsForActivity:()=>[d],currentActivity:()=>"test",print:s=>console.log(s)});
fs.writeFileSync(p,JSON.stringify(data));
`,{mode:0o700});
    fs.writeFileSync(path.join(stub,"kpackagetool6"),`#!/usr/bin/env node
const fs=require("node:fs"),path=require("node:path");
const source=process.argv[5],destination=path.join(process.env.XDG_DATA_HOME,"plasma/wallpapers/org.plasma-smartbar.fade");
fs.mkdirSync(path.dirname(destination),{recursive:true});
fs.cpSync(source,destination,{recursive:true,errorOnExist:true,force:false});
`,{mode:0o700});
    ok("day");
    const native=read(desktop).groups["org.kde.image"];
    assert.notEqual(native.Image,initial);
    ok("enable-fade");
    assert.equal(read(desktop).plugin,id);
    assert.deepEqual(read(desktop).groups["org.kde.image"],native);
    assert.equal(read(backup).fadeNativeImage,native.Image);
    assert.deepEqual(JSON.parse(read(desktop).groups[id].TransitionRequest),{theme:"day",durationMs:0});
    const beforeInvalid=fs.readFileSync(desktop,"utf8");
    assert.equal(run("night","60001").status,2);
    assert.equal(fs.readFileSync(desktop,"utf8"),beforeInvalid);
    ok("night","30000");
    assert.deepEqual(JSON.parse(read(desktop).groups[id].TransitionRequest),{theme:"night",durationMs:30000});
    assert.ok(read(backup).fadeUntil>Date.now());
    const busy=run("sunset","30000");
    assert.equal(busy.status,3);
    assert.match(busy.stderr,/fundido en curso; reintento_ms=[1-9][0-9]*/);
    ok("night","30000"); // duplicate must not destroy undo
    ok("undo");
    assert.deepEqual(JSON.parse(read(desktop).groups[id].TransitionRequest),{theme:"day",durationMs:0});
    ok("sunset","1000");
    ok("disable-fade");
    assert.equal(read(desktop).plugin,"org.kde.image");
    assert.deepEqual(read(desktop).groups["org.kde.image"],native);
    assert.equal(read(backup).fadeNativeImage,undefined);
    ok("restore");
    assert.equal(read(desktop).groups["org.kde.image"].Image,initial);
    ok("day");ok("enable-fade");
    const changed=read(desktop);changed.groups[id].TransitionRequest=JSON.stringify({theme:"night",durationMs:0});
    fs.writeFileSync(desktop,JSON.stringify(changed));
    const before=fs.readFileSync(desktop,"utf8");
    assert.equal(run("day","30000").status,3);
    assert.equal(run("disable-fade").status,3);
    assert.equal(fs.readFileSync(desktop,"utf8"),before);
    console.log("OK: helper de producción: activación explícita, 30 s, bloqueo simultáneo, undo, restauración y cambio externo protegido (bus simulado).");
} finally {fs.rmSync(tmp,{recursive:true,force:true})}
