// SPDX-License-Identifier: MIT
// Private test client: no input, no window activation, no public IPC.
#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QUrl>
#include <cstdio>

static void output(QtMsgType type, const QMessageLogContext &, const QString &message)
{
    const QString prefix = QStringLiteral("SMARTBAR_T56_PIPE_FRAME ");
    if (message.startsWith(prefix)) {
        const auto frame = message.mid(prefix.size()).toUtf8();
        if (frame.isEmpty() || frame.size() > 128 * 1024 || frame.contains('\n') || frame.contains('\r')) {
            std::fputs("T56 model provider rejected invalid frame\n", stderr);
            return;
        }
        std::fwrite(frame.constData(), 1, size_t(frame.size()), stdout);
        std::fputc('\n', stdout);
        std::fflush(stdout);
    } else {
        // Only test diagnostics; never forward the protocol payload to CI logs.
        const auto log = message.toUtf8();
        std::fprintf(stderr, "%s\n", log.constData());
    }
}

int main(int argc, char **argv)
{
    qInstallMessageHandler(output);
    QGuiApplication app(argc, argv);
    app.setDesktopFileName(QStringLiteral("org.plasmasmartbar.T56PrivateModel"));
    app.setQuitOnLastWindowClosed(false);
    if (app.arguments().size() != 2) return 2;
    QQmlApplicationEngine engine;
    engine.load(QUrl::fromLocalFile(app.arguments().at(1)));
    if (engine.rootObjects().size() != 1) return 3;
    return app.exec();
}
