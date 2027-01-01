// Buscador experimental Malvina: controles en una sola fila y
// proveedores en panel flotante debajo, sin modificar grosor de isla.
import QtQuick
import QtQuick.Layouts
import QtQuick.Window
import QtQuick.Controls as QQC2
import "MalvinaUrlPolicy.js" as UrlPolicy
import "MalvinaSlots.js" as Slots
import "MalvinaKeyboard.js" as Keyboard
import "MalvinaWheel.js" as Wheel
import "MalvinaPresentation.js" as Presentation

Item {
    id: search
    property bool expanded: false
    // Los controles heredan el relleno de la isla; solo cambia la silueta.
    property string gearButtonShape: "square"
    property string searchButtonShape: "square"
    // El editor comparte la silueta elegida para la isla Malvina.
    property string islandShape: "rounded"
    property real islandRadius: 18
    // Apariencia compartida con la superficie de la isla Malvina.
    property color islandColor: "#101e31"
    property real islandOpacity: 1
    // Solo el panel de opciones Web/IA: sigue a la isla salvo anulación.
    property real optionsPanelOpacity: islandOpacity
    property real optionsPanelBreathingFactor: 1
    property bool islandGradientEnabled: false
    property color islandGradientEnd: "#445577"
    property color islandGradientThird: "#445577"
    property int islandGradientColorCount: 2
    property string islandGradientDirection: "topBottom"
    // Los paneles flotantes heredan los contornos de la isla 2.
    property color islandOutlineColor: "#4e8499"
    property real islandOutlineOpacity: 1
    property real islandOutlineWidth: 1
    property string islandOutlineStyle: "solid"
    property string googleTemplate: "https://www.google.com/search?q={query}"
    property string duckTemplate: "https://duckduckgo.com/?q={query}"
    property string yahooTemplate: "https://search.yahoo.com/search?p={query}"
    // Precarga experimental q= solo con permiso para cada proveedor.
    // La página podría enviar el texto al cargar; nunca garantizar solo prellenado.
    property string chatGptUrl: "https://chatgpt.com/"
    property string geminiUrl: "https://gemini.google.com/app"
    property string claudeUrl: "https://claude.ai/new"
    property string googleName: "Google"
    property string duckName: "DuckDuckGo"
    property string yahooName: "Yahoo"
    property string chatGptName: "ChatGPT"
    property string geminiName: "Gemini"
    property string claudeName: "Claude"
    property bool allowChatGptPrefill: false
    property bool allowGeminiPrefill: false
    property bool allowClaudePrefill: false
    // Un único navegador para búsquedas Web y accesos a IA.
    // El componente compartido delega la apertura en su anfitrión.
    signal requestOpenUrl(string url)
    readonly property var aiPrefillAllowed: [allowChatGptPrefill, allowGeminiPrefill, allowClaudePrefill]
    // Sólo memoria de esta apertura: el segundo clic debe corresponder al
    // mismo proveedor habilitado. No se persiste ni transmite al confirmar.
    property string middleConfirmedKey: ""
    readonly property string middleSelectedKey: {
        const ids = currentSection === 1 ? orderedWebIds :
                    currentSection === 2 ? orderedAiIds :
                    currentSection === 3 ? orderedMailIds : []
        const index = currentSection === 1 ? webIndex :
                      currentSection === 2 ? aiIndex : mailIndex
        const id = ids[index]
        return id && enabledFor(id) ? currentSection + ":" + id : ""
    }
    onMiddleSelectedKeyChanged: middleConfirmedKey = ""
    onNavigationSectionChanged: middleConfirmedKey = ""
    onRequestOpenUrl: middleConfirmedKey = ""
    property int currentSection: 1 // 1: Web, 2: IA; se reinicia a fila superior al abrir
    property int webIndex: 0
    property int aiIndex: 0
    property bool webGoogleEnabled: true
    property bool webDuckEnabled: true
    property bool webYahooEnabled: true
    readonly property var webEnabled: [webGoogleEnabled, webDuckEnabled, webYahooEnabled]
    property bool webFirst: true
    property string webOrder: "duck,yahoo,google"
    property string aiOrder: "chatgpt,claude,gemini"
    // Formato de fichas compartido con la isla de Soledad.
    property string extraWeb: "[]"
    property string extraAi: "[]"
    property string hiddenWeb: ""
    property string hiddenAi: ""
    property bool compactAi: false
    // Estado de presentación independiente de temas y permisos. La integración
    // de almacenamiento y editor se realiza en el anfitrión.
    property string providerPresentation: ""
    property var iconBackend: null
    property string extraMail: "[]"
    property int mailIndex: -1
    readonly property var mailExtras: Slots.extras("mail",extraMail)
    readonly property var orderedMailIds: mailExtras.map(item => item.id)
    signal requestMailListChange(string mailJson)
    readonly property var categoryOrder: webFirst ? [1,2,3] : [2,1,3]
    // Heredar el color exterior luminoso de SO en selección; conservar el
    // contorno propio de Malvina durante la edición. Sin color fijo ni temporizador nuevo.
    property color providerFocusColor: islandOutlineColor
    readonly property color providerSelectionColor: navigationSection !== 0 ? providerFocusColor : Qt.lighter(islandOutlineColor, 1.7)
    // Reutilizar exclusivamente la respiración ya activa de Malvina.
    // Mantener un piso de legibilidad y ningún pulso fuera de selección.
    readonly property real providerFocusOpacity: navigationSection !== 0 && options.visible
        ? 0.75 + 0.25 * Math.max(0, Math.min(1, optionsPanelBreathingFactor)) : 1
    readonly property int visibleSection: navigationSection !== 0 ? navigationSection : (currentSection || categoryOrder[0])
    readonly property var visibleProviderIds: visibleSection === 1 ? orderedWebIds : visibleSection === 2 ? orderedAiIds : orderedMailIds
    // En una capa LayerShell de tamaño ajustado al Popup, calcular
    // optionsWidth desde Window.width formaría una dependencia circular.
    // El ensayo provee el ancho disponible de pantalla por separado.
    // Valor 0 mantiene INTACTO el cálculo tradicional del visor/panel.
    property real optionsViewportWidthOverride: 0
    // Tres columnas compartidas con la pista superior. El panel crece
    // hacia abajo, nunca cambia el grosor de la isla ni necesita scroll.
    property real optionsLeftOffset: 0
    readonly property real optionsAvailableWidth: optionsViewportWidthOverride > 0
        ? Math.max(1, optionsViewportWidthOverride - 26)
        : (search.Window.window ? Math.max(1, search.Window.window.width - 26) : 970)
    readonly property real optionsBaseWidth: implicitWidth + Math.abs(optionsLeftOffset)
    readonly property real optionsWidth: Math.min(optionsAvailableWidth, optionsBaseWidth)
    readonly property int providerColumns: 3
    readonly property int providerRows: Math.ceil(visibleProviderIds.length / providerColumns)
    readonly property int providerCellHeight: 30
    readonly property int providerGap: 4
    readonly property real providerGridHeight: providerRows > 0
        ? providerRows * providerCellHeight + (providerRows - 1) * providerGap : 0
    property string taskFrameShape: "rounded"
    property color taskFrameColor: "#ffffff"
    property real taskFrameOpacity: 0.12
    property real taskFrameWidth: 1

    readonly property var webExtras: Slots.extras("web",extraWeb)
    readonly property var aiExtras: Slots.extras("ai",extraAi)
    readonly property var orderedWebIds: Slots.order("web",extraWeb,webOrder,hiddenWeb)
    readonly property var orderedAiIds: Slots.order("ai",extraAi,aiOrder,hiddenAi)
    signal requestOrderChange(bool webFirst, string webOrder, string aiOrder)
    function nameFor(id) {
        const names = {
            google: googleName, duck: duckName, yahoo: yahooName,
            chatgpt: chatGptName, gemini: geminiName, claude: claudeName
        }
        const extra=webExtras.concat(aiExtras,mailExtras).find(x=>x.id===id)
        return extra ? extra.name : (names[id] || id)
    }
    function enabledFor(id) {
        const extra=webExtras.concat(aiExtras,mailExtras).find(x=>x.id===id)
        if(extra) return extra.enabled
        return id === "google" ? webGoogleEnabled :
               id === "duck" ? webDuckEnabled :
               id === "yahoo" ? webYahooEnabled : true
    }
    function urlFor(id) {
        const urls = {
            google: googleTemplate, duck: duckTemplate, yahoo: yahooTemplate,
            chatgpt: chatGptUrl, gemini: geminiUrl, claude: claudeUrl
        }
        const extra=webExtras.concat(aiExtras,mailExtras).find(x=>x.id===id)
        return extra ? extra.url : (urls[id] || "")
    }
    function aiIndexFor(id) { return ["chatgpt", "gemini", "claude"].indexOf(id) }
    function webIdAt(index) { return orderedWebIds[Math.max(0, Math.min(orderedWebIds.length-1,index))] }
    function aiIdAt(index) { return orderedAiIds[Math.max(0, Math.min(orderedAiIds.length-1,index))] }
    function firstEnabledWebIndex() {
        for (let i=0;i<orderedWebIds.length;i++) if (enabledFor(webIdAt(i))) return i
        return -1
    }
    function resetDefault() {
        const firstWeb = firstEnabledWebIndex()
        const firstAi = orderedAiIds.findIndex(id => enabledFor(id))
        currentSection = webFirst
            ? (firstWeb >= 0 ? 1 : (firstAi >= 0 ? 2 : 0))
            : (firstAi >= 0 ? 2 : (firstWeb >= 0 ? 1 : 0))
        webIndex = Math.max(0, firstWeb)
        aiIndex = Math.max(0, firstAi)
        mailIndex = orderedMailIds.findIndex(id => enabledFor(id))
        // Mail no se convierte en destino predeterminado sin búsqueda verificada.
        navigationSection = 0
        navigationIndex = 0
    }
    function applyOrder(firstWeb, webList, aiList) {
        // Emitir hacia el coordinador sin romper los bindings de KConfig/visor.
        requestOrderChange(firstWeb, webList, aiList)
        resetDefault()
        // El DragHandler y la reconstrucción de Repeater/Popup pueden
        // dejar foco en una ficha de proveedor. Enter debe seguir llegando
        // al editor SIN exigir otro clic del usuario.
        activeEditorFocus()
    }
    function swapRows() {
        applyOrder(!webFirst, webOrder, aiOrder)
    }
    function selectCategory(section) {
        if (section < 1 || section > 3) return
        currentSection = section
        if (section === 1) webIndex = firstEnabledWebIndex()
        else if (section === 2) aiIndex = orderedAiIds.findIndex(id => enabledFor(id))
        else mailIndex = orderedMailIds.findIndex(id => enabledFor(id))
        navigationSection = 0
        navigationIndex = 0
        activeEditorFocus()
    }
    // Una sola navegación para toda la superficie del menú. La rueda
    // resalta candidatos, el clic central/Espacio confirma sin abrir URL.
    function wheelNavigate(steps) {
        if (!expanded || !options.visible) return
        const section = visibleSection
        const selected = navigationSection === section ? navigationIndex :
            (section === 1 ? webIndex : section === 2 ? aiIndex : mailIndex)
        const groups = categoryOrder.map(value => ({
            section: value, indices: enabledIndices(value)
        }))
        const candidate = Wheel.nextProvider(groups, section, selected, steps)
        if (!candidate) return
        navigationSection = candidate.section
        navigationIndex = candidate.index
        console.log("SmartBar MALVINA rueda candidato:", candidate.section, candidate.index)
        queryInput.forceActiveFocus()
    }
    function reorderCategory(section, destinationIndex) {
        // Mail permanece tercera hasta comprobar búsqueda real.
        if (section !== 1 && section !== 2) return
        if (destinationIndex !== 0 && destinationIndex !== 1) return
        const firstWeb = destinationIndex === 0 ? section === 1 : section === 2
        if (firstWeb !== webFirst) applyOrder(firstWeb, webOrder, aiOrder)
    }
    function reorderProvider(section, fromIndex, destinationIndex) {
        if (section === 3) {
            const list = mailExtras.slice()
            if (fromIndex === destinationIndex || fromIndex < 0 || destinationIndex < 0 ||
                fromIndex >= list.length || destinationIndex >= list.length) return
            list.splice(destinationIndex,0,list.splice(fromIndex,1)[0])
            requestMailListChange(JSON.stringify(list))
            selectCategory(3)
            return
        }
        if (section !== 1 && section !== 2) return
        const size=section === 1 ? orderedWebIds.length : orderedAiIds.length
        if (fromIndex === destinationIndex || fromIndex < 0 || destinationIndex < 0 ||
            fromIndex >= size || destinationIndex >= size) return
        const visible = (section === 1 ? orderedWebIds : orderedAiIds).slice()
        const moved = visible.splice(fromIndex, 1)[0]
        visible.splice(destinationIndex, 0, moved)
        // Mantener también los IDs ocultos en su posición relativa. El host
        // LayerShell valida y persiste la permutación completa, no solo visibles.
        const all = section === 1 ? Slots.order("web",extraWeb,webOrder,"") :
                                    Slots.order("ai",extraAi,aiOrder,"")
        const visibleBefore = section === 1 ? orderedWebIds : orderedAiIds
        let next = 0
        const arr = all.map(id => visibleBefore.indexOf(id) >= 0 ? visible[next++] : id)
        console.log("SmartBar MALVINA gesto reordenar:",
                    section === 1 ? "Web" : "IA",
                    moved, "desde", fromIndex, "a", destinationIndex)
        if (section === 1) applyOrder(webFirst, arr.join(","), aiOrder)
        else applyOrder(webFirst, webOrder, arr.join(","))
    }
    // 0: campo de texto, 1: fila Web, 2: fila IA. Es foco visual sin sacar foco al TextField.
    property int navigationSection: 0
    property int navigationIndex: 0
    property bool suppressPopupDismissal: false
    property string queryText: ""
    // Único editor: aumenta su superficie hacia abajo, sin otro Popup.
    readonly property int multilineMaxHeight: 220
    property real maximumSearchWidth: 520
    readonly property real desiredEditorWidth: Math.min(maximumSearchWidth,
        queryText.length > 0 ? maximumSearchWidth : 396)
    readonly property bool expandedDown: queryText.indexOf("\n") >= 0 ||
                                          queryText.length > 70
    readonly property real desiredEditorHeight: expandedDown
        ? Math.min(multilineMaxHeight, Math.max(56, queryInput.contentHeight + 12))
        : 32
    // Regiones de entrada de la prueba LayerShell. Estos valores leen la
    // geometría de los Popup existentes y NO crean controles nuevos.
    // X/Y son locales al Item de MalvinaSearch.
    // El Popup puede recolocarse temporalmente para caber en el Window.
    // La superficie LayerShell se dimensiona por la posición SOLICITADA,
    // no por esa recolocación; así no se realimenta su propio tamaño.
    readonly property real fieldDesiredX: 73
    readonly property real fieldDesiredY: 1
    readonly property real optionsDesiredY: desiredEditorHeight + 6
    readonly property real requestedPopupRight: Math.max(
        fieldPopup.visible ? fieldDesiredX + fieldPopup.width : 0,
        options.visible ? optionsLeftOffset + options.width : 0)
    readonly property real requestedPopupBottom: Math.max(
        fieldPopup.visible ? fieldDesiredY + fieldPopup.height : 0,
        options.visible ? optionsDesiredY + options.height : 0)
    readonly property bool fieldRegionVisible: fieldPopup.visible
    readonly property real fieldRegionX: fieldPopup.x
    readonly property real fieldRegionY: fieldPopup.y
    readonly property real fieldRegionWidth: fieldPopup.visible ? fieldPopup.width : 0
    readonly property real fieldRegionHeight: fieldPopup.visible ? fieldPopup.height : 0
    readonly property bool optionsRegionVisible: options.visible
    readonly property real optionsRegionX: options.x
    readonly property real optionsRegionY: options.y
    readonly property real optionsRegionWidth: options.visible ? options.width : 0
    readonly property real optionsRegionHeight: options.visible ? options.height : 0
    function longestLineLength() {
        const lines = queryText.split("\n")
        let longest = 0
        for (let i = 0; i < lines.length; ++i)
            longest = Math.max(longest, lines[i].length)
        return longest
    }
    signal requestSettings()
    signal requestInstalledApps()
    // El Popup ES el único editor: mismo lugar en la isla, sin duplicarlo.
    implicitWidth: expanded ? desiredEditorWidth + 73 : 76
    implicitHeight: 34
    onExpandedChanged: {
        middleConfirmedKey = ""
        if (expanded) {
            fieldPopup.open()
            options.open()
            queryInput.forceActiveFocus()
        } else {
            options.close()
            fieldPopup.close()
        }
    }

    function closeSearch() {
        expanded = false
        navigationSection = 0
        options.close()
    }
    function focusSearch() {
        // Cada nueva búsqueda empieza en la primera opción válida de la fila superior.
        resetDefault()
        expanded = true
        if (!options.visible) options.open()
        queryInput.forceActiveFocus()
    }
    function openSelected() {
        const query = queryText.trim()
        const isAi = currentSection === 2
        if (currentSection === 3) {
            // Mail solo abre la URL fija elegida; no transmitir texto hasta
            // disponer de un mecanismo de búsqueda comprobado por proveedor.
            const id = orderedMailIds[mailIndex]
            if (!id || !enabledFor(id)) return
            const url = urlFor(id)
            if (UrlPolicy.validHttpsUrl(url) && url.indexOf("{query}") < 0)
                requestOpenUrl(url)
            return
        }
        if (currentSection === 0) {
            console.warn("Malvina: no hay proveedores visibles y habilitados")
            return
        }
        if ((isAi ? aiIndex : webIndex) < 0) return
        const providerId = isAi ? aiIdAt(aiIndex) : webIdAt(webIndex)
        const template = urlFor(providerId)
        if (!providerId || !enabledFor(providerId)) {
            console.warn("Malvina: el buscador Web seleccionado está deshabilitado en Configuración")
            return
        }
        const officialAi = aiIndexFor(providerId)
        // Los proveedores IA añadidos por usuarios abren su web sin incluir el
        // texto. Nunca heredan permisos de ChatGPT/Claude por nombre ni posición.
        const result = isAi && officialAi >= 0
            ? UrlPolicy.resolveAiPrefill(officialAi, template, query,
                                         aiPrefillAllowed[officialAi])
            : UrlPolicy.resolve(template, query, isAi)
        if (!result.ok) {
            console.warn("Malvina: " + result.reason)
            return
        }
        // Apertura explícita por Enter o segundo clic central. Tab/Espacio
        // y el primer clic central no transmiten nada.
        // q= es experimental, NO es garantía de precarga ni de envío controlado.
        if (result.warning) console.warn("Malvina: " + result.warning)
        if (isAi) {
            // Diagnóstico de la prueba: registrar SOLO el proveedor, el permiso
            // efectivo y si la URL lleva q=. Nunca imprimir texto, URL completa
            // ni datos del usuario en la consola.
            const permissionGranted = officialAi >= 0 &&
                                      aiPrefillAllowed[officialAi] === true
            const queryAttached = result.url.indexOf("?q=" + encodeURIComponent(query)) >= 0
            console.log("SmartBar MALVINA diagnóstico IA:",
                        "proveedor=", providerId,
                        "permiso=", permissionGranted,
                        "consultaEnEnlace=", queryAttached,
                        "experimental=", result.experimental === true)
        }
        if (result.experimental) console.log("Malvina: enlace IA experimental con permiso explícito")
        requestOpenUrl(result.url)
    }
    // Navegacion por filas. El foco real permanece en TextArea para que Tab
    // no dependa del manejo de foco entre Popup y ventana en Qt/Wayland.
    function clearQuery() {
        queryInput.text = ""
        queryInput.forceActiveFocus()
        navigationSection = 0
    }
    function addLine() {
        const p = queryInput.cursorPosition
        queryInput.insert(p, "\n")
        queryInput.cursorPosition = p + 1
    }
    function restoreEditorFocusAfterLayout() {
        if (search.expanded && fieldPopup.visible)
            queryInput.forceActiveFocus()
    }
    readonly property bool editorHasActiveFocus: queryInput.activeFocus
    function activeEditorFocus() {
        queryInput.forceActiveFocus()
        // Qt puede cambiar foco al terminar el pointer release o al
        // reconstruir la fila de proveedores. Recuperarlo en el turno
        // siguiente, sin enviar ninguna consulta ni cambiar la selección.
        Qt.callLater(search.restoreEditorFocusAfterLayout)
    }
    function handleEditorKey(event) {
        if (event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab) {
            moveSection(event.key === Qt.Key_Backtab || !!(event.modifiers & Qt.ShiftModifier))
            event.accepted = true
        } else if (navigationSection !== 0 && (event.key === Qt.Key_Left || event.key === Qt.Key_Right ||
                   event.key === Qt.Key_Up || event.key === Qt.Key_Down)) {
            moveCandidate(event.key === Qt.Key_Left ? -1 : event.key === Qt.Key_Right ? 1 :
                          event.key === Qt.Key_Up ? -providerColumns : providerColumns)
            event.accepted = true
        } else if (navigationSection !== 0 && event.key === Qt.Key_Space) {
            confirmCandidate()
            event.accepted = true
        } else if (event.key === Qt.Key_Escape) {
            closeSearch()
            event.accepted = true
        } else if ((event.key === Qt.Key_Return || event.key === Qt.Key_Enter) &&
                   (event.modifiers & Qt.ShiftModifier)) {
            addLine()
            event.accepted = true
        } else if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
            // Enter confirma y ejecuta la opción resaltada en un solo gesto.
            // Espacio conserva la confirmación sin despacho. Si no hay
            // candidato válido, nunca ejecutar el proveedor anterior.
            if (!event.isAutoRepeat) {
                if (Keyboard.enterAction(navigationSection) !== "confirm" || confirmCandidate())
                    openSelected()
            }
            event.accepted = true
        }
    }
    function enabledIndices(section) {
        const ids = section === 1 ? orderedWebIds : section === 2 ? orderedAiIds : orderedMailIds
        const valid = []
        for (let i = 0; i < ids.length; ++i)
            if (enabledFor(ids[i])) valid.push(i)
        return valid
    }
    function moveSection(backwards) {
        if (!options.visible) options.open()
        // Primer Tab: entrar en la categoría ya visible sin saltarla.
        // Los siguientes recorren las pestañas en el orden configurado.
        const entering = navigationSection === 0
        navigationSection = entering ? visibleSection : Keyboard.nextSection(categoryOrder,visibleSection,backwards)
        const enabled = enabledIndices(navigationSection)
        const selected = navigationSection === 1 ? webIndex : navigationSection === 2 ? aiIndex : mailIndex
        navigationIndex = entering && enabled.indexOf(selected) >= 0 ? selected : (enabled.length ? enabled[0] : -1)
        queryInput.forceActiveFocus()
    }
    function moveCandidate(delta) {
        if (navigationSection === 0) return
        navigationIndex = Keyboard.nextCandidate(enabledIndices(navigationSection),
                                                navigationIndex,delta,providerColumns)
        if (!options.visible) options.open()
        queryInput.forceActiveFocus()
    }
    // Solo elegir: no abrir la URL ni modificar la consulta.
    function chooseProvider(section, index) {
        if (enabledIndices(section).indexOf(index) < 0 || section < 1 || section > 3) return false
        if (section === 1) {
            if (!enabledFor(webIdAt(index))) {
                console.warn("Malvina: proveedor Web deshabilitado")
                return false
            }
            webIndex = index
        }
        else if (section === 2) aiIndex = index
        else if (section === 3) {
            if (!orderedMailIds[index] || !enabledFor(orderedMailIds[index])) return false
            mailIndex = index
        } else return false
        currentSection = section
        navigationSection = 0
        activeEditorFocus()
        return true
    }
    function confirmCandidate() {
        return navigationSection !== 0 && navigationIndex >= 0 &&
            chooseProvider(navigationSection, navigationIndex)
    }

    function handleMiddleClick() {
        if (!expanded || !options.visible) return
        const action = Wheel.middleAction(navigationSection, navigationIndex,
                                          middleSelectedKey, middleConfirmedKey)
        // Consumir el permiso antes de emitir la señal, nunca repetir una
        // apertura por un mismo estado, ni ejecutar un candidato inválido.
        middleConfirmedKey = ""
        if (action === "confirm") {
            const section = navigationSection
            const index = navigationIndex
            if (confirmCandidate() && middleSelectedKey) {
                middleConfirmedKey = middleSelectedKey
                console.log("SmartBar MALVINA rueda confirmada:", section, index)
            }
        } else if (action === "arm") {
            middleConfirmedKey = middleSelectedKey
            activeEditorFocus()
            console.log("SmartBar MALVINA rueda central selección vigente")
        } else if (action === "execute") {
            console.log("SmartBar MALVINA rueda central ejecutar:", currentSection)
            openSelected()
        } else {
            console.log("SmartBar MALVINA rueda central sin candidato")
        }
    }

    // Clic sobre otra aplicacion: la ventana de ensayo pierde actividad.
    // No intercepta clics externos ni manipula el escritorio KWin.
    Connections {
        target: search.Window.window
        function onActiveChanged() {
            if (target && !target.active && search.expanded)
                search.closeSearch()
        }
    }

    RowLayout {
        anchors.fill: parent
        spacing: 3
        QQC2.Button {
            id: gear
            Layout.preferredWidth: 34; Layout.preferredHeight: 32
            icon.name: "configure"
            text: ""
            padding: 3
            background: Rectangle {
                radius: search.gearButtonShape === "circle" ? Math.min(width,height)/2 :
                        search.gearButtonShape === "rounded" ? Math.min(7,height/4) :
                        search.gearButtonShape === "capsule" ? height/2 : 0
                // Contorno fino siempre visible: permite distinguir
                // cuadrado/círculo sin tapar color ni degradado de Malvina.
                color: gear.down ? "#30ffffff" :
                       (gear.hovered ? "#18ffffff" : "#09000000")
                border.width: 1
                border.color: gear.activeFocus ? "#9be8ff" :
                              (gear.hovered ? "#668fc1d2" : "#405f8598")
            }
            Accessible.name: "Configuración de Malvina"
            onClicked: search.requestSettings()
        }
        QQC2.Button {
            id: magnifier
            Layout.preferredWidth: 34; Layout.preferredHeight: 32
            icon.name: "edit-find"
            text: ""
            padding: 3
            background: Rectangle {
                radius: search.searchButtonShape === "circle" ? Math.min(width,height)/2 :
                        search.searchButtonShape === "rounded" ? Math.min(7,height/4) :
                        search.searchButtonShape === "capsule" ? height/2 : 0
                // Contorno fino siempre visible: permite distinguir
                // cuadrado/círculo sin tapar color ni degradado de Malvina.
                color: magnifier.down ? "#30ffffff" :
                       (magnifier.hovered ? "#18ffffff" : "#09000000")
                border.width: 1
                border.color: magnifier.activeFocus ? "#9be8ff" :
                              (magnifier.hovered ? "#668fc1d2" : "#405f8598")
            }
            Accessible.name: "Buscar · Super+Espacio (ventana activa)"
            onClicked: {
                if (search.expanded) search.closeSearch()
                else search.focusSearch()
            }
        }
        // Área vacía que reserva espacio para el único campo real,
        // alojado en Popup sobre la misma posición para capturar clics.
        Item {
            id: editorAnchor
            visible: search.expanded
            Layout.fillWidth: true
            Layout.preferredHeight: 32
            Layout.minimumWidth: 80
        }
    }

    QQC2.Popup {
        id: fieldPopup
        parent: search
        x: search.fieldDesiredX
        y: search.fieldDesiredY
        width: Math.max(80, search.width - search.fieldDesiredX)
        height: search.desiredEditorHeight
        padding: 0
        modal: false
        focus: false
        // Dos Popup hermanos: al abrir Web/IA, el campo no puede usar
        // cierre exterior porque Google/ChatGPT están fuera de su rectángulo.
        // Cuando el menú Web/IA NO está abierto, sí permitimos que un clic
        // exterior cierre el campo y la búsqueda, como pidió el mantenedor.
        closePolicy: options.visible ? QQC2.Popup.NoAutoClose
                                     : QQC2.Popup.CloseOnPressOutside
        onClosed: {
            if (search.expanded && !options.visible)
                search.closeSearch()
        }
        background: Rectangle {
            radius: search.islandShape === "square" ? 0 :
                    search.islandShape === "capsule" ? height / 2 :
                    Math.max(0, Math.min(search.islandRadius, height / 2))
            topLeftRadius: search.islandShape === "leftSquareRightRound" ? 0 : radius
            bottomLeftRadius: search.islandShape === "leftSquareRightRound" ? 0 : radius
            topRightRadius: search.islandShape === "leftRoundRightSquare" ? 0 : radius
            bottomRightRadius: search.islandShape === "leftRoundRightSquare" ? 0 : radius
            clip: true
            color: search.islandGradientEnabled ? "transparent" :
                   Qt.rgba(search.islandColor.r, search.islandColor.g,
                           search.islandColor.b, search.islandOpacity)
            Rectangle {
                anchors.fill: parent
                visible: search.islandGradientEnabled
                radius: parent.radius
                topLeftRadius: parent.topLeftRadius
                bottomLeftRadius: parent.bottomLeftRadius
                topRightRadius: parent.topRightRadius
                bottomRightRadius: parent.bottomRightRadius
                gradient: Gradient {
                    orientation: search.islandGradientDirection === "leftRight" ||
                                 search.islandGradientDirection === "rightLeft"
                        ? Gradient.Horizontal : Gradient.Vertical
                    GradientStop {
                        position: 0
                        color: {
                            const reverse = search.islandGradientDirection === "bottomTop" ||
                                            search.islandGradientDirection === "rightLeft"
                            const value = reverse
                                ? (search.islandGradientColorCount === 3
                                   ? search.islandGradientThird : search.islandGradientEnd)
                                : search.islandColor
                            return Qt.rgba(value.r, value.g, value.b, search.islandOpacity)
                        }
                    }
                    GradientStop {
                        position: search.islandGradientColorCount === 3 ? 0.5 : 1
                        color: {
                            const reverse = search.islandGradientDirection === "bottomTop" ||
                                            search.islandGradientDirection === "rightLeft"
                            const value = search.islandGradientColorCount === 3
                                ? search.islandGradientEnd
                                : (reverse ? search.islandColor : search.islandGradientEnd)
                            return Qt.rgba(value.r, value.g, value.b, search.islandOpacity)
                        }
                    }
                    GradientStop {
                        position: 1
                        color: {
                            const reverse = search.islandGradientDirection === "bottomTop" ||
                                            search.islandGradientDirection === "rightLeft"
                            const value = reverse ? search.islandColor
                                : (search.islandGradientColorCount === 3
                                   ? search.islandGradientThird : search.islandGradientEnd)
                            return Qt.rgba(value.r, value.g, value.b, search.islandOpacity)
                        }
                    }
                }
            }
            // El foco conserva indicación accesible, sin marco fluorescente
            // permanente que esconda la estética personalizada.
            border.width: 0
            OutlineStyle {
                anchors.fill: parent
                lineColor: search.islandOutlineColor
                lineOpacity: search.islandOutlineOpacity
                lineWidth: search.navigationSection === 0 && queryInput.activeFocus ? Math.max(2, search.islandOutlineWidth) : search.islandOutlineWidth
                lineStyle: search.islandOutlineStyle
                topLeft: parent.topLeftRadius
                topRight: parent.topRightRadius
                bottomLeft: parent.bottomLeftRadius
                bottomRight: parent.bottomRightRadius
            }
        }
        contentItem: Item {
            QQC2.ScrollView {
                id: queryScroll
                anchors.fill: parent
                QQC2.ScrollBar.horizontal.policy: QQC2.ScrollBar.AlwaysOff
                // Evitar el fondo rectangular del estilo Qt que tapa la
                // geometría del extremo derecho del Popup redondeado.
                background: Item {}
                clip: true
                QQC2.TextArea {
                    id: queryInput
                    background: Item {}
                    text: search.queryText
                    onTextChanged: if (search.queryText !== text) {
                        search.queryText = text
                        search.navigationSection = 0
                    }
                    TapHandler {
                        acceptedButtons: Qt.LeftButton
                        gesturePolicy: TapHandler.DragThreshold
                        onTapped: search.navigationSection = 0
                    }
                    font.pixelSize: 14
                    font.bold: false
                    color: search.visibleSection === 3 ? "#9aa0a8" : "white"
                    wrapMode: TextEdit.Wrap
                    topPadding: 5
                    bottomPadding: 4
                    leftPadding: 7
                    // Sólo un margen interior para el icono, no una columna.
                    rightPadding: 25
                    selectByMouse: true
                    placeholderText: search.visibleSection === 3 ? "Mail: Enter abre el correo, sin buscar texto" :
                        "Tab: elegir proveedor · flechas: recorrer · Enter: buscar…"
                    cursorVisible: activeFocus && search.navigationSection === 0
                    Keys.priority: Keys.BeforeItem
                    Keys.onTabPressed: function(event) {
                        search.moveSection(false); event.accepted = true
                    }
                    Keys.onBacktabPressed: function(event) {
                        search.moveSection(true); event.accepted = true
                    }
                    Keys.onPressed: function(event) {
                        // Si Qt entrega Tab por el handler genérico, no tragar
                        // el evento sin efectuar el cambio de pestaña.
                        search.handleEditorKey(event)
                    }
                }
            }
            QQC2.Button {
                id: clearButton
                anchors.right: parent.right
                anchors.rightMargin: 5
                anchors.top: parent.top
                anchors.topMargin: 6
                width: 17
                height: 17
                visible: search.queryText.length > 0
                padding: 0
                z: 10
                background: Item {}
                contentItem: QQC2.Label {
                    text: "×"
                    font.pixelSize: 17
                    color: clearButton.hovered ? "#ffffff" : "#b8cbd5"
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                }
                Accessible.name: "Borrar todo el texto"
                onClicked: search.clearQuery()
            }
        }
    }
    QQC2.Popup {
        id: options
        parent: search
        x: search.optionsLeftOffset
        y: search.optionsDesiredY
        width: search.optionsWidth
        // Padding + pestañas + separación + cuadrícula (o aviso vacío).
        height: 16 + 44 + 4 + (search.providerRows ? search.providerGridHeight : 35) +
            (search.visibleSection === 3 && search.providerRows ? 22 : 0)
        padding: 8
        modal: false
        focus: false
        // Mantener el cierre exterior/ESC en el panel de opciones, NO en
        // el campo: sus coordenadas son distintas y deben poder coexistir.
        closePolicy: QQC2.Popup.CloseOnEscape | QQC2.Popup.CloseOnPressOutsideParent
        onClosed: {
            if (search.suppressPopupDismissal) {
                search.suppressPopupDismissal = false
            } else if (search.expanded) {
                search.closeSearch()
            }
        }
        background: IslandPopupSurface {
            cornerRadius: 10
            baseColor: search.islandColor
            endColor: search.islandGradientEnd
            thirdColor: search.islandGradientThird
            gradientColorCount: search.islandGradientColorCount
            gradientEnabled: search.islandGradientEnabled
            gradientDirection: search.islandGradientDirection
            baseOpacity: search.optionsPanelOpacity
            breathingFactor: search.optionsPanelBreathingFactor
            opaqueAtMaximum: true
            // Al 100 %, respirar cambia luminosidad, no transparencia.
            outlineColor: search.islandOutlineColor
            outlineOpacity: search.islandOutlineOpacity
            outlineWidth: search.islandOutlineWidth
            outlineStyle: search.islandOutlineStyle
        }
        contentItem: Item {
            // Un único receptor local para rueda y botón central. La rueda
            // no depende de otro handler ni de la propagación entre hermanos.
            MalvinaWheelHandler {
                anchors.fill: parent
                anchors.margins: -options.padding
                z: 100
                enabled: search.expanded && options.visible
                onStepped: steps => search.wheelNavigate(steps)
                onConfirmed: search.handleMiddleClick()
            }
            ColumnLayout {
                anchors.fill: parent
                spacing: 4
                Row {
                    id: categoryTrack
                    Layout.fillWidth: true
                    Layout.preferredHeight: 44
                    spacing: search.providerGap
                    Repeater {
                        model: search.categoryOrder
                        delegate: MalvinaCategoryTab {
                            id: categoryTab
                            required property int modelData
                            required property int index
                            width: Math.max(1,(categoryTrack.width - 2 * categoryTrack.spacing) / 3)
                            height: 44
                            category: modelData
                            selected: search.visibleSection === modelData
                            selectionColor: selected ? Qt.rgba(search.providerSelectionColor.r,
                                search.providerSelectionColor.g, search.providerSelectionColor.b,
                                search.providerFocusOpacity) : search.providerSelectionColor
                            canReorder: modelData !== 3
                            z: dragging ? 10 : 0
                            onClicked: search.selectCategory(modelData)
                            onReorderRequested: function(delta) {
                                const step = width + categoryTrack.spacing
                                const dest = Math.max(0, Math.min(1,index + Math.round(delta / Math.max(1,step))))
                                search.reorderCategory(modelData,dest)
                                search.activeEditorFocus()
                            }
                        }
                    }
                }
                QQC2.Label {
                    Layout.fillWidth: true
                    Layout.preferredHeight: 35
                    visible: search.visibleProviderIds.length === 0
                    text: search.visibleSection === 3
                        ? "Añadí proveedores Mail en Configuración"
                        : "No hay proveedores visibles en esta categoría"
                    color: "#eaf7ff"
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                    elide: Text.ElideRight
                }
                QQC2.Label {
                    Layout.fillWidth: true
                    Layout.preferredHeight: 18
                    visible: search.visibleSection === 3 && search.orderedMailIds.length > 0
                    text: "Enter abre el correo elegido · no se envía el texto"
                    color: "#ffe29a"
                    font.pixelSize: 11
                    elide: Text.ElideRight
                }
                Grid {
                    id: providersRow
                    Layout.fillWidth: true
                    Layout.preferredHeight: search.providerGridHeight
                    visible: search.providerRows > 0
                    columns: search.providerColumns
                    spacing: search.providerGap
                        Repeater {
                            id: providerRepeater
                            model: search.visibleProviderIds
                            delegate: IslandButton {
                                id: providerButton
                                required property string modelData
                                required property int index
                                readonly property int section: search.visibleSection
                                readonly property var presentation: Presentation.display(search.providerPresentation,
                                    modelData, search.nameFor(modelData), false)
                                readonly property var artwork: Presentation.artworkFor(search.providerPresentation,modelData)
                                readonly property bool inViewport: options.visible && providersRow.visible
                                readonly property url privateImageUrl: inViewport && presentation.showIcon &&
                                    artwork.imageKey && search.iconBackend ?
                                        search.iconBackend.providerIconUrl(artwork.imageKey) : ""
                                property real dragX: 0
                                property real dragY: 0
                                width: Math.max(1,(providersRow.width - 2 * providersRow.spacing) / 3)
                                TextMetrics {
                                    id: providerLabelMetrics
                                    text: providerButton.text
                                    font.pixelSize: 13
                                }
                                height: search.providerCellHeight
                                text: search.nameFor(modelData)
                                enabled: search.enabledFor(modelData)
                                inheritIslandFill: true
                                taskDisplayMode: presentation.mode
                                taskFrameShape: search.taskFrameShape
                                taskFrameColor: search.taskFrameColor
                                taskFrameOpacity: search.taskFrameOpacity
                                taskFrameWidth: search.taskFrameWidth
                                taskIsActive: (search.navigationSection === section &&
                                               search.navigationIndex === index) ||
                                    (search.navigationSection === 0 && search.currentSection === section &&
                                     (section === 1 ? search.webIndex : section === 2 ? search.aiIndex : search.mailIndex) === index)
                                taskActiveGlowEnabled: false
                                taskActiveDoubleBorderEnabled: true
                                taskActiveBorderColor: search.providerSelectionColor
                                taskActiveBorderWidth: search.navigationSection === section ? 2.5 : 2
                                taskActiveBorderOpacity: taskIsActive ? search.providerFocusOpacity : 1
                                Accessible.name: text
                                // Reutilizar marco de IslandButton, pero no pedir iconos de
                                // temas KDE ni del proveedor. La inicial es tipografía propia.
                                contentItem: Item {
                                    RowLayout {
                                        anchors.centerIn: parent
                                        width: Math.max(0, Math.min(parent.width - 10,
                                            (providerButton.presentation.showIcon ? 23 : 0) +
                                            (providerButton.presentation.showName ? providerLabelMetrics.advanceWidth : 0) +
                                            (providerButton.presentation.showIcon && providerButton.presentation.showName ? 5 : 0)))
                                        height: parent.height
                                        spacing: 5
                                        Rectangle {
                                            visible: providerButton.presentation.showIcon
                                            Layout.preferredWidth: 23
                                            Layout.preferredHeight: 23
                                            Layout.alignment: Qt.AlignVCenter | Qt.AlignHCenter
                                            color: "#407f9db6"
                                            radius: providerButton.artwork.shape === "circle" ? width/2 : 2
                                            Loader {
                                                id: providerArtwork
                                                anchors.fill: parent
                                                active: providerButton.inViewport && providerButton.presentation.showIcon &&
                                                    providerButton.privateImageUrl.toString().length > 0
                                                sourceComponent: LogoArtwork {
                                                    imageUrl: providerButton.privateImageUrl
                                                    cropShape: providerButton.artwork.shape
                                                    fitMode: providerButton.artwork.fit
                                                    zoom: providerButton.artwork.zoom
                                                    panX: providerButton.artwork.panX
                                                    panY: providerButton.artwork.panY
                                                    minimumZoom: 0.5
                                                    allowUnderfillPan: true
                                                    maximumDecodedSize: 256
                                                }
                                            }
                                            Text {
                                                anchors.centerIn: parent
                                                visible: !providerArtwork.item || !providerArtwork.item.ready
                                                text: providerButton.presentation.initial
                                                color: "#ffffff"
                                                font.pixelSize: 14
                                                font.bold: true
                                            }
                                        }
                                        Text {
                                            visible: providerButton.presentation.showName
                                            Layout.fillWidth: true
                                            text: providerButton.text
                                            font.pixelSize: 13
                                            color: providerButton.enabled ? "#eaf7ff" : "#91a8b8"
                                            elide: Text.ElideRight
                                            verticalAlignment: Text.AlignVCenter
                                        }
                                    }
                                }
                                z: dragControl.active ? 10 : 0
                                transform: Translate { x: providerButton.dragX; y: providerButton.dragY }
                                Accessible.description: "Arrastrá para cambiar prioridad"
                                onClicked: search.chooseProvider(section,index)
                                DragHandler {
                                    id: dragControl
                                    target: null
                                    xAxis.enabled: true
                                    yAxis.enabled: true
                                    onTranslationChanged: if (active) {
                                        providerButton.dragX = translation.x
                                        providerButton.dragY = translation.y
                                    }
                                    onActiveChanged: {
                                        if (!active) {
                                            const dx = providerButton.dragX, dy = providerButton.dragY
                                            providerButton.dragX = 0
                                            providerButton.dragY = 0
                                            if (Math.abs(dx) > 18 || Math.abs(dy) > 12) {
                                                const centerX = providerButton.x + providerButton.width/2 + dx
                                                const centerY = providerButton.y + providerButton.height/2 + dy
                                                let dest = index
                                                let distance = Infinity
                                                for (let i=0; i<providerRepeater.count; i++) {
                                                    const child = providerRepeater.itemAt(i)
                                                    if (!child) continue
                                                    const x = child.x + child.width/2 - centerX
                                                    const y = child.y + child.height/2 - centerY
                                                    const d = x*x + y*y
                                                    if (d < distance) { distance = d; dest = i }
                                                }
                                                search.reorderProvider(providerButton.section,index,dest)
                                            }
                                            search.activeEditorFocus()
                                        }
                                    }
                                }
                            }
                        }
                }
            }
        }
    }
}
