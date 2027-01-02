import QtQuick

// Superficie triangular aislada; no altera la geometría ni los controles del host.
Canvas {
    id: canvas
    required property var host
    // Only the exposed geometry needs a new texture. On reveal, paint
    // the current state rather than replaying updates from the hidden shape.
    function requestVisiblePaint() { if (visible) requestPaint() }
                visible: host.soledadShape === "leftTip"
                onWidthChanged: requestVisiblePaint()
                onHeightChanged: requestVisiblePaint()
                onVisibleChanged: if (visible) requestVisiblePaint()
                Connections {
                    target: host
                    function onDisplaySoledadColorChanged() { canvas.requestVisiblePaint() }
                    // Paint the displayed palette, not the saved/preview target.
                    // Unused gradient stops cannot change the current texture.
                    function onDisplaySoledadGradientEndChanged() { if (host.soledadGradientEnabled) canvas.requestVisiblePaint() }
                    function onDisplaySoledadGradientThirdChanged() { if (host.soledadGradientEnabled && host.soledadGradientColorCount === 3) canvas.requestVisiblePaint() }
                    function onSoledadGradientEnabledChanged() { canvas.requestVisiblePaint() }
                    function onSoledadGradientColorCountChanged() { if (host.soledadGradientEnabled) canvas.requestVisiblePaint() }
                    function onSoledadGradientDirectionChanged() { if (host.soledadGradientEnabled) canvas.requestVisiblePaint() }
                    function onGradientBreathingFactorChanged() {
                        // At exactly zero fill opacity, phase cannot change the pixels.
                        // Opacity changes and reveal already invalidate the texture.
                        if (host.soledadGradientEnabled && host.soledadOpacity !== 0) canvas.requestVisiblePaint()
                    }
                    function onSoledadOpacityChanged() { canvas.requestVisiblePaint() }
                    function onSoledadShapeChanged() { canvas.requestVisiblePaint() }
                }
                onPaint: {
                    if (width <= 0 || height <= 0 || !visible) return
                    const ctx = getContext("2d")
                    ctx.reset()
                    ctx.beginPath()
                    ctx.moveTo(1, height / 2)
                    ctx.lineTo(24, 1)
                    ctx.lineTo(width - 1, 1)
                    ctx.lineTo(width - 1, height - 1)
                    ctx.lineTo(24, height - 1)
                    ctx.closePath()
                    if (host.soledadGradientEnabled) {
                        const dir = host.soledadGradientDirection
                        const g = ctx.createLinearGradient(
                            dir === "leftRight" ? 0 : dir === "rightLeft" ? width : 0,
                            dir === "topBottom" ? 0 : dir === "bottomTop" ? height : 0,
                            dir === "leftRight" ? width : dir === "rightLeft" ? 0 : 0,
                            dir === "topBottom" ? height : dir === "bottomTop" ? 0 : 0)
                        g.addColorStop(0, Qt.rgba(host.displaySoledadColor.r, host.displaySoledadColor.g,
                                                  host.displaySoledadColor.b, host.soledadOpacity * host.gradientBreathingFactor))
                        if (host.soledadGradientColorCount === 3) {
                            g.addColorStop(0.5, Qt.rgba(host.displaySoledadGradientEnd.r,
                                host.displaySoledadGradientEnd.g, host.displaySoledadGradientEnd.b,
                                host.soledadOpacity * host.gradientBreathingFactor))
                            g.addColorStop(1, Qt.rgba(host.displaySoledadGradientThird.r,
                                host.displaySoledadGradientThird.g, host.displaySoledadGradientThird.b,
                                host.soledadOpacity * host.gradientBreathingFactor))
                        } else {
                            g.addColorStop(1, Qt.rgba(host.displaySoledadGradientEnd.r,
                                host.displaySoledadGradientEnd.g, host.displaySoledadGradientEnd.b,
                                host.soledadOpacity * host.gradientBreathingFactor))
                        }
                        ctx.fillStyle = g
                    } else {
                        ctx.fillStyle = Qt.rgba(host.displaySoledadColor.r, host.displaySoledadColor.g,
                                                host.displaySoledadColor.b, host.soledadOpacity)
                    }
                    ctx.strokeStyle = "#4e8499"
                    ctx.lineWidth = 1
                    ctx.fill()
                    ctx.stroke()
                }
            }
