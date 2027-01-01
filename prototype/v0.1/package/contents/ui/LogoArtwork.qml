// Superficie para el logo de SO: imagen fija o GIF + encuadre no destructivo.
// La máscara se renderiza con QtQuick.Effects (Qt 6), sin exportar ni
// reescribir el archivo elegido por la persona.
import QtQuick
import QtQuick.Effects

Item {
    id: artwork
    property url imageUrl: ""
    property bool animateGif: false
    property bool animationAllowed: true
    // Opt-in only for the authorized small bundled animation; never cache arbitrary GIFs.
    property bool cacheBundledAnimation: false
    property string cropShape: "square" // square, circle, diamond, heart, star
    property string fitMode: "fit" // fit=encajar, crop=recortar, stretch=estirar/deformar
    property real zoom: 1.0
    // SO conserva exactamente su mínimo y desplazamiento históricos.
    property real minimumZoom: 1.0
    property bool allowUnderfillPan: false
    property int maximumDecodedSize: 0
    readonly property bool ready: animateGif ? animatedSource.status === Image.Ready : staticSource.status === Image.Ready
    property real panX: 0.0 // -1 a 1
    property real panY: 0.0
    property real imageRotation: 0.0 // grados, no modifica el archivo de origen
    readonly property bool loadError: animateGif
        ? animatedSource.status === Image.Error
        : staticSource.status === Image.Error

    // On fractional DPRs, retain the original texture lifecycle: detaching
    // and reattaching a mask can change edge sampling after resizing.
    readonly property bool maskRequired: cropShape !== "square"
    readonly property bool detachedMask: !maskRequired &&
        (Screen.devicePixelRatio === 1 || Screen.devicePixelRatio === 2)
    clip: true

    // El mismo recorte se aplica a una foto o a TODOS los cuadros del GIF.
    // Conservar fuente original: sólo se escala al renderizar, sin generar
    // archivo recortado ni bajar permanentemente su resolución.
    // En stretch Image.Stretch deforma la imagen en ambos ejes. El zoom
    // amplía la superficie ya deformada, sin volver a preservar su aspecto.
    Item {
        id: imageStage
        anchors.fill: parent

        Image {
            id: staticSource
            rotation: artwork.imageRotation
            source: !artwork.animateGif ? artwork.imageUrl : ""
            visible: !artwork.animateGif
            width: imageStage.width * Math.max(artwork.minimumZoom, artwork.zoom)
            height: imageStage.height * Math.max(artwork.minimumZoom, artwork.zoom)
            x: (imageStage.width - width) / 2 +
               artwork.panX * (artwork.allowUnderfillPan ? Math.abs(width - imageStage.width) : Math.max(0, width - imageStage.width)) / 2
            y: (imageStage.height - height) / 2 +
               artwork.panY * (artwork.allowUnderfillPan ? Math.abs(height - imageStage.height) : Math.max(0, height - imageStage.height)) / 2
            fillMode: artwork.fitMode === "stretch" ? Image.Stretch :
                (artwork.fitMode === "fit" ? Image.PreserveAspectFit : Image.PreserveAspectCrop)
            smooth: true
            asynchronous: true
        }

        Binding {
            target: staticSource
            property: "sourceSize"
            when: artwork.maximumDecodedSize > 0
            value: Qt.size(artwork.maximumDecodedSize,artwork.maximumDecodedSize)
        }
        AnimatedImage {
            id: animatedSource
            objectName: "logoAnimatedSource"
            rotation: artwork.imageRotation
            source: artwork.animateGif ? artwork.imageUrl : ""
            visible: artwork.animateGif
            width: imageStage.width * Math.max(artwork.minimumZoom, artwork.zoom)
            height: imageStage.height * Math.max(artwork.minimumZoom, artwork.zoom)
            x: (imageStage.width - width) / 2 +
               artwork.panX * (artwork.allowUnderfillPan ? Math.abs(width - imageStage.width) : Math.max(0, width - imageStage.width)) / 2
            y: (imageStage.height - height) / 2 +
               artwork.panY * (artwork.allowUnderfillPan ? Math.abs(height - imageStage.height) : Math.max(0, height - imageStage.height)) / 2
            fillMode: artwork.fitMode === "stretch" ? Image.Stretch :
                (artwork.fitMode === "fit" ? Image.PreserveAspectFit : Image.PreserveAspectCrop)
            smooth: true
            cache: artwork.cacheBundledAnimation && artwork.animateGif &&
                   artwork.imageUrl.toString() === Qt.resolvedUrl("assets/so-tropical.gif").toString()
            playing: visible && artwork.visible && artwork.animationAllowed
        }
    }

    ShaderEffectSource {
        id: renderedSource
        objectName: "logoRenderedSource"
        sourceItem: imageStage
        hideSource: true
        live: true
        // imageStage contains only images; no feedback dependency. Keep live
        // updates on actual content changes without continuous self-invalidation.
        recursive: false
        anchors.fill: parent
        visible: false
    }

    Canvas {
        id: shapeCanvas
        anchors.fill: parent
        visible: false
        renderTarget: Canvas.Image
        onWidthChanged: if (!artwork.detachedMask) requestPaint()
        onHeightChanged: if (!artwork.detachedMask) requestPaint()
        onPaint: {
            const ctx = getContext("2d")
            const w = width
            const h = height
            ctx.clearRect(0, 0, w, h)
            ctx.fillStyle = "white"
            ctx.beginPath()
            if (artwork.cropShape === "rounded") {
                ctx.roundedRect(0, 0, w, h, Math.min(12, h / 3), Math.min(12, h / 3))
            } else if (artwork.cropShape === "capsule") {
                ctx.roundedRect(0, 0, w, h, h / 2, h / 2)
            } else if (artwork.cropShape === "oval") {
                ctx.ellipse(0, 0, w, h)
            } else if (artwork.cropShape === "circle") {
                ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2)
            } else if (artwork.cropShape === "diamond") {
                ctx.moveTo(w / 2, 0)
                ctx.lineTo(w, h / 2)
                ctx.lineTo(w / 2, h)
                ctx.lineTo(0, h / 2)
            } else if (artwork.cropShape === "heart") {
                ctx.moveTo(w / 2, h * 0.94)
                ctx.bezierCurveTo(w * 0.18, h * 0.70, 0, h * 0.44,
                                  w * 0.09, h * 0.24)
                ctx.bezierCurveTo(w * 0.19, h * 0.01, w * 0.42, h * 0.09,
                                  w / 2, h * 0.27)
                ctx.bezierCurveTo(w * 0.64, h * 0.03, w * 0.85, h * 0.03,
                                  w * 0.94, h * 0.23)
                ctx.bezierCurveTo(w * 1.04, h * 0.46, w * 0.83, h * 0.73,
                                  w / 2, h * 0.94)
            } else if (artwork.cropShape === "star") {
                for (let i = 0; i < 10; i++) {
                    const angle = -Math.PI / 2 + i * Math.PI / 5
                    const radius = (i % 2 === 0 ? 0.49 : 0.22) * Math.min(w, h)
                    const px = w / 2 + Math.cos(angle) * radius
                    const py = h / 2 + Math.sin(angle) * radius
                    if (i === 0) ctx.moveTo(px, py)
                    else ctx.lineTo(px, py)
                }
            } else {
                ctx.rect(0, 0, w, h)
            }
            ctx.closePath()
            ctx.fill()
        }
        Connections {
            target: artwork
            function onCropShapeChanged() { if (!artwork.detachedMask) shapeCanvas.requestPaint() }
            function onDetachedMaskChanged() { if (!artwork.detachedMask) shapeCanvas.requestPaint() }
        }
    }

    ShaderEffectSource {
        // A rectangular crop needs no mask texture. Keep the exact scene
        // topology for the other shapes, including fractional scaling.
        id: maskTexture
        objectName: "logoMaskTexture"
        sourceItem: artwork.detachedMask ? null : shapeCanvas
        hideSource: !artwork.detachedMask
        live: !artwork.detachedMask
        anchors.fill: parent
        visible: false
    }

    MultiEffect {
        objectName: "logoCompositor"
        anchors.fill: parent
        source: renderedSource
        maskEnabled: artwork.maskRequired
        maskSource: artwork.detachedMask ? null : maskTexture
        autoPaddingEnabled: false
    }
}
