// SPDX-License-Identifier: MIT
#pragma once

#include <QObject>
#include <QProcess>
#include <QTimer>
#include <QVariantMap>

// Transporte de presentación, no autoriza ni ejecuta acciones SNI.
class SniMenuReader final : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool available READ available CONSTANT)
    Q_PROPERTY(bool busy READ busy NOTIFY busyChanged)
public:
    explicit SniMenuReader(bool enabled, const QString &scriptPath,
                           QObject *parent = nullptr);
    ~SniMenuReader() override;
    bool available() const { return m_available; }
    bool busy() const { return m_busy; }

    // Solicitud única. El consumidor debe cancelar al cerrar la bandeja.
    Q_INVOKABLE bool readMenu(const QString &registeredId);
    Q_INVOKABLE void cancel();

signals:
    void busyChanged();
    void menuReady(const QString &registeredId, const QVariantMap &menu);
    void menuFailed(const QString &registeredId);

private:
    void drain();
    void finish(bool success);
    static QVariantMap parseReply(const QByteArray &payload, const QString &registeredId);

    QProcess m_process;
    QTimer m_deadline;
    QString m_node;
    QString m_script;
    QString m_requested;
    QByteArray m_output;
    bool m_available = false;
    bool m_busy = false;
    bool m_discard = false;
    bool m_overflow = false;
};
