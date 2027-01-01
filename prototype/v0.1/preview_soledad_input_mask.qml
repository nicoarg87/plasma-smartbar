// Copyright (c) Plasma SmartBar contributors. SPDX-License-Identifier: MIT
// Experimento de ventana ESTABLE + máscara de entrada Qt6 en la isla real.
// NO crear una banda interactiva sobre Brave; mask excluye todo salvo Soledad.
// No se instalan plasmoides ni se leen/modifican preferencias personales.
import QtQuick
import QtQuick.Window
import org.kde.layershell 1.0 as LayerShell
import org.kde.taskmanager 0.1 as TaskManager
import QtCore as QtCore
import "package/contents/ui" as SmartBar
import "package/contents/ui/RealActiveWindow.js" as RealActiveWindow
import "package/contents/ui/SoledadPositionProfiles.js" as SoledadPositionProfiles
import "package/contents/ui/RuntimeAppearance.js" as RuntimeAppearance
import "package/contents/ui/ThemeSchedule.js" as ThemeSchedule
import "package/contents/ui/WallpaperFadeDuration.js" as WallpaperFadeDuration
import "package/contents/ui/TaskAudioPolicy.js" as AudioPolicy
import "package/contents/ui/TrayRecovery.js" as TrayRecovery
import "package/contents/ui/SoledadQuickTaskCycle.js" as QuickCycle
import "package/contents/ui/SoledadDesktopToggle.js" as DesktopToggle

Window {
    id: probe
    objectName: "smartbarFixedInputProbe"
    visible: false // C++ aplica QWindow::setMask ANTES de mostrar la ventana
    title: "SmartBar — Soledad fija con región de entrada limitada"
    width: Screen.width
    // Altura explícita del usuario; no cambia por expansión ni foco.
    height: Math.ceil(bar.trayIslandHeight)
    color: "transparent"
    flags: Qt.Window | Qt.FramelessWindowHint

    // Anclaje permanente: NO modificar margins ni geometría Window al mover.
    LayerShell.Window.anchors: LayerShell.Window.AnchorTop |
                               LayerShell.Window.AnchorLeft |
                               LayerShell.Window.AnchorRight
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.exclusionZone: -1
    LayerShell.Window.keyboardInteractivity:
        smartbarContinuousMode ? LayerShell.Window.KeyboardInteractivityOnDemand
                               : LayerShell.Window.KeyboardInteractivityNone
    // Alineación al borde físico superior: sin el hueco previo de 6 px.
    // El Window continúa fijo; la máscara de entrada solo cubre Soledad.
    LayerShell.Window.margins: smartbarLauncherMargins.create(0, 0, 0, 0)

    // Reutilizar la LÓGICA de perfiles del visor Qt, pero con preferencias
    // separadas para este ejecutable experimental. No tocar los perfiles
    // del visor, temas, GIF ni ajustes del panel KDE.
    // Los cambios se escriben SOLO al elegir «Recordar esta posición…».
    QtCore.Settings {
        id: profileSettings
        category: "plasma-smartbar-v01-fixed-input-positions"
    }
    // Preferencias de temas del ejecutable instalado, no del visor ni KDE.
    QtCore.Settings {
        id: runtimeThemeSettings
        category: "plasma-smartbar-v01-runtime-themes"
        property bool automaticEnabled: true
        property int slotCount: 4
        property string slots3Json: ThemeSchedule.serialize(ThemeSchedule.defaults(3), 3)
        property string slots4Json: ThemeSchedule.serialize(ThemeSchedule.defaults(4), 4)
        property int fadeAmount: 3
        property string fadeUnit: "seconds"
        property bool wallpaperEnabled: true
        property bool islandFadeEnabled: true
    }
    property string positionProfilesJson:
        String(profileSettings.value("soledadRealPositionProfilesV1", "{}"))
    // El valor general arranca desde la ubicación histórica de Brave
    // hasta que el usuario fija explícitamente otra. No se escriben datos al leer.
    property real generalOffset: SoledadPositionProfiles.baselineFromSettings(
        profileSettings.value("generalSoledadOffsetV1", ""), positionProfilesJson)

    // Solo diagnóstico de lectura: comparar AppId de Steam/Brave con las
    // claves efectivamente guardadas. Nunca crear/borrar perfiles aquí.
    function logPositionStorage(reason) {
        const saved = SoledadPositionProfiles.readProfiles(positionProfilesJson)
        const ids = Object.keys(saved)
        const id = SoledadPositionProfiles.validAppId(trackedAppId)
        const found = id.length > 0 &&
            Object.prototype.hasOwnProperty.call(saved, id)
        console.log("SmartBar DIAGNOSTICO memoria:", reason,
                    "perfiles=" + ids.length,
                    "IDs guardados=" + JSON.stringify(ids),
                    "AppId observado=" + (id || "(ninguno)"),
                    "coincidencia=" + found,
                    "desplazamiento guardado=" + (found ? saved[id] : "(ninguno)"),
                    "maximizada=" + trackedMaximized)
    }

    // Estado de la última ventana EXTERNA identificada. El popup/agarre
    // no debe borrar Brave/Steam al perderse transitoriamente el foco.
    property string trackedAppId: ""
    property string trackedAppName: ""
    property bool trackedMaximized: false
    property bool trackedFullscreen: false
    property bool trackedKnown: false
    // Estado REAL del conjunto de ventanas de KWin, no del foco actual.
    property bool anyVisibleMaximized: false
    // Mantener la posición visible durante cambios de FOCO hacia una
    // ventana restaurada con otra maximizada detrás. No es un perfil.
    property string heldNormalFocusAppId: ""
    // Versiona acciones diferidas para evitar que un evento KDE antiguo
    // aplique un perfil cuando ya cambió la ventana o su maximización.
    property int positionTransitionRevision: 0
    property string lastTopMaximizedSignature: ""
    // Memoria VISUAL y efímera: NO es otro perfil por aplicación.
    // El último desplazamiento estable antes de fullscreen debe volver
    // al salir, aunque un chat auxiliar reciba foco sin maximizar.
    property real lastVisibleIslandOffset: 0
    property bool lastVisibleIslandKnown: false
    property real fullscreenSavedIslandOffset: 0
    property bool fullscreenObserved: false
    property bool fullscreenAnchorHeld: false
    property bool fullscreenExited: false
    property string fullscreenPriorAppId: ""
    property var fullscreenTransitionFocusIds: ({})
    property bool fullscreenFocusSettled: false
    Timer {
        id: fullscreenFocusTimer
        interval: 1800
        repeat: false
        running: false
        onTriggered: probe.fullscreenFocusSettled = true
    }
    function allPositionProfiles(rows) {
        return SoledadPositionProfiles.withGeneralBaseline(
            rows, positionProfilesJson, generalOffset)
    }
    function recoverInitialMaximizedAnchor(candidate) {
        // Arranque desde Konsole: identificar la maximizada VISIBLE más
        // alta según StackingOrder, aunque existan otras maximizadas detrás.
        // No elegir arbitrariamente si KDE no informó el orden.
        if (lastVisibleIslandKnown || fullscreenObserved ||
                fullscreenAnchorHeld || bar.draggingIslandGrip ||
                bar.width <= 0 || bar.actualIslandWidth <= 0 ||
                bar.maxIslandOffset <= 0) return false
        // El llamador ya resolvió la maximizada superior de esta misma instantánea.
        if (candidate.kind !== "profile") return false
        const offset = Math.min(bar.maxIslandOffset,
                                Math.max(0, candidate.offset))
        bar.setIslandOffset(offset)
        bar.alignRightSelected = offset === 0
        bar.ensureExpansionFits()
        lastVisibleIslandOffset = offset
        lastVisibleIslandKnown = true
        refreshInputRegion()
        console.log("SmartBar inicio anclaje: maximizada superior",
                    candidate.appId, "offset=", offset, "(sin escribir perfiles)")
        return true
    }
    function rememberVisibleIslandOffset() {
        if (bar.draggingIslandGrip) {
            lastVisibleIslandOffset = bar.islandOffset
            lastVisibleIslandKnown = true
            if (fullscreenExited) {
                // Movimiento explícito del usuario: nueva posición manual.
                fullscreenAnchorHeld = false
                fullscreenExited = false
            }
        } else if (!fullscreenAnchorHeld && !fullscreenObserved &&
                   trackedKnown && trackedMaximized && !trackedFullscreen) {
            lastVisibleIslandOffset = bar.islandOffset
            lastVisibleIslandKnown = true
        }
    }
    function restoreLastFullscreenPosition() {
        if (!fullscreenAnchorHeld || !fullscreenExited ||
                bar.draggingIslandGrip) return
        const offset = Math.min(bar.maxIslandOffset,
                                Math.max(0, fullscreenSavedIslandOffset))
        if (Math.abs(bar.islandOffset - offset) < 0.1) return
        bar.setIslandOffset(offset)
        bar.alignRightSelected = offset === 0
        bar.ensureExpansionFits()
        refreshInputRegion()
        console.log("SmartBar retorno fullscreen: ultima posicion visible",
                    "offset=", offset, "(sin guardar perfiles)")
    }
    // Solo diagnostico del ENSAYO: cambios observables de tareas,
    // sin titulos ni texto de ventanas y sin consultas a APIs privadas.
    property string lastKdeStateSignature: ""
    function reportKdeState(reason, force) {
        const rows = snapshotRealWindows()
        const saved = SoledadPositionProfiles.readProfiles(positionProfilesJson)
        const visible = rows.filter(function(row) {
            return row.active || row.maximized || row.fullscreen ||
                Object.prototype.hasOwnProperty.call(saved, row.appId)
        }).map(function(row) {
            return {
                appId: row.appId || "(sin ID)",
                active: row.active === true,
                maximized: row.maximized === true,
                minimized: row.minimized === true,
                fullscreen: row.fullscreen === true,
                stackingOrder: row.stackingOrder,
                hasProfile: Object.prototype.hasOwnProperty.call(saved, row.appId)
            }
        })
        visible.sort(function(a, b) {
            return a.appId < b.appId ? -1 : (a.appId > b.appId ? 1 : 0)
        })
        const signature = JSON.stringify(visible)
        if (force !== true && signature === lastKdeStateSignature) return
        lastKdeStateSignature = signature
        console.log("SmartBar ESTADO KDE:", reason,
                    "ventanas=" + rows.length,
                    "estados=" + signature,
                    "seguimiento=" + (trackedAppId || "(ninguno)"),
                    "appPreviaFullscreen=" + (fullscreenPriorAppId || "(ninguno)"),
                    "posicionAntesFullscreen=" + fullscreenSavedIslandOffset,
                    "restauracionActiva=" + fullscreenAnchorHeld,
                    "SoledadOffset=" + bar.islandOffset)
    }

    // El sondeo de auditoría cada segundo pertenece al ensayo de 90 s.
    // En la sesión instalada, los roles observados ya notifican cambios;
    // conservar informes por señal y tras asentarse, sin recorrer el modelo
    // ni analizar perfiles 3600 veces por hora de reposo.
    Timer {
        id: diagnosticWatch
        interval: 1000
        repeat: true
        running: !smartbarContinuousMode
        onTriggered: probe.reportKdeState("auditoria sin clic", false)
    }
    // La pertenencia a un perfil también forma parte de la firma diagnóstica.
    // Un cambio de perfiles puede ocurrir sin ninguna señal de TasksModel.
    function reportProfileState() {
        reportKdeState("perfiles modificados", false)
    }
    onPositionProfilesJsonChanged: Qt.callLater(probe.reportProfileState)

    // Durante arranque y cambios de fullscreen KWin puede actualizar sus
    // roles después de crear/eliminar las ventanas. Releer unos segundos,
    // sin controlar ventanas ni usar polling permanente.
    property int remainingStateRechecks: 0
    // Los callbacks anónimos de cada señal no se agrupan en Qt.callLater.
    // Un solo informe por ráfaga conserva todos los motivos y cantidades,
    // leyendo el estado final del modelo una vez. El circuito de control
    // y los 12 reintentos de asentamiento siguen intactos.
    property var pendingWindowRecheckReasons: []
    function reportPendingWindowRechecks() {
        const reasons = pendingWindowRecheckReasons
        pendingWindowRecheckReasons = []
        if (reasons.length === 0) return
        const summary = reasons.map(function(entry) {
            return entry.count === 1 ? entry.reason : entry.reason + " x" + entry.count
        }).join(", ")
        probe.reportKdeState("senal " + summary, true)
    }
    function scheduleWindowRecheck(reason) {
        Qt.callLater(probe.refreshExternalWindow)
        if (typeof reason === "string" && reason.length > 0) {
            const queueReport = pendingWindowRecheckReasons.length === 0
            const entry = pendingWindowRecheckReasons.find(function(item) {
                return item.reason === reason
            })
            if (entry) entry.count++
            else pendingWindowRecheckReasons.push({reason: reason, count: 1})
            if (queueReport) Qt.callLater(probe.reportPendingWindowRechecks)
        }
        remainingStateRechecks = 12
        stateRecheckTimer.restart()
    }

    Timer {
        id: stateRecheckTimer
        interval: 250
        repeat: true
        running: false
        onTriggered: {
            probe.refreshExternalWindow()
            probe.recoverProfileAfterSettling()
            probe.restoreLastFullscreenPosition()
            probe.remainingStateRechecks--
            if (probe.remainingStateRechecks <= 0) {
                stop()
                if (smartbarContinuousMode)
                    probe.reportKdeState("estados asentados", false)
            }
        }
    }

    // Si la aplicación activa ya se conoce y tiene perfil, aplicar de
    // nuevo SOLO mientras se estabiliza KWin, si SO quedó en cero (derecha).
    // Nunca reemplazar un arrastre manual que dejó otro desplazamiento.
    function recoverProfileAfterSettling() {
        if (fullscreenAnchorHeld || !trackedKnown || !trackedMaximized ||
                trackedFullscreen || bar.draggingIslandGrip ||
                bar.islandOffset !== 0 || !bar.activeRealAppHasSavedPosition)
            return
        const rows = snapshotRealWindows()
        const top = RealActiveWindow.topmostMaximizedProfile(
            rows, allPositionProfiles(rows))
        if (top.kind !== "profile" || top.appId !== trackedAppId) return
        console.log("SmartBar sincronizacion:", trackedAppName,
                    "recuperando perfil tras evento KDE")
        bar.applyRealPositionProfile()
    }

    function snapshotRealWindows() {
        const rows = []
        for (let i = 0; i < kdeWindowObservers.count; ++i) {
            const item = kdeWindowObservers.itemAt(i)
            if (item !== null) rows.push(item.snapshot())
        }
        return rows
    }

    TaskManager.TasksModel {
        id: kdeWindows
        groupMode: TaskManager.TasksModel.GroupDisabled
        sortMode: TaskManager.TasksModel.SortAlpha
        launcherList: []
        filterByVirtualDesktop: false
        filterByActivity: false
        filterByScreen: false
        onCountChanged: probe.scheduleWindowRecheck("cantidad ventanas")
    }

    // La superficie de la isla puede alterar momentáneamente IsActive.
    // Recordar qué ventana única activó SO evita perder el segundo clic.
    // Solo se conserva mientras no se observe otra ventana activa.
    property string lastSoActivatedUuid: ""

    // El cajón SO conserva agrupación por aplicación; el segundo modelo
    // sin agrupar es SOLO para observar una ventana real concreta.
    TaskManager.TasksModel {
        id: groupedKdeWindows
        groupMode: TaskManager.TasksModel.GroupApplications
        sortMode: TaskManager.TasksModel.SortAlpha
        launcherList: []
        filterByVirtualDesktop: false
        filterByActivity: false
        filterByScreen: false
    }

    // Observe the same grouped model as SO even when the drawer is closed.
    Repeater {
        id: quickTaskGroups
        model: groupedKdeWindows
        delegate: Item {
            required property var model
            width: 0
            height: 0
            visible: false
            function snapshot() {
                return { ids: Array.from(model.WinIdList || [], String).filter(id => id.length > 0),
                    name: String(model.AppName || "(aplicación sin nombre)"),
                    icon: model.decoration || bar.demoIconForApp(String(model.AppName || "")) }
            }
        }
    }
    // Read the existing ordered model only; no activation, IPC or polling.
    function snapshotQuickTaskWindows() {
        if (!smartbarContinuousMode || bar.realTrackedFullscreen) return null
        const groups = []
        for (let i = 0; i < quickTaskGroups.count; ++i) {
            const item = quickTaskGroups.itemAt(i)
            if (item) {
                const group = item.snapshot()
                if (group.ids.length) groups.push(group)
            }
        }
        // Traverse from the SO button outward, mirroring the drawer layout.
        if (bar.positionMode === "right") groups.reverse()
        const windows = []
        for (let i = 0; i < kdeWindowObservers.count; ++i) {
            const item = kdeWindowObservers.itemAt(i)
            if (item && item.windowUuids.length === 1) {
                windows.push({ uuid: String(item.windowUuids[0]), row: i })
            }
        }
        return { groups: groups, windows: windows }
    }

    // Bounded, data-only order for the cooperative frame module. No caller is
    // registered yet; never send names/icons or activate anything here.
    function snapshotQuickTaskOrder() {
        const snapshot = snapshotQuickTaskWindows()
        if (!snapshot || snapshot.groups.length > 512 || snapshot.windows.length > 512) return null
        const groups = []
        let total = 0
        for (const group of snapshot.groups) {
            total += group.ids.length
            if (total > 512 || group.ids.some(id => typeof id !== "string" || !id.length || id.length > 80))
                return null
            groups.push({ ids: group.ids.slice() })
        }
        const windows = []
        for (const window of snapshot.windows) {
            if (typeof window.uuid !== "string" || !window.uuid.length || window.uuid.length > 80 ||
                    !Number.isInteger(window.row) || window.row < 0 || window.row >= 512)
                return null
            windows.push({ uuid: window.uuid, row: window.row })
        }
        return { groups: groups, windows: windows }
    }

    function cycleQuickTask(previousUuid, steps) {
        const snapshot = snapshotQuickTaskWindows()
        if (!snapshot) return null
        const groups = snapshot.groups
        const windows = snapshot.windows
        const target = QuickCycle.nextWindow(groups, windows, previousUuid, steps)
        if (!target) {
            console.warn("SmartBar SO rueda: grupos=", groups.length, "ventanas=", windows.length, "sin UUID elegible")
            return null
        }
        // Revalidate the individual row by UUID, never toggle or activate a group.
        const current = kdeWindowObservers.itemAt(target.row)
        if (!current || current.windowUuids.length !== 1 ||
                String(current.windowUuids[0]) !== target.uuid) return null
        try {
            kdeWindows.requestActivate(kdeWindows.index(target.row, 0))
            probe.lastSoActivatedUuid = target.uuid
            bar.selectRealTaskApp(current.appId, current.appName)
            console.log("SmartBar SO rueda: activación solicitada; grupos=", groups.length)
            return { uuid: target.uuid, name: target.name, icon: target.icon }
        } catch (error) {
            console.warn("SmartBar SO: no se pudo activar tarea con rueda", String(error))
            return null
        }
    }

    // Current scope is read from KDE, without changing the existing task models.
    TaskManager.VirtualDesktopInfo { id: desktopToggleDesktop }
    TaskManager.ActivityInfo { id: desktopToggleActivity }
    property var desktopToggleSnapshots: ({})
    Timer {
        id: desktopToggleGuard
        interval: 750
        repeat: false
    }

    function desktopToggleScope() {
        return DesktopToggle.scope(desktopToggleDesktop.currentDesktop,
                                   desktopToggleActivity.currentActivity)
    }

    function toggleDesktopWindows() {
        if (!smartbarContinuousMode || !probe.visible || bar.realTrackedFullscreen ||
                desktopToggleGuard.running) return
        const scope = desktopToggleScope()
        if (!scope) return
        const remembered = desktopToggleSnapshots[scope.key] || []
        const rows = []
        for (let i = 0; i < kdeWindowObservers.count; ++i) {
            const item = kdeWindowObservers.itemAt(i)
            if (item) rows.push(item.desktopToggleSnapshot(i))
        }
        const plan = DesktopToggle.plan(rows, scope, remembered)
        if (!plan.targets.length && !remembered.length) return
        desktopToggleGuard.restart()
        const next = []
        for (const target of plan.targets) {
            const currentScope = desktopToggleScope()
            if (!currentScope || currentScope.key !== scope.key ||
                    !probe.visible || bar.realTrackedFullscreen) {
                if (plan.restore) next.push(target.uuid)
                continue
            }
            const current = kdeWindowObservers.itemAt(target.row)
            if (!current || !DesktopToggle.matches(
                    current.desktopToggleSnapshot(target.row), scope, target, plan.restore))
                continue
            try {
                kdeWindows.requestToggleMinimized(kdeWindows.index(target.row, 0))
                if (!plan.restore) next.push(target.uuid)
            } catch (error) {
                if (plan.restore) next.push(target.uuid)
                console.warn("SmartBar SO escritorio: solicitud fallida", String(error))
            }
        }
        if (next.length) desktopToggleSnapshots[scope.key] = next
        else delete desktopToggleSnapshots[scope.key]
        probe.lastSoActivatedUuid = ""
        console.log("SmartBar SO escritorio: restaurar=", plan.restore,
                    "solicitudes elegibles=", plan.targets.length)
    }

    function audioForWindows(uuids) {
        const identities = []
        if (smartbarContinuousMode && uuids && uuids.length) {
            const wanted = Array.from(uuids, String)
            for (let i = 0; i < kdeWindowObservers.count; ++i) {
                const row = kdeWindowObservers.itemAt(i)
                if (row && row.windowUuids.length === 1 &&
                    wanted.indexOf(String(row.windowUuids[0])) >= 0)
                    identities.push({appId: row.appId, pid: row.appPid})
            }
        }
        return AudioPolicy.stateForIdentities(smartbarTaskAudio.streams, identities)
    }
    Repeater {
        id: kdeWindowObservers
        model: kdeWindows
        onItemAdded: probe.scheduleWindowRecheck("ventana agregada")
        onItemRemoved: probe.scheduleWindowRecheck("ventana retirada")
        delegate: Item {
            required property var model
            width: 0
            height: 0
            visible: false
            readonly property string appId: String(model.AppId || "")
            readonly property string appName: String(model.AppName || "")
            readonly property var appPid: model.AppPid || 0
            readonly property var windowUuids: model.WinIdList || []
            readonly property bool taskActive: model.IsActive === true
            readonly property bool taskMaximized: model.IsMaximized === true
            readonly property bool taskMinimized: model.IsMinimized === true
            readonly property bool taskFullScreen: model.IsFullScreen === true
            // Rol oficial de KDE: -1 cuando el orden Wayland es desconocido.
            readonly property var taskStackingOrder: model.StackingOrder
            function desktopToggleSnapshot(row) {
                return { row: row, ids: Array.from(windowUuids, String),
                    window: model.IsWindow, minimizable: model.IsMinimizable,
                    minimized: model.IsMinimized, fullscreen: model.IsFullScreen,
                    allDesktops: model.IsOnAllVirtualDesktops,
                    desktops: model.VirtualDesktops, activities: model.Activities }
            }
            function snapshot() {
                return { appId: appId, appName: appName,
                    active: taskActive, maximized: taskMaximized,
                    minimized: taskMinimized, fullscreen: taskFullScreen,
                    stackingOrder: taskStackingOrder }
            }
            onAppIdChanged: probe.scheduleWindowRecheck("identidad ventana")
            onTaskActiveChanged: {
                if (taskActive && windowUuids.length === 1 &&
                    probe.lastSoActivatedUuid.length > 0 &&
                    String(windowUuids[0]) !== probe.lastSoActivatedUuid)
                    probe.lastSoActivatedUuid = ""
                probe.scheduleWindowRecheck("foco")
            }
            onTaskMaximizedChanged: probe.scheduleWindowRecheck("maximizada")
            onTaskMinimizedChanged: probe.scheduleWindowRecheck("minimizada")
            onTaskFullScreenChanged: probe.scheduleWindowRecheck("fullscreen")
            onTaskStackingOrderChanged: probe.scheduleWindowRecheck("apilamiento")
            Component.onCompleted: probe.scheduleWindowRecheck()
        }
    }

    function refreshExternalWindow() {
        const rows = snapshotRealWindows()
        const active = RealActiveWindow.resolve(rows)
        const anyFullscreen = rows.some(function(row) {
            return row.fullscreen && !row.minimized
        })
        anyVisibleMaximized = rows.some(function(row) {
            return row.maximized === true && row.minimized !== true &&
                   row.fullscreen !== true
        })
        if (anyFullscreen && !fullscreenObserved) {
            // Capturar posición visual previa, no el estado de maximización
            // de un chat u otra ventana secundaria creada por Big Picture.
            fullscreenSavedIslandOffset = lastVisibleIslandKnown
                ? lastVisibleIslandOffset : bar.islandOffset
            fullscreenPriorAppId = trackedAppId
            fullscreenTransitionFocusIds = ({})
            fullscreenFocusSettled = false
            fullscreenFocusTimer.stop()
            fullscreenObserved = true
            fullscreenAnchorHeld = true
            fullscreenExited = false
            console.log("SmartBar fullscreen: ingreso, posicion visual=",
                        fullscreenSavedIslandOffset)
        } else if (!anyFullscreen && fullscreenObserved) {
            fullscreenObserved = false
            fullscreenExited = true
            fullscreenTransitionFocusIds = ({})
            if (fullscreenPriorAppId.length > 0)
                fullscreenTransitionFocusIds[fullscreenPriorAppId] = true
            if (active.known)
                fullscreenTransitionFocusIds[active.appId] = true
            fullscreenFocusSettled = false
            fullscreenFocusTimer.restart()
            console.log("SmartBar fullscreen: salida, restaurando posicion visual=",
                        fullscreenSavedIslandOffset)
            Qt.callLater(probe.restoreLastFullscreenPosition)
        }
        // La memoria visual de salida fullscreen NO puede bloquear una
        // aplicación DIFERENTE, explícitamente activa y maximizada: el
        // perfil de Brave prevalece aunque Steam continúe maximizado atrás
        // y aunque el cambio suceda durante los 1,8 s de estabilización.
        // Un chat NO maximizado no anula la posición recuperada de Steam.
        if (fullscreenAnchorHeld && fullscreenExited && active.known &&
                active.maximized && !active.fullscreen &&
                active.appId !== fullscreenPriorAppId) {
            fullscreenAnchorHeld = false
            fullscreenExited = false
            fullscreenFocusTimer.stop()
            fullscreenTransitionFocusIds = ({})
            console.log("SmartBar fullscreen: nueva aplicacion maximizada",
                        active.appId, "retomando perfiles normales")
        } else if (fullscreenAnchorHeld && fullscreenExited && active.known) {
            // Durante los primeros eventos de cierre de fullscreen pueden
            // reaparecer ventanas auxiliares sin maximizar. No asumir que
            // pertenecen a otra app ni crear perfiles para ellas.
            if (!fullscreenFocusSettled) {
                fullscreenTransitionFocusIds[active.appId] = true
            } else if (!fullscreenTransitionFocusIds[active.appId]) {
                fullscreenAnchorHeld = false
                fullscreenExited = false
                console.log("SmartBar fullscreen: nuevo foco de aplicacion",
                            active.appId)
            }
        }
        const previousId = trackedAppId
        const previousMaximized = trackedMaximized
        const previousFullscreen = trackedFullscreen
        const previousKnown = trackedKnown
        const previousHeldNormalFocusId = heldNormalFocusAppId
        const previousTopSignature = lastTopMaximizedSignature
        // Una lectura de perfiles por instantánea síncrona. El callback
        // diferido vuelve a leer filas y perfiles para descartar cambios.
        const profiles = allPositionProfiles(rows)
        const topmost = RealActiveWindow.topmostMaximizedProfile(rows, profiles)
        const topSignature = topmost.kind + ":" + topmost.appId +
                             ":" + topmost.offset
        lastTopMaximizedSignature = topSignature
        // Primer arranque y observación tardía de TasksModel: una única
        // ventana maximizada y perfil guardado puede sembrar el anclaje,
        // aun si la aplicación activa es Konsole o Steam restaurada.
        const initialAnchorRestored = !anyFullscreen && !active.maximized &&
            recoverInitialMaximizedAnchor(topmost)
        const activeExternal = active.known &&
            active.appId !== "org.qt-project.qml6" &&
            active.appId !== "smartbar_input_mask_probe"
        // Excepción aprobada exclusivamente en la transición maximizada
        // → restaurada de la MISMA aplicación activa. No cambia la
        // retención anterior por un cambio de foco entre aplicaciones.
        const unmaximizeFallback = activeExternal && !anyFullscreen &&
            !fullscreenAnchorHeld
            ? RealActiveWindow.fallbackAfterActiveUnmaximize(
                rows, active, previousId, previousMaximized, profiles)
            : {kind: "normal", appId: "", offset: 0}

        if (activeExternal) {
            // El CAMBIO de foco hacia una ventana normal no es una orden
            // de desmaximizar Brave/Steam. Si otra sigue maximizada detrás,
            // conservar la coordenada visible hasta un cambio relevante.
            const holdNormalFocus = !fullscreenAnchorHeld && !anyFullscreen &&
                RealActiveWindow.shouldKeepNormalFocusPosition(
                    rows, active, previousId, previousHeldNormalFocusId)
            heldNormalFocusAppId = (holdNormalFocus || initialAnchorRestored ||
                                    unmaximizeFallback.kind !== "normal")
                ? active.appId : ""
            // Activación de una ventana externa: perfil de ESA aplicación.
            trackedAppId = active.appId
            trackedAppName = active.appName
            trackedMaximized = active.maximized
            trackedFullscreen = active.fullscreen
            trackedKnown = true
        } else if (trackedKnown) {
            // Al abrir un menú la aplicación de fondo pierde foco, pero
            // NO se minimiza: conservar su perfil mientras siga maximizada.
            const stillThere = rows.filter(function(row) {
                return row.appId === trackedAppId
            })
            // La retención del perfil visual durante un vacío transitorio
            // no implica que siga existiendo una ventana fullscreen.
            // Si desapareció/minimizó la última, liberar el bloqueo del launcher.
            trackedFullscreen = RealActiveWindow.hasVisibleFullscreen(stillThere)
            if (stillThere.length > 0) {
                trackedMaximized = stillThere.some(function(row) {
                    return row.maximized && !row.minimized && !row.fullscreen
                })
            } else if (kdeWindows.count > 0) {
                // La última ventana conocida ya no está: retorno general.
                trackedAppId = ""
                trackedAppName = ""
                trackedMaximized = false
                trackedFullscreen = false
                trackedKnown = false
            }
        }
        const changed = previousId !== trackedAppId ||
            previousMaximized !== trackedMaximized ||
            previousFullscreen !== trackedFullscreen ||
            previousKnown !== trackedKnown ||
            previousHeldNormalFocusId !== heldNormalFocusAppId ||
            previousTopSignature !== topSignature
        if (changed) {
            positionTransitionRevision++
            const eventRevision = positionTransitionRevision
            const eventAppId = trackedAppId
            const eventTopSignature = topSignature
            console.log("SmartBar perfil real:", trackedAppName || "(sin aplicación)",
                        "AppId:", trackedAppId || "(ninguno)",
                        "maximizada:", trackedMaximized,
                        "fullscreen:", trackedFullscreen,
                        "ventana identificada:", trackedKnown)
            logPositionStorage("cambio de ventana/estado")
            Qt.callLater(function() {
                if (probe.positionTransitionRevision !== eventRevision ||
                        probe.trackedAppId !== eventAppId) return
                if (!probe.fullscreenAnchorHeld) {
                    // Prioridad de diseño confirmada: seguir la ventana
                    // MAXIMIZADA más alta de KWin, no el foco de una ventana
                    // restaurada ni una maximizada arbitraria del fondo.
                    // Revalidar tras Qt.callLater para descartar eventos viejos.
                    const currentRows = probe.snapshotRealWindows()
                    const currentTop = RealActiveWindow.topmostMaximizedProfile(
                        currentRows, probe.allPositionProfiles(currentRows))
                    const currentSignature = currentTop.kind + ":" +
                        currentTop.appId + ":" + currentTop.offset
                    if (currentSignature !== eventTopSignature) {
                        probe.scheduleWindowRecheck("apilamiento cambiado")
                        return
                    }
                    if (currentTop.kind === "profile") {
                        if (bar.draggingIslandGrip) return
                        const offset = Math.min(bar.maxIslandOffset,
                                                Math.max(0, currentTop.offset))
                        if (Math.abs(bar.islandOffset - offset) >= 0.1) {
                            bar.setIslandOffset(offset)
                            bar.alignRightSelected = offset === 0
                            bar.ensureExpansionFits()
                            probe.refreshInputRegion()
                        }
                        probe.lastVisibleIslandOffset = bar.islandOffset
                        probe.lastVisibleIslandKnown = true
                        console.log("SmartBar maximizada superior:",
                                    currentTop.appId, "offset=", bar.islandOffset,
                                    "(perfil existente, sin guardar)")
                        return
                    }
                    if (currentTop.kind === "hold") {
                        // Con alguna maximizada en pantalla pero sin orden
                        // inequívoco, conservar posición sin inventar ganador.
                        console.log("SmartBar apilamiento ambiguo:",
                                    "conservando offset=", bar.islandOffset)
                        return
                    }
                    if (currentTop.kind === "none") {
                        // No hay ninguna ventana maximizada. La preferencia
                        // de retorno tiene prioridad por encima del anclaje
                        // general y de TODAS las excepciones guardadas.
                        if (bar.autoReturnRight && !bar.draggingIslandGrip) {
                            bar.setIslandOffset(0)
                            bar.alignRightSelected = true
                            bar.ensureExpansionFits()
                            probe.refreshInputRegion()
                            probe.lastVisibleIslandOffset = 0
                            probe.lastVisibleIslandKnown = true
                            probe.heldNormalFocusAppId = ""
                            console.log("SmartBar escritorio normal: retorno a la derecha")
                        }
                        return
                    }
                    if (probe.heldNormalFocusAppId.length > 0 &&
                            probe.heldNormalFocusAppId === probe.trackedAppId &&
                            !probe.trackedMaximized) {
                        // No aplicar offset=0 por un simple cambio de foco;
                        // respetar la coordenada anterior, sin guardar nada.
                        console.log("SmartBar foco restaurado: conserva posicion",
                                    probe.trackedAppId, "offset=", bar.islandOffset)
                    } else if (probe.trackedKnown) bar.applyRealPositionProfile()
                    else if (!bar.draggingIslandGrip) {
                        bar.setIslandOffset(probe.generalOffset)
                        bar.alignRightSelected = bar.islandOffset === 0
                        probe.refreshInputRegion()
                    }
                } else {
                    probe.restoreLastFullscreenPosition()
                }
            })
        }
    }

    function refreshInputRegion() {
        // En esta variante solo el Item cambia de x, el Window NO se mueve.
        // El mismo cálculo que usa systemIsland.x en SmartBarContent.
        if (!bar || bar.actualIslandWidth <= 0 || probe.width <= 0)
            return
        const x = bar.width - bar.actualIslandWidth -
                  bar.islandOffset - bar.controlsReservation
        soledadInputMask.setIslandRect(
            x, 0, bar.actualIslandWidth, bar.trayIslandHeight)
    }
    onWidthChanged: refreshInputRegion()
    onHeightChanged: {
        refreshInputRegion()
        Qt.callLater(probe.refreshInputRegion)
    }

    // Cierre normal solicitado a KDE, sin matar procesos ni demorar la acción.
    // El UUID se busca al momento del clic, para evitar índices obsoletos.
    function closeRealWindowUuid(uuid) {
        if (!smartbarContinuousMode || bar.realTrackedFullscreen ||
            !uuid || String(uuid).length === 0) return false
        for (var i = 0; i < kdeWindowObservers.count; ++i) {
            var row = kdeWindowObservers.itemAt(i)
            if (row && row.windowUuids.length === 1 &&
                String(row.windowUuids[0]) === String(uuid)) {
                try {
                    kdeWindows.requestClose(kdeWindows.index(i, 0))
                    console.log("SmartBar SO: solicitud de cierre KDE", String(uuid))
                    return true
                } catch (error) {
                    console.warn("SmartBar SO: error al solicitar cierre:", String(error))
                    return false
                }
            }
        }
        console.warn("SmartBar SO: ventana no disponible para cerrar", String(uuid))
        return false
    }

    property bool shortcutLauncherOpened: false
    Connections {
        target: smartbarGlobalShortcuts
        function onActivated() {
            if (!smartbarContinuousMode || !probe.visible) {
                console.warn("SmartBar atajo Soledad: host no disponible")
                return
            }
            if (bar.realTrackedFullscreen ||
                    probe.snapshotRealWindows().some(function(row) { return row.fullscreen && !row.minimized })) {
                console.log("SmartBar atajo Soledad: omitido por fullscreen")
                return
            }
            bar.openInstalledLauncher("so")
            if (bar.launcherRequestedOpen) {
                probe.shortcutLauncherOpened = true
                smartbarGlobalShortcuts.publishSoledadLauncher(true)
                Qt.callLater(function() {
                    if (bar.launcherRequestedOpen) launcherHost.focusFromGlobalShortcut()
                })
            }
            console.log("SmartBar atajo Soledad:", bar.launcherRequestedOpen)
        }
    }

    // Launcher separado de la ventana de 44 px: KWin recibe una superficie
    // LayerShell acotada con margen físico bajo la isla, no un xdg_popup
    // cuya posición puede terminar en y=0.
    SmartBar.LayerShellLauncherWindow {
        id: launcherHost
        ownerBar: bar
        marginFactory: smartbarLauncherMargins
        runtimeActive: smartbarContinuousMode
        topOffset: probe.height + 8
    }

    // Host independiente, físicamente debajo de la isla. No amplía
    // la región de clic de la superficie superior ni el grosor de SO.
    SmartBar.LayerShellTaskThumbnail {
        id: taskThumbnail
        marginFactory: smartbarLauncherMargins
        appearanceHost: bar
        audioProvider: smartbarTaskAudio
        audioState: taskThumbnail.visible ? probe.audioForWindows([windowUuid]) : AudioPolicy.stateForIdentities([], [])
        audioMuteEnabled: bar.taskAudioMuteEnabled
        audioVolumeEnabled: bar.taskAudioVolumeEnabled
        runtimeActive: smartbarContinuousMode
        topOffset: probe.height + 4
        taskCloseMode: bar.taskCloseMode
        onCursorEntered: thumbnailDismiss.stop()
        onCursorExited: if (taskThumbnail.requested) thumbnailDismiss.restart()
        onCloseWindow: function(uuid) {
            if (uuid !== taskThumbnail.windowUuid || !taskThumbnail.requested)
                return
            if (probe.closeRealWindowUuid(uuid)) {
                thumbnailDismiss.stop()
                taskThumbnail.requested = false
                taskThumbnail.windowUuid = ""
            }
        }
        onSelectWindow: function(uuid) {
            // Resolver la fila actual por UUID. Nunca activar la fila 0
            // arbitrariamente si la ventana desapareció o cambió de lugar.
            if (!smartbarContinuousMode || !taskThumbnail.requested ||
                bar.realTrackedFullscreen || uuid !== taskThumbnail.windowUuid)
                return
            var found = -1
            for (var i = 0; i < kdeWindowObservers.count; ++i) {
                var row = kdeWindowObservers.itemAt(i)
                if (row && row.windowUuids.length === 1 &&
                    String(row.windowUuids[0]) === uuid) {
                    found = i
                    break
                }
            }
            if (found < 0) {
                console.warn("SmartBar SO: miniatura individual ya no disponible")
                thumbnailDismiss.stop()
                taskThumbnail.requested = false
                taskThumbnail.windowUuid = ""
                return
            }
            try {
                kdeWindows.requestActivate(kdeWindows.index(found, 0))
                console.log("SmartBar SO: activación desde miniatura individual", found)
                thumbnailDismiss.stop()
                taskThumbnail.requested = false
                taskThumbnail.windowUuid = ""
                console.log("SmartBar SO miniatura individual: autocontraer =", bar.autoCollapseSO)
                if (bar.autoCollapseSO) {
                    console.log("SmartBar SO cierre: selección miniatura individual")
                    bar.soExpanded = false
                }
            } catch (error) {
                console.warn("SmartBar SO: fallo al activar miniatura individual:", String(error))
            }
        }
    }
    Timer {
        id: thumbnailDismiss
        // Tolera el recorrido físico entre la ficha y la miniatura;
        // no se reinicia mientras el cursor esté encima del panel.
        interval: 650
        repeat: false
        onTriggered: {
            // Nunca cerrar mientras el puntero esté dentro del panel flotante.
            // Esto protege el uso futuro de controles interactivos (volumen).
            if (taskThumbnail.cursorInside) return
            taskThumbnail.requested = false
            taskThumbnail.windowUuid = ""
        }
    }

    // Gracia para cruzar la separación física entre SO y el panel flotante.
    Timer {
        id: groupDismiss
        interval: 650
        repeat: false
        onTriggered: {
            if (groupPicker.cursorInside) return
            groupPicker.closePicker()
        }
    }

    // Selector interactivo solo para grupos; usa tareas individuales de KDE.
    SmartBar.LayerShellTaskGroupPicker {
        id: groupPicker
        marginFactory: smartbarLauncherMargins
        appearanceHost: bar
        audioProvider: smartbarTaskAudio
        audioState: groupPicker.visible ? probe.audioForWindows(groupUuids) : AudioPolicy.stateForIdentities([], [])
        audioMuteEnabled: bar.taskAudioMuteEnabled
        audioVolumeEnabled: bar.taskAudioVolumeEnabled
        runtimeActive: smartbarContinuousMode
        taskModel: kdeWindows
        topOffset: probe.height + 4
        taskCloseMode: bar.taskCloseMode
        onCursorEntered: groupDismiss.stop()
        onCursorExited: if (groupPicker.requested) groupDismiss.restart()
        onCloseWindow: function(uuid) {
            if (!groupPicker.requested ||
                groupPicker.groupUuids.indexOf(uuid) < 0) return
            if (probe.closeRealWindowUuid(uuid)) {
                groupDismiss.stop()
                groupPicker.closePicker()
            }
        }
        onSelectWindow: function(uuid) {
            // Correlación por UUID REAL en el momento de seleccionar.
            var found = -1
            for (var i = 0; i < kdeWindowObservers.count; ++i) {
                var row = kdeWindowObservers.itemAt(i)
                if (row && row.windowUuids.length === 1 &&
                    String(row.windowUuids[0]) === uuid) {
                    found = i
                    break
                }
            }
            if (found < 0) {
                console.warn("SmartBar SO: UUID de grupo ya no disponible")
                groupPicker.closePicker()
                return
            }
            try {
                kdeWindows.requestActivate(kdeWindows.index(found, 0))
                console.log("SmartBar SO: activación individual desde grupo", found)
                groupPicker.closePicker()
                console.log("SmartBar SO miniatura grupo: autocontraer =", bar.autoCollapseSO)
                if (bar.autoCollapseSO) {
                    console.log("SmartBar SO cierre: selección miniatura grupo")
                    bar.soExpanded = false
                }
            } catch (error) {
                console.warn("SmartBar SO: fallo al activar ventana de grupo:", String(error))
                groupPicker.closePicker()
            }
        }
    }

    SmartBar.SystemTrayPlacementController {
        id: trayPlacementStore
        entries: bar.realSystemTrayEntries
        operational: (traySecondary.visible || bar.trayExpanded || bar.trayPinnedEntries.length > 0) && bar.useRealSystemTray && !bar.realTrackedFullscreen
    }

    // Wayland does not expose arbitrary clicks in other clients. Use focus
    // leaving our application, without a fullscreen input surface or grab.
    Timer {
        id: trayExternalFocusDismiss
        interval: 120
        repeat: false
        onTriggered: {
            if (!traySecondary.visible || trayPlacementStore.token ||
                    Qt.application.state === Qt.ApplicationActive ||
                    probe.active || traySecondary.active || trayMenu.active) return
            traySecondary.opened = false
            console.log("SmartBar bandeja: secundaria cerrada por foco externo")
        }
    }
    Connections {
        target: Qt.application
        function onStateChanged() {
            if (Qt.application.state === Qt.ApplicationActive)
                trayExternalFocusDismiss.stop()
            else if (traySecondary.visible && !trayPlacementStore.token)
                trayExternalFocusDismiss.restart()
        }
    }
    SmartBar.LayerShellTraySecondary {
        id: traySecondary
        marginFactory: smartbarLauncherMargins
        onVisibleChanged: if (!visible) trayExternalFocusDismiss.stop()
        screen: probe.screen
        appearanceHost: bar
        sourceEntries: bar.trayPlacement.secondary
        liveAnchorX: bar.trayToggleCenterX
        placementController: trayPlacementStore
        menuReadEnabled: bar.realTrayMenuReadEnabled
        onRecoveryRequested: function(provider) {
            TrayRecovery.request(provider, smartbarContinuousMode && traySecondary.visible, bar.realTrackedFullscreen, smartbarNativeNetwork, smartbarNativeBluetooth, smartbarSni, smartbarNativeApplets)
        }
        onNativeVolumeRequested: {
            if (smartbarContinuousMode && traySecondary.visible && !bar.realTrackedFullscreen &&
                    smartbarNativeApplets.openVolume() && bar.autoCollapseTray === true) {
                traySecondary.opened = false
                bar.completeTraySelection()
            }
        }
        onNativeAppletRequested: function(pluginId) {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen && (pluginId === "org.kde.plasma.battery" ? smartbarNativeBattery.openSettings() : smartbarNativeApplets.open(pluginId)) && bar.autoCollapseTray === true) {
                traySecondary.opened = false
                bar.completeTraySelection()
            }
        }
        onNativeClipboardRequested: {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen) smartbarNativeClipboard.openPopup()
        }
        onNativeBluetoothRequested: {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen && smartbarNativeBluetooth.openSettings() && bar.autoCollapseTray === true) {
                traySecondary.opened = false
                bar.completeTraySelection()
            }
        }
        onNativeNetworkRequested: {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen && smartbarNativeNetwork.openSettings() && bar.autoCollapseTray === true) {
                traySecondary.opened = false
                bar.completeTraySelection()
            }
        }
        onMenuReadRequested: function(registeredId, title, centerX) {
            if (!trayMenu.fromSecondary) trayMenu.closeMenu()
            trayMenu.fromSecondary = true
            trayMenu.openFor(registeredId, title, centerX)
        }
        runtimeActive: smartbarContinuousMode && probe.visible &&
            bar.useRealSystemTray && !bar.realTrackedFullscreen
        topOffset: probe.height + 4
    }

    SmartBar.LayerShellSniMenu {
        id: trayMenu
        marginFactory: smartbarLauncherMargins
        property bool fromSecondary: false
        screen: probe.screen
        reader: smartbarSniMenu
        appearanceHost: bar
        sourceEntries: smartbarSni.entries
        runtimeActive: smartbarContinuousMode && probe.visible &&
            bar.useRealSystemTray && (fromSecondary ? traySecondary.visible : (bar.trayExpanded || bar.trayPinnedEntries.length > 0)) &&
            !bar.realTrackedFullscreen && smartbarSniMenu.available
        topOffset: fromSecondary ? traySecondary.topOffset + traySecondary.height + 4 : probe.height + 4
        onSelectionAcknowledged: {
            if (fromSecondary && bar.autoCollapseTray === true) traySecondary.opened = false
            bar.completeTraySelection()
        }
    }

    SmartBar.RuntimeAppearanceBridge {
        id: appearanceBridge
        target: bar
        backend: soledadInputMask
        appearanceActive: smartbarContinuousMode
    }

    SmartBar.SmartBarContent {
        id: bar
        objectName: "smartbarFixedInputRealSoledad"
        width: probe.width
        height: probe.height
        x: 0
        y: 0

        // Componente REAL, agarre y GIF tropical existentes.
        // Esta ventana nueva no carga Qt Settings ni perfiles del usuario.
        positionMode: "right"
        panelHeight: 48
        soledadHeight: 44
        localFileActions: smartbarContinuousMode ? smartbarLocalFileActions : null
        localFileSearch: smartbarContinuousMode ? smartbarLocalFileSearch : null
        launcherIslandVisible: false
        localShortcutHandling: !smartbarContinuousMode
        globalShortcutBackend: smartbarContinuousMode ? smartbarGlobalShortcuts : null
        onLauncherRequestedOpenChanged: {
            if (!launcherRequestedOpen && probe.shortcutLauncherOpened) {
                probe.shortcutLauncherOpened = false
                smartbarGlobalShortcuts.publishSoledadLauncher(false)
            }
        }
        showBackground: false
        previewMaximized: false
        // Activar el menú CONTEXTUAL ya existente de «Recordar posición…»
        // sin crear botones ni controlar ventanas externas.
        demoWindowControlsEnabled: true
        realTaskModel: groupedKdeWindows
        quickTaskCycle: smartbarContinuousMode ? function(uuid, steps) { return probe.cycleQuickTask(uuid, steps) } : null
        showDesktopToggle: smartbarContinuousMode ? function() { probe.toggleDesktopWindows() } : null
        taskAudioProvider: smartbarContinuousMode ? smartbarTaskAudio : null
        taskAudioResolver: function(ids) { return probe.audioForWindows(ids) }
        // La sesión continua nunca sustituye proveedores reales por iconos
        // ficticios. La disponibilidad solo determina las entradas reales.
        useRealSystemTray: smartbarContinuousMode || smartbarRealTrayRequested
        realSystemTrayEntries: Array.from(smartbarSni.entries).concat(Array.from(smartbarNativeNetwork.entries), Array.from(smartbarNativeBluetooth.entries), Array.from(smartbarNativeClipboard.entries), Array.from(smartbarNativeApplets.entries)).filter(item => !(item.provider === "native-applet" && item.itemId === "org.kde.plasma.battery")).concat(Array.from(smartbarNativeBattery.entries))
        trayDisplayEntries: TrayRecovery.project(realSystemTrayEntries, smartbarContinuousMode && useRealSystemTray,
            smartbarNativeNetwork.detectionState, smartbarNativeBluetooth.detectionState, smartbarSni.detectionState,
            smartbarNativeApplets.volumeDetectionState)
        onRequestTrayRecovery: function(provider) {
            TrayRecovery.request(provider, smartbarContinuousMode && probe.visible && bar.useRealSystemTray, bar.realTrackedFullscreen, smartbarNativeNetwork, smartbarNativeBluetooth, smartbarSni, smartbarNativeApplets)
        }
        onRequestNativeVolume: {
            if (smartbarContinuousMode && probe.visible && bar.useRealSystemTray && !bar.realTrackedFullscreen &&
                    smartbarNativeApplets.openVolume()) bar.completeTraySelection()
        }
        onRequestNativeApplet: function(pluginId) {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen && (pluginId === "org.kde.plasma.battery" ? smartbarNativeBattery.openSettings() : smartbarNativeApplets.open(pluginId))) bar.completeTraySelection()
        }
        onRequestNativeClipboard: {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen) smartbarNativeClipboard.openPopup()
        }
        onRequestNativeBluetooth: {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen && smartbarNativeBluetooth.openSettings()) bar.completeTraySelection()
        }
        onRequestNativeNetwork: {
            if (smartbarContinuousMode && !bar.realTrackedFullscreen && smartbarNativeNetwork.openSettings()) bar.completeTraySelection()
        }
        trayPlacementController: trayPlacementStore
        trayPlacementPreferences: trayPlacementStore.preferences
        traySecondaryEnabled: traySecondary.runtimeActive
        traySecondaryOpen: traySecondary.visible
        onRequestTraySecondaryToggle: function(centerX) {
            trayMenu.closeMenu()
            const primaryBefore = bar.trayExpanded
            traySecondary.toggleAt(centerX)
            console.log("SmartBar bandeja: gesto derecho; secundaria=" + traySecondary.opened +
                        "; horizontal antes=" + primaryBefore + "; horizontal después=" + bar.trayExpanded)
        }
        realTrayMenuReadEnabled: smartbarContinuousMode && smartbarSniMenu.available
        onRequestRealTrayMenuRead: function(registeredId, title, centerX) {
            if (trayMenu.fromSecondary) trayMenu.closeMenu()
            trayMenu.fromSecondary = false
            trayMenu.openFor(registeredId, title, centerX)
        }
        realTaskActivationEnabled: smartbarContinuousMode
        realTaskPreviewEnabled: smartbarContinuousMode
        onTaskCloseModeChanged: {
            // Aplicar "Solo X en ficha" también sobre un popup ya abierto.
            if (bar.taskCloseMode === "chip") {
                thumbnailDismiss.stop()
                taskThumbnail.requested = false
                taskThumbnail.windowUuid = ""
            }
        }
        onRequestRealTaskPreview: function(uuid, label, left) {
            if (taskThumbnail.audioInteractionActive || groupPicker.audioInteractionActive) return
            if (!smartbarContinuousMode || !uuid || bar.realTrackedFullscreen ||
                bar.taskCloseMode === "chip")
                return
            thumbnailDismiss.stop()
            taskThumbnail.appLabel = label
            taskThumbnail.leftOffset = left
            taskThumbnail.windowUuid = uuid
            taskThumbnail.requested = true
        }
        onRequestRealTaskGroup: function(uuids, label, centerX) {
            if (taskThumbnail.audioInteractionActive || groupPicker.audioInteractionActive) return
            if (!smartbarContinuousMode || bar.realTrackedFullscreen ||
                !bar.soExpanded || !uuids || uuids.length <= 1 ||
                bar.installedLauncherPopupVisible) return
            thumbnailDismiss.stop()
            groupDismiss.stop()
            taskThumbnail.requested = false
            taskThumbnail.windowUuid = ""
            // Reposicionar incluso si la lista no cambió.
            groupPicker.appLabel = label
            groupPicker.groupUuids = uuids
            groupPicker.leftOffset = Math.max(0, Math.min(
                probe.width - groupPicker.width, centerX - groupPicker.width / 2))
            groupPicker.requested = true
        }
        onRequestRealTaskClose: function(uuids) {
            if (!smartbarContinuousMode || bar.realTrackedFullscreen ||
                !uuids || uuids.length === 0) return
            // Si la X estaba en una ficha agrupada, el menú explica que
            // cerrará todas sus ventanas. Cada UUID se valida individualmente
            // contra el modelo actual antes de solicitar cierre.
            for (var i = 0; i < uuids.length; ++i)
                probe.closeRealWindowUuid(String(uuids[i]))
            thumbnailDismiss.stop()
            taskThumbnail.requested = false
            taskThumbnail.windowUuid = ""
            groupDismiss.stop()
            groupPicker.closePicker()
        }
        onRequestHideRealTaskGroup: if (!groupPicker.cursorInside) groupDismiss.restart()
        onRequestHideRealTaskPreview: function(uuid) {
            if (uuid === taskThumbnail.windowUuid && !taskThumbnail.cursorInside)
                thumbnailDismiss.restart()
        }
        onSoExpandedChanged: {
            // Actualizar la máscara de clics para la nueva anchura de SO.
            probe.refreshInputRegion()
            if (!bar.soExpanded) {
                thumbnailDismiss.stop()
                taskThumbnail.requested = false
                taskThumbnail.windowUuid = ""
                groupDismiss.stop()
                groupPicker.closePicker()
            }
        }
        onRealTrackedFullscreenChanged: {
            if (bar.realTrackedFullscreen) {
                thumbnailDismiss.stop()
                taskThumbnail.requested = false
                taskThumbnail.windowUuid = ""
                groupDismiss.stop()
                groupPicker.closePicker()
            }
        }
        onRequestRealTaskActivation: function(taskRow, taskActive, windowUuid) {
            if (!smartbarContinuousMode || bar.realTrackedFullscreen ||
                taskRow < 0 || taskRow >= groupedKdeWindows.count) return
            try {
                const target = groupedKdeWindows.index(taskRow, 0)
                // Minimizar solo si esta ficha identifica UNA ventana real
                // y esa misma ventana sigue activa y no minimizada.
                // En grupos de varias ventanas NO minimizar al azar.
                var canMinimize = false
                var singleFound = false
                var isMinimized = false
                if (windowUuid.length > 0) {
                    for (var i = 0; i < kdeWindowObservers.count; ++i) {
                        var row = kdeWindowObservers.itemAt(i)
                        if (row && row.windowUuids.length === 1 &&
                            String(row.windowUuids[0]) === windowUuid) {
                            singleFound = true
                            isMinimized = row.taskMinimized
                            // El segundo clic funciona aunque la propia isla
                            // haya causado una pérdida transitoria de IsActive.
                            canMinimize = !isMinimized &&
                                (row.taskActive ||
                                 probe.lastSoActivatedUuid === windowUuid)
                            break
                        }
                    }
                }
                if (canMinimize) {
                    // Usar la fila individual resuelta por UUID, nunca
                    // minimizar otra ventana o una agrupación por accidente.
                    kdeWindows.requestToggleMinimized(kdeWindows.index(i, 0))
                    probe.lastSoActivatedUuid = ""
                    console.log("SmartBar SO: minimizar ventana seleccionada", windowUuid)
                } else {
                    groupedKdeWindows.requestActivate(target)
                    probe.lastSoActivatedUuid = singleFound ? windowUuid : ""
                    console.log("SmartBar SO: activar ficha KDE, fila", taskRow,
                                "uuid", probe.lastSoActivatedUuid,
                                "minimizada", isMinimized)
                }
                bar.realTaskActivationDispatched = true
            } catch (error) {
                probe.lastSoActivatedUuid = ""
                console.warn("SmartBar SO: fallo al alternar ficha KDE:", String(error))
            }
        }
        realAppLaunchEnabled: smartbarContinuousMode
        layerShellLauncherHost: smartbarContinuousMode ? launcherHost : null
        launcherAvailableHeight: Math.max(260,
            Math.min(760, probe.Screen.height - probe.height - 32))
        runtimeAppearanceEnabled: smartbarContinuousMode
        runtimeThemePatchValidator: function(json) { return soledadInputMask.validateThemeAppearancePatch(json) }
        onRequestAutoCollapseSOChange: function(newValue) {
            // Lista de ventanas abiertas, NO launcher de instaladas.
            // Respetar el valor guardado en appearance-runtime.json.
            const patch = JSON.stringify({demoAutoCollapseSO: newValue})
            if (!appearanceBridge.commitPatch(patch)) {
                console.warn("SmartBar cajón SO: no se guardó autocontracción")
                return
            }
            console.log("SmartBar cajón SO: autocontracción =", bar.autoCollapseSO,
                        "solicitada =", newValue,
                        "coincide =", bar.autoCollapseSO === newValue)
        }
        onRequestAutoCollapseTrayChange: function(newValue) {
            // Misma persistencia explícita que el cajón SO, nunca por tema o foco.
            if (!appearanceBridge.commitPatch(JSON.stringify({demoAutoCollapseTray: newValue === true})))
                console.warn("SmartBar bandeja: no se guardó autocontracción")
        }
        onRequestRuntimeAppearancePatch: function(json) {
            // Qt signals son sincrónicas: confirmar el resultado antes de
            // que Aplicar avance la línea base de Cancelar.
            bar.runtimeLastAppearanceCommitOk = appearanceBridge.commitPatch(json)
        }
        onRequestRuntimeWallpaperThemeChange: function(theme) {
            bar.runtimeWallpaperLastOk = soledadInputMask.applyThemeWallpaper(theme, bar.themeColorsDurationMs)
            const retry=soledadInputMask.themeWallpaperRetryMs()
            bar.runtimeWallpaperRetryAt=retry>0 ? Date.now()+retry : 0
        }
        onRequestRuntimeWallpaperUndo: soledadInputMask.undoThemeWallpaper()
        onRequestLaunchDesktopEntry: function(desktopId) {
            if (soledadInputMask.launchDesktopEntry(desktopId))
                console.log("SmartBar SO: solicitud de inicio KDE despachada por ID", desktopId)
            else
                console.warn("SmartBar SO: no se pudo despachar ID", desktopId)
        }
        realTrackedAppId: probe.trackedAppId
        realTrackedAppName: probe.trackedAppName
        realTrackedMaximized: probe.trackedMaximized
        realTrackedFullscreen: probe.trackedFullscreen
        realTrackedKnown: probe.trackedKnown
        realAnyVisibleMaximized: probe.anyVisibleMaximized
        realPositionProfilesJson: probe.positionProfilesJson
        generalSoledadOffset: probe.generalOffset
        onRequestDefaultSoledadOffsetChange: function(offset) {
            if (!Number.isFinite(offset)) return
            probe.positionTransitionRevision++
            probe.generalOffset = SoledadPositionProfiles.clampOffset(offset, bar.maxIslandOffset)
            profileSettings.setValue("generalSoledadOffsetV1", probe.generalOffset)
            profileSettings.sync()
            probe.lastTopMaximizedSignature = ""
            probe.scheduleWindowRecheck("posición predeterminada")
        }
        onRequestGeneralSoledadOffsetChange: function(offset) {
            const next = SoledadPositionProfiles.resetToGeneral(offset, bar.maxIslandOffset)
            if (next === null) return
            // Guardar la última copia no vacía antes de retirar excepciones.
            if (Object.keys(SoledadPositionProfiles.readProfiles(probe.positionProfilesJson)).length > 0) {
                profileSettings.setValue("soledadProfilesBeforeGlobalResetV1", probe.positionProfilesJson)
                profileSettings.sync()
            }
            // Invalidar cualquier transición diferida calculada con perfiles antiguos.
            probe.positionTransitionRevision++
            probe.generalOffset = next.offset
            probe.positionProfilesJson = next.profilesJson
            profileSettings.setValue("generalSoledadOffsetV1", probe.generalOffset)
            profileSettings.setValue("soledadRealPositionProfilesV1", next.profilesJson)
            profileSettings.sync()
            // Los handlers de bindings pueden haber aplicado la posición anterior.
            // Esta acción explícita debe terminar en la posición elegida.
            bar.setIslandOffset(next.offset)
            bar.alignRightSelected = next.offset === 0
            bar.ensureExpansionFits()
            probe.refreshInputRegion()
            probe.lastVisibleIslandOffset = bar.islandOffset
            probe.lastVisibleIslandKnown = true
            probe.lastTopMaximizedSignature = ""
            console.log("SmartBar: anclaje general guardado; excepciones anteriores desactivadas", probe.generalOffset)
        }
        onRequestRealPositionProfilesChange: function(json) {
            // Persistencia SOLO por clic explícito sobre menú existente.
            probe.positionTransitionRevision++
            probe.positionProfilesJson = json
            probe.lastTopMaximizedSignature = ""
            probe.scheduleWindowRecheck("perfil individual")
            profileSettings.setValue("soledadRealPositionProfilesV1", json)
            profileSettings.sync()
            console.log("SmartBar: posición guardada por aplicación real")
            probe.logPositionStorage("guardado explicito")
        }
        // No inventar ancho de botones de Brave/Steam. El usuario posiciona
        // libremente y fija por aplicación; general: extremo derecho.
        externalWindowControlsReserve: 0
        soLogoMode: "default"
        themeScheduleRuntimeEnabled: false
        // No activar el reloj del visor ni sus rutas de persistencia.
        // Solo Playa 24hs cuenta con las tres referencias reales verificadas.
        runtimeThemeClockAvailable: smartbarContinuousMode && runtimeThemeSwitchAvailable &&
            (function() {
                try { return JSON.parse(runtimeThemePackJson).packId === "playa-24hs" }
                catch (_) { return false }
            })()
        runtimeThemeCurrentIndexResolver: function(pack, sequence, preferred, scheduled) {
            const current = RuntimeAppearance.parse(soledadInputMask.readAppearanceJson())
            const themes = {}
            for (let i = 0; i < sequence.length; ++i) {
                const theme = sequence[i]
                if (themes[theme] === undefined)
                    themes[theme] = RuntimeAppearance.withThemeOpacity(pack.themes[theme], pack.packId)
            }
            return RuntimeAppearance.closestThemeIndex(current, themes, sequence, preferred, scheduled)
        }
        themeScheduleEnabled: runtimeThemeSettings.automaticEnabled
        themeScheduleSlotCount: runtimeThemeSettings.slotCount === 3 ? 3 : 4
        themeScheduleSlots3Json: runtimeThemeSettings.slots3Json
        themeScheduleSlots4Json: runtimeThemeSettings.slots4Json
        wallpaperFadeAmount: WallpaperFadeDuration.normalizeAmount(runtimeThemeSettings.fadeAmount, runtimeThemeSettings.fadeUnit)
        wallpaperFadeUnit: WallpaperFadeDuration.normalizeUnit(runtimeThemeSettings.fadeUnit)
        thematicWallpaperEnabled: runtimeThemeSettings.wallpaperEnabled
        barThemeTransitionEnabled: runtimeThemeSettings.islandFadeEnabled
        onRequestThemeScheduleChange: function(enabled, count, slots3Json, slots4Json) {
            if (!runtimeThemeClockAvailable || (count !== 3 && count !== 4)) return
            try {
                if (!ThemeSchedule.valid(JSON.parse(slots3Json),3) ||
                    !ThemeSchedule.valid(JSON.parse(slots4Json),4)) return
            } catch (_) { return }
            runtimeThemeSettings.slots3Json = slots3Json
            runtimeThemeSettings.slots4Json = slots4Json
            runtimeThemeSettings.slotCount = count
            runtimeThemeSettings.automaticEnabled = enabled
            runtimeThemeSettings.sync()
        }
        onRequestWallpaperFadeChange: function(amount, unit) {
            if (!smartbarContinuousMode || !WallpaperFadeDuration.valid(amount,unit)) return
            runtimeThemeSettings.fadeAmount = amount
            runtimeThemeSettings.fadeUnit = unit
            runtimeThemeSettings.sync()
        }
        onRequestBarThemeTransitionChange: function(enabled) {
            if (!smartbarContinuousMode) return
            runtimeThemeSettings.islandFadeEnabled = enabled
            runtimeThemeSettings.sync()
        }
        onRequestThematicWallpaperVisibilityChange: function(enabled) {
            if (!smartbarContinuousMode) return
            runtimeThemeSettings.wallpaperEnabled = enabled
            runtimeThemeSettings.sync()
        }
        // Playa 24hs se habilita solo si se prepararon y validaron los
        // tres perfiles privados. No carga valores inventados ni defaults.
        runtimeThemePackJson: (function() {
            try {
                const url = Qt.resolvedUrl(
                    "package/contents/ui/assets/.smartbar-runtime-theme-pack.json")
                const req = new XMLHttpRequest()
                req.open("GET", url, false)
                req.send()
                if ((req.status !== 0 && req.status !== 200) || !req.responseText) {
                    if (smartbarContinuousMode) console.warn("SmartBar temas: pack privado ausente o ilegible")
                    return ""
                }
                const value = JSON.parse(req.responseText)
                if (!value || value.version !== 1 ||
                    (value.packId !== "playa-24hs" &&
                     !/^pack-[1-9][0-9]*$/.test(String(value.packId || ""))) ||
                    !Array.isArray(value.themesSequence) ||
                    value.themesSequence.length < 1 ||
                    value.themesSequence.length > 20 || !value.themes) {
                    if (smartbarContinuousMode) console.warn("SmartBar temas: estructura de pack no válida")
                    return ""
                }
                return String(req.responseText)
            } catch (error) {
                if (smartbarContinuousMode) console.warn("SmartBar temas: no se pudo leer o interpretar el pack privado")
                return ""
            }
        })()
        // Mantener el DragHandler ORIGINAL: ventana/escena permanecen FIJAS.
        layerShellDragCompensation: false

        onIslandOffsetChanged: {
            trayMenu.closeMenu("posicion")
            probe.refreshInputRegion()
            probe.rememberVisibleIslandOffset()
        }
        onActualIslandWidthChanged: {
            trayMenu.closeMenu("ancho")
            probe.refreshInputRegion()
        }
        onControlsReservationChanged: {
            trayMenu.closeMenu("reserva-controles")
            probe.refreshInputRegion()
        }
        onTrayExpandedChanged: {
            // La expansión horizontal no gobierna la superficie secundaria.
            console.log("SmartBar SNI: bandeja=" + bar.trayExpanded +
                        "; autocontracción=" + bar.autoCollapseTray)
            probe.refreshInputRegion()
        }
    }

    // Límite del ensayo. La aplicación termina con la última ventana.
    Timer {
        interval: 90000
        running: !smartbarContinuousMode
        repeat: false
        onTriggered: {
            console.log("SmartBar región fija: cierre automático, sin cambios")
            probe.close()
        }
    }
    Component.onCompleted: {
        // Iniciar el ciclo desde el tema visual realmente activo, no desde
        // el wallpaper: puede estar desincronizado respecto de la isla.
        if (bar.runtimeThemeSwitchAvailable) {
            try {
                const pack=JSON.parse(bar.runtimeThemePackJson)
                bar.manualPackThemeIndex=bar.runtimeCurrentThemeIndex(
                    pack,bar.runtimeThemeSequence(pack),new Date())
            } catch (error) {
                console.warn("SmartBar temas: tema activo sin identificar")
            }
        }
        bar.runtimeThemeClockReady = true
        // Sin estado KDE confirmado, iniciar en escritorio normal a derecha;
        // el primer TaskManager estable aplicará la general o específica
        // únicamente si detecta una ventana maximizada.
        bar.setIslandOffset(0)
        refreshInputRegion()
        probe.scheduleWindowRecheck("inicio")
        Qt.callLater(function() { probe.logPositionStorage("inicio del ensayo") })
        console.log(
        "SmartBar: ventana LayerShellQt FIJA, input limitado por QWindow::setMask.",
        "Arrastrar SOLO los seis puntos de la Soledad auténtica;",
        "el espacio invisible fuera de la isla debería dejar usar Brave.",
        "Sin margen fijo por controles de Brave.",
        "Clic derecho en el agarre: Recordar esta posición para [aplicación].",
        "Los perfiles se guardan solo en ESTE ensayo, sin tocar el visor Qt.",
        "Autocierre 90 s / Ctrl+C.")
    }
}
