// SPDX-License-Identifier: MIT
// Verify the exact production binding on a real LayerShell attached property.
// The rest of each window depends on KDE TaskManager, SNI, KPipeWire, etc.;
// those integrations are exercised separately by the KWin startup workflow.
#include "../../native_probes/launcher_margin_factory.h"
#include <QCoreApplication>
#include <QFile>
#include <QEventLoop>
#include <QTimer>
#include <QFileInfo>
#include <QGuiApplication>
#include <QMargins>
#include <QQmlComponent>
#include <QQmlEngine>
#include <QQmlContext>
#include <QWindow>
#include <QScreen>
#include <QDebug>
#include <algorithm>
#include <atomic>
#include <memory>
#include <cstdio>
static std::atomic<int> conversionWarnings{0};
static void logMessage(QtMsgType type, const QMessageLogContext &, const QString &message) {
    if ((type==QtWarningMsg || type==QtCriticalMsg) &&
        message.contains("QJSValue", Qt::CaseInsensitive) &&
        message.contains("QMargins", Qt::CaseInsensitive))
        ++conversionWarnings;
    std::fprintf(stderr,"%s\n",message.toLocal8Bit().constData());
}
int main(int argc,char **argv) {
    QGuiApplication app(argc,argv);
    if ((argc!=2 && argc!=3) || app.platformName()!="offscreen") return 2;
    qInstallMessageHandler(logMessage);
    QFile file(QString::fromLocal8Bit(argv[1]));
    if (!file.open(QIODevice::ReadOnly)) return 2;
    const auto name=QFileInfo(file).baseName();
    const bool sni=name=="LayerShellSniMenu", tray=name=="LayerShellTraySecondary";
    const bool host=name=="preview_soledad_input_mask" || name=="preview_malvina_input_mask";
    if (!sni && !tray && !host && name!="LayerShellTaskThumbnail" && name!="LayerShellTaskGroupPicker") return 2;
    if (host!=(argc==3)) return 2;
    const auto source=file.readAll();
    const QByteArray marker("    LayerShell.Window.margins: ");
    const auto start=source.indexOf(marker), end=source.indexOf('\n',start);
    if (start<0 || end<=start || source.indexOf(marker,start+marker.size())>=0) return 2;
    auto binding=source.mid(start,end-start);
    const QByteArray mode=host?QByteArray(argv[2]):QByteArray();
    if (host) {
        const QByteArray legacy=marker+(name=="preview_soledad_input_mask"?
            "({ left: 0, top: 0, right: 0, bottom: 0 })":"({left: 0, top: 0, right: 0, bottom: 0})");
        const QByteArray typed=marker+"smartbarLauncherMargins.create(0, 0, 0, 0)";
        if (mode=="baseline" || mode=="candidate") {
            if (binding!=legacy) return 2;
            if (mode=="candidate") binding=typed;
        } else if (mode=="product") {
            if (binding!=typed) return 2;
        } else return 2;
    } else if (!binding.startsWith(marker+"marginFactory.create(") || !binding.endsWith(")")) return 2;
    const QByteArray qml=R"QML(import QtQuick
import QtQuick.Window
import org.kde.layershell 1.0 as LayerShell
Window {
    required property var marginFactory
    visible: true // offscreen platform only, required for real width-change signals
    width: 300
    height: 150
    property real leftOffset: 123.6
    property real topOffset: 52
    property real centerX: 273.6
)QML"+binding+"\n}\n";
    LauncherMarginFactory factory;
    QQmlEngine engine;
    engine.rootContext()->setContextProperty("smartbarLauncherMargins", &factory);
    QQmlComponent component(&engine);
    component.setData(qml,QUrl());
    std::unique_ptr<QObject> root(component.createWithInitialProperties(
        {{"marginFactory",QVariant::fromValue(static_cast<QObject*>(&factory))}}));
    if (!root) { qCritical()<<component.errors(); return 2; }
    QObject *attached=nullptr;
    for (auto *child:root->findChildren<QObject*>()) {
        if (QByteArray(child->metaObject()->className())=="LayerShellQt::Window" &&
            child->metaObject()->indexOfProperty("margins")>=0) {
            if (attached) return 2;
            attached=child;
        }
    }
    auto *window=qobject_cast<QWindow*>(root.get());
    if (!attached || !window || !window->screen() || window->screen()->size().width()<450) return 2;
    const int screenWidth=window->screen()->size().width();
    auto measure=[&](const char *phase,const QMargins &expected){
        QCoreApplication::processEvents();
        const auto value=attached->property("margins");
        const bool ok=value.metaType()==QMetaType::fromType<QMargins>() && value.value<QMargins>()==expected;
        qInfo()<<name<<phase<<value.value<QMargins>()<<"expected"<<expected<<ok;
        return ok;
    };
    if (host) {
        const bool zero=measure("host-zero",QMargins(0,0,0,0));
        const int warnings=conversionWarnings.load();
        qInfo()<<name<<mode<<"zero"<<zero<<"QJSValue-to-QMargins warnings"<<warnings;
        // The legacy geometry defaults to zero; the warning, not a geometry
        // regression or CPU claim, is the independently tested defect.
        return zero&&(mode=="baseline"?warnings>0:warnings==0)?0:1;
    }
    bool ok=measure("initial",QMargins(124,52,0,0));
    if (!root->setProperty("leftOffset",319.2) || !root->setProperty("centerX",469.2) ||
        !root->setProperty("topOffset",63.7)) return 2;
    const int rebound=sni?std::min(319,screenWidth-300):319;
    ok=measure("rebound",QMargins(rebound,64,0,0))&&ok;
    if (!root->setProperty("leftOffset",tray?0.4:-12.5) ||
        !root->setProperty("centerX",-30.0) || !root->setProperty("topOffset",-12.0)) return 2;
    ok=measure("lower-bound",QMargins(0,sni||tray?0:48,0,0))&&ok;
    if (sni) {
        if (!root->setProperty("centerX",screenWidth+200)) return 2;
        ok=measure("right-bound",QMargins(screenWidth-300,0,0,0))&&ok;
        window->setWidth(240);
        QEventLoop settle;
        QTimer::singleShot(100,&settle,&QEventLoop::quit);
        settle.exec();
        if (window->width()!=240) { qCritical()<<"offscreen width did not change"<<window->width(); return 2; }
        ok=measure("width-rebound",QMargins(screenWidth-240,0,0,0))&&ok;
    }
    qInfo()<<name<<"native geometry"<<ok<<"QJSValue-to-QMargins warnings"<<conversionWarnings.load();
    return ok&&conversionWarnings.load()==0?0:1;
}
