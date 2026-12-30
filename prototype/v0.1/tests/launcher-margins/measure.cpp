// SPDX-License-Identifier: MIT
// EB25: actual LayerShell attached-property conversion in an isolated Qt
// process. No compositor, display server, SmartBar installation or panel.
#include "../../native_probes/launcher_margin_factory.h"
#include <QCoreApplication>
#include <QFile>
#include <QGuiApplication>
#include <QMargins>
#include <QQmlComponent>
#include <QQmlContext>
#include <QQmlEngine>
#include <QUrl>
#include <QVariant>
#include <QDebug>
#include <atomic>
#include <cstdio>
#include <memory>

static std::atomic<int> conversionWarnings{0};
static void logMessage(QtMsgType type, const QMessageLogContext &, const QString &message)
{
    if ((type == QtWarningMsg || type == QtCriticalMsg) &&
        message.contains("QJSValue", Qt::CaseInsensitive) &&
        message.contains("QMargins", Qt::CaseInsensitive))
        ++conversionWarnings;
    const QByteArray bytes = message.toLocal8Bit();
    std::fprintf(stderr, "%s\n", bytes.constData());
}

int main(int argc, char **argv)
{
    QGuiApplication app(argc, argv);
    if (argc != 3 || QGuiApplication::platformName() != "offscreen")
        return 2;
    const QString check = QString::fromLocal8Bit(argv[2]);
    if (check != "geometry" && check != "warning") return 2;
    qInstallMessageHandler(logMessage);
    qInfo() << "EB25_QT" << qVersion() << check;

    QFile file(QString::fromLocal8Bit(argv[1]));
    if (!file.open(QIODevice::ReadOnly)) return 2;
    const QByteArray source = file.readAll();
    // Test the product verbatim and the very same factory built into it.
    LauncherMarginFactory factory;
    QQmlEngine engine;
    QQmlComponent ownerComponent(&engine);
    ownerComponent.setData(R"QML(import QtQml
QtObject {
    property real installedLauncherScreenLeft: 123.6
    property real installedLauncherPopupWidth: 300
    property real installedLauncherPopupHeight: 400
    property bool installedLauncherPopupVisible: false
    property bool realTrackedFullscreen: false
    property bool launcherRequestedOpen: false
    function closeInstalledLauncher() {}
})QML", QUrl());
    std::unique_ptr<QObject> owner(ownerComponent.create());
    if (!owner) {
        qCritical() << ownerComponent.errors();
        return 2;
    }

    QQmlComponent component(&engine);
    component.setData(source, QUrl::fromLocalFile(file.fileName()));
    std::unique_ptr<QObject> root(component.createWithInitialProperties(
        {{"ownerBar", QVariant::fromValue(owner.get())},
         {"marginFactory", QVariant::fromValue(static_cast<QObject *>(&factory))}}));
    if (!root) {
        qCritical() << component.errors();
        return 2;
    }
    QObject *attached = nullptr;
    for (auto *child : root->findChildren<QObject *>()) {
        if (QByteArray(child->metaObject()->className()) == "LayerShellQt::Window" &&
            child->metaObject()->indexOfProperty("margins") >= 0) {
            if (attached) return 2;
            attached = child;
        }
    }
    if (!attached) {
        qCritical() << "EB25_ATTACHED_OBJECT_MISSING";
        return 2;
    }

    auto measure = [&](const char *phase, const QMargins &expected) {
        QCoreApplication::processEvents();
        const auto value = attached->property("margins");
        const bool typedValue = value.metaType() == QMetaType::fromType<QMargins>();
        const auto actual = value.value<QMargins>();
        const bool equal = typedValue && actual == expected;
        qInfo() << "EB25_MARGIN" << phase << "typed" << typedValue
                << "actual" << actual << "expected" << expected << "ok" << equal;
        return equal;
    };
    // Assert the native value, not the evaluated JS object or window x/y.
    bool geometry = measure("initial", QMargins(124, 52, 0, 0));
    if (!owner->setProperty("installedLauncherScreenLeft", 319.2) ||
        !root->setProperty("topOffset", 63.7)) return 2;
    geometry = measure("rebound", QMargins(319, 64, 0, 0)) && geometry;
    if (!owner->setProperty("installedLauncherScreenLeft", -12.5) ||
        !root->setProperty("topOffset", 21.0)) return 2;
    geometry = measure("clamped", QMargins(0, 48, 0, 0)) && geometry;
    qInfo() << "EB25_RESULT" << "geometry" << geometry
            << "conversionWarnings" << conversionWarnings.load();
    // The two CI steps independently expose geometry and warnings.
    // Neither calls an expected product failure a success.
    return (check == "geometry" ? geometry : conversionWarnings.load() == 0) ? 0 : 1;
}

