// Opciones del modulo Malvina: no conoce SO ni maneja claves/cookies.
import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import "MalvinaSlots.js" as Slots
import "MalvinaPresentation.js" as Presentation
import "MalvinaExtended.js" as Extended

QQC2.ScrollView {
    id: panel
    property var settingsTarget
    property string feedback: ""
    property string artworkProviderId: ""
    property int sectionIndex: 0 // 0 General, 1 Web, 2 IA, 3 personalizados, 4 presentación, 5 Mail.
    property int customKind: 0 // 0 = Web, 1 = IA; ambas categorías conservan sus valores.
    property int customEditorIndex: 0 // Solo un formulario personalizado visible por vez.
    function extraKey(section) {
        return section === "web" ? "malvinaExtraWeb" : section === "ai" ? "malvinaExtraAi" : "malvinaExtraMail"
    }
    function reconcileOrder(section) {
        if (section === "mail") return
        const key=section === "web" ? "malvinaWebOrder" : "malvinaAiOrder"
        settingsTarget[key]=Slots.order(section,settingsTarget[extraKey(section)],settingsTarget[key],"").join(",")
    }
    function extrasFor(section) {
        return Slots.extras(section,settingsTarget[extraKey(section)])
    }
    function providerChoices() {
        const st=settingsTarget
        if (!st) return []
        return [{id:"google",name:st.malvinaGoogleName},{id:"duck",name:st.malvinaDuckName},
            {id:"yahoo",name:st.malvinaYahooName},{id:"chatgpt",name:st.malvinaChatGptName},
            {id:"gemini",name:st.malvinaGeminiName},{id:"claude",name:st.malvinaClaudeName}]
            .concat(extrasFor("web"),extrasFor("ai"),extrasFor("mail"))
    }
    function forgetPresentation(id) {
        if (!settingsTarget.malvinaExtendedSettingsAvailable) return true
        const result=Presentation.removeMode(settingsTarget.malvinaPresentation,id)
        if (!result.ok) { feedback="Preferencias de presentación ilegibles; no se modificaron."; return false }
        settingsTarget.malvinaPresentation=result.value
        return true
    }
    function isHidden(section,id) {
        const hidden=section === "web" ? settingsTarget.malvinaHiddenWeb : settingsTarget.malvinaHiddenAi
        return String(hidden).split(",").indexOf(id)>=0
    }
    function toggleHidden(section,id,visible) {
        const key=section === "web" ? "malvinaHiddenWeb" : "malvinaHiddenAi"
        const list=String(settingsTarget[key]).split(",").filter(x=>x && x!==id)
        if (!visible) list.push(id)
        settingsTarget[key]=list.join(",")
    }
    function addExtra(section,name,url) {
        const key=extraKey(section)
        const hidden=section === "mail" ? "" : section === "web" ? settingsTarget.malvinaHiddenWeb : settingsTarget.malvinaHiddenAi
        const result=Slots.add(section,settingsTarget[key],name,url,hidden)
        if (result.ok) {
            if (!forgetPresentation(result.id)) return false
            settingsTarget[key]=result.value
            reconcileOrder(section)
            customEditorIndex = Math.max(0, extrasFor(section).length - 1)
            feedback="Proveedor agregado. Pulsá Aplicar para guardarlo."
        } else feedback=result.reason
        return result.ok
    }
    function updateExtra(section,id,name,url,enabled) {
        const key=extraKey(section)
        const result=Slots.update(section,settingsTarget[key],id,name,url,enabled)
        if (result.ok) {
            settingsTarget[key]=result.value
            feedback="Cambios preparados. Pulsá Aplicar."
        } else feedback=result.reason
    }
    function deleteExtra(section,id) {
        const key=extraKey(section)
        if (!forgetPresentation(id)) return
        settingsTarget[key]=Slots.remove(section,settingsTarget[key],id)
        reconcileOrder(section)
        customEditorIndex = 0
        feedback="Proveedor quitado. Pulsá Aplicar."
    }
    clip: true
    contentWidth: Math.max(0, availableWidth - 8)
    QQC2.ScrollBar.horizontal.policy: QQC2.ScrollBar.AlwaysOff
    QQC2.ScrollBar.vertical.policy: QQC2.ScrollBar.AsNeeded
    ColumnLayout {
        width: Math.max(0, panel.availableWidth - 8)
        spacing: 10
        RowLayout {
            Layout.fillWidth: true
            spacing: 6
            Repeater {
                model: panel.settingsTarget.malvinaExtendedSettingsAvailable ?
                    [{id:0,name:"General"},{id:1,name:"Web"},{id:2,name:"IA"},
                     {id:5,name:"Mail"},{id:3,name:"Personalizados"},{id:4,name:"Presentación"}] :
                    [{id:0,name:"General"},{id:1,name:"Web"},{id:2,name:"IA"},{id:3,name:"Personalizados"}]
                delegate: QQC2.Button {
                    required property var modelData
                    Layout.fillWidth: true
                    text: modelData.name
                    highlighted: panel.sectionIndex === modelData.id
                    onClicked: {
                        panel.artworkProviderId = ""
                        panel.sectionIndex = modelData.id
                        if (modelData.id === 5) { panel.customKind = 2; panel.customEditorIndex = 0 }
                        else if (modelData.id === 3 && panel.customKind === 2) { panel.customKind = 0; panel.customEditorIndex = 0 }
                        panel.contentItem.contentY = 0
                    }
                }
            }
        }
        ColumnLayout {
            visible: panel.sectionIndex === 0
            Layout.fillWidth: true
            spacing: 9
        QQC2.Label { text: "Buscador Malvina"; font.bold: true; color: "white" }
        QQC2.CheckBox {
            text: "IA: limitar la fila al ancho del buscador"
            checked: panel.settingsTarget.malvinaCompactAi
            onToggled: panel.settingsTarget.malvinaCompactAi = checked
        }
        QQC2.Label {
            text: "El panel se alinea con Malvina y se amplía según las fichas visibles. Si no caben en la pantalla, o si elegís IA compacta, la fila se desplaza sin barra visible. La isla no aumenta su grosor."
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }

        QQC2.Label {
            text: "Orden y prioridad de búsqueda"
            font.bold: true; color: "white"
        }
        QQC2.Label {
            text: "La pestaña de la izquierda y su primer proveedor habilitado tienen prioridad. Arrastrá las pestañas Web/IA y los proveedores horizontalmente. Mail permanece tercera hasta verificar búsqueda de mensajes."
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        QQC2.Button {
            Layout.fillWidth: true
            text: panel.settingsTarget.malvinaWebFirst ? "Izquierda: Web · Después: IA — Invertir" :
                                                          "Izquierda: IA · Después: Web — Invertir"
            onClicked: panel.settingsTarget.malvinaWebFirst = !panel.settingsTarget.malvinaWebFirst
        }
        QQC2.Label {
            text: "Web, izquierda a derecha: " + panel.settingsTarget.malvinaWebOrder
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        QQC2.Label {
            text: "IA, izquierda a derecha: " + panel.settingsTarget.malvinaAiOrder
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }

        QQC2.Label {
            text: "Cada proveedor tiene un nombre descriptivo editable y una dirección web independiente. El nombre aparece en el selector, pero no cambia por sí solo el sitio ni sus permisos. Usá Aplicar para guardar."
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        QQC2.Label {
            text: "Navegador para búsquedas y chats:"
            font.bold: true; color: "white"
        }
        QQC2.ComboBox {
            id: browserChoice
            Layout.fillWidth: true
            model: panel.settingsTarget.malvinaBrowserChoices
            textRole: "name"
            valueRole: "id"
            // No inventar navegadores: el anfitrión entrega los realmente instalados.
            enabled: panel.settingsTarget.malvinaBrowserChoices.length > 1
            currentIndex: {
                const choices = panel.settingsTarget.malvinaBrowserChoices
                let selected = 0
                for (let i = 0; i < choices.length; ++i) {
                    if (choices[i].id === panel.settingsTarget.malvinaBrowserId) {
                        selected = i
                        break
                    }
                }
                selected // Si se desinstaló, se muestra el navegador KDE.
            }
            onActivated: function(index) {
                panel.settingsTarget.malvinaBrowserId =
                    panel.settingsTarget.malvinaBrowserChoices[index].id
            }
        }
        QQC2.Label {
            text: "Este navegador se usa tanto para Web como para IA. La opción " +
                  "«Predeterminado del sistema (KDE)» respeta la configuración " +
                  "global; elegir otro solo cambia Malvina. Pulsá Aplicar para " +
                  "recordar tu elección. En el ensayo nativo se muestran los " +
                  "navegadores detectados; sin ese soporte se conserva KDE."
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        }
        ColumnLayout {
            visible: panel.sectionIndex === 1
            Layout.fillWidth: true
            spacing: 9
        QQC2.Label { text: "Buscadores Web: URLs HTTPS con {query}"; font.bold: true; color: "white" }
        QQC2.Label {
            text: "Podés habilitar o deshabilitar cada buscador Web. Los tres están disponibles por defecto; Enter abre la búsqueda en el navegador del sistema. Se compartirá la consulta con el buscador elegido cuando decidas buscar."
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        QQC2.CheckBox {
            text: panel.isHidden("web","google") ? "Restaurar Google en el selector" : "Mostrar Google en el selector"
            checked: !panel.isHidden("web","google")
            onToggled: panel.toggleHidden("web","google",checked)
        }
        QQC2.Label { text: "Nombre visible (Google)"; color: "#ddd6e8" }
        QQC2.TextField {
            Layout.fillWidth: true
            text: panel.settingsTarget.malvinaGoogleName
            placeholderText: "Google"
            maximumLength: 48
            onTextEdited: panel.settingsTarget.malvinaGoogleName = text
        }
        QQC2.Label { text: "Google"; color: "white" }
        QQC2.TextField { Layout.fillWidth: true; text: panel.settingsTarget.malvinaGoogleUrl; onEditingFinished: panel.settingsTarget.malvinaGoogleUrl = text }
        QQC2.CheckBox {
            text: "Habilitar búsquedas con Google"
            checked: panel.settingsTarget.malvinaWebGoogleEnabled
            onToggled: panel.settingsTarget.malvinaWebGoogleEnabled = checked
        }
        QQC2.Button {
            visible: panel.settingsTarget.malvinaExtendedSettingsAvailable
            Layout.fillWidth: true
            text: panel.artworkProviderId === "google" ? "Ocultar editor de icono" : "Personalizar icono de " + panel.settingsTarget.malvinaGoogleName
            onClicked: panel.artworkProviderId = panel.artworkProviderId === "google" ? "" : "google"
        }
        Loader {
            Layout.fillWidth: true
            active: panel.settingsTarget.malvinaExtendedSettingsAvailable && panel.sectionIndex === 1 && panel.artworkProviderId === "google"
            sourceComponent: MalvinaProviderArtworkEditor {
                settingsTarget: panel.settingsTarget
                providerId: "google"
                providerName: panel.settingsTarget.malvinaGoogleName
                availableIds: panel.providerChoices().map(p=>p.id)
            }
        }
        QQC2.CheckBox {
            text: panel.isHidden("web","duck") ? "Restaurar DuckDuckGo en el selector" : "Mostrar DuckDuckGo en el selector"
            checked: !panel.isHidden("web","duck")
            onToggled: panel.toggleHidden("web","duck",checked)
        }
        QQC2.Label { text: "Nombre visible (DuckDuckGo)"; color: "#ddd6e8" }
        QQC2.TextField {
            Layout.fillWidth: true
            text: panel.settingsTarget.malvinaDuckName
            placeholderText: "DuckDuckGo"
            maximumLength: 48
            onTextEdited: panel.settingsTarget.malvinaDuckName = text
        }
        QQC2.Label { text: "DuckDuckGo"; color: "white" }
        QQC2.TextField { Layout.fillWidth: true; text: panel.settingsTarget.malvinaDuckUrl; onEditingFinished: panel.settingsTarget.malvinaDuckUrl = text }
        QQC2.CheckBox {
            text: "Habilitar búsquedas con DuckDuckGo"
            checked: panel.settingsTarget.malvinaWebDuckEnabled
            onToggled: panel.settingsTarget.malvinaWebDuckEnabled = checked
        }
        QQC2.Button {
            visible: panel.settingsTarget.malvinaExtendedSettingsAvailable
            Layout.fillWidth: true
            text: panel.artworkProviderId === "duck" ? "Ocultar editor de icono" : "Personalizar icono de " + panel.settingsTarget.malvinaDuckName
            onClicked: panel.artworkProviderId = panel.artworkProviderId === "duck" ? "" : "duck"
        }
        Loader {
            Layout.fillWidth: true
            active: panel.settingsTarget.malvinaExtendedSettingsAvailable && panel.sectionIndex === 1 && panel.artworkProviderId === "duck"
            sourceComponent: MalvinaProviderArtworkEditor {
                settingsTarget: panel.settingsTarget
                providerId: "duck"
                providerName: panel.settingsTarget.malvinaDuckName
                availableIds: panel.providerChoices().map(p=>p.id)
            }
        }
        QQC2.CheckBox {
            text: panel.isHidden("web","yahoo") ? "Restaurar Yahoo en el selector" : "Mostrar Yahoo en el selector"
            checked: !panel.isHidden("web","yahoo")
            onToggled: panel.toggleHidden("web","yahoo",checked)
        }
        QQC2.Label { text: "Nombre visible (Yahoo)"; color: "#ddd6e8" }
        QQC2.TextField {
            Layout.fillWidth: true
            text: panel.settingsTarget.malvinaYahooName
            placeholderText: "Yahoo"
            maximumLength: 48
            onTextEdited: panel.settingsTarget.malvinaYahooName = text
        }
        QQC2.Label { text: "Yahoo"; color: "white" }
        QQC2.TextField { Layout.fillWidth: true; text: panel.settingsTarget.malvinaYahooUrl; onEditingFinished: panel.settingsTarget.malvinaYahooUrl = text }
        QQC2.CheckBox {
            text: "Habilitar búsquedas con Yahoo"
            checked: panel.settingsTarget.malvinaWebYahooEnabled
            onToggled: panel.settingsTarget.malvinaWebYahooEnabled = checked
        }
        QQC2.Button {
            visible: panel.settingsTarget.malvinaExtendedSettingsAvailable
            Layout.fillWidth: true
            text: panel.artworkProviderId === "yahoo" ? "Ocultar editor de icono" : "Personalizar icono de " + panel.settingsTarget.malvinaYahooName
            onClicked: panel.artworkProviderId = panel.artworkProviderId === "yahoo" ? "" : "yahoo"
        }
        Loader {
            Layout.fillWidth: true
            active: panel.settingsTarget.malvinaExtendedSettingsAvailable && panel.sectionIndex === 1 && panel.artworkProviderId === "yahoo"
            sourceComponent: MalvinaProviderArtworkEditor {
                settingsTarget: panel.settingsTarget
                providerId: "yahoo"
                providerName: panel.settingsTarget.malvinaYahooName
                availableIds: panel.providerChoices().map(p=>p.id)
            }
        }
        }
        ColumnLayout {
            visible: panel.sectionIndex === 2
            Layout.fillWidth: true
            spacing: 12
            QQC2.Label {
                text: "Buscadores IA"
                font.bold: true
                font.pixelSize: 17
                color: "white"
            }
            QQC2.Label {
                text: "Cada proveedor reúne nombre, dirección, visibilidad y autorización. " +
                      "La consulta se abre solamente al confirmar con Enter. " +
                      "Aplicar guarda los permisos; destildar y Aplicar los revoca. " +
                      "Ninguna autorización permite leer archivos, contraseñas o ventanas."
                color: "#ddd6e8"
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
            }
            QQC2.Label {
                // Una sola advertencia en el encabezado, no intercalada
                // entre los formularios de proveedores.
                text: "Compatibilidad de enlaces IA: ChatGPT recibió consultas en la " +
                      "prueba CachyOS. Claude precargó el texto, pero requirió iniciar " +
                      "sesión y confirmar el envío. Gemini todavía abre su página " +
                      "sin la consulta: su permiso se puede guardar, pero no habilita " +
                      "un envío que aún no existe. Los enlaces experimentales pueden " +
                      "cambiar de comportamiento según el proveedor."
                color: "#ffe29a"
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
            }
        Rectangle {
            Layout.fillWidth: true
            implicitHeight: chatgptFields.implicitHeight + 24
            radius: 10
            color: "#292c3f"
            border.width: 1
            border.color: "#41475e"
            ColumnLayout {
                id: chatgptFields
                anchors.fill: parent
                anchors.margins: 12
                spacing: 7
                QQC2.Label {
                    text: "ChatGPT"
                    font.bold: true
                    font.pixelSize: 16
                    color: "white"
                }
                QQC2.Label {
                    text: "Enlace experimental de consulta; probado en Falkon con el permiso activo."
                    color: "#d8d9e5"
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                }
                QQC2.CheckBox {
                    text: panel.isHidden("ai","chatgpt") ?
                        "Restaurar ChatGPT en el selector" : "Mostrar ChatGPT en el selector"
                    checked: !panel.isHidden("ai","chatgpt")
                    onToggled: panel.toggleHidden("ai","chatgpt",checked)
                }
                QQC2.Label { text: "Nombre visible"; color: "#ddd6e8" }
                QQC2.TextField {
                    Layout.fillWidth: true
                    text: panel.settingsTarget.malvinaChatGptName
                    placeholderText: "ChatGPT"
                    maximumLength: 48
                    onTextEdited: panel.settingsTarget.malvinaChatGptName = text
                }
                QQC2.Label { text: "Dirección del sitio HTTPS"; color: "#ddd6e8" }
                QQC2.TextField {
                    Layout.fillWidth: true
                    text: panel.settingsTarget.malvinaChatGptUrl
                    onEditingFinished: panel.settingsTarget.malvinaChatGptUrl = text
                }
                QQC2.CheckBox {
                    text: "Autorizo envío de texto a ChatGPT (enlace experimental)"
                    checked: panel.settingsTarget.malvinaAllowChatGpt
                    onToggled: panel.settingsTarget.malvinaAllowChatGpt = checked
                }
                QQC2.Button {
                    visible: panel.settingsTarget.malvinaExtendedSettingsAvailable
                    Layout.fillWidth: true
                    text: panel.artworkProviderId === "chatgpt" ? "Ocultar editor de icono" : "Personalizar icono de " + panel.settingsTarget.malvinaChatGptName
                    onClicked: panel.artworkProviderId = panel.artworkProviderId === "chatgpt" ? "" : "chatgpt"
                }
                Loader {
                    Layout.fillWidth: true
                    active: panel.settingsTarget.malvinaExtendedSettingsAvailable && panel.sectionIndex === 2 && panel.artworkProviderId === "chatgpt"
                    sourceComponent: MalvinaProviderArtworkEditor {
                        settingsTarget: panel.settingsTarget
                        providerId: "chatgpt"
                        providerName: panel.settingsTarget.malvinaChatGptName
                        availableIds: panel.providerChoices().map(p=>p.id)
                    }
                }
            }
        }
        Rectangle {
            Layout.fillWidth: true
            implicitHeight: claudeFields.implicitHeight + 24
            radius: 10
            color: "#292c3f"
            border.width: 1
            border.color: "#41475e"
            ColumnLayout {
                id: claudeFields
                anchors.fill: parent
                anchors.margins: 12
                spacing: 7
                QQC2.Label {
                    text: "Claude"
                    font.bold: true
                    font.pixelSize: 16
                    color: "white"
                }
                QQC2.Label {
                    text: "Puede pedir inicio de sesión y pulsar Enviar mensaje."
                    color: "#d8d9e5"
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                }
                QQC2.CheckBox {
                    text: panel.isHidden("ai","claude") ?
                        "Restaurar Claude en el selector" : "Mostrar Claude en el selector"
                    checked: !panel.isHidden("ai","claude")
                    onToggled: panel.toggleHidden("ai","claude",checked)
                }
                QQC2.Label { text: "Nombre visible"; color: "#ddd6e8" }
                QQC2.TextField {
                    Layout.fillWidth: true
                    text: panel.settingsTarget.malvinaClaudeName
                    placeholderText: "Claude"
                    maximumLength: 48
                    onTextEdited: panel.settingsTarget.malvinaClaudeName = text
                }
                QQC2.Label { text: "Dirección del sitio HTTPS"; color: "#ddd6e8" }
                QQC2.TextField {
                    Layout.fillWidth: true
                    text: panel.settingsTarget.malvinaClaudeUrl
                    onEditingFinished: panel.settingsTarget.malvinaClaudeUrl = text
                }
                QQC2.CheckBox {
                    text: "Autorizo envío de texto a Claude (enlace experimental)"
                    checked: panel.settingsTarget.malvinaAllowClaude
                    onToggled: panel.settingsTarget.malvinaAllowClaude = checked
                }
                QQC2.Button {
                    visible: panel.settingsTarget.malvinaExtendedSettingsAvailable
                    Layout.fillWidth: true
                    text: panel.artworkProviderId === "claude" ? "Ocultar editor de icono" : "Personalizar icono de " + panel.settingsTarget.malvinaClaudeName
                    onClicked: panel.artworkProviderId = panel.artworkProviderId === "claude" ? "" : "claude"
                }
                Loader {
                    Layout.fillWidth: true
                    active: panel.settingsTarget.malvinaExtendedSettingsAvailable && panel.sectionIndex === 2 && panel.artworkProviderId === "claude"
                    sourceComponent: MalvinaProviderArtworkEditor {
                        settingsTarget: panel.settingsTarget
                        providerId: "claude"
                        providerName: panel.settingsTarget.malvinaClaudeName
                        availableIds: panel.providerChoices().map(p=>p.id)
                    }
                }
            }
        }
        Rectangle {
            Layout.fillWidth: true
            implicitHeight: geminiFields.implicitHeight + 24
            radius: 10
            color: "#292c3f"
            border.width: 1
            border.color: "#41475e"
            ColumnLayout {
                id: geminiFields
                anchors.fill: parent
                anchors.margins: 12
                spacing: 7
                QQC2.Label {
                    text: "Gemini"
                    font.bold: true
                    font.pixelSize: 16
                    color: "white"
                }
                QQC2.Label {
                    text: "Sin enlace verificado para precargar texto; pendiente de integración."
                    color: "#d8d9e5"
                    Layout.fillWidth: true
                    wrapMode: Text.WordWrap
                }
                QQC2.CheckBox {
                    text: panel.isHidden("ai","gemini") ?
                        "Restaurar Gemini en el selector" : "Mostrar Gemini en el selector"
                    checked: !panel.isHidden("ai","gemini")
                    onToggled: panel.toggleHidden("ai","gemini",checked)
                }
                QQC2.Label { text: "Nombre visible"; color: "#ddd6e8" }
                QQC2.TextField {
                    Layout.fillWidth: true
                    text: panel.settingsTarget.malvinaGeminiName
                    placeholderText: "Gemini"
                    maximumLength: 48
                    onTextEdited: panel.settingsTarget.malvinaGeminiName = text
                }
                QQC2.Label { text: "Dirección del sitio HTTPS"; color: "#ddd6e8" }
                QQC2.TextField {
                    Layout.fillWidth: true
                    text: panel.settingsTarget.malvinaGeminiUrl
                    onEditingFinished: panel.settingsTarget.malvinaGeminiUrl = text
                }
                QQC2.CheckBox {
                    text: "Permiso para Gemini (sin envío disponible todavía)"
                    checked: panel.settingsTarget.malvinaAllowGemini
                    onToggled: panel.settingsTarget.malvinaAllowGemini = checked
                }
                QQC2.Button {
                    visible: panel.settingsTarget.malvinaExtendedSettingsAvailable
                    Layout.fillWidth: true
                    text: panel.artworkProviderId === "gemini" ? "Ocultar editor de icono" : "Personalizar icono de " + panel.settingsTarget.malvinaGeminiName
                    onClicked: panel.artworkProviderId = panel.artworkProviderId === "gemini" ? "" : "gemini"
                }
                Loader {
                    Layout.fillWidth: true
                    active: panel.settingsTarget.malvinaExtendedSettingsAvailable && panel.sectionIndex === 2 && panel.artworkProviderId === "gemini"
                    sourceComponent: MalvinaProviderArtworkEditor {
                        settingsTarget: panel.settingsTarget
                        providerId: "gemini"
                        providerName: panel.settingsTarget.malvinaGeminiName
                        availableIds: panel.providerChoices().map(p=>p.id)
                    }
                }
            }
        }
        }
        ColumnLayout {
            visible: panel.sectionIndex === 3 || (panel.sectionIndex === 5 && panel.settingsTarget.malvinaExtendedSettingsAvailable)
            Layout.fillWidth: true
            spacing: 9
        QQC2.Label {
            text: panel.sectionIndex === 5 ? "Servicios de correo electrónico" : "Proveedores personalizados (hasta 10 por categoría)"
            font.bold: true; color: "white"
        }
        QQC2.Label {
            text: panel.sectionIndex === 5 ?
                "Elegí un servicio, editá el nombre y la dirección HTTPS, y marcá Habilitado para autorizar la apertura. Mail abre la bandeja con Enter sin texto; todavía no envía consultas. Actualizar prepara los campos; Aplicar guarda los cambios y la imagen." :
                "Los agregados por el usuario tienen nombre y URL propios. En Web, la URL debe ser HTTPS e incluir {query}. Las IA nuevas solo abren su página. Quitar los originales los oculta y se pueden restaurar."
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        RowLayout {
            visible: panel.sectionIndex === 3
            Layout.fillWidth: true
            spacing: 6
            QQC2.Button {
                Layout.fillWidth: true
                text: "Personalizados Web"
                highlighted: panel.customKind === 0
                onClicked: { panel.customKind = 0; panel.customEditorIndex = 0; panel.contentItem.contentY = 0 }
            }
            QQC2.Button {
                Layout.fillWidth: true
                text: "Personalizados IA"
                highlighted: panel.customKind === 1
                onClicked: { panel.customKind = 1; panel.customEditorIndex = 0; panel.contentItem.contentY = 0 }
            }
        }
        QQC2.Button {
            visible: panel.sectionIndex === 5 && panel.extrasFor("mail").length === 0
            Layout.fillWidth: true
            text: "Cargar Gmail, Yahoo Mail y Proton Mail"
            onClicked: {
                // Acción explícita para una lista existente vacía. No reemplazar
                // servicios personalizados ni reutilizar imágenes de IDs borrados.
                if (panel.extrasFor("mail").length !== 0) return
                const list=Slots.extras("mail",Extended.suggestedMail())
                let presentation=panel.settingsTarget.malvinaPresentation
                for (const entry of list) {
                    const result=Presentation.removeMode(presentation,entry.id)
                    if (!result.ok) { panel.feedback="Presentación ilegible; no se modificó."; return }
                    presentation=result.value
                }
                panel.settingsTarget.malvinaPresentation=presentation
                panel.settingsTarget.malvinaExtraMail=Extended.suggestedMail()
                panel.customEditorIndex=0
                panel.feedback="Servicios preparados, deshabilitados hasta tu autorización. Pulsá Aplicar."
            }
        }
        Repeater {
            model: panel.settingsTarget.malvinaExtendedSettingsAvailable ? ["web","ai","mail"] : ["web","ai"]
            delegate: ColumnLayout {
                required property string modelData
                visible: panel.sectionIndex === 5 ? modelData === "mail" :
                    panel.sectionIndex === 3 && modelData === (panel.customKind === 0 ? "web" : "ai")
                Layout.fillWidth: true
                spacing: 5
                QQC2.Label {
                    text: modelData === "web" ? "Añadir buscador Web" : modelData === "ai" ? "Añadir IA" : "Añadir correo web"
                    color: "white"; font.bold: true
                }
                QQC2.TextField {
                    id: extraName
                    Layout.fillWidth: true
                    maximumLength: 48
                    placeholderText: "Nombre descriptivo"
                }
                QQC2.TextField {
                    id: extraUrl
                    Layout.fillWidth: true
                    placeholderText: modelData === "web" ?
                        "https://ejemplo.com/search?q={query}" : "https://ejemplo.com/"
                }
                QQC2.Button {
                    Layout.fillWidth: true
                    text: "Agregar a " + (modelData === "web" ? "Web" : modelData === "ai" ? "IA" : "Mail")
                    onClicked: {
                        if (panel.addExtra(modelData,extraName.text,extraUrl.text)) {
                            extraName.text=""
                            extraUrl.text=""
                        }
                    }
                }
                QQC2.ComboBox {
                    Layout.fillWidth: true
                    visible: panel.extrasFor(modelData).length > 0
                    model: panel.extrasFor(modelData).map(function(p) { return p.name })
                    currentIndex: panel.customEditorIndex
                    onActivated: function(i) { panel.customEditorIndex = i }
                }
                Repeater {
                    model: panel.extrasFor(modelData)
                    delegate: ColumnLayout {
                        id: extraEditor
                        required property int index
                        required property var modelData
                        visible: index === panel.customEditorIndex
                        Layout.fillWidth: true
                        spacing: 3
                        QQC2.Label {
                            text: "Proveedor: " + extraEditor.modelData.name
                            color: "white"; font.bold: true
                        }
                        QQC2.TextField {
                            id: editName
                            Layout.fillWidth: true
                            text: extraEditor.modelData.name
                            maximumLength: 48
                        }
                        QQC2.TextField {
                            id: editUrl
                            Layout.fillWidth: true
                            text: extraEditor.modelData.url
                        }
                        QQC2.CheckBox {
                            id: extraEnabled
                            checked: extraEditor.modelData.enabled
                            text: extraEditor.modelData.id.indexOf("mail-") === 0 ?
                                "Habilitado · autorizar apertura del correo" : "Habilitado"
                        }
                        RowLayout {
                            QQC2.Button {
                                text: "Actualizar"
                                onClicked: panel.updateExtra(
                                    extraEditor.modelData.id.split("-")[0],
                                    extraEditor.modelData.id,editName.text,editUrl.text,extraEnabled.checked)
                            }
                            QQC2.Button {
                                text: "Quitar"
                                onClicked: panel.deleteExtra(
                                    extraEditor.modelData.id.split("-")[0],
                                    extraEditor.modelData.id)
                            }
                        }
                        Loader {
                            Layout.fillWidth: true
                            active: (panel.sectionIndex === 3 || panel.sectionIndex === 5) &&
                                extraEditor.visible &&
                                (panel.sectionIndex === 5 ? extraEditor.modelData.id.indexOf("mail-") === 0 :
                                 extraEditor.modelData.id.indexOf(panel.customKind === 0 ? "web-" : "ai-") === 0) &&
                                panel.settingsTarget.malvinaExtendedSettingsAvailable
                            sourceComponent: MalvinaProviderArtworkEditor {
                                settingsTarget: panel.settingsTarget
                                providerId: extraEditor.modelData.id
                                providerName: editName.text
                                availableIds: panel.providerChoices().map(p=>p.id)
                            }
                        }
                    }
                }
            }
        }
        QQC2.Label {
            text: panel.feedback
            visible: panel.feedback.length > 0
            color: "#ffe29a"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        QQC2.Label {
            text: "Tab recorre las categorías disponibles según su prioridad. Las flechas cambian proveedor; Enter confirma y después ejecuta."
            color: "#ddd6e8"; Layout.fillWidth: true; wrapMode: Text.WordWrap
        }
        }
        ColumnLayout {
            visible: panel.sectionIndex === 4 && panel.settingsTarget.malvinaExtendedSettingsAvailable
            Layout.fillWidth: true
            spacing: 8
            QQC2.Label {
                text: "Presentación de proveedores"
                font.bold: true
                color: "white"
            }
            QQC2.ComboBox {
                id: presentationProvider
                Layout.fillWidth: true
                model: panel.providerChoices()
                textRole: "name"
                valueRole: "id"
            }
            QQC2.ComboBox {
                Layout.fillWidth: true
                model: ["Icono y nombre (predeterminado)","Solo icono","Solo nombre"]
                currentIndex: Math.max(0,["both","icon","text"].indexOf(Presentation.modeFor(
                    panel.settingsTarget.malvinaPresentation,presentationProvider.currentValue)))
                enabled: presentationProvider.currentIndex >= 0
                onActivated: function(index) {
                    const result = Presentation.changeMode(panel.settingsTarget.malvinaPresentation,
                        presentationProvider.currentValue,["both","icon","text"][index],
                        panel.providerChoices().map(p=>p.id))
                    if (result.ok) {
                        panel.settingsTarget.malvinaPresentation=result.value
                        panel.feedback="Presentación preparada. Pulsá Aplicar."
                    } else panel.feedback="No se pudo editar la presentación guardada."
                }
            }
            QQC2.Label {
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
                color: "#ddd6e8"
                text: "Sin imagen personalizada se utiliza la inicial. Los modos y el encuadre son independientes por proveedor."
            }
            MalvinaProviderArtworkEditor {
                Layout.fillWidth: true
                settingsTarget: panel.settingsTarget
                providerId: String(presentationProvider.currentValue || "")
                providerName: presentationProvider.currentText
                availableIds: panel.providerChoices().map(p=>p.id)
            }
            QQC2.Label {
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
                color: "#ddd6e8"
                text: "Plasma SmartBar Islands es un proyecto independiente y no está afiliado a los proveedores de servicios disponibles."
            }
            QQC2.Label {
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
                color: "#ffe29a"
                text: panel.feedback
                visible: panel.feedback.length > 0
            }
        }
    }
}
