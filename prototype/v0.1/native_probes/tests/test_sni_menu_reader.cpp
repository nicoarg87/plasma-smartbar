// SPDX-License-Identifier: MIT
// Prueba nativa sin sesión KDE ni bus real: Node simula el adaptador local.
#include "../sni_menu_reader.h"
#include <QCoreApplication>
#include <QEventLoop>
#include <QFile>
#include <QTemporaryDir>
#include <QTimer>
#include <QDebug>

static void check(bool condition, const char *message) {
    if (!condition) qFatal("%s", message);
}
int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    QTemporaryDir dir;
    check(dir.isValid(), "directorio temporal");
    const QString path = dir.filePath("fake.cjs");
    QFile script(path);
    check(script.open(QIODevice::WriteOnly), "crear script");
    const QByteArray fixture = R"JS(
const id = process.argv[2];
const mode = id.split(".")[1].split("/")[0];
const row = {id:7,label:"Volumen",type:"",enabled:true,visible:true,submenu:false};
const value = {identity:{service:":1.54",itemPath:"/StatusNotifierItem",menuPath:"/MenuBar"},
    layout:{revision:3,rootId:0,root:{},entries:[row]}};
if (mode === "slow") setTimeout(()=>console.log(JSON.stringify(value)),30000);
else if (mode === "oversize") process.stdout.write("x".repeat(150000));
else if (mode === "invalid") console.log("not JSON");
else if (mode === "failure") process.exitCode=4;
else {
    if (mode === "duplicate") value.layout.entries.push(row);
    if (mode === "wrongpath") value.identity.itemPath="/Otro";
    if (mode === "wrongtype") row.enabled="true";
    console.log(JSON.stringify(value));
}
)JS";
    check(script.write(fixture) == fixture.size(), "escribir script");
    script.close();

    SniMenuReader disabled(false, path);
    check(!disabled.available() && !disabled.readMenu("org.ok"), "deshabilitado");
    SniMenuReader reader(true, path);
    check(reader.available(), "Node y script requeridos");
    check(!reader.readMenu("--bad"), "ID inválido");
    int ready=0, failed=0;
    QVariantMap result;
    bool reentered=false;
    QObject::connect(&reader, &SniMenuReader::menuReady, &app,
        [&](const QString &, const QVariantMap &menu) {
            ++ready;
            result=menu;
            reentered=reader.readMenu("org.ok");
        });
    QObject::connect(&reader, &SniMenuReader::menuFailed, &app,
        [&](const QString &) { ++failed; });
    auto run=[&](const QString &id, bool cancel=false) {
        QEventLoop loop;
        QTimer watchdog;
        watchdog.setSingleShot(true);
        QObject::connect(&watchdog, &QTimer::timeout, &loop, &QEventLoop::quit);
        auto done=QObject::connect(&reader,&SniMenuReader::busyChanged,&loop,[&] {
            if (!reader.busy()) loop.quit();
        });
        check(reader.readMenu(id), "inicio solicitud");
        check(!reader.readMenu("org.ok"), "solicitud simultánea");
        if (cancel) QTimer::singleShot(100,&reader,&SniMenuReader::cancel);
        watchdog.start(15000);
        if (reader.busy()) loop.exec();
        check(!reader.busy(),"solicitud no terminó dentro del límite");
        QObject::disconnect(done);
    };
    run("org.ok");
    check(ready==1 && failed==0 && !reentered,"entrega única y no reentrante");
    check(result.value("service").toString()==":1.54","identidad");
    check(result.value("entries").toList().size()==1,"entradas");
    for (const QString &mode : {QString("invalid"),QString("failure"),QString("oversize"),
             QString("duplicate"),QString("wrongpath"),QString("wrongtype")}) {
        const int before=failed;
        run("org."+mode);
        check(failed==before+1 && ready==1,"rechazo de respuesta");
    }
    run(":1.54"); // fixture interpreta 54 como modo normal: mismo propietario
    check(ready==2 && failed==6,"identidad única correcta");
    run(":1.55");
    check(ready==2 && failed==7,"rechazar otro propietario único");
    auto cancelBeforeStart=QObject::connect(&reader,&SniMenuReader::busyChanged,&app,[&] {
        if (reader.busy()) reader.cancel();
    });
    check(!reader.readMenu("org.ok") && !reader.busy(),"cancelación antes de arrancar");
    QObject::disconnect(cancelBeforeStart);
    check(ready==2 && failed==7,"sin entrega por cancelación previa");
    run("org.slow",true);
    check(ready==2 && failed==7,"cancelación sin entrega tardía");
    run("org.ok");
    check(ready==3 && failed==7,"reutilización tras cancelar");
    run("org.slow");
    check(ready==3 && failed==8,"límite total de tiempo");
    qInfo() << "OK: consumidor Qt SNI, respuestas, cancelación y timeout; sin KDE ni D-Bus.";
    return 0;
}
