// SPDX-License-Identifier: MIT
// Editor de Malvina: reutiliza LogoArtwork, no reescribe el archivo original.
import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import QtQuick.Dialogs
import "MalvinaPresentation.js" as Presentation

ColumnLayout {
    id: editor
    required property var settingsTarget
    required property string providerId
    required property string providerName
    required property var availableIds
    property string feedback: ""
    property int previewRevision: 0
    readonly property var backend: settingsTarget.malvinaIconBackend
    readonly property var artwork: Presentation.artworkFor(settingsTarget.malvinaPresentation,providerId)
    readonly property url previewUrl: {
        const revision=previewRevision
        return backend && artwork.imageKey ? backend.previewProviderIconUrl(artwork.imageKey) : ""
    }
    visible: backend !== null && providerId.length > 0
    onVisibleChanged: if (visible) previewRevision++
    function patch(values) {
        const result=Presentation.changeArtwork(settingsTarget.malvinaPresentation,
            providerId,values,availableIds)
        if (result.ok) {
            settingsTarget.malvinaPresentation=result.value
            feedback="Cambios preparados. Pulsá Aplicar."
            return true
        }
        feedback="No se pudo editar el encuadre."
        return false
    }
    FileDialog {
        id: picker
        title: "Elegir imagen local del proveedor"
        fileMode: FileDialog.OpenFile
        nameFilters: ["Imágenes estáticas (*.png *.jpg *.jpeg *.webp)"]
        onAccepted: {
            if (!editor.backend || !editor.providerId.length) return
            const result=editor.backend.stageProviderIcon(selectedFile)
            if (result.ok) {
                editor.patch({imageKey:result.key})
                editor.previewRevision++
            } else editor.feedback="Imagen no válida, demasiado grande o formato no disponible. No se modificó la imagen."
        }
    }
    QQC2.Label { text: "Icono personalizado · vista previa"; font.bold: true; color: "white" }
    Rectangle {
        Layout.alignment: Qt.AlignHCenter
        Layout.preferredWidth: 150
        Layout.preferredHeight: 150
        radius: editor.artwork.shape === "circle" ? width/2 : 3
        color: "#394258"
        border.color: "#798399"
        Loader {
            id: previewLoader
            anchors.fill: parent
            active: editor.visible && editor.previewUrl.toString().length > 0
            sourceComponent: LogoArtwork {
                imageUrl: editor.previewUrl
                cropShape: editor.artwork.shape
                fitMode: editor.artwork.fit
                zoom: editor.artwork.zoom
                panX: editor.artwork.panX
                panY: editor.artwork.panY
                minimumZoom: 0.5
                allowUnderfillPan: true
                maximumDecodedSize: 1024
            }
        }
        Text {
            anchors.centerIn: parent
            visible: !previewLoader.item || !previewLoader.item.ready
            text: Presentation.initial(editor.providerName)
            color: "#ffffff"; font.pixelSize: 50; font.bold: true
        }
        MouseArea {
            anchors.fill: parent
            enabled: previewLoader.item !== null && previewLoader.item.ready
            cursorShape: Qt.SizeAllCursor
            property real lastX: 0
            property real lastY: 0
            onPressed: function(mouse) { lastX=mouse.x; lastY=mouse.y }
            onPositionChanged: function(mouse) {
                if (!pressed) return
                editor.patch({panX:Math.max(-1,Math.min(1,editor.artwork.panX+(mouse.x-lastX)/75)),
                              panY:Math.max(-1,Math.min(1,editor.artwork.panY+(mouse.y-lastY)/75))})
                lastX=mouse.x; lastY=mouse.y
            }
        }
    }
    RowLayout {
        Layout.fillWidth: true
        QQC2.Button { text: "Elegir imagen local…"; onClicked: picker.open() }
        QQC2.Button {
            text: "Quitar imagen"
            enabled: editor.artwork.imageKey.length > 0
            onClicked: editor.patch({imageKey:""})
        }
    }
    QQC2.Label { text: "Forma"; color: "white" }
    QQC2.ComboBox {
        Layout.fillWidth: true
        model: ["Cuadrado","Círculo"]
        currentIndex: editor.artwork.shape === "circle" ? 1 : 0
        onActivated: function(i) { editor.patch({shape:["square","circle"][i]}) }
    }
    QQC2.Label { text: "Ajuste"; color: "white" }
    QQC2.ComboBox {
        Layout.fillWidth: true
        model: ["Encajar","Recortar","Estirar"]
        currentIndex: ["fit","crop","stretch"].indexOf(editor.artwork.fit)
        onActivated: function(i) { editor.patch({fit:["fit","crop","stretch"][i]}) }
    }
    RowLayout {
        Layout.fillWidth: true
        QQC2.Label { text: "Escala"; color: "white"; Layout.preferredWidth: 85 }
        QQC2.Slider {
            Layout.fillWidth: true
            from: 0.5; to: 4; stepSize: 0.05
            value: editor.artwork.zoom
            onMoved: editor.patch({zoom:value})
        }
        QQC2.Label { text: Math.round(editor.artwork.zoom*100)+"%"; color: "white" }
    }
    RowLayout {
        Layout.fillWidth: true
        QQC2.Label { text: "Horizontal"; color: "white"; Layout.preferredWidth: 85 }
        QQC2.Slider { Layout.fillWidth: true; from: -1; to: 1; stepSize: 0.01
            value: editor.artwork.panX; onMoved: editor.patch({panX:value}) }
    }
    RowLayout {
        Layout.fillWidth: true
        QQC2.Label { text: "Vertical"; color: "white"; Layout.preferredWidth: 85 }
        QQC2.Slider { Layout.fillWidth: true; from: -1; to: 1; stepSize: 0.01
            value: editor.artwork.panY; onMoved: editor.patch({panY:value}) }
    }
    QQC2.Button {
        text: "Restablecer encuadre"
        onClicked: editor.patch({fit:"fit",zoom:1,panX:0,panY:0})
    }
    QQC2.Label {
        Layout.fillWidth: true
        wrapMode: Text.WordWrap
        color: "#ddd6e8"
        text: "PNG/JPEG/WebP estáticos compatibles, máximo 10 MiB y 4096 × 4096. Se guarda una copia local de hasta 1024 × 1024 al aplicar. El original no se modifica. Respetá los derechos de terceros."
    }
    QQC2.Label {
        visible: editor.feedback.length > 0
        Layout.fillWidth: true
        color: "#ffe29a"; wrapMode: Text.WordWrap
        text: editor.feedback
    }
}
