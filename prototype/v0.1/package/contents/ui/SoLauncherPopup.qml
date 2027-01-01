// Lanzador/cajón visual SO: categorías + subpanel lateral y búsqueda de archivos.
// Archivo local se inspecciona en el equipo; no transmite rutas ni contenidos.
import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import Qt.labs.folderlistmodel
import QtCore
import QtQml.Models
import "LauncherFileSelection.js" as FileSelection
import "LauncherFileGeometry.js" as FileGeometry
import "LauncherKeyboard.js" as Keyboard

QQC2.Popup {
    id: launcher
    property bool malvinaVisible: true
    property var installedApplications: []
    property bool catalogIsReal: false
    // Solo el ensayo conjunto autorizado ejecuta aplicaciones KDE reales.
    property bool realLaunchEnabled: false
    // En sesión KDE real se aloja dentro de una superficie LayerShell.
    property bool layerSurfaceHosted: false
    // LayerShell limita el Window a la altura de la isla; en sesión conjunta
    // el lanzador usa su propia ventana Qt Popup para verse debajo.
    popupType: layerSurfaceHosted ? QQC2.Popup.Item :
        (realLaunchEnabled ? QQC2.Popup.Window : QQC2.Popup.Item)
    property string selectedCategory: ""
    property bool favoritesOpen: false
    onFavoritesOpenChanged: keyboardIndex = -1
    LauncherFavoritesStore {
        id: favoriteStore
        writable: launcher.realLaunchEnabled && launcher.catalogIsReal
        catalog: launcher.currentApplications
        onIdsChanged: if (launcher.favoritesOpen) launcher.keyboardIndex = -1
        onQuickIdsChanged: launcher.refreshQuickAccess()
    }
    property bool filesMode: false
    property int keyboardIndex: -1
    onSelectedCategoryChanged: keyboardIndex = -1
    onCurrentApplicationsChanged: {
        keyboardIndex = -1
        refreshQuickAccess()
    }
    Component.onCompleted: refreshQuickAccess()
    // The store and the catalogue are the only sources of quick-access rows.
    // Update imperatively on their change signals: a binding directly on the
    // strip's entries can reenter itself while its dependent layout reacts.
    function refreshQuickAccess() {
        if (favoriteStore && quickAccess)
            quickAccess.entries = favoriteStore.quickRows(currentApplications)
    }
    property bool browseRequested: false
    property url currentFolder: homeFolder
    readonly property bool fileResultsRequested: visible && filesMode &&
        (browseRequested || searchInput.text.trim().length > 0)
    readonly property bool imagePreviewsEnabled: localFileActions
        ? localFileActions.imagePreviewsEnabled : true
    property var localFileSearch: null
    property var localFileActions: null
    property color selectionAccent: "#35d7ff"
    property color selectionGlow: "#ffab52"
    property bool selectionGlowGradient: true
    property bool selectionMotion: true
    property real selectionStroke: 0.75
    property real selectionPulseSpeed: 0.3
    property real selectionPulseDepth: 0.7
    property real selectionGlowSpread: 5
    property real selectionGlowIntensity: 0.7
    property bool selectionExternalPulse: false
    property real selectionPhase: 0
    property var selectedFiles: []
    property var folderHistory: []
    property int folderHistoryIndex: -1
    function selectFile(url, isDir, additive) {
        folderActionError = ""
        selectedFiles = FileSelection.toggle(selectedFiles, url, isDir, additive)
    }
    function isSelected(url) {
        return selectedFiles.some(row => row.url === String(url))
    }
    function navigateFolder(url) {
        const result = FileSelection.visit(folderHistory, folderHistoryIndex, url)
        folderHistory = result.history
        folderHistoryIndex = result.index
        searchInput.text = ""
        launcher.currentFolder = url
        browseRequested = true
        folderActionError = ""
        scheduleFileSearch()
    }
    function moveHistory(delta) {
        const next = folderHistoryIndex + delta
        if (next < 0 || next >= folderHistory.length) return
        folderHistoryIndex = next
        searchInput.text = ""
        launcher.currentFolder = folderHistory[next]
        browseRequested = true
        folderActionError = ""
        scheduleFileSearch()
    }
    function openSelected() {
        folderActionError = ""
        if (selectedFiles.length === 1 && selectedFiles[0].isDir) {
            navigateFolder(selectedFiles[0].url)
            return
        }
        if (localFileActions && selectedFiles.length)
            folderActionError = localFileActions.openFiles(FileSelection.urls(selectedFiles))
    }
    function chooseApplications() {
        if (!localFileActions || !localFileActions.openWithAvailable) return
        const groups = localFileActions.applicationGroups(FileSelection.urls(selectedFiles))
        if (!groups.length) {
            folderActionError = "Seleccioná archivos compatibles para abrir con otra aplicación."
            return
        }
        openWithDialog.groups = groups
        openWithDialog.urls = FileSelection.urls(selectedFiles)
        openWithDialog.open()
    }
    QQC2.Dialog {
        id: openWithDialog
        parent: launcher.contentItem
        popupType: QQC2.Popup.Item
        modal: true
        title: "Abrir con…"
        property var groups: []
        property var urls: []
        width: Math.min(parent.width - 12, 460)
        x: (parent.width - width) / 2
        y: Math.max(0, (parent.height - height) / 2)
        standardButtons: QQC2.Dialog.Ok | QQC2.Dialog.Cancel
        onAccepted: {
            const choices = {}
            for (let i = 0; i < appChoices.count; ++i) {
                const row = appChoices.itemAt(i)
                if (row) choices[row.mime] = row.chosenId
            }
            launcher.folderActionError = launcher.localFileActions.openWith(urls, choices)
        }
        contentItem: QQC2.ScrollView {
            implicitHeight: Math.min(320, chooserColumn.implicitHeight + 10)
            ColumnLayout {
                id: chooserColumn
                width: openWithDialog.availableWidth
                Repeater {
                    id: appChoices
                    model: openWithDialog.groups
                    delegate: ColumnLayout {
                        required property var modelData
                        readonly property string mime: modelData.mime
                        readonly property string chosenId: String(appPicker.currentValue || "")
                        Layout.fillWidth: true
                        QQC2.Label {
                            text: modelData.label + " · " + modelData.count + " archivo(s)"
                            textFormat: Text.PlainText
                            Layout.fillWidth: true
                            wrapMode: Text.Wrap
                        }
                        QQC2.ComboBox {
                            id: appPicker
                            Layout.fillWidth: true
                            model: modelData.apps
                            textRole: "label"
                            valueRole: "id"
                            enabled: count > 0
                            displayText: count ? currentText : "Sin aplicaciones compatibles"
                        }
                    }
                }
            }
        }
    }
    function openSelectedLocations() {
        if (localFileActions && selectedFiles.length)
            folderActionError = localFileActions.openLocations(FileSelection.urls(selectedFiles))
    }
    readonly property bool recursiveSearch: filesMode && localFileSearch !== null &&
        searchInput.text.trim().length > 0
    ListModel { id: recursiveFiles }
    Timer {
        id: fileSearchDelay
        interval: 250
        repeat: false
        onTriggered: {
            if (launcher.visible && launcher.recursiveSearch)
                launcher.localFileSearch.search(launcher.currentFolder, searchInput.text)
        }
    }
    function scheduleFileSearch() {
        fileSearchDelay.stop()
        selectedFiles = []
        recursiveFiles.clear()
        if (localFileSearch) localFileSearch.cancel()
        if (visible && filesMode && localFileSearch && searchInput.text.trim().length)
            fileSearchDelay.restart()
    }
    onFilesModeChanged: {
        keyboardIndex = -1
        browseRequested = false
        if (filesMode) {
            favoritesOpen = false
            folderHistory = [String(homeFolder)]
            folderHistoryIndex = 0
        }
        scheduleFileSearch()
    }
    onVisibleChanged: {
        if (!visible) {
            keyboardIndex = -1
            browseRequested = false
            if (filesMode) searchInput.text = ""
            fileSettings.close()
        }
        scheduleFileSearch()
    }
    Connections {
        target: launcher.localFileSearch
        function onChanged() {
            if (!launcher.visible || !launcher.recursiveSearch) return
            const rows = launcher.localFileSearch.results
            // The backend only appends within one request; cancellation clears.
            if (rows.length < recursiveFiles.count) recursiveFiles.clear()
            for (let i = recursiveFiles.count; i < rows.length; ++i) {
                const row = rows[i]
                recursiveFiles.append({fileName: String(row.fileName),
                    fileIsDir: !!row.fileIsDir, fileUrl: String(row.fileUrl)})
            }
        }
    }
    readonly property string fileSearchStatus: !recursiveSearch ? "" :
        fileSearchDelay.running || localFileSearch.busy ? "Buscando en subcarpetas…" :
        localFileSearch.status === "limited" ? "Búsqueda limitada: afiná el nombre para ver más resultados." :
        localFileSearch.status === "partial" ? "Resultados parciales: no se pudieron recorrer todas las carpetas." :
        localFileSearch.status === "unavailable" ? "Buscador local no disponible." :
        localFileSearch.status === "invalid" ? "Carpeta o búsqueda no admitida (no se recorre la raíz del sistema)." :
        recursiveFiles.count + " resultados"
    function displayFilePath(url) {
        const value = String(url).replace(/^file:\/\//, "")
        try { return decodeURIComponent(value) }
        catch (error) { return value }
    }
    // Use the standard Applications widths; expansion stays latched during a search.
    property bool expandedCanvas: false
    property real heightOnFileSwitch: 0
    property real widthOnFileSwitch: 0
    FontMetrics { id: fileNameMetrics; font.pixelSize: 14; font.bold: true }
    FontMetrics { id: filePathMetrics; font.pixelSize: 10 }
    Timer {
        id: fileWidthMeasure
        interval: 80
        repeat: false
        onTriggered: launcher.measureFileWidth()
    }
    function measureFileWidth() {
        if (!fileResultsRequested || expandedCanvas) return
        const model = recursiveSearch ? recursiveFiles : folderModelLoader.item
        if (!model) return
        let needed = 0
        // Stop at the first result requiring the standard expanded width.
        for (let i = 0; i < Math.min(200, model.count); ++i) {
            const name = recursiveSearch ? model.get(i).fileName : model.get(i, "fileName")
            const url = recursiveSearch ? model.get(i).fileUrl : model.get(i, "fileUrl")
            needed = Math.max(needed, fileNameMetrics.advanceWidth(String(name || "")) + 112,
                Math.ceil(filePathMetrics.advanceWidth(displayFilePath(url)) / 2) + 112)
            if (needed > primaryWidth) break
        }
        expandedCanvas = FileGeometry.retainExpansion(expandedCanvas, needed, primaryWidth)
    }
    onFileResultsRequestedChanged: {
        if (!fileResultsRequested) {
            fileWidthMeasure.stop()
            if (filesMode) expandedCanvas = widthOnFileSwitch > primaryWidth
        } else fileWidthMeasure.restart()
    }
    // Iconos de tema KDE (sin modo de solo iconos: el nombre siempre visible).
    property bool iconsWithNames: true
    property bool launcherListMotion: true
    property bool launcherCarouselMotion: true
    // En la sesión real, los DOS paneles tienen siempre la MISMA anchura.
    // Se ajusta al texto más largo hasta el límite físico de pantalla.
    // El visor antiguo conserva sus medidas históricas.
    property real availableScreenWidth: 1366
    FontMetrics {
        id: installedNameMetrics
        font.pixelSize: 14
    }
    function maxInstalledTextWidth() {
        // Medir TODAS las categorías y aplicaciones, no solo la categoría
        // seleccionada: los dos paneles conservan su proporción al navegar.
        // FontMetrics mide píxeles reales, no cantidad de caracteres.
        let widest = installedNameMetrics.advanceWidth("Programas de esta categoría")
        const categories = primaryCategories.concat(moreCategories)
        for (let i = 0; i < categories.length; i++)
            widest = Math.max(widest, installedNameMetrics.advanceWidth(categories[i]))
        const apps = currentApplications
        for (let i = 0; i < apps.length; i++)
            widest = Math.max(widest, installedNameMetrics.advanceWidth(
                String(apps[i].name || "")))
        return widest
    }
    // Una sola medida compartida (1:1), con espacio para icono y márgenes.
    // No superar el ancho disponible al desplegar ambas columnas.
    readonly property int sharedColumnWidth: Math.max(150, Math.min(
        450,
        Math.ceil(maxInstalledTextWidth() + (iconsWithNames ? 58 : 30)),
        Math.floor((Math.max(320, availableScreenWidth) - 42) / 2)))
    property int primaryWidth: realLaunchEnabled ? sharedColumnWidth : 285
    property int filesWidth: realLaunchEnabled ? 645 : 500
    property int categoryWidth: realLaunchEnabled ? sharedColumnWidth : 280
    // Opción A (predeterminada): las aplicaciones aparecen a la derecha
    // y el panel principal se desplaza hacia la izquierda, como en la prueba.
    // Opción B: aplicaciones a la izquierda, panel principal fijo a la derecha.
    property int categoryLayout: 0
    property int maxVisibleSlots: 20
    // Disponible hasta la parte inferior del visor. El ScrollView toma el excedente.
    // Evitar availableHeight: es una propiedad FINAL del tipo Popup en Qt 6.
    property real popupHeightLimit: 470
    // Valores heredados de Soledad: ninguna copia de colores de Malvina.
    property color islandColor: "#010111"
    property color islandGradientEnd: "#ee9852"
    property color islandGradientThird: "#ee9852"
    property int islandGradientColorCount: 2
    property real islandOpacity: 1
    property bool islandGradientEnabled: false
    property string islandGradientDirection: "topBottom"
    property real islandBreathingFactor: 1
    property color outlineColor: "#4e8499"
    property real outlineOpacity: 1
    property real outlineWidth: 1
    property string outlineStyle: "solid"
    // El interruptor hereda Soledad por defecto; puede tener geometría/color propios.
    property string switchShape: "capsule"
    property bool switchCustomColor: false
    property color switchColor: "#010111"
    readonly property color effectiveSwitchColor: switchCustomColor ? switchColor : islandColor
    readonly property int visibleCount: filesMode ? (fileResultsRequested ? filesList.count : 0) :
        (favoritesOpen ? favoriteRows().length : (searchInput.text.trim().length ? appMatches().length :
         (showCategoryPanel ? appsForCategory().length : categoryOptions().length)))
    readonly property int rowsToShow: Math.min(maxVisibleSlots, Math.max(0, favoritesOpen ? categoryOptions().length : visibleCount))
    readonly property int rowHeight: filesMode ? 70 : 35
    readonly property int headerHeight: (filesMode ? 240 : 122) +
        Math.max(0, Math.ceil(modeSelector.implicitHeight - modeSelector.controlHeight))
    property var demoApplications: [
        {name: "Brave", category: "Internet"}, {name: "Firefox", category: "Internet"},
        {name: "Akregator", category: "Internet"}, {name: "Alligator", category: "Internet"},
        {name: "LibreOffice Writer", category: "Oficina"},
        {name: "LibreOffice Calc", category: "Oficina"},
        {name: "VLC", category: "Multimedia"}, {name: "Elisa", category: "Multimedia"},
        {name: "Configuración del sistema", category: "Sistema"},
        {name: "Konsole", category: "Sistema"},
        {name: "Dolphin", category: "Utilidades"},
        {name: "Ark", category: "Utilidades"},
        {name: "Krita", category: "Gráficos"},
        {name: "KDevelop", category: "Desarrollo"},
        {name: "GCompris", category: "Educación"},
        {name: "KPatience", category: "Juegos"}
    ]
    readonly property var primaryCategories: ["Internet", "Oficina", "Multimedia", "Sistema", "Utilidades"]
    readonly property var moreCategories: ["Educación", "Juegos", "Gráficos", "Desarrollo", "Ciencia", "Otras"]
    readonly property var currentApplications: catalogIsReal ? installedApplications : demoApplications
    readonly property bool showCategoryPanel: !filesMode && !favoritesOpen && selectedCategory.length > 0
    // La posición y el orden del subpanel son configurables (A/B).
    width: filesMode ? FileGeometry.fileWidth(primaryWidth,
        primaryWidth + categoryWidth + 1, availableScreenWidth, expandedCanvas) :
        (showCategoryPanel ? primaryWidth + categoryWidth + 1 : primaryWidth)
    height: filesMode ? FileGeometry.fileHeight(heightOnFileSwitch || (realLaunchEnabled ? 540 : 240), popupHeightLimit) :
        Math.min(Math.max(170, popupHeightLimit),
            Math.max(realLaunchEnabled ? 540 : 170, favoritesOpen ? 0 : heightOnFileSwitch,
                headerHeight + rowsToShow * rowHeight))
    padding: 9
    modal: false
    focus: true
    // Qt distingue clic dentro del launcher de clic fuera, incluso con panel lateral.
    // Si el cursor está sobre el botón que abrió el launcher, NO usar
    // autocierre por clic exterior: Qt podía cerrarlo en mouse-press
    // y el onClicked de SO lo volvía a abrir en el mismo gesto.
    // Fuera del botón se conserva clic exterior y Escape.
    property bool triggerButtonHovered: false
    // Elegir una aplicación cierra siempre este launcher; la navegación
    // en Archivos es un flujo separado y no se altera.
    property bool autoCollapseOnSelection: true
    // En el ensayo LayerShell, Popup.Item no ve clics sobre OTRAS
    // ventanas; el host LayerShellLauncherWindow gestiona el cierre al
    // perder foco. No activar aquí un CloseOnPressOutside ineficaz
    // que pueda cerrar la caja mientras se elige una aplicación.
    // Escape y selección siguen siendo independientes.
    closePolicy: layerSurfaceHosted ? QQC2.Popup.NoAutoClose :
        (QQC2.Popup.CloseOnEscape |
         (autoCollapseOnSelection && !triggerButtonHovered
             ? QQC2.Popup.CloseOnPressOutside
             : QQC2.Popup.NoAutoClose))
    signal requestDismiss()
    Shortcut {
        sequence: "Escape"
        context: Qt.WindowShortcut
        enabled: launcher.visible && launcher.layerSurfaceHosted
        onActivated: launcher.requestDismiss()
    }
    signal requestShowMalvina()
    signal appSelected(string name, bool realCatalog)
    signal launchDesktopEntry(string desktopId)
    property string lastChosenApplication: ""
    function selectApplication(entry) {
        if (!entry || typeof entry !== "object" ||
            typeof entry.name !== "string") return
        lastChosenApplication = entry.name
        if (realLaunchEnabled && catalogIsReal && entry.desktopId) {
            launchDesktopEntry(String(entry.desktopId))
            if (autoCollapseOnSelection) close()
            return
        }
        appSelected(entry.name, catalogIsReal)
        if (autoCollapseOnSelection) close()
    }
    function categoryOptions() {
        // Todas las categorías visibles en cualquier modo: sin botón "+".
        return primaryCategories.concat(moreCategories)
    }
    function appsForCategory() {
        const query = searchInput.text.toLowerCase().trim()
        return currentApplications.filter(function(app) {
            return app.category === selectedCategory &&
                (!query || app.name.toLowerCase().includes(query))
        })
    }
    function appMatches() {
        const query = searchInput.text.toLowerCase().trim()
        return currentApplications.filter(function(app) {
            return app.name.toLowerCase().includes(query)
        })
    }
    function favoriteRows() {
        const query = searchInput.text.toLowerCase().trim()
        return favoriteStore.rows(currentApplications).filter(app => !query || app.name.toLowerCase().includes(query))
    }
    function keyboardRows() {
        if (filesMode) return []
        if (favoritesOpen) return favoriteRows()
        if (searchInput.text.trim().length) return appMatches()
        return showCategoryPanel ? appsForCategory() : categoryOptions()
    }
    function moveKeyboard(delta) {
        keyboardIndex = Keyboard.move(keyboardIndex, keyboardRows().length, delta)
        revealKeyboard()
    }
    function revealKeyboard() {
        const index = keyboardIndex
        const list = showCategoryPanel ? appsList : categoryList
        Qt.callLater(function() {
            if (launcher.visible && !launcher.filesMode &&
                launcher.keyboardIndex === index && index >= 0 &&
                list === (launcher.showCategoryPanel ? appsList : categoryList) &&
                index < list.count)
                list.positionViewAtIndex(index, ListView.Contain)
        })
    }
    function chooseCategory(label) {
        selectedCategory = label
        expandedCanvas = true
        keyboardIndex = -1
        searchInput.forceActiveFocus()
    }
    function activateKeyboard() {
        const rows = keyboardRows()
        const entry = Keyboard.selected(rows, keyboardIndex)
        if (entry === null) return
        if (typeof entry === "string") {
            chooseCategory(entry)
            moveKeyboard(1)
        } else {
            selectApplication(entry)
        }
    }
    function handleSearchKey(event) {
        if (event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab) {
            event.accepted = true
            if (!event.isAutoRepeat) setLauncherFilesMode(!filesMode)
            return
        }
        if (event.modifiers !== Qt.NoModifier) return
        if (event.key === Qt.Key_F6 && quickAccess.visible && quickAccess.entries.length > 0) {
            event.accepted = true
            if (!event.isAutoRepeat) quickAccess.focusQuickAccess()
            return
        }
        if (filesMode) return
        if (event.key === Qt.Key_Down || event.key === Qt.Key_Up) {
            event.accepted = true
            moveKeyboard(event.key === Qt.Key_Down ? 1 : -1)
        } else if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
            event.accepted = true
            if (!event.isAutoRepeat) activateKeyboard()
        }
    }
    function toggleFavorites() {
        if (!favoriteStore.writable) return
        const next = !favoritesOpen
        if (filesMode) setLauncherFilesMode(false)
        selectedCategory = ""
        expandedCanvas = false
        searchInput.text = ""
        favoritesOpen = next
        keyboardIndex = -1
        categoryList.positionViewAtBeginning()
        searchInput.forceActiveFocus()
    }
    function categoryIcon(category) {
        const names = {
            "Internet": "applications-internet",
            "Oficina": "applications-office",
            "Multimedia": "applications-multimedia",
            "Sistema": "applications-system",
            "Utilidades": "applications-utilities",
            "Educación": "applications-education",
            "Juegos": "applications-games",
            "Gráficos": "applications-graphics",
            "Desarrollo": "applications-development",
            "Ciencia": "applications-science",
            "Otras": "applications-other",
            "+": "list-add"
        }
        return names[category] || "applications-other"
    }
    component LauncherActionButton: QQC2.Button {
        id: action
        implicitHeight: 34
        hoverEnabled: true
        property bool magnifyRow: false
        property bool keyboardEmphasis: false
        readonly property bool rowHover: action.hovered || rowPointer.hovered
        // Only list rows reserve scale headroom and animate the default icon+text.
        property real rowVisualScale: magnifyRow && launcher.launcherListMotion && (rowHover || keyboardEmphasis) ? 1.14 : 1
        clip: magnifyRow
        HoverHandler { id: rowPointer; enabled: action.magnifyRow; cursorShape: Qt.ArrowCursor }
        Behavior on rowVisualScale {
            enabled: action.magnifyRow && launcher.launcherListMotion
            SmoothedAnimation { duration: 450; velocity: -1; reversingMode: SmoothedAnimation.Eased }
        }
        Binding {
            target: action.contentItem
            property: "scale"
            value: action.rowVisualScale
            when: action.magnifyRow && action.contentItem !== null
        }
        // Un nombre largo jamás se pierde: tooltip completo si no cabe.
        QQC2.ToolTip.visible: rowHover && text.length > 0 && !launcher.filesMode
        QQC2.ToolTip.text: text
        background: IslandPopupSurface {
            baseColor: launcher.islandColor
            endColor: launcher.islandGradientEnd
            thirdColor: launcher.islandGradientThird
            gradientColorCount: launcher.islandGradientColorCount
            gradientEnabled: launcher.islandGradientEnabled
            gradientDirection: launcher.islandGradientDirection
            baseOpacity: Math.max(0.32, Math.min(1, launcher.islandOpacity *
                (action.down ? 1 : action.highlighted ? 0.92 : action.rowHover ? 0.85 : 0.66)))
            breathingFactor: launcher.islandBreathingFactor
            outlineColor: launcher.outlineColor
            outlineOpacity: Math.min(1, launcher.outlineOpacity *
                (action.activeFocus || action.highlighted ? 1 : 0.6))
            outlineWidth: launcher.outlineWidth
            outlineStyle: launcher.outlineStyle
            cornerRadius: launcher.switchShape === "square" ? 0 :
                launcher.switchShape === "rounded" ? 6 : 13
        }
        // El contenido predeterminado de QQC2.Button sí renderiza
        // icon.name y icon.source del tema KDE; el Text propio anterior no.
        palette.buttonText: "white"
        icon.width: 19
        icon.height: 19
    }
    // Shared mode transition for the switch and both labels.
    function setLauncherFilesMode(nextMode) {
        if (filesMode === nextMode) return
        if (nextMode) {
            expandedCanvas = showCategoryPanel
            widthOnFileSwitch = width
            heightOnFileSwitch = height
            favoritesOpen = false
        } else {
            expandedCanvas = false
        }
        searchInput.text = ""
        filesMode = nextMode
        if (nextMode) launcher.currentFolder = homeFolder
        searchInput.forceActiveFocus()
    }
    function resetAndFocus() {
        favoritesOpen = false
        keyboardIndex = -1
        browseRequested = false
        filesMode = false
        selectedCategory = ""
        expandedCanvas = false
        heightOnFileSwitch = 0
        widthOnFileSwitch = 0
        searchInput.text = ""
        lastChosenApplication = ""
        folderActionError = ""
        launcher.currentFolder = homeFolder
        searchInput.forceActiveFocus()
    }
    readonly property bool searchHasActiveFocus: searchInput.activeFocus
    function focusInput() { searchInput.forceActiveFocus() }
    // Abrir únicamente una carpeta local mediante la asociación XDG/KDE.
    // No ejecuta archivos de la lista ni construye comandos de shell.
    property string folderActionError: ""
    function openCurrentFolderInManager() {
        folderActionError = ""
        if (!filesMode) return
        const folderUrl = String(launcher.currentFolder)
        if (!folderUrl.startsWith("file:///")) {
            folderActionError = "No se puede abrir: carpeta local inválida."
            console.warn("SmartBar: carpeta local inválida para abrir")
            return
        }
        if (!(localFileActions ? localFileActions.openFolder(launcher.currentFolder) : Qt.openUrlExternally(launcher.currentFolder)))
            folderActionError = "No se pudo solicitar la apertura al gestor de archivos."
    }
    readonly property url homeFolder: StandardPaths.writableLocation(StandardPaths.HomeLocation)
    background: IslandPopupSurface {
        baseColor: launcher.islandColor
        endColor: launcher.islandGradientEnd
            thirdColor: launcher.islandGradientThird
            gradientColorCount: launcher.islandGradientColorCount
        gradientEnabled: launcher.islandGradientEnabled
        gradientDirection: launcher.islandGradientDirection
        baseOpacity: launcher.islandOpacity
        breathingFactor: launcher.islandBreathingFactor
        opaqueAtMaximum: true
        outlineColor: launcher.outlineColor
        outlineOpacity: launcher.outlineOpacity
        outlineWidth: launcher.outlineWidth
        outlineStyle: launcher.outlineStyle
        cornerRadius: 12
    }
    contentItem: LauncherColumns {
        expanded: launcher.showCategoryPanel
        categoryOnRight: launcher.categoryLayout === 0
        categoryContent: [
            ColumnLayout {
                anchors.fill: parent
                anchors.margins: 0
                QQC2.Label {
                    text: launcher.selectedCategory
                    color: "white"
                    font.bold: true
                }
                QQC2.Label {
                    text: launcher.catalogIsReal ? "Programas de esta categoría" : "Aplicaciones de muestra"
                    color: "#acc7db"
                    font.pixelSize: 11
                }
                QQC2.ScrollView {
                    Layout.fillHeight: true
                    Layout.fillWidth: true
                    Layout.minimumWidth: 0
                    Layout.maximumWidth: parent.width
                    clip: true
                    QQC2.ScrollBar.horizontal.policy: QQC2.ScrollBar.AlwaysOff
                    ListView {
                        id: appsList
                         objectName: "launcherAppsList"
                        clip: true
                        spacing: launcher.realLaunchEnabled ? 2 : 5
                        model: launcher.appsForCategory()
                        delegate: LauncherActionButton {
                            id: categoryAppRow
                            magnifyRow: true
                            keyboardEmphasis: launcher.keyboardIndex === index && launcher.showCategoryPanel
                            leftPadding: Math.max(6, width * 0.065)
                            rightPadding: leftPadding
                            required property var modelData
                            required property int index
                            highlighted: launcher.keyboardIndex === index && launcher.showCategoryPanel
                            width: appsList.width - 5
                            height: launcher.realLaunchEnabled ? 30 : 32
                            text: modelData.name
                            icon.name: modelData.icon || launcher.categoryIcon(launcher.selectedCategory)
                            icon.source: modelData.iconSource || ""
                            display: launcher.iconsWithNames
                                ? QQC2.AbstractButton.TextBesideIcon
                                : QQC2.AbstractButton.TextOnly
                            onClicked: launcher.selectApplication(modelData)
                            LauncherFavoriteActions {
                                anchors.fill: parent
                                entry: modelData
                                store: favoriteStore
                                surfaceColor: launcher.islandColor
                            }
                            LauncherFavoriteDrag {
                                anchors.fill: parent
                                enabled: favoriteStore.canPin(desktopId)
                                desktopId: categoryAppRow.modelData.desktopId || ""
                                dropTarget: quickAccess
                                onActivate: launcher.selectApplication(categoryAppRow.modelData)
                            }
                        }
                    }
                }
            }
        ]
        primaryContent: [
        ColumnLayout {
            id: mainColumn
            objectName: "launcherPrimaryColumn"
            anchors.fill: parent
            spacing: 7
            QQC2.Label {
                id: launcherTitle
                Layout.fillWidth: true
                Layout.minimumWidth: 0
                elide: Text.ElideRight
                text: launcher.favoritesOpen ? "Favoritos" : "Launcher de aplicaciones"
                font.bold: true
                color: "#eaf7ff"
            }
            Flow {
                id: modeSelector
                Layout.fillWidth: true
                objectName: "launcherModeRow"
                Layout.minimumWidth: 0
                Layout.maximumWidth: mainColumn.width
                Layout.preferredWidth: mainColumn.width
                Layout.minimumHeight: implicitHeight
                Layout.maximumHeight: implicitHeight
                Layout.preferredHeight: implicitHeight
                spacing: 5
                // Never trade label legibility or icon size for more visible slots.
                // Flow wraps the carousel onto the next line only when necessary.
                readonly property real controlHeight: Math.max(34, appFileSwitch.implicitHeight,
                    appsModeLabel.implicitHeight, filesModeLabel.implicitHeight)
                readonly property real controlsWidth: appsModeLabel.implicitWidth +
                    filesModeLabel.implicitWidth + appFileSwitch.implicitWidth +
                    favoritesButton.width + 3 * spacing
                readonly property real inlineBudget: Math.max(0, mainColumn.width - controlsWidth - spacing)
                readonly property real minimumCarouselWidth: Math.min(quickAccess.naturalWidth, 94)
                // In the expanded Files view favor more visible shortcuts over
                // squeezing them into a partially occupied header row.
                readonly property bool useWideFilesCarousel: launcher.filesMode && launcher.expandedCanvas &&
                    Math.min(quickAccess.naturalWidth, mainColumn.width) > inlineBudget
                readonly property real carouselBudget: inlineBudget >= minimumCarouselWidth && !useWideFilesCarousel ?
                    inlineBudget : mainColumn.width
                // Reserve the enlarged labels so the switch and star do not move.
                LauncherModeLabel {
                    id: appsModeLabel
                    objectName: "launcherAppsModeLabel"
                    text: "Aplicaciones"
                    width: implicitWidth
                    height: modeSelector.controlHeight
                    alignLeft: false
                    magnificationEnabled: launcher.launcherListMotion
                    selected: !launcher.filesMode
                    onActivated: launcher.setLauncherFilesMode(false)
                }
                QQC2.Switch {
                    id: appFileSwitch
                    width: implicitWidth
                    height: modeSelector.controlHeight
                    checked: launcher.filesMode
                    implicitWidth: 58
                    implicitHeight: 30
                    indicator: Item {
                        implicitWidth: 58
                        implicitHeight: 28
                        x: appFileSwitch.leftPadding
                        y: (appFileSwitch.height - height) / 2
                        IslandPopupSurface {
                            anchors.fill: parent
                            baseColor: launcher.effectiveSwitchColor
                            endColor: launcher.switchCustomColor ? launcher.switchColor : launcher.islandGradientEnd
                             thirdColor: launcher.islandGradientThird
                             gradientColorCount: launcher.islandGradientColorCount
                            gradientEnabled: launcher.islandGradientEnabled && !launcher.switchCustomColor
                            gradientDirection: launcher.islandGradientDirection
                            baseOpacity: Math.max(0.35, launcher.islandOpacity)
                            breathingFactor: launcher.islandBreathingFactor
                            outlineColor: launcher.outlineColor
                            outlineOpacity: launcher.outlineOpacity
                            outlineWidth: launcher.outlineWidth
                            outlineStyle: launcher.outlineStyle
                            cornerRadius: launcher.switchShape === "square" ? 0 :
                                launcher.switchShape === "rounded" ? 6 : 14
                        }
                        Rectangle {
                            width: 23
                            height: 23
                            x: appFileSwitch.checked ? parent.width - width - 3 : 3
                            y: 2.5
                            radius: launcher.switchShape === "square" ? 0 :
                                launcher.switchShape === "rounded" ? 5 : width / 2
                            color: launcher.outlineColor
                            border.color: launcher.islandColor
                            border.width: Math.max(1, launcher.outlineWidth)
                        }
                    }
                    onToggled: launcher.setLauncherFilesMode(checked)
                    Accessible.name: "Elegir búsqueda entre aplicaciones y archivos"
                }
                LauncherModeLabel {
                    id: filesModeLabel
                    objectName: "launcherFilesModeLabel"
                    text: "Archivos"
                    width: implicitWidth
                    height: modeSelector.controlHeight
                    magnificationEnabled: launcher.launcherListMotion
                    selected: launcher.filesMode
                    onActivated: launcher.setLauncherFilesMode(true)
                }
                LauncherActionButton {
                    id: favoritesButton
                    objectName: "launcherFavoritesButton"
                    width: appFileSwitch.implicitHeight
                    height: modeSelector.controlHeight
                    padding: 0
                    text: "Favoritos"
                    highlighted: launcher.favoritesOpen
                    enabled: favoriteStore.writable
                    Accessible.name: "Favoritos"
                    // A solid, outlined glyph stays legible on light and dark themes.
                    // Use the existing mode row height without growing the popup.
                    contentItem: Text {
                        text: "★"
                        font.bold: true
                        font.pixelSize: Math.min(23, appFileSwitch.implicitHeight - 6)
                        scale: launcher.launcherCarouselMotion && (favoritesButton.hovered || favoritesButton.visualFocus) ? 1.6 : 1
                        color: launcher.favoritesOpen || favoritesButton.hovered || favoritesButton.visualFocus ?
                            "#ffcf66" : "#ffffff"
                        Behavior on scale {
                            enabled: launcher.launcherCarouselMotion
                            SmoothedAnimation {
                                duration: 450
                                velocity: -1
                                reversingMode: SmoothedAnimation.Eased
                            }
                        }
                        style: Text.Outline
                        styleColor: "#14181c"
                        horizontalAlignment: Text.AlignHCenter
                        verticalAlignment: Text.AlignVCenter
                    }
                    HoverHandler { cursorShape: Qt.ArrowCursor }
                    onClicked: launcher.toggleFavorites()
                }
                LauncherQuickAccess {
                    id: quickAccess
                    objectName: "launcherQuickAccess"
                    magnificationEnabled: launcher.launcherCarouselMotion
                    visible: entries.length > 0 || (!launcher.filesMode && favoriteStore.writable)
                    accepting: !launcher.filesMode && favoriteStore.writable
                    // Keep the same object and order across mode changes.
                    width: Math.min(naturalWidth, modeSelector.carouselBudget)
                    height: modeSelector.controlHeight
                    surfaceColor: launcher.islandColor
                    surfaceEndColor: launcher.islandGradientEnd
                    surfaceThirdColor: launcher.islandGradientThird
                    surfaceGradientEnabled: launcher.islandGradientEnabled
                    surfaceGradientCount: launcher.islandGradientColorCount
                    surfaceGradientDirection: launcher.islandGradientDirection
                    surfaceOpacity: launcher.islandOpacity
                    borderColor: launcher.outlineColor
                    reorderEnabled: favoriteStore.writable
                    onMoveRequested: function(desktopId, targetId, before) {
                        favoriteStore.moveQuick(desktopId, targetId, before)
                    }
                    onPinRequested: function(desktopId) { favoriteStore.updateQuick(desktopId, true) }
                    onRemoveRequested: function(desktopId) { favoriteStore.updateQuick(desktopId, false) }
                    onLaunchRequested: function(entry) { launcher.selectApplication(entry) }
                    onReturnFocusRequested: searchInput.forceActiveFocus()
                    onModeToggleRequested: launcher.setLauncherFilesMode(!launcher.filesMode)
                }
            }
            QQC2.TextField {
                id: searchInput
                objectName: "launcherSearchInput"
                Layout.fillWidth: true
                Layout.minimumWidth: 0
                color: "white"
                background: IslandPopupSurface {
                    cornerRadius: 8
                    baseColor: launcher.islandColor
                    endColor: launcher.islandGradientEnd
            thirdColor: launcher.islandGradientThird
            gradientColorCount: launcher.islandGradientColorCount
                    gradientEnabled: launcher.islandGradientEnabled
                    gradientDirection: launcher.islandGradientDirection
                    baseOpacity: Math.max(0.45, launcher.islandOpacity)
                    breathingFactor: launcher.islandBreathingFactor
                    outlineColor: launcher.outlineColor
                    outlineOpacity: launcher.outlineOpacity
                    outlineWidth: launcher.outlineWidth
                    outlineStyle: launcher.outlineStyle
                }
                placeholderText: launcher.filesMode ? (launcher.localFileSearch ? "Buscar archivo o carpeta (incluye subcarpetas)…" : "Buscar archivo en esta carpeta…") : "Buscar aplicación…"
                // Enter en modo Archivos abre la carpeta mostrada con el
                // administrador predeterminado del sistema (Dolphin en KDE
                // si está configurado como predeterminado).
                Keys.priority: Keys.BeforeItem
                Keys.onPressed: function(event) { launcher.handleSearchKey(event) }
                onAccepted: {
                    if (launcher.filesMode) {
                        if (launcher.selectedFiles.length) launcher.openSelected()
                        else if (launcher.fileResultsRequested) launcher.openCurrentFolderInManager()
                    }
                    else launcher.activateKeyboard()
                }
                onTextChanged: {
                    launcher.keyboardIndex = -1
                    if (launcher.filesMode) {
                        launcher.browseRequested = false
                        launcher.folderActionError = ""
                        launcher.scheduleFileSearch()
                    }
                    else if (text.length > 0) launcher.selectedCategory = ""
                }
            }
            QQC2.Label {
                visible: launcher.filesMode
                Layout.fillWidth: true
                text: "Carpeta: " + launcher.displayFilePath(launcher.currentFolder)
                textFormat: Text.PlainText
                color: "#ffffff"
                font.pixelSize: 11
                wrapMode: Text.WrapAnywhere
                maximumLineCount: 3
                elide: Text.ElideRight
                QQC2.ToolTip.visible: folderPathHover.hovered
                QQC2.ToolTip.text: text
                // El texto completo puede consultarse sin barra horizontal.
                HoverHandler { id: folderPathHover }
            }
            RowLayout {
                id: fileToolbar
                visible: launcher.filesMode
                Layout.fillWidth: true
                Layout.minimumWidth: 0
                readonly property bool compact: launcher.width < 435
                readonly property bool veryCompact: launcher.width < 245
                spacing: compact ? 2 : 4
                // Uniform height, icon size and padding; fixed label widths avoid jumps.
                component FileToolButton: LauncherActionButton {
                    Layout.preferredHeight: 34
                    Layout.minimumHeight: 34
                    Layout.maximumHeight: 34
                    Layout.minimumWidth: 0
                    font.pixelSize: 12
                    leftPadding: fileToolbar.compact ? 3 : 6
                    rightPadding: fileToolbar.compact ? 3 : 6
                    icon.width: 16
                    icon.height: 16
                }
                FileToolButton {
                    Layout.preferredWidth: fileToolbar.compact ? 28 : 34
                    icon.name: "go-previous"
                    Accessible.name: "Atrás"
                    enabled: launcher.folderHistoryIndex > 0
                    onClicked: launcher.moveHistory(-1)
                }
                FileToolButton {
                    Layout.preferredWidth: fileToolbar.compact ? 28 : 34
                    icon.name: "go-next"
                    Accessible.name: "Adelante"
                    enabled: launcher.folderHistoryIndex + 1 < launcher.folderHistory.length
                    onClicked: launcher.moveHistory(1)
                }
                FileToolButton {
                    Layout.preferredWidth: fileToolbar.veryCompact ? 28 : fileToolbar.compact ? 64 : 76
                    text: "Inicio"
                    icon.name: "go-home"
                    display: fileToolbar.veryCompact ? QQC2.AbstractButton.IconOnly : QQC2.AbstractButton.TextBesideIcon
                    Accessible.name: text
                    QQC2.ToolTip.visible: hovered && fileToolbar.veryCompact
                    QQC2.ToolTip.text: text
                    onClicked: launcher.navigateFolder(launcher.homeFolder)
                }
                FileToolButton {
                    Layout.preferredWidth: fileToolbar.compact ? 28 : 126
                    text: "Abrir ubicación"
                    icon.name: "folder-open"
                    display: fileToolbar.compact ? QQC2.AbstractButton.IconOnly : QQC2.AbstractButton.TextOnly
                    Accessible.name: text
                    QQC2.ToolTip.visible: hovered && fileToolbar.compact
                    QQC2.ToolTip.text: text
                    enabled: launcher.localFileActions !== null && launcher.selectedFiles.length > 0
                    onClicked: launcher.openSelectedLocations()
                }
                FileToolButton {
                    Layout.preferredWidth: fileToolbar.compact ? 28 : 88
                    text: launcher.selectedFiles.length > 1 ? "Abrir todos" : "Abrir"
                    icon.name: launcher.selectedFiles.length > 1 ? "document-open-recent" : "document-open"
                    display: fileToolbar.compact ? QQC2.AbstractButton.IconOnly : QQC2.AbstractButton.TextOnly
                    Accessible.name: text
                    QQC2.ToolTip.visible: hovered && fileToolbar.compact
                    QQC2.ToolTip.text: text
                    enabled: launcher.selectedFiles.length > 0 && (launcher.localFileActions !== null ||
                        (launcher.selectedFiles.length === 1 && launcher.selectedFiles[0].isDir))
                    onClicked: launcher.openSelected()
                }
                Item { Layout.fillWidth: true }
                FileToolButton {
                    id: managerButton
                    Layout.preferredWidth: fileToolbar.compact ? 28 : 34
                    icon.name: "configure"
                    Accessible.name: "Configuración de archivos"
                    enabled: launcher.localFileActions !== null
                    onClicked: fileSettings.open()

                }
            }
            QQC2.Label {
                Layout.fillWidth: true
                text: launcher.filesMode ? (launcher.folderActionError.length ? launcher.folderActionError : ((launcher.recursiveSearch ? launcher.fileSearchStatus : (launcher.fileResultsRequested ? "Archivos de esta carpeta" : "")) + (launcher.selectedFiles.length ? " · " + launcher.selectedFiles.length + " seleccionados" : "")))
                    : (launcher.lastChosenApplication.length > 0
                       ? (launcher.realLaunchEnabled && launcher.catalogIsReal
                          ? "Inicio solicitado: " : "Seleccionada (simulación): ") +
                         launcher.lastChosenApplication
                       : (launcher.favoritesOpen ? "Aplicaciones favoritas" : (launcher.catalogIsReal ? "Aplicaciones instaladas" : "Categorías de muestra · sin ejecutar")))
                color: "#a8c3d1"
                font.pixelSize: 11
            }
            StackLayout {
                Layout.fillWidth: true
                Layout.minimumWidth: 0
                Layout.maximumWidth: mainColumn.width
                Layout.fillHeight: true
                currentIndex: launcher.filesMode ? 1 : 0
                ListView {
                    id: categoryList
                    objectName: "launcherCategoryList"
                    clip: true
                    spacing: launcher.realLaunchEnabled ? 2 : 4
                    QQC2.ScrollBar.vertical: QQC2.ScrollBar { policy: QQC2.ScrollBar.AsNeeded }
                    model: launcher.favoritesOpen ? launcher.favoriteRows() : (searchInput.text.trim().length
                        ? launcher.appMatches() : launcher.categoryOptions())
                    Text {
                        anchors.centerIn: parent
                        visible: launcher.favoritesOpen && categoryList.count === 0
                        text: searchInput.text.trim().length ? "Sin coincidencias" : "Sin favoritos"
                        color: "#ffffff"
                    }
                    delegate: LauncherActionButton {
                        id: mainAppRow
                        magnifyRow: true
                        keyboardEmphasis: !launcher.showCategoryPanel && launcher.keyboardIndex === index
                        leftPadding: Math.max(6, width * 0.065)
                        rightPadding: leftPadding
                        required property var modelData
                        required property int index
                        width: categoryList.width - 5
                        height: launcher.realLaunchEnabled ? 30 : 31
                        readonly property string label: typeof modelData === "string"
                            ? modelData : modelData.name
                        text: label + (!launcher.favoritesOpen && searchInput.text.trim() ? " · aplicación" : "")
                        icon.name: typeof modelData === "string"
                            ? launcher.categoryIcon(label)
                            : (modelData.icon || launcher.categoryIcon(modelData.category))
                        icon.source: typeof modelData === "string" ? "" : (modelData.iconSource || "")
                        display: launcher.iconsWithNames
                            ? QQC2.AbstractButton.TextBesideIcon
                            : QQC2.AbstractButton.TextOnly
                        highlighted: label === launcher.selectedCategory ||
                            (!launcher.showCategoryPanel && launcher.keyboardIndex === index)
                        onClicked: {
                            if (launcher.favoritesOpen || searchInput.text.trim())
                                launcher.selectApplication(modelData)
                            else launcher.chooseCategory(label)
                        }
                        LauncherFavoriteActions {
                            anchors.fill: parent
                            entry: modelData
                            store: favoriteStore
                            surfaceColor: launcher.islandColor
                        }
                        LauncherFavoriteDrag {
                            anchors.fill: parent
                            enabled: favoriteStore.canPin(desktopId)
                            desktopId: typeof mainAppRow.modelData === "object" && mainAppRow.modelData ?
                                mainAppRow.modelData.desktopId || "" : ""
                            dropTarget: quickAccess
                            onActivate: launcher.selectApplication(mainAppRow.modelData)
                        }
                    }
                }
                ListView {
                    id: filesList
                    onCountChanged: if (launcher.fileResultsRequested) fileWidthMeasure.restart()
                    clip: true
                    spacing: 4
                    QQC2.ScrollBar.vertical: QQC2.ScrollBar { policy: QQC2.ScrollBar.AsNeeded }
                    model: !launcher.fileResultsRequested ? null :
                        (launcher.recursiveSearch ? recursiveFiles : folderModelLoader.item)
                    currentIndex: -1
                    Text {
                        anchors.centerIn: parent
                        visible: launcher.fileResultsRequested && filesList.count === 0 && (!launcher.recursiveSearch ||
                            (!fileSearchDelay.running && !launcher.localFileSearch.busy && launcher.localFileSearch.status === "complete"))
                        text: launcher.recursiveSearch ? "Sin coincidencias" : "Sin archivos coincidentes en esta carpeta"
                        color: "#ffffff"
                    }
                    delegate: LauncherActionButton {
                        id: fileRow
                        required property int index
                        required property string fileName
                        required property bool fileIsDir
                        required property var fileUrl
                        width: filesList.width - 5
                        height: 66
                        readonly property string fileLabel: fileName
                        readonly property string fullPath: launcher.displayFilePath(fileUrl)
                        highlighted: launcher.isSelected(fileUrl)
                        text: fileLabel + (fileIsDir ? "  📁" : "")
                        contentItem: RowLayout {
                            spacing: 6
                            Column {
                                Layout.fillWidth: true
                                Layout.minimumWidth: 0
                                spacing: 3
                                Text {
                                    width: parent.width
                                    textFormat: Text.PlainText
                                    text: fileLabel + (fileIsDir ? "  📁" : "")
                                    color: "white"
                                    font.bold: true
                                    elide: Text.ElideRight
                                }
                                Text {
                                    width: parent.width
                                    textFormat: Text.PlainText
                                    text: fullPath
                                    font.pixelSize: 10
                                    color: "#ececec"
                                    wrapMode: Text.WrapAnywhere
                                    maximumLineCount: 2
                                    elide: Text.ElideRight
                                }
                            }
                            LauncherFileThumbnail {
                                Layout.preferredWidth: 64
                                Layout.preferredHeight: 48
                                fileName: fileRow.fileLabel
                                fileUrl: fileRow.fileUrl
                                directory: fileRow.fileIsDir
                                previewParent: launcher.contentItem
                                scrollOffset: filesList.contentY
                                rowOffset: fileRow.y
                                enabledPreview: launcher.fileResultsRequested && launcher.imagePreviewsEnabled
                            }
                        }
                        Loader {
                            anchors.fill: parent
                            active: launcher.isSelected(fileUrl)
                            sourceComponent: SoActivityOutline {
                                shape: "taskRounded"
                                borderMarginX: 5
                                borderMarginY: 5
                                activeForState: true
                                effectStyle: "breathe"
                                accentColor: launcher.selectionAccent
                                glowColor: launcher.selectionGlow
                                glowGradient: launcher.selectionGlowGradient
                                allowMotion: launcher.selectionMotion
                                strokeSize: Math.max(1, launcher.selectionStroke)
                                glowIntensity: Math.max(0.35, launcher.selectionGlowIntensity)
                                glowSpread: launcher.selectionGlowSpread
                                pulseDepth: Math.min(0.75, launcher.selectionPulseDepth)
                                pulseSpeed: launcher.selectionPulseSpeed
                                useExternalPulse: launcher.selectionExternalPulse
                                externalPulsePhase: launcher.selectionPhase
                            }
                        }
                        QQC2.Menu {
                            id: openWithMenu
                            popupType: QQC2.Popup.Item
                            QQC2.MenuItem {
                                text: "Abrir con…"
                                enabled: launcher.localFileActions !== null && launcher.localFileActions.openWithAvailable &&
                                    launcher.selectedFiles.length > 0 && launcher.selectedFiles.every(row => !row.isDir)
                                onTriggered: launcher.chooseApplications()
                            }
                        }
                        MouseArea {
                            anchors.fill: parent
                            acceptedButtons: Qt.LeftButton | Qt.RightButton
                            onDoubleClicked: function(mouse) {
                                if (mouse.button !== Qt.LeftButton || (mouse.modifiers & Qt.ControlModifier)) return
                                // The clicked row, not the previous multi-selection, is the target.
                                launcher.selectFile(fileUrl, fileIsDir, false)
                                launcher.openSelected()
                            }
                            onClicked: function(mouse) {
                                if (mouse.button === Qt.RightButton) {
                                    if (!launcher.isSelected(fileUrl)) launcher.selectFile(fileUrl, fileIsDir, false)
                                    openWithMenu.popup()
                                } else {
                                    launcher.selectFile(fileUrl, fileIsDir, !!(mouse.modifiers & Qt.ControlModifier))
                                }
                            }
                        }
                        onClicked: launcher.selectFile(fileUrl, fileIsDir, false)
                    }
                }
            }
        }
        ]
    }
    // Do not instantiate the directory enumerator until explicitly requested.
    Loader {
        id: folderModelLoader
        active: launcher.fileResultsRequested && !launcher.recursiveSearch
        onLoaded: fileWidthMeasure.restart()
        sourceComponent: Component {
            FolderListModel {
                folder: launcher.currentFolder
                nameFilters: searchInput.text.trim().length
                    ? ["*" + searchInput.text.trim() + "*"] : ["*"]
                caseSensitive: false
                showDirs: searchInput.text.trim().length === 0
                showFiles: true
                showDotAndDotDot: false
                sortField: FolderListModel.Name
            }
        }
    }
    LauncherFileSettingsDialog {
        id: fileSettings
        parent: launcher.contentItem
        actions: launcher.localFileActions
        surfaceColor: launcher.islandColor
        surfaceEndColor: launcher.islandGradientEnd
        surfaceThirdColor: launcher.islandGradientThird
        surfaceGradientCount: launcher.islandGradientColorCount
        surfaceGradientEnabled: launcher.islandGradientEnabled
        surfaceGradientDirection: launcher.islandGradientDirection
        surfaceOpacity: launcher.islandOpacity
        surfaceBreathingFactor: launcher.islandBreathingFactor
        borderColor: launcher.outlineColor
        borderOpacity: launcher.outlineOpacity
        borderWidth: launcher.outlineWidth
        borderStyle: launcher.outlineStyle
    }
}
