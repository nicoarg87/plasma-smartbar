// SPDX-License-Identifier: MIT
#pragma once

#include <QObject>
#include <QAction>
#include <QDebug>
#include <QKeySequence>
#include <QProcess>
#include <QStandardPaths>
#include <QStringList>
#include <utility>
#ifdef SMARTBAR_HAS_GLOBALACCEL
#include <KGlobalAccel>
#include <QDBusConnection>
#include <QDBusConnectionInterface>
#include <QDBusMessage>
#include <QDBusReply>
#include <QDBusServiceWatcher>
#endif

// Only the supervised runtime registers actions. KDE owns shortcut assignment,
// collision resolution and persistence; no key grabbing or global config writes.
class GlobalIslandShortcuts final : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool supported READ supported CONSTANT)
    Q_PROPERTY(QString assignedKeys READ assignedKeys NOTIFY assignedKeysChanged)
public:
    explicit GlobalIslandShortcuts(QString island, bool continuous, QObject *parent=nullptr)
        : QObject(parent), m_island(std::move(island)),
          m_enabled(continuous && (m_island == "soledad" || m_island == "malvina")) {}

    bool supported() const {
#ifdef SMARTBAR_HAS_GLOBALACCEL
        return m_enabled;
#else
        return false;
#endif
    }
    QString assignedKeys() const { return m_assignedKeys; }
    Q_INVOKABLE bool openSettings() const {
        if (!supported()) return false;
        const QString shell = QStandardPaths::findExecutable(QStringLiteral("kcmshell6"));
        // Explicit user action only. No shell interpolation or config editing.
        return !shell.isEmpty() && QProcess::startDetached(shell, {QStringLiteral("kcm_keys")});
    }

    void start() {
        if (!m_enabled) return;
#ifdef SMARTBAR_HAS_GLOBALACCEL
        if (m_started) return;
        m_started = true;
        auto bus = QDBusConnection::sessionBus();
        if (!bus.isConnected() || !bus.interface()) {
            qWarning() << "SmartBar atajos: bus de sesión no disponible";
            return;
        }
        if (m_island == "soledad") {
            m_cueOwner = bus.registerService(cueService());
            if (!m_cueOwner) qWarning() << "SmartBar atajos: coordinación SO no disponible";
        } else {
            bus.connect(cueService(), cuePath(), cueInterface(),
                        QStringLiteral("LauncherVisible"), this, SLOT(receiveSoledadLauncher(bool)));
            auto *cueWatcher = new QDBusServiceWatcher(cueService(), bus,
                QDBusServiceWatcher::WatchForUnregistration, this);
            connect(cueWatcher, &QDBusServiceWatcher::serviceUnregistered, this,
                [this]() { emit soledadLauncherVisible(false); });
        }
        const QString accelService = QStringLiteral("org.kde.kglobalaccel");
        auto *watcher = new QDBusServiceWatcher(accelService, bus,
            QDBusServiceWatcher::WatchForRegistration, this);
        connect(watcher, &QDBusServiceWatcher::serviceRegistered, this,
            [this]() { registerAction(); });
        const auto present = bus.interface()->isServiceRegistered(accelService);
        if (present.isValid() && present.value()) registerAction();
        else qInfo() << "SmartBar atajos: esperando servicio KDE, sin sondeo";
#else
        qWarning() << "SmartBar atajos: KF6GlobalAccel no disponible en este paquete";
#endif
    }

    Q_INVOKABLE void publishSoledadLauncher(bool open) {
#ifdef SMARTBAR_HAS_GLOBALACCEL
        if (!m_cueOwner || m_island != "soledad") return;
        auto message = QDBusMessage::createSignal(cuePath(), cueInterface(),
                                                QStringLiteral("LauncherVisible"));
        message << open;
        QDBusConnection::sessionBus().send(message);
#else
        Q_UNUSED(open);
#endif
    }

    ~GlobalIslandShortcuts() override {
#ifdef SMARTBAR_HAS_GLOBALACCEL
        if (m_cueOwner) {
            publishSoledadLauncher(false);
            QDBusConnection::sessionBus().unregisterService(cueService());
        }
        // QAction destruction marks the action inactive, retaining user's
        // assignments in KDE. Never unregister another application's keys.
#endif
    }

signals:
    void activated();
    void assignedKeysChanged();
    void soledadLauncherVisible(bool open);
private slots:
    void receiveSoledadLauncher(bool open) {
        if (m_enabled && m_island == "malvina") emit soledadLauncherVisible(open);
    }
private:
    const QString m_island;
    const bool m_enabled;
    QString m_assignedKeys;
#ifdef SMARTBAR_HAS_GLOBALACCEL
    bool m_started = false;
    bool m_cueOwner = false;
    QAction *m_action = nullptr;
    static QString cueService() { return QStringLiteral("org.plasmasmartbar.Shortcuts.Soledad"); }
    static QString cuePath() { return QStringLiteral("/org/plasmasmartbar/Shortcuts"); }
    static QString cueInterface() { return QStringLiteral("org.plasmasmartbar.Shortcuts"); }
    void registerAction() {
        if (m_action) return; // KGlobalAccel itself restores its actions on service restart.
        const bool soledad = m_island == "soledad";
        m_action = new QAction(soledad ? QStringLiteral("Abrir launcher de Soledad")
                                       : QStringLiteral("Abrir buscador de Malvina"), this);
        m_action->setObjectName(soledad ? QStringLiteral("openSoledad") : QStringLiteral("openMalvina"));
        m_action->setProperty("componentName", QStringLiteral("org.plasmasmartbar.Islands"));
        m_action->setProperty("componentDisplayName", QStringLiteral("Plasma SmartBar Islands"));
        m_action->setAutoRepeat(false);
        const QList<QKeySequence> defaults = soledad
            ? QList<QKeySequence>{QKeySequence(int(Qt::MetaModifier))}
            : QList<QKeySequence>{QKeySequence(Qt::META | Qt::SHIFT | Qt::Key_F23),
                                  // XKB inet maps the same evdev FK23 to XF86TouchpadOff.
                                  // Match the Copilot chord only, never unmodified TouchpadOff.
                                  QKeySequence(Qt::META | Qt::SHIFT | Qt::Key_TouchpadOff),
                                  QKeySequence(Qt::META | Qt::Key_Space)};
        auto *accel = KGlobalAccel::self();
        connect(m_action, &QAction::triggered, this, [this]() { emit activated(); });
        connect(accel, &KGlobalAccel::globalShortcutChanged, this,
                [this](QAction *action, const QKeySequence &) {
                    if (action == m_action) updateAssigned();
                });
        // Autoloading honours user customizations (including disabled keys).
        // An occupied key stays unassigned; never steal it from KDE.
        if (!KGlobalAccel::setGlobalShortcut(m_action, defaults))
            qWarning() << "SmartBar atajos: no se registró" << m_island;
        updateAssigned();
    }
    void updateAssigned() {
        QStringList keys;
        for (const auto &key : KGlobalAccel::self()->shortcut(m_action))
            if (!key.isEmpty()) keys << key.toString(QKeySequence::NativeText);
        m_assignedKeys = keys.join(QStringLiteral(", "));
        qInfo() << "SmartBar atajos registrados:" << m_island
                << (keys.isEmpty() ? QStringLiteral("sin asignación") : m_assignedKeys);
        emit assignedKeysChanged();
    }
#endif
};
