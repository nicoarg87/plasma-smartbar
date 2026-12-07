// SPDX-License-Identifier: MIT
// Verificar en Qt real el formato del lanzador, sin abrir ventanas ni usar KDE.
#include <QCoreApplication>
#include <QFile>
#include <QRegularExpression>
#include <QDebug>
#include <QtCore/qlogging.h>

static void check(bool ok, const char *message) {
    if (!ok) qFatal("%s", message);
}
int main(int argc, char **argv) {
    qunsetenv("QT_MESSAGE_PATTERN");
    QCoreApplication app(argc, argv);
    check(argc == 2, "se requiere ruta al lanzador");
    QFile launcher(QString::fromLocal8Bit(argv[1]));
    check(launcher.open(QIODevice::ReadOnly), "leer lanzador");
    const auto source = QString::fromUtf8(launcher.readAll());
    const QRegularExpression pattern(QStringLiteral("^MESSAGE_PATTERN='([^']+)'$"),
                                     QRegularExpression::MultilineOption);
    const auto match = pattern.match(source);
    check(match.hasMatch(), "formato presente");
    qSetMessagePattern(match.captured(1));
    const QMessageLogContext categorized(nullptr, 0, nullptr, "qt.svg");
    const QMessageLogContext uncategorized(nullptr, 0, nullptr, "default");
    const auto warning = qFormatLogMessage(QtWarningMsg, categorized,
                                          QStringLiteral("advertencia sintetica"));
    const auto info = qFormatLogMessage(QtInfoMsg, uncategorized,
                                       QStringLiteral("SmartBar: mensaje sintetico"));
    check(warning.endsWith(QStringLiteral("] warning: qt.svg: advertencia sintetica")),
          "categoria SVG preservada");
    check(info.endsWith(QStringLiteral("] info: SmartBar: mensaje sintetico")),
          "formato anterior preservado para categoria default");
    check(!warning.contains(QStringLiteral("%{")), "sin marcadores no resueltos");
    qInfo() << "Formato de registros Qt: categoria y severidad preservadas.";
}
