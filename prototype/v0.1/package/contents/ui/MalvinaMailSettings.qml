// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import "MalvinaSlots.js" as Slots
import "MalvinaExtended.js" as Extended
import "MalvinaPresentation.js" as Presentation

ColumnLayout {
    id: mail
    required property var settingsTarget
    required property var availableIds
    readonly property var entries: Slots.extras("mail",settingsTarget.malvinaExtraMail)
    property string selectedId: ""
    readonly property var selected: entries.find(x=>x.id===selectedId) || null
    property string feedback: ""
    spacing: 8
    function select(id) {
        selectedId=id
    }
    function addResult(result) {
        if (!result.ok) { feedback=result.reason; return false }
        if (result.added !== false) {
            const clean=Presentation.removeMode(settingsTarget.malvinaPresentation,result.id)
            if (!clean.ok) { feedback="Presentación ilegible; no se modificó."; return false }
            settingsTarget.malvinaPresentation=clean.value
            settingsTarget.malvinaExtraMail=result.value
        }
        select(result.id)
        feedback="Servicio seleccionado. Habilitá los que quieras usar y pulsá Aplicar."
        return true
    }
    function update(id,name,url,enabled) {
        const result=Slots.update("mail",settingsTarget.malvinaExtraMail,id,name,url,enabled)
        if (!result.ok) { feedback=result.reason; return false }
        settingsTarget.malvinaExtraMail=result.value
        feedback="Cambios preparados. Pulsá Aplicar."
        return true
    }
    QQC2.Label { text: "Servicios de correo"; font.bold: true; color: "white" }
    QQC2.Label {
        Layout.fillWidth: true; wrapMode: Text.WordWrap; color: "#ddd6e8"
        text: "Habilitá todos los servicios que quieras. Seleccionar uno solo abre su configuración; no reemplaza los demás. Mail abre el sitio sin transmitir consultas."
    }
    Repeater {
        model: mail.entries
        delegate: RowLayout {
            required property var modelData
            Layout.fillWidth: true
            QQC2.CheckBox {
                text: modelData.name
                checked: modelData.enabled
                Layout.fillWidth: true
                Accessible.name: modelData.name + " · autorizar apertura del correo"
                onToggled: mail.update(modelData.id,modelData.name,modelData.url,checked)
            }
            QQC2.Button {
                text: "Editar"
                highlighted: mail.selectedId === modelData.id
                onClicked: mail.select(modelData.id)
            }
        }
    }
    RowLayout {
        Layout.fillWidth: true
        QQC2.ComboBox {
            id: suggestions
            Layout.fillWidth: true
            model: Slots.extras("mail",Extended.suggestedMail())
            textRole: "name"
            valueRole: "id"
        }
        QQC2.Button {
            text: "Agregar o editar"
            onClicked: mail.addResult(Extended.addSuggestedMail(mail.settingsTarget.malvinaExtraMail,suggestions.currentValue))
        }
    }
    QQC2.TextField { id: newName; Layout.fillWidth: true; maximumLength: 48; placeholderText: "Otro correo: nombre" }
    QQC2.TextField { id: newUrl; Layout.fillWidth: true; placeholderText: "https://ejemplo.com/" }
    QQC2.Button {
        text: "Agregar otro correo"
        onClicked: {
            if (mail.addResult(Slots.add("mail",mail.settingsTarget.malvinaExtraMail,newName.text,newUrl.text,""))) {
                newName.clear(); newUrl.clear()
            }
        }
    }
    Loader {
        Layout.fillWidth: true
        active: mail.selected !== null
        sourceComponent: ColumnLayout {
            Layout.fillWidth: true
            QQC2.Label { text: "Editar " + (mail.selected ? mail.selected.name : ""); color: "white"; font.bold: true }
            QQC2.TextField {
                Layout.fillWidth: true
                text: mail.selected ? mail.selected.name : ""
                maximumLength: 48
                onEditingFinished: if (mail.selected && text !== mail.selected.name)
                    mail.update(mail.selected.id,text,mail.selected.url,mail.selected.enabled)
            }
            QQC2.TextField {
                Layout.fillWidth: true
                text: mail.selected ? mail.selected.url : ""
                onEditingFinished: if (mail.selected && text !== mail.selected.url)
                    mail.update(mail.selected.id,mail.selected.name,text,mail.selected.enabled)
            }
            MalvinaProviderArtworkEditor {
                settingsTarget: mail.settingsTarget
                providerId: mail.selectedId
                providerName: mail.selected ? mail.selected.name : ""
                availableIds: mail.availableIds
            }
            QQC2.Button {
                text: "Quitar este servicio"
                onClicked: {
                    const id=mail.selectedId
                    const clean=Presentation.removeMode(mail.settingsTarget.malvinaPresentation,id)
                    if (!clean.ok) { mail.feedback="Presentación ilegible; no se modificó."; return }
                    mail.selectedId=""
                    mail.settingsTarget.malvinaPresentation=clean.value
                    mail.settingsTarget.malvinaExtraMail=Slots.remove("mail",mail.settingsTarget.malvinaExtraMail,id)
                    mail.feedback="Servicio quitado. Pulsá Aplicar."
                }
            }
        }
    }
    QQC2.Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; color: "#ffe29a"; text: mail.feedback; visible: text.length > 0 }
}
