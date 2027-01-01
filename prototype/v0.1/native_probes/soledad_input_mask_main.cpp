// Copyright (c) Plasma SmartBar contributors. SPDX-License-Identifier: MIT
// Ensayo diagnóstico nativo: ventana LayerShellQt FIJA + región de entrada.
// NO instala plasmoides, no modifica ventanas externas ni guarda preferencias.
#include "session_parent_guard.h"
#include "launcher_margin_factory.h"
#include "malvina_visibility_trace.h"
#include "status_notifier_bridge.h"
#include "native_battery_indicator.h"
#include "native_network_indicator.h"
#include "native_bluetooth_indicator.h"
#include "native_clipboard_indicator.h"
#include "native_applet_access.h"
#include "local_file_search.h"
#include "local_file_actions.h"
#include "task_audio.h"
#include "sni_menu_reader.h"
#include "appearance_profile_store.h"
#include "theme_pack_diagnostics.h"
#include "provider_icon_store.h"
#include <QQuickImageProvider>
#include <QGuiApplication>
#include "global_island_shortcuts.h"
#include <QDesktopServices>
#include <QProcess>
#include <QStandardPaths>
#include <QFileInfo>
#include <QRegularExpression>
#include <QJsonDocument>
#include <QJsonObject>
#include <QJsonParseError>
#include <QFile>
#include <QSaveFile>
#include <QLockFile>
#include <QDir>
#include <QSet>
#include <QList>
#include <QVariantList>
#include <QVariantMap>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickWindow>
#include <QRegion>
#include <QRect>
#include <QTimer>
#include <QDebug>
#include <QUrl>
#include <QtMath>
#include <QObject>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <QtGlobal>

class InputMaskBridge final : public QObject {
    Q_OBJECT
public:
    explicit InputMaskBridge(QObject *parent = nullptr) : QObject(parent) {}

    void attach(QQuickWindow *window) { m_window = window; }

    Q_INVOKABLE QVariantMap stageProviderIcon(const QUrl &source) { return m_providerIcons.stage(source); }
    Q_INVOKABLE QUrl previewProviderIconUrl(const QString &key) const { return m_providerIcons.preview(key); }
    Q_INVOKABLE QUrl providerIconUrl(const QString &key) const { return m_providerIcons.installed(key); }
    Q_INVOKABLE bool commitProviderIcon(const QString &key) const { return m_providerIcons.commit(key); }
    Q_INVOKABLE void discardProviderIconStages() { m_providerIcons.discard(); }

    // Selección EXCLUSIVA del ensayo nativo de Malvina: los nombres y las
    // rutas de ejecutables son fijos. El usuario nunca introduce comandos.
    // Solo se muestran navegadores encontrados realmente en PATH.
    Q_INVOKABLE QVariantList availableBrowsers() const {
        QVariantList choices;
        choices.append(QVariantMap{{"id", "system"}, {"name", "Predeterminado del sistema (KDE)"}});
        QSet<QString> discovered;
        for (const BrowserCandidate &item : browserCandidates()) {
            const QString id = QString::fromLatin1(item.id);
            if (discovered.contains(id)) continue;
            if (QStandardPaths::findExecutable(QString::fromLatin1(item.executable)).isEmpty())
                continue;
            choices.append(QVariantMap{{"id", id},
                                       {"name", QString::fromUtf8(item.name)}});
            discovered.insert(id);
        }
        // Brave se distribuye también como Flatpak: puede tener escritorio
        // com.brave.Browser.desktop pero ningún binario "brave" en PATH.
        // Solo ofrecerlo si detectamos su exportación y el runtime flatpak.
        if (!discovered.contains(QLatin1String("brave")) &&
            !flatpakBraveExecutable().isEmpty())
            choices.append(QVariantMap{{"id", "brave"}, {"name", "Brave"}});
        return choices;
    }

    // La selección procede exclusivamente de un catálogo .desktop local.
    // Delegar a KDE (KIO) la interpretación del Exec, sin shell ni sudo.
    // No permitir rutas, argumentos ni IDs arbitrarios procedentes de QML.
    Q_INVOKABLE bool launchDesktopEntry(const QString &desktopId) const {
        static const QRegularExpression safeId(
            QStringLiteral("^[A-Za-z0-9][A-Za-z0-9._+-]*\\.desktop$"));
        if (desktopId.size() > 200 || !safeId.match(desktopId).hasMatch()) {
            qWarning() << "SmartBar: ID de aplicación inválido";
            return false;
        }
        // El nombre depende de la distribución: Arch/Plasma 6 instala
        // kioclient sin sufijo; otras distribuciones usan kioclient6.
        // Resolver antes del despacho, nunca reintentar un lanzamiento.
        QString kioclient = QStandardPaths::findExecutable(QStringLiteral("kioclient6"));
        if (kioclient.isEmpty())
            kioclient = QStandardPaths::findExecutable(QStringLiteral("kioclient"));
        if (kioclient.isEmpty()) {
            qWarning() << "SmartBar launcher: kioclient6/kioclient no disponibles; sin ejecución";
            return false;
        }
        QStringList directories =
            QStandardPaths::standardLocations(QStandardPaths::ApplicationsLocation);
        directories << QDir::homePath() +
                       QStringLiteral("/.local/share/flatpak/exports/share/applications")
                    << QStringLiteral("/var/lib/flatpak/exports/share/applications");
        directories.removeDuplicates();
        for (const QString &root : directories) {
            const QFileInfo entry(QDir(root).absoluteFilePath(desktopId));
            if (!entry.exists() || !entry.isFile() || !entry.isReadable()) continue;
            // Mantener la búsqueda confinada a una entrada directa de la raíz.
            // Enlaces simbólicos legítimos de Flatpak son resueltos por KDE.
            if (entry.fileName() != desktopId) continue;
            qint64 clientPid = 0;
            if (!QProcess::startDetached(
                    kioclient, QStringList{QStringLiteral("exec"), entry.absoluteFilePath()},
                    QString(), &clientPid)) {
                qWarning() << "SmartBar launcher: despacho KDE fallido" << desktopId;
                return false;
            }
            // El PID corresponde a kioclient, no a la aplicación solicitada.
            // No asumir que KDE abrió una ventana ni reintentar automáticamente.
            qInfo() << "SmartBar launcher: despacho KDE aceptado" << desktopId
                    << "cliente=" << QFileInfo(kioclient).fileName()
                    << "pid intermediario=" << clientPid;
            return true;
        }
        qWarning() << "SmartBar: entrada .desktop no encontrada" << desktopId;
        return false;
    }

    // Perfil visual compartido entre dos procesos de ensayo. Ruta definida
    // por el lanzador, NUNCA por una preferencia QML ni una URL.
    // No se modifica la configuración del visor histórico ni la de KDE.
    Q_INVOKABLE QString readAppearanceJson() const {
        const QString path = qEnvironmentVariable("SMARTBAR_SHARED_APPEARANCE_PATH");
        QByteArray bytes;
        if (readAppearanceProfileBytes(path, bytes) != AppearanceReadState::Valid) return {};
        return QString::fromUtf8(bytes);
    }

    Q_INVOKABLE bool validateThemeAppearancePatch(const QString &text) const {
        QJsonObject patch;
        return parseAppearancePatch(text, patch);
    }

    Q_INVOKABLE bool saveAppearancePatch(const QString &text) const {
        return saveAppearanceProfilePatch(qEnvironmentVariable("SMARTBAR_SHARED_APPEARANCE_PATH"), text);
    }

    // Único puente a fondo KDE real, activado exclusivamente por el clic
    // "Pasar al tema siguiente" del ensayo de Soledad. El helper confirma
    // pantalla/actividad/plugin, verifica SHA de las imágenes y respalda antes.
    // Sin shell, sin permisos de administrador y sin modificar paneles.
    Q_INVOKABLE bool applyThemeWallpaper(const QString &theme, int durationMs) const {
        if (durationMs < 0 || durationMs > 60000) return false;
        if (theme != QLatin1String("day") &&
            theme != QLatin1String("sunset") &&
            theme != QLatin1String("night")) return false;
        return invokeThemeWallpaperHelper(theme, durationMs);
    }
    Q_INVOKABLE int themeWallpaperRetryMs() const { return m_wallpaperRetryMs; }
    Q_INVOKABLE bool undoThemeWallpaper() const {
        return invokeThemeWallpaperHelper(QStringLiteral("undo"));
    }

    // Un navegador elegido aplica indistintamente a Web y chat IA.
    // Nunca usar shell, concatenación de comandos ni una URL como ejecutable.
    Q_INVOKABLE bool launchWebUrl(const QString &browserId,
                                 const QString &urlText) const {
        const QUrl url(urlText, QUrl::StrictMode);
        if (!url.isValid() || url.scheme() != QLatin1String("https") ||
            url.host().isEmpty() || !url.userInfo().isEmpty() ||
            url.port() != -1) {
            qWarning() << "SmartBar Malvina: se rechazó una URL no HTTPS válida";
            return false;
        }
        if (browserId == QLatin1String("system"))
            return QDesktopServices::openUrl(url);
        for (const BrowserCandidate &item : browserCandidates()) {
            if (browserId != QLatin1String(item.id)) continue;
            const QString program =
                QStandardPaths::findExecutable(QString::fromLatin1(item.executable));
            if (program.isEmpty()) continue;
            const bool started = QProcess::startDetached(
                program, QStringList{url.toString(QUrl::FullyEncoded)});
            if (!started)
                qWarning() << "SmartBar Malvina: el navegador elegido no arrancó:"
                           << browserId;
            return started;
        }
        if (browserId == QLatin1String("brave")) {
            const QString flatpak = flatpakBraveExecutable();
            if (!flatpak.isEmpty()) {
                // ID Flatpak fijo, nunca obtenido de una URL, archivo
                // .desktop ni campo libre del usuario.
                const bool started = QProcess::startDetached(
                    flatpak, QStringList{"run", "com.brave.Browser",
                                         url.toString(QUrl::FullyEncoded)});
                if (!started)
                    qWarning() << "SmartBar Malvina: no arrancó Brave Flatpak";
                return started;
            }
        }
        qWarning() << "SmartBar Malvina: navegador no disponible:" << browserId;
        return false;
    }

    Q_INVOKABLE void setIslandRect(qreal x, qreal y, qreal width, qreal height) {
        if (!m_window || !std::isfinite(x) || !std::isfinite(y) ||
            !std::isfinite(width) || !std::isfinite(height) ||
            width <= 0 || height <= 0)
            return;

        // Región de entrada únicamente sobre el rectángulo VISIBLE de la isla.
        // Redondear hacia AFUERA evita recortar el grip o sus bordes al escalar.
        const int left = std::max(0, int(std::floor(x)));
        const int top = std::max(0, int(std::floor(y)));
        const int right = std::min(m_window->width(), int(std::ceil(x + width)));
        const int bottom = std::min(m_window->height(), int(std::ceil(y + height)));
        if (right <= left || bottom <= top)
            return;

        const QRegion requested(QRect(left, top, right - left, bottom - top));
        if (m_window->mask() != requested) {
            m_window->setMask(requested);
        }
    }


    // Exclusivo del ensayo de Malvina. Su editor y el menú Web/IA son
    // Popups: la máscara debe seguir su tamaño real al desplegarlos.
    // Unir regiones SOLO de elementos interactivos; no hacer clicable
    // una banda rectangular transparente sobre pestañas/ventanas KDE.
    Q_INVOKABLE void setMalvinaInputRegions(
        qreal islandWidth, qreal islandHeight,
        qreal fieldX, qreal fieldY, qreal fieldWidth, qreal fieldHeight,
        qreal optionsX, qreal optionsY, qreal optionsWidth, qreal optionsHeight)
    {
        if (!m_window) return;
        QRegion allowed;
        const auto includeRect = [&](qreal x, qreal y, qreal width, qreal height) {
            if (!std::isfinite(x) || !std::isfinite(y) ||
                !std::isfinite(width) || !std::isfinite(height) ||
                width <= 0 || height <= 0) return;
            // Las regiones vienen de las superficies interactivas visibles QML.
            // Wayland recorta al buffer efectivo. No recortar al tamaño anterior
            // de QWindow durante configure: se perdería el menú recién abierto.
            // Rechazar dimensiones extremas antes de convertir a int.
            if (std::abs(x) > 100000 || std::abs(y) > 100000 ||
                width > 100000 || height > 100000) return;
            const int left = std::max(0, int(std::floor(x)));
            const int top = std::max(0, int(std::floor(y)));
            const int right = int(std::ceil(x + width));
            const int bottom = int(std::ceil(y + height));
            if (right > left && bottom > top)
                allowed += QRegion(QRect(left, top, right - left, bottom - top));
        };
        includeRect(0, 0, islandWidth, islandHeight);
        includeRect(fieldX, fieldY, fieldWidth, fieldHeight);
        includeRect(optionsX, optionsY, optionsWidth, optionsHeight);
        if (allowed.isEmpty()) return;
        if (m_window->mask() != allowed) {
            m_window->setMask(allowed);
            qInfo() << "SmartBar MALVINA máscara:" << allowed
                    << "ventana Qt:" << m_window->size();
        }
    }

private:
    // Comprobar únicamente rutas estándar de exportación de Brave Flatpak;
    // no interpretar el campo Exec del .desktop ni ejecutarlo como shell.
    static QString flatpakBraveExecutable() {
        const QString flatpak = QStandardPaths::findExecutable("flatpak");
        if (flatpak.isEmpty()) return {};
        QStringList desktopFiles;
        for (const QString &dataDir :
             QStandardPaths::standardLocations(QStandardPaths::GenericDataLocation)) {
            desktopFiles.append(dataDir + "/applications/com.brave.Browser.desktop");
        }
        desktopFiles.append(QDir::homePath() +
                            "/.local/share/flatpak/exports/share/applications/com.brave.Browser.desktop");
        desktopFiles.append(
            "/var/lib/flatpak/exports/share/applications/com.brave.Browser.desktop");
        for (const QString &file : desktopFiles) {
            if (QFileInfo(file).isFile()) return flatpak;
        }
        return {};
    }

    struct BrowserCandidate {
        const char *id;
        const char *name;
        const char *executable;
    };
    static const QList<BrowserCandidate> &browserCandidates() {
        static const QList<BrowserCandidate> candidates = {
            {"falkon", "Falkon", "falkon"},
            {"brave", "Brave", "brave"},
            {"brave", "Brave", "brave-browser"},
            {"brave", "Brave", "brave-browser-stable"},
            {"brave", "Brave", "brave-bin"},
            {"brave", "Brave", "com.brave.Browser"},
            {"firefox", "Firefox", "firefox"},
            {"chromium", "Chromium", "chromium"},
            {"chrome", "Google Chrome", "google-chrome-stable"},
            {"chrome", "Google Chrome", "google-chrome"},
            {"vivaldi", "Vivaldi", "vivaldi-stable"},
            {"vivaldi", "Vivaldi", "vivaldi"},
            {"opera", "Opera", "opera"},
            {"librewolf", "LibreWolf", "librewolf"},
            {"zen", "Zen Browser", "zen-browser"},
            {"floorp", "Floorp", "floorp"},
            {"epiphany", "GNOME Web", "epiphany"},
            {"qutebrowser", "qutebrowser", "qutebrowser"}
        };
        return candidates;
    }
    bool invokeThemeWallpaperHelper(const QString &action, int durationMs = -1) const {
        m_wallpaperRetryMs=0;
        const QString helper=qEnvironmentVariable("SMARTBAR_WALLPAPER_HELPER_PATH");
        const QString node=QStandardPaths::findExecutable(QStringLiteral("node"));
        if (helper.isEmpty() || node.isEmpty() ||
            !QFileInfo(helper).isFile()) {
            qWarning() << "SmartBar: helper local de wallpaper no disponible";
            return false;
        }
        QProcess process;
        process.setProgram(node);
        QStringList arguments{helper,action};
        if (durationMs >= 0) arguments.append(QString::number(durationMs));
        process.setArguments(arguments);
        process.start();
        if (!process.waitForStarted(2000)) return false;
        if (!process.waitForFinished(12000)) {
            process.kill();
            process.waitForFinished(1000);
            qWarning() << "SmartBar: respuesta KDE excedió plazo";
            return false;
        }
        if (process.exitStatus()!=QProcess::NormalExit ||
            process.exitCode()!=0) {
            // Clasificar exclusivamente textos fijos conocidos; nunca volcar stderr.
            const QByteArray error=process.readAllStandardError();
            const char *reason="no-clasificado";
            const QRegularExpression busy(QStringLiteral("fundido en curso; reintento_ms=([0-9]{1,8})(?:\\s|$)"));
            const auto match=busy.match(QString::fromUtf8(error));
            if (match.hasMatch()) {
                bool ok=false;
                const int remaining=match.captured(1).toInt(&ok);
                if(ok && remaining>0 && remaining<=86400000) m_wallpaperRetryMs=remaining;
                reason="fundido-en-curso";
            }
            else if (error.contains("Qt D-Bus de KDE no")) reason="dbus-ausente";
            else if (error.contains("Plasma 6 no respondió")) reason="dbus-sin-respuesta";
            else if (error.contains("un único escritorio activo")) reason="escritorio-o-plugin-no-compatible";
            else if (error.contains("el usuario cambió el fondo")) reason="wallpaper-modificado-externamente";
            else if (error.contains("el escritorio cambió desde el respaldo")) reason="respaldo-otro-escritorio";
            else if (error.contains("integridad del wallpaper") || error.contains("recurso auténtico")) reason="recurso-no-verificado";
            else if (error.contains("KDE no confirmó")) reason="escritura-kde-no-confirmada";
            else if (error.contains("respuesta del escritorio KDE ambigua") || error.contains("respuesta KDE inválida")) reason="respuesta-kde-invalida";
            qWarning() << "SmartBar: KDE no confirmó cambio seguro de wallpaper; motivo=" << reason;
            return false;
        }
        qInfo() << "SmartBar: wallpaper de tema aplicado/restaurado" << action;
        return true;
    }
    mutable int m_wallpaperRetryMs=0;
    ProviderIconStore m_providerIcons;
    QQuickWindow *m_window = nullptr; // propiedad del motor QQmlApplicationEngine
};

int main(int argc, char *argv[]) {
    if (argc == 3 && QByteArray(argv[1]) == "--diagnose-theme-pack") {
        QCoreApplication app(argc, argv);
        return diagnoseThemePack(QString::fromLocal8Bit(argv[2]));
    }
    if (qEnvironmentVariableIntValue("SMARTBAR_CONTINUOUS") == 1 &&
        !SmartBarSession::bindSupervisor(std::getenv("SMARTBAR_SUPERVISOR_PID"))) {
        std::fprintf(stderr, "SmartBar: supervisor o bloqueo de sesión no válido; no se inicia.\n");
        return 6;
    }
    // Evidencia de la biblioteca Qt realmente cargada, antes de inicializar GUI.
    if (qEnvironmentVariableIntValue("SMARTBAR_CONTINUOUS") == 1) {
        std::fprintf(stderr, "SmartBar Qt runtime: %s\n", qVersion());
        std::fflush(stderr);
    }
    QGuiApplication app(argc, argv);
    // QtCore.Settings requiere identidad ANTES de cargar QML. Sin estos datos
    // Qt informa Status=AccessError y no persiste preferencias de los ensayos.
    // Identidad exclusiva de esta herramienta; no se toca KConfig ni el visor.
    QGuiApplication::setOrganizationName(QStringLiteral("PlasmaSmartBar"));
    QGuiApplication::setOrganizationDomain(QStringLiteral("plasma-smartbar.local"));
    QGuiApplication::setApplicationName(QStringLiteral("LayerShellProbe"));
    if (argc != 2) {
        qCritical() << "Uso: soledad-input-mask <qml-de-prueba>";
        return 2;
    }

    InputMaskBridge input;
    LauncherMarginFactory launcherMargins;
    // Sesión continua: proveedores reales por defecto. El ensayo breve
    // solo los habilita explícitamente. Un 0 explícito los deshabilita,
    // pero nunca convierte una sesión continua en maqueta.
    const bool continuous = qEnvironmentVariableIntValue("SMARTBAR_CONTINUOUS") == 1;
    const auto qmlFileName = QFileInfo(QString::fromLocal8Bit(argv[1])).fileName();
    MalvinaVisibilityTrace malvinaVisibilityTrace(
        continuous && qmlFileName == QStringLiteral("preview_malvina_input_mask.qml"));
    QQmlApplicationEngine engine;
    engine.rootContext()->setContextProperty("smartbarMalvinaVisibilityTrace", &malvinaVisibilityTrace);
    GlobalIslandShortcuts globalShortcuts(
        qmlFileName == QStringLiteral("preview_soledad_input_mask.qml") ? QStringLiteral("soledad") :
        qmlFileName == QStringLiteral("preview_malvina_input_mask.qml") ? QStringLiteral("malvina") : QString(),
        continuous);
    engine.rootContext()->setContextProperty("smartbarGlobalShortcuts", &globalShortcuts);
    const bool realTrayRequested = qEnvironmentVariableIsSet("SMARTBAR_ENABLE_REAL_TRAY")
        ? qEnvironmentVariableIntValue("SMARTBAR_ENABLE_REAL_TRAY") == 1 : continuous;
    const bool enableRealTray = realTrayRequested &&
        QFileInfo(QString::fromLocal8Bit(argv[1])).fileName() ==
            QStringLiteral("preview_soledad_input_mask.qml");
    StatusNotifierBridge sni(enableRealTray, &app);
    NativeBatteryIndicator nativeBattery(enableRealTray, &app);
    NativeNetworkIndicator nativeNetwork(enableRealTray, &app);
    NativeAppletAccess nativeApplets(enableRealTray, &app);
    NativeClipboardIndicator nativeClipboard(enableRealTray, &app);
    NativeBluetoothIndicator nativeBluetooth(enableRealTray, &app);
    const QString menuReaderPath = QDir(QFileInfo(QString::fromLocal8Bit(argv[1])).absolutePath())
        .filePath(QStringLiteral("scripts/leer_menu_sni_seguro.cjs"));
    SniMenuReader sniMenu(sni.enabled(), menuReaderPath);
    // Solo transporte disponible; ningún gesto QML ni acción SNI conectado aún.
    if (enableRealTray) {
        if (sni.enabled())
            qInfo() << "SmartBar SNI: observador de solo lectura habilitado";
        else
            qWarning() << "SmartBar SNI: Qt6/DBus no disponible; sin indicadores SNI; no se simulan proveedores";
    }
    engine.addImageProvider(QStringLiteral("smartbar-sni"), createStatusNotifierIconProvider());
    engine.rootContext()->setContextProperty("smartbarRealTrayRequested", enableRealTray);
    engine.rootContext()->setContextProperty("smartbarSni", &sni);
    engine.rootContext()->setContextProperty("smartbarNativeBattery", &nativeBattery);
    engine.rootContext()->setContextProperty("smartbarNativeNetwork", &nativeNetwork);
    TaskAudio taskAudio(qEnvironmentVariableIntValue("SMARTBAR_CONTINUOUS")==1 &&
        QFileInfo(QString::fromLocal8Bit(argv[1])).fileName()=="preview_soledad_input_mask.qml", &app);
    engine.rootContext()->setContextProperty("smartbarTaskAudio", &taskAudio);
    LocalFileActions localFileActions(&app);
    engine.rootContext()->setContextProperty("smartbarLocalFileActions", &localFileActions);
    LocalFileSearch localFileSearch(&app);
    engine.rootContext()->setContextProperty("smartbarLocalFileSearch", &localFileSearch);
    engine.rootContext()->setContextProperty("smartbarNativeApplets", &nativeApplets);
    engine.rootContext()->setContextProperty("smartbarNativeClipboard", &nativeClipboard);
    engine.rootContext()->setContextProperty("smartbarNativeBluetooth", &nativeBluetooth);
    engine.rootContext()->setContextProperty("smartbarSniMenu", &sniMenu);
    engine.rootContext()->setContextProperty("soledadInputMask", &input);
    engine.rootContext()->setContextProperty("smartbarLauncherMargins", &launcherMargins);
    // Solo el lanzador conjunto habilita sesiones sin autocierre; el resto
    // de los ensayos conserva sus límites de tiempo y su seguridad.
    engine.rootContext()->setContextProperty(
        "smartbarContinuousMode", qEnvironmentVariableIntValue("SMARTBAR_CONTINUOUS") == 1);
    engine.load(QUrl::fromLocalFile(QString::fromLocal8Bit(argv[1])));
    if (engine.rootObjects().size() != 1) {
        qCritical() << "SmartBar: QML no creó exactamente una superficie.";
        return 3;
    }
    auto *window = qobject_cast<QQuickWindow *>(engine.rootObjects().first());
    if (!window) {
        qCritical() << "SmartBar: objeto raíz no es una ventana Qt Quick.";
        return 4;
    }
    // Crear la superficie NATIVA aún oculta. Qt guarda QWindow::mask()
    // antes de crearla, pero QtWayland requiere recibir setMask() cuando
    // QWaylandWindow ya existe: si no, podría conservar input de pantalla
    // COMPLETA durante la primera exposición (nunca permitir ese estado).
    window->create();
    // No mostrar el Window antes de aplicar su input mask inicial.
    input.attach(window);
    if (!QMetaObject::invokeMethod(window, "refreshInputRegion",
                                   Qt::DirectConnection) ||
        window->mask().isEmpty()) {
        qCritical() << "SmartBar: sin región de entrada segura; abortar.";
        return 5;
    }

    // Malvina exige prioridad absoluta de fullscreen real. Su ensayo
    // comienza OCULTO y lo muestra exclusivamente después de leer el
    // estado de ventanas KDE; nunca forzar show() sobre un fullscreen
    // todavía desconocido. Soledad conserva su flujo ya probado.
    if (window->property("malvinaMaskProbe").toBool()) {
        if (!QMetaObject::invokeMethod(window, "bridgeReady",
                                        Qt::DirectConnection)) {
            qCritical() << "SmartBar Malvina: sin control seguro de fullscreen.";
            return 6;
        }
    } else {
        window->show();
    }
    // Volver a aplicar después del primer configure Wayland (tamaño real).
    QTimer::singleShot(0, window, [window]() {
        QMetaObject::invokeMethod(window, "refreshInputRegion",
                                  Qt::DirectConnection);
    });
    QTimer::singleShot(0, &globalShortcuts, &GlobalIslandShortcuts::start);
    qInfo() << "SmartBar: región de entrada acotada activa. Ensayo sin panel.";
    return app.exec();
}

#include "soledad_input_mask_main.moc"
