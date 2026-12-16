// SPDX-License-Identifier: MIT
// Prueba nativa sin sesión KDE ni bus real: Node simula el adaptador local.
#include "../sni_menu_reader.h"
#include <QCoreApplication>
#include <QEventLoop>
#include <QFile>
#include <QTemporaryDir>
#include <QTimer>
#include <QDebug>
#include <QQmlEngine>
#include <QQmlComponent>
#include <QQmlContext>
#include <memory>
#include <cstdio>

static void check(bool condition, const char *message) {
    if (!condition) qFatal("%s", message);
}
int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    const bool probe = argc == 5 && QString::fromLocal8Bit(argv[2]) == "--probe";
    check(argc == 2 || probe, "ruta QML de producción requerida");
    QFile source(QString::fromLocal8Bit(argv[1]));
    check(source.open(QIODevice::ReadOnly), "leer QML de producción");
    const QString qml = QString::fromUtf8(source.readAll());
    const auto start = qml.indexOf("    function acceptResult(");
    const auto end = qml.indexOf("\n    function displayLabel(", start);
    check(start >= 0 && end > start, "extraer función real");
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
    if (mode === "sixteen") value.layout.entries=Array.from({length:16},(_,i)=>({...row,id:i+1}));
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
    SniMenuReader reader(true, probe ? QString::fromLocal8Bit(argv[3]) : path);
    if (probe && !reader.available()) {
        std::puts("Steam Qt: transporte=no-disponible");
        return 4;
    }
    check(reader.available(), "Node y script requeridos");
    check(!reader.readMenu("--bad"), "ID inválido");
    QQmlEngine engine;
    engine.rootContext()->setContextProperty("testReader", &reader);
    QQmlComponent component(&engine);
    const QString harness = QStringLiteral(R"QML(
import QtQml
QtObject {
    id: root
    property bool runtimeActive: true
    property bool requested: true
    property string requestedId: "org.ok"
    property bool waiting: false
    property bool loading: true
    property bool readFailed: false
    property bool originalArrayCheck: false
    property int received: 0
    property var rows: []
    property int rowCount: rows.length
    function stillRegistered(id) { return id === requestedId }
    function markReadFailure(id) { readFailed = true; loading = false; rows = [] }
    property Connections transport: Connections {
        target: testReader
        function onMenuReady(id, data) {
            if (id !== root.requestedId) return
            root.originalArrayCheck = Array.isArray(data.entries)
            root.received++
            root.acceptResult(id, data)
        }
    }
)QML") + qml.mid(start, end-start) + QStringLiteral("\n}\n");
    component.setData(harness.toUtf8(), QUrl());
    if (component.isError()) qWarning() << component.errors();
    std::unique_ptr<QObject> view(component.create());
    check(bool(view), "crear consumidor QML");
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
    if (probe) {
        const QString id = QString::fromLocal8Bit(argv[4]);
        view->setProperty("requestedId", id);
        run(id);
        const bool delivered = ready==1 && view->property("received").toInt()==1 &&
            !view->property("readFailed").toBool() && !view->property("loading").toBool();
        std::printf("Steam Qt: transporte=%s opciones=%d visibles=%d array_original=%s\n",
            ready==1 ? "ok" : "fallo",
            int(result.value("entries").toList().size()), view->property("rowCount").toInt(),
            view->property("originalArrayCheck").toBool() ? "true" : "false");
        return delivered ? 0 : 4;
    }
    run("org.ok");
    check(ready==1 && failed==0 && !reentered,"entrega única y no reentrante");
    check(result.value("service").toString()==":1.54","identidad");
    check(result.value("entries").toList().size()==1,"entradas");
    check(view->property("received").toInt()==1 && !view->property("readFailed").toBool() &&
          !view->property("loading").toBool(),"entrega real a QML");
    qInfo() << "SNI_QML_TRANSPORT: original Array.isArray=" << view->property("originalArrayCheck").toBool();
    // Exercise 16 real-shaped rows via QProcess -> QVariantMap -> production acceptResult.
    view->setProperty("requestedId", "org.sixteen");
    run("org.sixteen");
    check(view->property("received").toInt()==2 && !view->property("readFailed").toBool() &&
          view->property("rowCount").toInt()==16,"16 entradas en QML");
    ready--; // keep existing rejection counters scoped to the original cases
    qInfo() << "SNI_QML_TRANSPORT: 16 entradas recibidas por función de producción";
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
