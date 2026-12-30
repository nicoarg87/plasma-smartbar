// SPDX-License-Identifier: MIT
// EB25: actual LayerShell attached-property conversion in an isolated Qt
// process. No compositor, display server, SmartBar installation or panel.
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

class MarginFactory : public QObject
{
    Q_OBJECT
public:
    Q_INVOKABLE QVariant create(int left, int top, int right, int bottom) const
    {
        return QVariant::fromValue(QMargins(left, top, right, bottom));
    }
};

int main(int argc, char **argv)
{
    QGuiApplication app(argc, argv);
    if (argc != 4 || QGuiApplication::platformName() != "offscreen")
        return 2;
    const QString variant = QString::fromLocal8Bit(argv[2]);
    const QString check = QString::fromLocal8Bit(argv[3]);
    if ((variant != "actual" && variant != "typed") ||
        (check != "geometry" && check != "warning"))
        return 2;
    qInstallMessageHandler(logMessage);
    qRegisterMetaType<QMargins>();
    qInfo() << "EB25_QT" << qVersion() << variant << check;

    QFile file(QString::fromLocal8Bit(argv[1]));
    if (!file.open(QIODevice::ReadOnly)) return 2;
    QByteArray source = file.readAll();
    const QByteArray original = R"QML(LayerShell.Window.margins: ({
        left: ownerBar ? Math.max(0, Math.round(ownerBar.installedLauncherScreenLeft)) : 0,
        top: Math.max(48, Math.round(topOffset)),
        right: 0, bottom: 0
    }))QML";
    const QByteArray typed = R"QML(LayerShell.Window.margins: eb25MarginFactory.create(
        ownerBar ? Math.max(0, Math.round(ownerBar.installedLauncherScreenLeft)) : 0,
        Math.max(48, Math.round(topOffset)), 0, 0
    ))QML";
    // Even the unmodified branch refuses to test a source with a different
    // binding. The alternative is a private fixture only, not product code.
    if (source.count(original) != 1) return 2;
    if (variant == "typed") source.replace(original, typed);

    MarginFactory factory;
    QQmlEngine engine;
    engine.rootContext()->setContextProperty("eb25MarginFactory", &factory);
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
        {{"ownerBar", QVariant::fromValue(owner.get())}}));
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
        qInfo() << "EB25_MARGIN" << variant << phase << "typed" << typedValue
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
    qInfo() << "EB25_RESULT" << variant << "geometry" << geometry
            << "conversionWarnings" << conversionWarnings.load();
    // The two CI steps independently expose geometry and warnings.
    // Neither calls an expected product failure a success.
    return (check == "geometry" ? geometry : conversionWarnings.load() == 0) ? 0 : 1;
}

#include "measure.moc"
