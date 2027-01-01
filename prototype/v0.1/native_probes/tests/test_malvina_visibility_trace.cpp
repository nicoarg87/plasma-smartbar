// SPDX-License-Identifier: MIT
// Fixture: exact production QML handlers with suppressed Qt debug/info logging.
#include "../malvina_visibility_trace.h"
#include <QCoreApplication>
#include <QFile>
#include <QLoggingCategory>
#include <QQmlComponent>
#include <QQmlContext>
#include <QQmlEngine>
#include <QRegularExpression>
#include <QVariant>
#include <cstdlib>
#include <memory>

static void check(bool ok, const char *message) {
    if (!ok) {
        std::fprintf(stderr, "VISIBILITY_TRACE_TEST_FAILURE: %s\n", message);
        std::exit(1);
    }
}

static QString handler(const QString &source, const QString &name) {
    const QRegularExpression pattern(
        QStringLiteral("^ {8}") + QRegularExpression::escape(name) +
        QStringLiteral(": if \\(smartbarContinuousMode\\)\\n {12}([^\\n]+)$"),
        QRegularExpression::MultilineOption);
    auto matches = pattern.globalMatch(source);
    check(matches.hasNext(), "missing exact handler");
    const auto first = matches.next();
    check(!matches.hasNext(), "ambiguous handler");
    return name + QStringLiteral(": if (smartbarContinuousMode) ") + first.captured(1);
}

static void exercise(const QString &completed, const QString &changed, bool enabled,
                     MalvinaVisibilityTrace &trace) {
    QQmlEngine engine;
    engine.rootContext()->setContextProperty("smartbarMalvinaVisibilityTrace", &trace);
    QQmlComponent component(&engine);
    const QString source = QStringLiteral("import QtQml\nQtObject {\n"
        "property bool malvinaActuallyVisible: false\n"
        "property bool smartbarContinuousMode: ") +
        (enabled ? QStringLiteral("true") : QStringLiteral("false")) + QStringLiteral("\n") +
        completed + QStringLiteral("\n") + changed + QStringLiteral("\n}");
    component.setData(source.toUtf8(), QUrl());
    if (!component.isReady()) {
        std::fprintf(stderr, "%s\n", qPrintable(component.errorString()));
        check(false, "QML fixture not ready");
    }
    std::unique_ptr<QObject> object(component.create());
    check(bool(object), "QML fixture not created");
    check(object->setProperty("malvinaActuallyVisible", QVariant(true)), "reveal");
    check(object->setProperty("malvinaActuallyVisible", QVariant(false)), "hide");
}

int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    check(argc == 2, "expected Malvina source");
    QLoggingCategory::setFilterRules(QStringLiteral("*.debug=false\n*.info=false"));
    const QLoggingCategory qml("qml");
    check(!qml.isDebugEnabled() && !qml.isInfoEnabled(), "Qt filtering not active");

    QFile file(QString::fromLocal8Bit(argv[1]));
    check(file.open(QIODevice::ReadOnly), "source unavailable");
    const auto source = QString::fromUtf8(file.readAll());
    const auto completed = handler(source, QStringLiteral("Component.onCompleted"));
    const auto changed = handler(source, QStringLiteral("onMalvinaActuallyVisibleChanged"));
    // Negative control: the previous console.log route under debug filtering.
    const auto old = QStringLiteral(": if (smartbarContinuousMode) console.log(\"SmartBar MALVINA isla visible:\", malvinaActuallyVisible)");
    MalvinaVisibilityTrace negative(true);
    exercise(QStringLiteral("Component.onCompleted") + old,
             QStringLiteral("onMalvinaActuallyVisibleChanged") + old, true, negative);
    // Only these three native records may appear (false, true, false).
    MalvinaVisibilityTrace trace(true);
    exercise(completed, changed, true, trace);
    trace.record(false); // duplicate must not write
    MalvinaVisibilityTrace disabled(false);
    exercise(completed, changed, true, disabled); // native host guard
    MalvinaVisibilityTrace noncontinuous(true);
    exercise(completed, changed, false, noncontinuous); // QML session guard
    std::puts("MALVINA_VISIBILITY_QT_FILTERED=old_suppressed native_state_changes guards");
}
