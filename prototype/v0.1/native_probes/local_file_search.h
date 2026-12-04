// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QUrl>
#include <QByteArray>
#include <QString>
class QProcess;
class LocalFileSearch final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList results READ results NOTIFY changed)
    Q_PROPERTY(bool busy READ busy NOTIFY changed)
    Q_PROPERTY(QString status READ status NOTIFY changed)
public:
    explicit LocalFileSearch(QObject *parent = nullptr);
    QVariantList results() const { return m_results; }
    bool busy() const { return m_process != nullptr; }
    QString status() const { return m_status; }
    Q_INVOKABLE void search(const QUrl &folder, const QString &query);
    Q_INVOKABLE void cancel();

signals:
    void changed();

private:
    void consume(QProcess *process);
    void finish(QProcess *process, const QString &status);
    QProcess *m_process = nullptr;
    QVariantList m_results;
    QByteArray m_buffer;
    QString m_status;
};
