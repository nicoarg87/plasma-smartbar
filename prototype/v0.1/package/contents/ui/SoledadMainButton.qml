import QtQuick
import QtQuick.Controls as QQC2

// Botón SO: conservamos clic izquierdo/derecho, pulsación larga y apariencia.
IslandButton {
    id: button
    required property var host
    required property var islandTarget
    required property var launcherPopup
                    text: host.soLogoMode === "text" ? host.soTextLabel : "SO"
                    Accessible.name: "SO — Lanzador y ventanas abiertas"
                    Accessible.description: host.soLeftClickOpensLauncher ? "Activar: lanzador de aplicaciones. Clic derecho: ventanas abiertas." : "Activar: ventanas abiertas. Clic derecho: lanzador de aplicaciones."
                    customTextMode: host.soLogoMode === "text"
                    customTextColor: host.displaySoTextColor
                    customTextBackground: host.displaySoTextBackground
                    customTextBackgroundOpacity: host.soTextBackgroundOpacity
                    customTextFontFamily: host.soTextFontFamily
                    customTextFontSize: host.soTextFontSize
                    customTextBold: host.soTextBold
                    customTextBackgroundImage: host.soTextBackgroundImage
                    accent: true
                    artworkSurfaceExposed: host.soledadSurfaceExposed
                    activityCount: host.soWindowCount
                    activityEffect: host.soActivityStyle
                    activityColor: host.displaySoActivityColor
                    activityStroke: host.soActivityStroke
                    activityMotionAllowed: host.soActivityMotion
                    activityOrbitSpeed: host.soActivityOrbitSpeed
                    activityTrailPercent: host.soActivityTrailPercent
                    activityTrailStyle: host.soActivityTrailStyle
                    activityGlowColor: host.displaySoActivityGlowColor
                    activityGlowIntensity: host.soActivityGlowIntensity
                    activityGlowSpread: host.soActivityGlowSpread
                    activityPulseSpeed: host.soActivityPulseSpeed
                    activityPulseDepth: host.soActivityPulseDepth
                    activityUseExternalPulse: host.sharedBreathingActive
                    activityExternalPulsePhase: host.sharedBreathingPhase
                    activityGlowGradient: host.soActivityGlowGradient
                    activityShowWhenEmpty: host.soActivityShowWhenEmpty
                    activityShowWhenOpen: host.soActivityShowWhenOpen
                    iconSource: host.activeSoLogo
                    iconAnimated: host.activeSoLogoIsGif
                    iconCacheBundledAnimation: host.soLogoMode === "default"
                    // Durante la demostración el logo de fondo queda oculto;
                    // no reproducir un segundo GIF innecesariamente.
                    iconAnimationEnabled: host.soLogoAnimate && !host.barColorPreviewActive
                    clockVisible: host.soClockVisible
                    clockPhase: host.soClockPhase
                    clockTime: host.soClockTime
                    clockDate: host.soClockDate
                    clockFontFamily: host.soClockFontFamily
                    clockFontSize: host.soClockFontSize
                    clockTextColor: host.displaySoClockTextColor
                    iconShape: host.soLogoShape
                    iconFitMode: host.soLogoFitMode
                    iconZoom: host.soLogoZoom
                    iconPanX: host.soLogoPanX
                    iconPanY: host.soLogoPanY
                    iconRotation: host.soLogoRotation
                    frameShape: host.soButtonFrameShape
                    preferredButtonHeight: Math.max(30, islandTarget.height - 10)
                    preferredButtonWidth: host.soButtonFrameShape === "square"
                        ? Math.max(40, islandTarget.height - 8)
                        : Math.max(44, host.soButtonWidth)

                    // Clic corto: por defecto lanzador de apps; la opción
                    // inversa muestra ventanas abiertas. Mantener ~400 ms
                    // conserva el lanzador sin disparar el clic al soltar.
                    onPressed: {
                        host.soHoldTriggered = false
                        host.soLauncherOpenOnLeftPress = launcherPopup.visible &&
                            host.installedLauncherSource === "so"
                        soHoldTimer.restart()
                    }
                    onReleased: soHoldTimer.stop()
                    onCanceled: soHoldTimer.stop()
                    onClicked: {
                        soHoldTimer.stop()
                        if (!host.soHoldTriggered) {
                            host.triggerSOButton(true, host.soLauncherOpenOnLeftPress)
                        }
                        host.soLauncherOpenOnLeftPress = false
                        host.soHoldTriggered = false
                    }
                    Timer {
                        id: soHoldTimer
                        interval: 400
                        repeat: false
                        onTriggered: {
                            host.soHoldTriggered = true
                            host.openInstalledLauncher("so")
                        }
                    }

                    // Derecho sobre SO usa la acción configurada, por
                    // defecto ventanas abiertas. Las preferencias siguen
                    // exclusivamente en los seis puntos de Soledad.
                    Keys.onPressed: function(event) {
                        if (event.key === Qt.Key_Menu ||
                            (event.key === Qt.Key_F10 &&
                             (event.modifiers & Qt.ShiftModifier))) {
                            host.triggerSOButton(false)
                            event.accepted = true
                        }
                    }
                    MouseArea {
                        id: soInput
                        anchors.fill: parent
                        z: 21
                        acceptedButtons: Qt.RightButton | Qt.MiddleButton
                        hoverEnabled: true
                        scrollGestureEnabled: false
                        onExited: {
                            if (quickWheel.item) quickWheel.item.reset()
                        }
                        onWheel: function(event) {
                            // Hit testing is already done by this MouseArea.
                            // Do not require Button.hovered or an extra WheelHandler.
                            if (!quickWheel.item || pressed || button.down) {
                                event.accepted = false
                                return
                            }
                            event.accepted = quickWheel.item.handleWheel(event.angleDelta.y)
                        }
                        onPressed: function(mouse) {
                            if (mouse.button !== Qt.RightButton) return
                            host.soLauncherOpenOnRightPress = launcherPopup.visible &&
                                host.installedLauncherSource === "so"
                        }
                        onClicked: function(mouse) {
                            if (mouse.button === Qt.MiddleButton) {
                                if (!button.down && host.showDesktopToggle !== null)
                                    host.showDesktopToggle()
                                return
                            }
                            host.triggerSOButton(false, host.soLauncherOpenOnRightPress)
                            host.soLauncherOpenOnRightPress = false
                        }
                    }

                    Loader {
                        id: quickWheel
                        anchors.fill: parent
                        z: 20
                        active: button.host.quickTaskCycle !== null &&
                                button.host.realTaskActivationEnabled
                        sourceComponent: SoledadQuickTaskWheel {
                            host: button.host
                            pointerInside: soInput.containsMouse
                        }
                    }
                    // Mantener el tooltip visual desactivado; Accessible.description
                    // conserva la descripción de ambas acciones.
                    QQC2.ToolTip.visible: false
                }
