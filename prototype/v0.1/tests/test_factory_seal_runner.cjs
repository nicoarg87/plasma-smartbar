// SPDX-License-Identifier: MIT
"use strict";
// Ejecuta el sellador real en una copia descartable, con lectores ficticios.
// No consulta QSettings ni toca temas, instalación o recursos del usuario.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "smartbar-seal-runner-"));
const single = path.join(temp, "scripts");
const script = path.join(single, "sellar_tres_temas_fabrica.cjs");
const first = path.join(temp, "first"), second = path.join(temp, "second");
const mark = path.join(temp, "runner-called"), whichMark = path.join(temp, "which-called");
try {
    for (const d of [single, first, second]) fs.mkdirSync(d);
    fs.copyFileSync(path.resolve(__dirname, "../scripts/sellar_tres_temas_fabrica.cjs"), script);
    const mock = (file, body, mode=0o700) => fs.writeFileSync(file, "#!/bin/sh\n"+body, {mode});
    const runner = path.join(second, "qml6");
    mock(runner, 'printf "%s" "$0" > "$RUNNER_MARK"\nexit 1\n');
    mock(path.join(first, "which"), 'printf "called" > "$WHICH_MARK"\nprintf "%s\\n" "$MOCK_RUNNER"\n');
    mock(path.join(first, "qml6"), "exit 99\n", 0o600);
    const run = (qmlRunner, expected) => {
        for (const f of [mark, whichMark]) fs.rmSync(f, {force:true});
        const env = {PATH:first+path.delimiter+second, RUNNER_MARK:mark,
                     WHICH_MARK:whichMark, MOCK_RUNNER:runner, LC_ALL:"C"};
        if (qmlRunner !== undefined) env.QML_RUNNER=qmlRunner;
        const result=spawnSync(process.execPath,[script], {env, timeout:3000, encoding:"utf8"});
        assert.ifError(result.error);
        assert.equal(result.status,1,result.stderr);
        assert.match(result.stderr,/No se pudieron leer las instantáneas/);
        assert.equal(fs.readFileSync(mark,"utf8"),expected,"Debe ejecutar el lector seleccionado");
        assert(!fs.existsSync(whichMark),"No invocar which ni búsqueda externa");
        assert(!fs.existsSync(path.join(temp,"package")),"No crear recursos ni sellar temas");
    };
    run(undefined, runner); // ignora archivo no ejecutable en la primera entrada PATH
    run(runner, runner);    // override absoluto explícito
    run(first, runner);     // directorio inválido no bloquea el fallback
    const custom = path.join(first,"custom-qml");
    mock(custom,'printf "%s" "$0" > "$RUNNER_MARK"\nexit 1\n');
    run("custom-qml",custom); // override por nombre en PATH
    console.log("OK: búsqueda de lector sin proceso which; 4 casos, sin QSettings ni escritura de temas");
} finally {
    fs.rmSync(temp,{recursive:true,force:true});
}
