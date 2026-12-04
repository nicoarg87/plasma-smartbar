// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2

// Own dialog inside the launcher surface. A separate native window would
// trigger the LayerShell host's focus-loss dismissal.
QQC2.Dialog {
    id: settings
    required property var actions
    property color surfaceColor: "#243542"
    property color surfaceEndColor: surfaceColor
    property color surfaceThirdColor: surfaceEndColor
    property int surfaceGradientCount: 2
    property bool surfaceGradientEnabled: false
    property string surfaceGradientDirection: "topBottom"
    property real surfaceOpacity: 1
    property real surfaceBreathingFactor: 1
    property color borderColor: "#91a7b2"
    property real borderOpacity: 1
    property real borderWidth: 1
    property string borderStyle: "solid"
    palette.windowText: "white"
    palette.buttonText: "white"
    palette.text: "white"
    palette.highlight: borderColor
    palette.highlightedText: "white"
    palette.base: surfaceColor
    palette.button: surfaceColor
    component ThemedSurface: IslandPopupSurface {
        baseColor: settings.surfaceColor
        endColor: settings.surfaceEndColor
        thirdColor: settings.surfaceThirdColor
        gradientColorCount: settings.surfaceGradientCount
        gradientEnabled: settings.surfaceGradientEnabled
        gradientDirection: settings.surfaceGradientDirection
        baseOpacity: settings.surfaceOpacity
        breathingFactor: settings.surfaceBreathingFactor
        opaqueAtMaximum: true
        outlineColor: settings.borderColor
        outlineOpacity: settings.borderOpacity
        outlineWidth: settings.borderWidth
        outlineStyle: settings.borderStyle
        cornerRadius: 10
    }
    popupType: QQC2.Popup.Item
    modal: true
    focus: true
    title: "Configuración de archivos"
    width: Math.max(0, Math.min(440, parent ? parent.width - 16 : 440))
    x: parent ? (parent.width - width) / 2 : 0
    y: parent ? Math.max(0, (parent.height - height) / 2) : 0
    padding: 14
    closePolicy: QQC2.Popup.CloseOnEscape
    onAboutToShow: {
        const index = managerPicker.indexOfValue(actions ? actions.manager : "default")
        managerPicker.currentIndex = index >= 0 ? index : 0
        previews.checked = actions ? actions.imagePreviewsEnabled : true
    }
    background: ThemedSurface {}
    header: QQC2.Label {
        padding: 14
        text: settings.title
        color: "white"
        font.bold: true
        font.pixelSize: 16
        wrapMode: Text.WordWrap
    }
    contentItem: ColumnLayout {
        spacing: 10
        QQC2.Label {
            text: "Gestor de archivos"
            color: "white"
            font.bold: true
        }
        QQC2.ComboBox {
            id: managerPicker
            Layout.fillWidth: true
            model: settings.actions ? settings.actions.managers : []
            textRole: "label"
            valueRole: "id"
            Accessible.name: "Gestor de archivos"
            popup.popupType: QQC2.Popup.Item
            background: ThemedSurface { cornerRadius: 6 }
            popup.background: ThemedSurface { cornerRadius: 6 }
        }
        QQC2.Label {
            Layout.fillWidth: true
            text: "Se utiliza para abrir ubicaciones, sin cambiar las preferencias de KDE."
            color: "white"
            wrapMode: Text.WordWrap
        }
        Rectangle {
            Layout.fillWidth: true
            height: 1
            color: settings.borderColor
            opacity: 0.4
        }
        QQC2.Label {
            text: "Privacidad"
            color: "white"
            font.bold: true
        }
        QQC2.CheckBox {
            id: previews
            Layout.fillWidth: true
            text: "Mostrar vistas previas de imágenes"
            palette.windowText: "white"
        }
        QQC2.Label {
            Layout.fillWidth: true
            text: "Al desactivar esta opción, no se cargan miniaturas ni ampliaciones de imágenes."
            color: "white"
            wrapMode: Text.WordWrap
        }
    }
    footer: RowLayout {
        spacing: 8
        Item { Layout.fillWidth: true }
        QQC2.Button {
            text: "Cancelar"
            background: ThemedSurface { cornerRadius: 6 }
            onClicked: settings.reject()
        }
        QQC2.Button {
            text: "Aplicar"
            background: ThemedSurface { cornerRadius: 6 }
            enabled: settings.actions !== null && managerPicker.currentIndex >= 0
            onClicked: {
                settings.actions.manager = managerPicker.currentValue
                settings.actions.imagePreviewsEnabled = previews.checked
                settings.accept()
            }
        }
    }
}
