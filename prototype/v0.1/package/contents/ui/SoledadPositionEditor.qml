// Editor de anclajes de Soledad. Configura SOLO posiciones; no mueve ventanas KDE.
// Aparece a petición del usuario mediante el menú existente del agarre (seis puntos).
import QtQuick
import QtQuick.Window
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import "SoledadPositionProfiles.js" as PositionProfiles

QQC2.Dialog {
    id: editor
    title: "Posición de Soledad por aplicación"
    popupType: QQC2.Popup.Window
    width: Math.min(660, Screen.desktopAvailableWidth - 48)
    height: Math.min(760, Screen.desktopAvailableHeight - 48)
    padding: 12
    modal: false
    focus: true
    closePolicy: QQC2.Popup.CloseOnEscape | QQC2.Popup.CloseOnPressOutsideParent

    property var realTasksModel: null
    property string profilesJson: "{}"
    property real generalOffset: 0
    property real currentOffset: 0
    property real maxOffset: 0
    property string selectedId: ""
    property string selectedName: ""
    property real previousOffset: 0
    property bool changesSaved: false
    readonly property var savedProfiles: PositionProfiles.readProfiles(profilesJson)
    readonly property var savedIds: Object.keys(savedProfiles).sort()

    signal generalSaveRequested(real offset)
    signal previewRequested(real offset)
    signal saveRequested(string appId, real offset)
    signal removeRequested(string appId)

    function choose(id, name) {
        const valid = PositionProfiles.validAppId(String(id || ""))
        if (!valid) return
        selectedId = valid
        selectedName = String(name || valid)
        appIdField.text = valid
        positionSlider.value = Object.prototype.hasOwnProperty.call(savedProfiles, valid)
            ? PositionProfiles.clampOffset(savedProfiles[valid], maxOffset)
            : PositionProfiles.clampOffset(generalOffset, maxOffset)
    }
    function openFor(id, name) {
        defaultPosition.value = PositionProfiles.clampOffset(generalOffset, maxOffset)
        previousOffset = currentOffset
        changesSaved = false
        selectedId = ""
        selectedName = ""
        appIdField.text = ""
        positionSlider.value = PositionProfiles.clampOffset(currentOffset, maxOffset)
        if (PositionProfiles.validAppId(id)) choose(id, name)
        open()
    }
    onClosed: {
        // La vista previa no es una preferencia: cancelar recupera el lugar.
        if (!changesSaved) previewRequested(previousOffset)
    }

    contentItem: QQC2.ScrollView {
        id: editorScroll
        clip: true
        contentWidth: availableWidth
        QQC2.ScrollBar.horizontal.policy: QQC2.ScrollBar.AlwaysOff
        ColumnLayout {
        width: editorScroll.availableWidth
        spacing: 10
        QQC2.Label {
            text: "Posición predeterminada"
            font.bold: true
            Layout.fillWidth: true
        }
        QQC2.Label {
            text: "Referencia general: " + Math.round(editor.generalOffset) + " px desde la derecha. Los perfiles particulares se conservan."
            wrapMode: Text.WordWrap
            Layout.fillWidth: true
        }
        QQC2.SpinBox {
            id: defaultPosition
            Layout.fillWidth: true
            from: 0
            to: Math.max(0, Math.floor(editor.maxOffset))
            editable: true
        }
        QQC2.Button {
            text: "Aplicar posición predeterminada"
            Layout.fillWidth: true
            onClicked: {
                editor.previewRequested(editor.previousOffset)
                editor.generalSaveRequested(defaultPosition.value)
                editor.changesSaved = true
                editor.close()
            }
        }
        QQC2.ToolSeparator {
            orientation: Qt.Horizontal
            Layout.fillWidth: true
        }
        QQC2.Label {
            text: "Posiciones por aplicación"
            font.bold: true
            Layout.fillWidth: true
        }
        QQC2.Label {
            Layout.fillWidth: true
            text: "Elegí una aplicación abierta o un perfil guardado."
            wrapMode: Text.WordWrap
        }
        QQC2.Label {
            Layout.fillWidth: true
            text: "Aplicaciones abiertas"
            font.bold: true
        }
        QQC2.ScrollView {
            Layout.fillWidth: true
            Layout.preferredHeight: 112
            clip: true
            ListView {
                id: runningApps
                model: editor.realTasksModel
                spacing: 2
                clip: true
                delegate: QQC2.ItemDelegate {
                    required property var model
                    width: runningApps.width - 6
                    readonly property string appId: String(model.AppId || "")
                    text: String(model.AppName || appId) + " — " + Math.round(PositionProfiles.resolveForApp(editor.profilesJson, appId, true, editor.generalOffset, editor.maxOffset)) + " px"
                    enabled: PositionProfiles.validAppId(appId).length > 0
                    highlighted: editor.selectedId === appId
                    onClicked: editor.choose(appId, String(model.AppName || appId))
                }
            }
        }
        RowLayout {
            Layout.fillWidth: true
            QQC2.Label { text: "Perfiles guardados" }
            QQC2.ComboBox {
                Layout.fillWidth: true
                model: editor.savedIds.map(function(id) { return id + " — " + Math.round(editor.savedProfiles[id]) + " px" })
                enabled: editor.savedIds.length > 0
                onActivated: function(index) {
                    editor.choose(editor.savedIds[index], editor.savedIds[index])
                }
            }
        }
        QQC2.Label {
            text: "ID de aplicación (permite configurar una que no esté abierta)"
            wrapMode: Text.WordWrap
            Layout.fillWidth: true
        }
        QQC2.TextField {
            id: appIdField
            Layout.fillWidth: true
            placeholderText: "Ej.: org.kde.dolphin"
            onTextEdited: {
                editor.selectedId = PositionProfiles.validAppId(text)
                editor.selectedName = editor.selectedId
                positionSlider.value = PositionProfiles.resolveForApp(editor.profilesJson, editor.selectedId, true, editor.generalOffset, editor.maxOffset)
            }
        }
        QQC2.Label {
            Layout.fillWidth: true
            text: (Object.prototype.hasOwnProperty.call(editor.savedProfiles, editor.selectedId) ? "Personalizada · " : "Predeterminada · ") + "Posición horizontal: " + Math.round(positionSlider.value) +
                  " px desde el borde derecho"
            wrapMode: Text.WordWrap
        }
        QQC2.SpinBox {
            Layout.fillWidth: true
            from: 0
            to: Math.max(0, Math.floor(editor.maxOffset))
            editable: true
            value: Math.round(positionSlider.value)
            onValueModified: {
                positionSlider.value = value
                editor.previewRequested(value)
            }
        }
        QQC2.Slider {
            id: positionSlider
            Layout.fillWidth: true
            from: 0
            to: Math.max(0, editor.maxOffset)
            stepSize: 1
            onMoved: editor.previewRequested(value)
        }
        QQC2.Label {
            Layout.fillWidth: true
            wrapMode: Text.WordWrap
            text: "0 = extremo derecho. Arrastrá el control para previsualizar. " +
                  "Guardar crea una excepción solo para esta aplicación; " +
                  "las demás conservan la posición general."
        }
        RowLayout {
            Layout.fillWidth: true
            spacing: 6
            QQC2.Button {
                text: "Guardar para esta app"
                enabled: editor.selectedId.length > 0
                onClicked: {
                    editor.changesSaved = true
                    // Quitar previsualización temporal antes de aplicar el
                    // nuevo perfil; si la app está activa, KWin lo aplicará.
                    editor.previewRequested(editor.previousOffset)
                    editor.saveRequested(editor.selectedId, positionSlider.value)
                    editor.close()
                }
            }
            QQC2.Button {
                text: "Restablecer predeterminada"
                enabled: editor.selectedId.length > 0 &&
                    Object.prototype.hasOwnProperty.call(editor.savedProfiles, editor.selectedId)
                onClicked: {
                    editor.changesSaved = true
                    editor.previewRequested(editor.previousOffset)
                    editor.removeRequested(editor.selectedId)
                    editor.close()
                }
            }
            QQC2.Button {
                text: "Cancelar"
                onClicked: editor.close()
            }
        }
        }
    }
}
