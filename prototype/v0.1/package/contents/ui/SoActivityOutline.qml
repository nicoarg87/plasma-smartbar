// Borde de actividad del botón SO; fuera del contorno del logo.
// El Canvas coincide con el botón SO; el temporizador se activa
// solo cuando el estado configurado permite mostrar el borde móvil.
import QtQuick

Canvas {
    id: outline
    property string shape: "square"
    // Desplazamiento del trazo respecto al Canvas. Se mantienen los
    // márgenes históricos del botón SO; las fichas usan borde exterior.
    property real borderMarginX: 14
    property real borderMarginY: 11
    property real taskCornerRadius: 7
    property color accentColor: "#35d7ff"
    property real strokeSize: 1.0
    property string effectStyle: "steady" // off, steady, orbit, glow, breathe, orbitGlow
    property bool activeForState: false
    property bool allowMotion: true
    // Velocidad en vueltas/segundo, longitud de la estela en % del borde.
    property real orbitSpeed: 1.0
    property int trailPercent: 22
    property string trailStyle: "solid" // solid, dotted, dashed
    // Efecto luminoso siempre sin tocar el GIF ni la geometría.
    property color glowColor: "#ffab52"
    property real glowIntensity: 0.7
    property real glowSpread: 5
    property real pulseSpeed: 0.6
    property real pulseDepth: 0.7 // 0 sin variación, 1 fuerte contraste
    property bool glowGradient: true
    property real phase: 0
    property real pulsePhase: 0
    property bool useExternalPulse: false
    property real externalPulsePhase: 0

    // La política de mostrar con/sin ventanas la calcula IslandButton.
    readonly property bool enabledEffect: activeForState && effectStyle !== "off"
    readonly property bool orbiting: effectStyle === "orbit" || effectStyle === "orbitGlow"
    readonly property bool pulsing: effectStyle === "breathe"
    // With zero depth or intensity the pulse phase cannot change any stroke.
    // Keep advancing local phase to preserve the animation on re-enabling it.
    readonly property bool pulseAffectsPixels: pulsing && allowMotion && pulseDepth > 0 && glowIntensity > 0
    readonly property bool glows: effectStyle === "glow" || pulsing || effectStyle === "orbitGlow"
    readonly property bool moving: enabledEffect && allowMotion && (orbiting || (pulsing && !useExternalPulse))
    visible: enabledEffect
    antialiasing: true
    renderTarget: Canvas.Image

    // Cache only phase-independent halo data. Theme edits invalidate this
    // binding; phase, intensity, spread and geometry do not rebuild it.
    readonly property var haloLayers: glows ? buildHaloLayers(accentColor, glowColor, glowGradient) : []

    // La fase solo desplaza los guiones. Perímetro y patrón dependen de
    // geometría y estilo; no reconstruirlos en cada repintado orbital.
    readonly property var orbitGeometry: orbiting && allowMotion && enabledEffect && width >= 6 && height >= 6
        ? buildOrbitGeometry() : null

    function buildHaloLayers(accent, glow, gradient) {
        const layers = []
        const steps = 9
        for (let i = steps - 1; i >= 0; --i) {
            const t = i / (steps - 1)
            const falloff = (1 - t) * (1 - t)
            layers.push({
                t: t,
                falloff: 0.10 + 0.48 * falloff,
                lineWidth: 1.8 + 1.7 * (1 - t),
                r: gradient ? accent.r * (1-t) + glow.r*t : glow.r,
                g: gradient ? accent.g * (1-t) + glow.g*t : glow.g,
                b: gradient ? accent.b * (1-t) + glow.b*t : glow.b
            })
        }
        return layers
    }

    function traceShape(ctx, margin, marginY) {
        const w = width
        const h = height
        const minSize = Math.min(w, h)
        const insetY = marginY === undefined ? margin : marginY
        const left = margin
        const top = insetY
        const right = w - margin
        const bottom = h - insetY
        ctx.beginPath()
        if (shape === "taskRounded") {
            const radius = Math.min(taskCornerRadius, (bottom - top) / 2)
            ctx.roundedRect(left, top, right-left, bottom-top, radius, radius)
        } else if (shape === "taskSquare") {
            ctx.rect(left, top, right-left, bottom-top)
        } else if (shape === "rounded") {
            const radius = Math.min(12, (bottom - top) / 3)
            ctx.roundedRect(left, top, right-left, bottom-top, radius, radius)
        } else if (shape === "capsule") {
            const radius = (bottom - top) / 2
            ctx.roundedRect(left, top, right-left, bottom-top, radius, radius)
        } else if (shape === "oval") {
            ctx.ellipse(left, top, right-left, bottom-top)
        } else if (shape === "circle") {
            ctx.arc(w/2, h/2, minSize/2 - margin, 0, Math.PI * 2)
        } else if (shape === "diamond") {
            ctx.moveTo(w/2, top)
            ctx.lineTo(right, h/2)
            ctx.lineTo(w/2, bottom)
            ctx.lineTo(left, h/2)
        } else if (shape === "heart") {
            const rw = right - left
            const rh = bottom - top
            ctx.moveTo(w/2, top + rh*0.95)
            ctx.bezierCurveTo(left + rw*0.18, top + rh*0.70,
                              left, top + rh*0.44,
                              left + rw*0.09, top + rh*0.24)
            ctx.bezierCurveTo(left + rw*0.19, top + rh*0.01,
                              left + rw*0.42, top + rh*0.09,
                              w/2, top + rh*0.27)
            ctx.bezierCurveTo(left + rw*0.64, top + rh*0.03,
                              left + rw*0.85, top + rh*0.03,
                              left + rw*0.94, top + rh*0.23)
            ctx.bezierCurveTo(left + rw*1.04, top + rh*0.46,
                              left + rw*0.83, top + rh*0.73,
                              w/2, top + rh*0.95)
        } else if (shape === "star") {
            for (let i = 0; i < 10; i++) {
                const angle = -Math.PI/2 + i*Math.PI/5
                const radius = (i%2 === 0 ? 0.48 : 0.22) * (minSize - 2*margin)
                const px = w/2 + Math.cos(angle)*radius
                const py = h/2 + Math.sin(angle)*radius
                if (i === 0) ctx.moveTo(px, py)
                else ctx.lineTo(px, py)
            }
        } else {
            ctx.rect(left, top, right-left, bottom-top)
        }
        ctx.closePath()
    }

    onShapeChanged: requestPaint()
    onBorderMarginXChanged: requestPaint()
    onBorderMarginYChanged: requestPaint()
    onTaskCornerRadiusChanged: requestPaint()
    onAccentColorChanged: requestPaint()
    onStrokeSizeChanged: requestPaint()
    onEffectStyleChanged: requestPaint()
    onActiveForStateChanged: requestPaint()
    onAllowMotionChanged: requestPaint()
    onOrbitSpeedChanged: requestPaint()
    onTrailPercentChanged: requestPaint()
    onTrailStyleChanged: requestPaint()
    onGlowColorChanged: requestPaint()
    onGlowIntensityChanged: requestPaint()
    onGlowSpreadChanged: requestPaint()
    onPulseSpeedChanged: requestPaint()
    onPulseDepthChanged: requestPaint()
    onUseExternalPulseChanged: requestPaint()
    onExternalPulsePhaseChanged: if (useExternalPulse && pulseAffectsPixels && visible) requestPaint()
    onVisibleChanged: if (visible) requestPaint()
    onAvailableChanged: if (available && visible) requestPaint()
    onGlowGradientChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()

    // ~30 repintados por segundo SOLO en el estado habilitado por la
    // configuración. Si se apaga el efecto o no corresponde al estado,
    // el temporizador no corre (aunque haya cero ventanas).
    Timer {
        interval: 50 // 20 fps máximo solo cuando el efecto lo necesita
        repeat: true
        running: outline.moving && outline.visible
        onTriggered: {
            if (outline.orbiting) {
                const speed = Math.max(0.1, Math.min(3, outline.orbitSpeed))
                outline.phase = (outline.phase + speed * interval / 1000) % 1
            }
            if (outline.pulsing) {
                const speed = Math.max(0.1, Math.min(3, outline.pulseSpeed))
                outline.pulsePhase = (outline.pulsePhase + speed * interval / 1000) % 1
            }
            if (outline.orbiting || outline.pulseAffectsPixels) outline.requestPaint()
        }
    }

    function perimeterForShape(margin) {
        const w = Math.max(1, width - 2 * margin)
        const h = Math.max(1, height - 2 * margin)
        const minSide = Math.min(w, h)
        if (shape === "circle") return Math.PI * minSide
        if (shape === "oval") {
            const a = w / 2
            const b = h / 2
            return Math.PI * (3 * (a + b) - Math.sqrt((3*a+b)*(a+3*b)))
        }
        if (shape === "diamond") return 2 * Math.hypot(w, h)
        if (shape === "star") {
            const outer = minSide * 0.48
            const inner = minSide * 0.22
            const side = Math.sqrt(outer*outer + inner*inner -
                                  2*outer*inner*Math.cos(Math.PI/5))
            return 10 * side
        }
        if (shape === "heart") return minSide * 3.2
        if (shape === "capsule" || shape === "rounded") {
            const radius = shape === "capsule" ? h/2 : Math.min(12, h/3)
            return 2 * (w + h - 4*radius) + 2*Math.PI*radius
        }
        return 2 * (w + h)
    }

    // Un solo patrón de guiones por vuelta: el segmento luminoso ocupa
    // trailPercent del contorno y el resto es un espacio transparente.
    // En punteado/guiones, dividir solo ese segmento en trozos discretos.
    function orbitDashPattern(perimeter, stroke) {
        const length = perimeter * Math.max(5, Math.min(85, trailPercent)) / 100
        const empty = perimeter - length
        if (trailStyle === "solid") return [length, empty]
        const dotted = trailStyle === "dotted"
        const mark = dotted ? Math.max(0.35, stroke * 0.45)
                            : Math.max(2, stroke * 4)
        const gap = dotted ? Math.max(2.5, stroke * 3.2)
                           : Math.max(2.5, stroke * 2.5)
        const pattern = []
        let left = length
        let count = 0
        while (left > 0.00001 && count < 150) {
            const segment = Math.min(mark, left)
            pattern.push(segment)
            left -= segment
            const interval = Math.min(gap, left)
            pattern.push(interval)
            left -= interval
            count++
        }
        // El último intervalo completa la vuelta sin duplicar la luz.
        pattern[pattern.length - 1] += empty
        return pattern
    }

    function buildOrbitGeometry() {
        const stroke = Math.max(0.5, Math.min(2, strokeSize))
        const margin = borderMarginX - stroke / 2 - 0.5
        const perimeter = perimeterForShape(margin)
        return { perimeter: perimeter, pattern: orbitDashPattern(perimeter, stroke) }
    }

    onPaint: {
        const ctx = getContext("2d")
        ctx.reset()
        ctx.clearRect(0, 0, width, height)
        if (!enabledEffect || width < 6 || height < 6) return

        const stroke = Math.max(0.5, Math.min(2, strokeSize))
        const intensity = Math.max(0, Math.min(1, glowIntensity))
        const spread = Math.max(1, Math.min(8, glowSpread))
        // IslandButton amplía este Canvas 8 px por lado. El contorno
        // queda alineado con el borde REAL de la imagen, no encogido
        // dentro de ella como ocurría con la versión anterior.
        // El logo real ocupa control.width-12 y control.height-6.
        // Este Canvas mide control.width+16 y control.height+16:
        // por eso requiere márgenes diferentes: 14 horizontal y 11 vertical.
        // El centro del trazo se ubica FUERA del borde de la imagen
        // (la imagen empieza a 14 px y 11 px dentro del Canvas).
        // Antes se sumaba medio trazo y podía verse sobre el GIF.
        const margin = borderMarginX - stroke / 2 - 0.5
        const marginY = borderMarginY - stroke / 2 - 0.5
        const depth = Math.max(0, Math.min(1, pulseDepth))
        const breathing = pulsing && allowMotion
            ? (1 - depth) + depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * (useExternalPulse ? externalPulsePhase : pulsePhase)))
            : 1

        ctx.save()
        ctx.lineJoin = "round"
        ctx.lineCap = "round"
        if (glows && intensity > 0) {
            // Resplandor exterior visible: capas más fuertes cerca del
            // icono y cada vez más débiles al alejarse de SO.
            // El segundo color no debe limitarse a una línea casi invisible.
            const layers = haloLayers
            for (let i = 0; i < layers.length; ++i) {
                const layer = layers[i]
                const alpha = Math.min(1, intensity * breathing * layer.falloff)
                ctx.strokeStyle = Qt.rgba(layer.r, layer.g, layer.b, alpha)
                ctx.lineWidth = layer.lineWidth
                traceShape(ctx, Math.max(0.8, margin - spread * layer.t),
                           Math.max(0.8, marginY - spread * layer.t))
                ctx.stroke()
            }
        }

        // El trazo central es más brillante que su halo exterior.
        const core = glows && !glowGradient ? glowColor : accentColor
        ctx.setLineDash([])
        ctx.strokeStyle = Qt.rgba(core.r, core.g, core.b,
                                  glows ? 0.05 + intensity * breathing * 0.95 :
                                  orbiting ? 0.32 : 0.92)
        ctx.lineWidth = stroke
        // The last halo already traces the core at t=0 unless clamped.
        // Context2D.stroke() and style changes preserve the current path.
        if (!(glows && intensity > 0 && margin >= 0.8 && marginY >= 0.8))
            traceShape(ctx, margin, marginY)
        ctx.stroke()

        if (orbiting && allowMotion) {
            const perimeter = orbitGeometry.perimeter
            ctx.setLineDash(orbitGeometry.pattern)
            ctx.lineDashOffset = -phase * perimeter
            if (glows && intensity > 0) {
                // La propia estela arrastra brillo con el color exterior.
                ctx.strokeStyle = Qt.rgba(glowColor.r, glowColor.g,
                                          glowColor.b, intensity * 0.65)
                ctx.lineWidth = stroke + 3
                ctx.stroke()
            }
            ctx.strokeStyle = accentColor
            ctx.lineWidth = Math.max(1, stroke)
            ctx.stroke()
            ctx.setLineDash([])
        }
        ctx.restore()
    }
}
