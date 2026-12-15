// SPDX-License-Identifier: MIT
// Pictogramas geométricos originales, sin recursos gráficos de marcas.
import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts

QQC2.Button {
    id: tab
    property int category: 1
    property bool selected: false
    property bool canReorder: true
    property color selectionColor: "#9be8ff"
    property real dragOffset: 0
    readonly property bool dragging: move.active
    signal reorderRequested(real delta)
    text: category === 1 ? "Web" : category === 2 ? "IA" : "Mail"
    Accessible.name: text
    Accessible.description: selected ? "Seleccionada" : ""
    padding: 2
    background: Rectangle {
        radius: 5
        color: tab.selected ? "#405c85a5" : (tab.hovered ? "#20ffffff" : "#09000000")
        border.width: tab.selected ? 2 : 1
        border.color: tab.selected ? tab.selectionColor : "#406b8499"
    }
    contentItem: Item {
        ColumnLayout {
        anchors.centerIn: parent
        width: parent.width
        spacing: 1
        Canvas {
            id: pictogram
            Layout.alignment: Qt.AlignHCenter
            Layout.preferredWidth: 20
            Layout.preferredHeight: 20
            onPaint: {
                const c = getContext("2d")
                c.clearRect(0,0,width,height)
                c.strokeStyle = "#eaf7ff"
                c.lineWidth = 1.25
                c.lineCap = "round"
                c.lineJoin = "round"
                c.beginPath()
                if (tab.category === 1) {
                    c.arc(10,10,8,0,Math.PI*2)
                    c.moveTo(2,10); c.lineTo(18,10)
                    c.moveTo(10,2); c.bezierCurveTo(4,6,4,14,10,18)
                    c.moveTo(10,2); c.bezierCurveTo(16,6,16,14,10,18)
                } else if (tab.category === 3) {
                    c.rect(2,4,16,12)
                    c.moveTo(2,5); c.lineTo(10,11); c.lineTo(18,5)
                } else {
                    c.moveTo(10,4)
                    c.bezierCurveTo(6,0,2,4,4,7)
                    c.bezierCurveTo(0,9,2,14,5,14)
                    c.bezierCurveTo(5,18,9,19,10,16)
                    c.bezierCurveTo(11,19,15,18,15,14)
                    c.bezierCurveTo(18,14,20,9,16,7)
                    c.bezierCurveTo(18,4,14,0,10,4)
                    c.lineTo(10,16)
                    c.moveTo(4,7); c.quadraticCurveTo(8,7,8,10)
                    c.moveTo(16,7); c.quadraticCurveTo(12,7,12,10)
                    c.moveTo(5,14); c.lineTo(7,12)
                    c.moveTo(15,14); c.lineTo(13,12)
                }
                c.stroke()
            }
            Connections {
                target: tab
                function onCategoryChanged() { pictogram.requestPaint() }
            }
        }
        Text {
            Layout.fillWidth: true
            text: tab.text
            color: "#eaf7ff"
            font.pixelSize: 12
            font.bold: tab.selected
            horizontalAlignment: Text.AlignHCenter
        }
        }
    }
    transform: Translate { x: tab.dragOffset }
    QQC2.ToolTip.visible: hovered
    QQC2.ToolTip.text: canReorder ? "Arrastrá para cambiar prioridad" :
        "Mail permanece al final hasta verificar búsqueda de correo"
    DragHandler {
        id: move
        enabled: tab.canReorder
        target: null
        xAxis.enabled: true
        yAxis.enabled: false
        onTranslationChanged: if (active) tab.dragOffset = translation.x
        onActiveChanged: {
            if (!active) {
                const delta = tab.dragOffset
                tab.dragOffset = 0
                if (Math.abs(delta) > 18) tab.reorderRequested(delta)
            }
        }
    }
}
