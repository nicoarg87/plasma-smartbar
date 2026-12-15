// SPDX-License-Identifier: MIT
import QtQuick

// Crossfade on the actual wallpaper surface, not a window overlay.
// At rest only one texture is loaded. No timers, polling or disk writes.
Item {
    id: surface
    property string request: ""
    property url assetRoot: ""
    property int imageFillMode: Image.PreserveAspectCrop
    property int activeIndex: -1
    property int loadingIndex: -1
    property int transitionMs: 0
    property string pendingRequest: ""
    property bool ready: false
    readonly property bool transitioning: loadingIndex >= 0
    readonly property string displayedTheme: activeIndex < 0 ? "" : layerAt(activeIndex).theme
    readonly property real incomingOpacity: loadingIndex < 0 ? 0 : layerAt(loadingIndex).opacity

    function layerAt(index) { return index === 0 ? layerA : layerB }
    function imageAt(index) { return index === 0 ? imageA : imageB }
    function decode(raw) {
        try {
            const value = JSON.parse(raw)
            if (!value || ["day","sunset","night"].indexOf(value.theme) < 0 ||
                !Number.isInteger(value.durationMs) || value.durationMs < 0 ||
                value.durationMs > 86400000) return null
            return value
        } catch (_) { return null }
    }
    function accept(raw) {
        const value = decode(raw)
        if (!value) return
        if (loadingIndex >= 0) {
            // Rollback restores the outgoing image immediately.
            if (activeIndex >= 0 && displayedTheme === value.theme) {
                animation.stop()
                const abandoned = loadingIndex
                loadingIndex = -1
                pendingRequest = ""
                layerAt(abandoned).opacity = 0
                imageAt(abandoned).source = ""
                return
            }
            if (layerAt(loadingIndex).theme === value.theme) return
            pendingRequest = raw
            return
        }
        if (displayedTheme === value.theme) return
        transitionMs = activeIndex < 0 ? 0 : value.durationMs
        loadingIndex = activeIndex === 0 ? 1 : 0
        const layer = layerAt(loadingIndex)
        layer.opacity = 0
        layer.theme = value.theme
        imageAt(loadingIndex).source = String(assetRoot) + value.theme + ".png"
        handleStatus(loadingIndex)
    }
    function handleStatus(index) {
        if (index !== loadingIndex || animation.running) return
        const image = imageAt(index)
        if (image.status === Image.Error) {
            console.warn("SmartBar wallpaper: no se pudo cargar la imagen entrante")
            loadingIndex = -1
            image.source = ""
            runPending()
        } else if (image.status === Image.Ready) {
            if (transitionMs === 0) finish()
            else {
                animation.target = layerAt(index)
                animation.duration = transitionMs
                animation.start()
            }
        }
    }
    function runPending() {
        const next = pendingRequest
        pendingRequest = ""
        if (next) Qt.callLater(function() { surface.accept(next) })
    }
    function finish() {
        if (loadingIndex < 0) return
        const previous = activeIndex
        const next = loadingIndex
        layerAt(next).opacity = 1
        activeIndex = next
        loadingIndex = -1
        if (previous >= 0 && previous !== next) {
            layerAt(previous).opacity = 0
            imageAt(previous).source = ""
        }
        runPending()
    }

    Rectangle { anchors.fill: parent; color: "black" }
    Item {
        id: layerA
        property string theme: ""
        anchors.fill: parent
        opacity: 0
        z: surface.loadingIndex === 0 ? 2 : 1
        Rectangle { anchors.fill: parent; color: "black" }
        Image {
            id: imageA
            anchors.fill: parent
            asynchronous: true
            cache: false
            fillMode: surface.imageFillMode
            onStatusChanged: surface.handleStatus(0)
        }
    }
    Item {
        id: layerB
        property string theme: ""
        anchors.fill: parent
        opacity: 0
        z: surface.loadingIndex === 1 ? 2 : 1
        Rectangle { anchors.fill: parent; color: "black" }
        Image {
            id: imageB
            anchors.fill: parent
            asynchronous: true
            cache: false
            fillMode: surface.imageFillMode
            onStatusChanged: surface.handleStatus(1)
        }
    }
    NumberAnimation {
        id: animation
        property: "opacity"
        from: 0
        to: 1
        easing.type: Easing.Linear
        onFinished: surface.finish()
    }
    onRequestChanged: if (ready) accept(request)
    Component.onCompleted: { ready = true; accept(request) }
}
