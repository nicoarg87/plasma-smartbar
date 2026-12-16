#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
// Verifica el límite de proceso real con busctl falso; nunca accede al bus de sesión.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smartbar-menu-"));
const log = path.join(dir, "calls.jsonl");
const cli = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, "../scripts/leer_menu_sni_seguro.cjs");
const id = "org.kde.kmix/StatusNotifierItem";
try {
    const fake = [
        "#!/usr/bin/env node",
        'const fs = require("node:fs");',
        'const a = process.argv.slice(2);',
        'fs.appendFileSync(process.env.SMARTBAR_TEST_LOG, JSON.stringify(a)+"\\n");',
        'if (a.slice(0,3).join(" ") !== "--user --no-pager --timeout=2s") process.exit(9);',
        'const k = a.at(-1);',
        'if (a.includes("GetNameOwner")) {',
        '  if (k === "org.kde.StatusNotifierWatcher") console.log(\'s ":1.10"\');',
        '  else if (k === "org.kde.kmix") console.log(\'s ":1.54"\');',
        '  else process.exit(1);',
        '} else if (k === "RegisteredStatusNotifierItems" && a[4] === ":1.10") {',
        '  console.log(process.env.SMARTBAR_TEST_MODE === "absent" ? "as 0" : \'as 1 "org.kde.kmix/StatusNotifierItem"\');',
        '} else if (k === "Menu" && a[4] === ":1.54") {',
        '  console.log(process.env.SMARTBAR_TEST_MODE === "no-menu" ? \'o "/"\' : \'o "/MenuBar"\');',
        '} else if (a[3] === "--json=short" && a[4] === "call" && a[5] === ":1.54" && a[8] === "GetLayout") {',
        '  console.log(JSON.stringify({type:"u(ia{sv}av)",data:[process.env.SMARTBAR_TEST_MODE === "stale" ? 4 : 3,[0,{},[{type:"(ia{sv}av)",data:[7,{label:{type:"s",data:"Volumen"}},[]]}]]]}));',
        ' } else if (a[3] === "--auto-start=no" && a[4] === "call" && a[5] === ":1.54" && a[6] === "/MenuBar" && a[7] === "com.canonical.dbusmenu" && a[8] === "Event") {',
        '  if (a.slice(9).join(" ") !== "isvu 7 clicked i 0 0") process.exit(9);',
        '  if (process.env.SMARTBAR_TEST_MODE === "event-failure") process.exit(1);',
        '} else process.exit(9);'
    ].join("\n") + "\n";
    fs.writeFileSync(path.join(dir, "busctl"), fake, {mode:0o700});
    function run(args, mode="ok") {
        return spawnSync(process.execPath, [cli, ...args], {
            encoding:"utf8", timeout:15000, maxBuffer:262144,
            env:{...process.env, PATH:dir+path.delimiter+process.env.PATH,
                SMARTBAR_TEST_LOG:log, SMARTBAR_TEST_MODE:mode}
        });
    }
    const good = run([id]);
    assert.equal(good.status,0,good.stderr);
    if(process.argv[3]) {
        const native=spawnSync(path.resolve(process.argv[3]),[path.resolve(__dirname,"../package/contents/ui/LayerShellSniMenu.qml"),"--probe",cli,id],{
            encoding:"utf8",timeout:20000,maxBuffer:262144,
            env:{...process.env,PATH:dir+path.delimiter+process.env.PATH,SMARTBAR_TEST_LOG:log,SMARTBAR_TEST_MODE:"ok"}
        });
        assert.equal(native.status,0,native.stderr);
        assert.match(native.stdout,/Steam Qt: transporte=ok opciones=1 visibles=1 array_original=(true|false)/);
    }
    const parsed = JSON.parse(good.stdout);
    assert.deepEqual(parsed.identity,{service:":1.54",itemPath:"/StatusNotifierItem",menuPath:"/MenuBar"});
    assert.equal(parsed.layout.entries[0].label,"Volumen");
    assert.equal(Object.hasOwn(parsed,"policy"),false);
    assert.equal(good.stderr,"");
    for(const mode of ["absent","no-menu"]){
        const result=run([id],mode);
        assert.equal(result.status,4);
        assert.equal(result.stdout,"");
        assert.equal(result.stderr,"");
    }
    assert.equal(run([]).status,2);
    assert.equal(run(["--bad"]).status,4);
    const calls=fs.readFileSync(log,"utf8").trim().split("\n").map(JSON.parse);
    assert.equal(calls.filter(a=>a.includes("GetLayout")).length,process.argv[3]?2:1);
    assert(!calls.some(a=>a.some(v=>["Event","Activate","ContextMenu","RegisterStatusNotifierHost"].includes(v))));
    console.log("OK: adaptador de proceso SNI, JSON local y 5 escenarios; busctl simulado, sin acciones de lectura.");
    const action = path.join(path.dirname(cli), "ejecutar_menu_sni_seguro.cjs");
    assert(fs.existsSync(action), "helper de selección ausente");
    const displayed = {...parsed.identity, revision:parsed.layout.revision, entries:parsed.layout.entries};
    const events = () => fs.readFileSync(log,"utf8").trim().split("\n").map(JSON.parse).filter(a=>a.includes("Event"));
    function select(mode, snapshot=displayed, selected="7") {
        return spawnSync(process.execPath,[action,id,selected],{
            input:JSON.stringify(snapshot),encoding:"utf8",timeout:18000,maxBuffer:262144,
            env:{...process.env,PATH:dir+path.delimiter+process.env.PATH,SMARTBAR_TEST_LOG:log,SMARTBAR_TEST_MODE:mode}
        });
    }
    assert.equal(select("ok").status,0);
    assert.equal(events().length,1);
    assert.equal(select("stale").status,4);
    assert.equal(select("absent").status,4);
    assert.equal(select("ok",{...displayed,entries:[{...displayed.entries[0],label:"Otra"}]}).status,4);
    assert.equal(select("ok",displayed,"8").status,4);
    assert.equal(events().length,1);
    assert.equal(select("event-failure").status,4);
    assert.equal(events().length,2,"no reintentar un Event fallido");
    for(const call of events()) assert.deepEqual(call,["--user","--no-pager","--timeout=2s","--auto-start=no","call",":1.54","/MenuBar","com.canonical.dbusmenu","Event","isvu","7","clicked","i","0","0"]);
    console.log("PACKAGE_SNI_ACTION: selección aislada, 6 escenarios, revalidación, un Event y sin reintento; busctl simulado.");
} finally {
    fs.rmSync(dir,{recursive:true,force:true});
}
