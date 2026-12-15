// SPDX-License-Identifier: MIT
"use strict";
// Ejercita la función QML real con señales simuladas. No inicia aplicaciones.
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const base=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(base,p),"utf8");
const popup=read("package/contents/ui/SoLauncherPopup.qml");
const host=read("package/contents/ui/SoledadLauncherHost.qml");
const start=popup.indexOf("    function selectApplication(entry) {");
const end=popup.indexOf("\n    function categoryOptions()",start);
assert(start>=0 && end>start);
const calls=[],closed=[],demo=[];
const ctx={realLaunchEnabled:true,catalogIsReal:true,autoCollapseOnSelection:true,lastChosenApplication:"",
    launchDesktopEntry:id=>calls.push(id), close:()=>closed.push(true),
    appSelected:(...args)=>demo.push(args)};
vm.createContext(ctx);
vm.runInContext(popup.slice(start,end),ctx);
const app={name:"Alacritty",desktopId:"Alacritty.desktop"};
ctx.selectApplication(app);
ctx.selectApplication(app);
assert.deepEqual(calls,["Alacritty.desktop","Alacritty.desktop"],"Cada selección explícita solicita inicio, aunque coincida el ID");
assert.equal(closed.length,2);
assert.equal(demo.length,0);
ctx.selectApplication(null);
assert.equal(calls.length,2);
assert(host.includes("host.requestLaunchDesktopEntry(desktopId)"));
assert(host.indexOf("host.closeInstalledLauncher()",host.indexOf("onLaunchDesktopEntry:")) <
       host.indexOf("host.requestLaunchDesktopEntry(desktopId)"));
const cpp=read("native_probes/soledad_input_mask_main.cpp");
const native=cpp.slice(cpp.indexOf("Q_INVOKABLE bool launchDesktopEntry"),cpp.indexOf("// Perfil visual compartido"));
// Arch usa kioclient sin sufijo. La alternativa se resuelve ANTES de
// despachar, nunca repitiendo la solicitud si KDE ya aceptó el proceso.
const explicit6=native.indexOf('QStandardPaths::findExecutable(QStringLiteral("kioclient6"))');
const generic=native.indexOf('QStandardPaths::findExecutable(QStringLiteral("kioclient"))');
const dispatch=native.indexOf("QProcess::startDetached(");
assert(explicit6>=0 && generic>explicit6 && dispatch>generic);
assert(native.slice(explicit6,generic).includes("if (kioclient.isEmpty())"));
assert(native.slice(generic,dispatch).includes("if (kioclient.isEmpty())"));
assert.equal(native.match(/QProcess::startDetached\(/g).length,1);
assert(native.includes("kioclient6/kioclient no disponibles"));
assert(native.includes('<< "cliente=" << QFileInfo(kioclient).fileName()'));
assert(native.includes("QProcess::startDetached("));
assert(native.includes('QStringLiteral("exec"), entry.absoluteFilePath()'));
assert(native.includes("QString(), &clientPid"));
assert(native.includes("pid intermediario="));
assert(!native.includes("kill("));
for (const file of ["preview_soledad_input_mask.qml","preview_malvina_input_mask.qml"]) {
    const qml=read(file);
    assert(qml.includes("solicitud de inicio KDE despachada por ID"));
    assert(!qml.includes("aplicación KDE iniciada por ID"));
}
console.log("OK: dos selecciones del mismo ID generan dos solicitudes; cierre del launcher y diagnóstico de intermediario sin afirmar apertura de ventana.");
