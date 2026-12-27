// SPDX-License-Identifier: MIT
// Only the KWin window identity/scope boundary is doubled; Qt and JS are real.
#pragma once
#include <QObject>
#include <QString>
#include <QUuid>

namespace KWin {
class Window : public QObject {
public:
    Window(const QString &app, const QUuid &uuid) : app(app), uuid(uuid) {}
    bool isDeleted() const { return deleted; }
    bool isClient() const { return client; }
    bool isSpecialWindow() const { return special; }
    bool wantsInput() const { return input; }
    bool skipTaskbar() const { return skipped; }
    bool isOnCurrentDesktop() const { return desktop; }
    bool isOnCurrentActivity() const { return activity; }
    bool isFullScreen() const { return fullscreen; }
    bool isRequestedFullScreen() const { return requestedFullscreen; }
    QUuid internalId() const { return uuid; }
    QString desktopFileName() const { return app; }
    QString resourceClass() const { return app; }
    QString app;
    QUuid uuid;
    bool deleted = false, client = true, special = false, input = true,
         skipped = false, desktop = true, activity = true,
         fullscreen = false, requestedFullscreen = false;
};
}
