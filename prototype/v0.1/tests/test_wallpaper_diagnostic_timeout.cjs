#!/usr/bin/env node
// SPDX-License-Identifier: MIT
"use strict";
// Ejecuta el auxiliar real con proveedor y reloj ficticios; nunca usa D-Bus real.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const script = path.resolve(__dirname, "../inspeccionar_wallpaper_kde.sh");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "smartbar-wallpaper-diagnostic-"));
const marker = path.join(temp, "invoked");
const timer = path.join(temp, "timeout");
const mock = (name, text) => fs.writeFileSync(path.join(temp, name), "#!/bin/bash\n"+text, {mode:0o700});
const env = {PATH:temp, XDG_SESSION_TYPE:"wayland", MARKER:marker, LC_ALL:"C"};
const run = () => spawnSync("/bin/bash", [script], {env, encoding:"utf8", timeout:2000, maxBuffer:20000});
try {
    mock("qdbus6", '[[ "$#" == 4 && "$1" == org.kde.plasmashell && "$2" == /PlasmaShell && "$3" == org.kde.PlasmaShell.evaluateScript ]] || exit 91\nprintf "called" > "$MARKER"\nprintf "SMARTBAR_WALLPAPER_KDE={\\"desktops\\":[],\\"count\\":0}\\n"\n');
    let result = run();
    assert.equal(result.status,3,"Sin timeout debe cancelar antes de D-Bus");
    assert.match(result.stderr,/Falta timeout/);
    assert(!fs.existsSync(marker),"No consultar proveedor sin límite temporal");
    mock("timeout", '[[ "$1" == 10s ]] || exit 92\nshift\nexec "$@"\n');
    result = run();
    assert.equal(result.status,0,result.stderr);
    assert.match(result.stdout,/SMARTBAR_WALLPAPER_KDE=/);
    assert.equal(fs.readFileSync(marker,"utf8"),"called");
    fs.unlinkSync(marker);
    fs.unlinkSync(timer);
    mock("timeout", '[[ "$1" == 10s ]] || exit 92\nexit 124\n');
    result = run();
    assert.equal(result.status,124,"Propagar expiración sin nuevo intento");
    assert(!fs.existsSync(marker));
    assert(!result.stdout.includes("No se modificó ningún wallpaper"),"No presentar expiración como diagnóstico completo");
    console.log("OK: diagnóstico wallpaper acotado (ausencia, ejecución y expiración); sin D-Bus real");
} finally {
    fs.rmSync(temp,{recursive:true,force:true});
}
