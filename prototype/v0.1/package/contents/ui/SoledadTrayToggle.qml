import QtQuick
import QtQuick.Controls as QQC2

// Interruptor de bandeja en la fila única de Soledad.
IslandButton {
                    id: trayToggleButton
                    required property var host
                    text: host.traySecondaryOpen ? "▼" : (host.trayExpanded ? "▶" : "◀")
                    frameShape: host.trayButtonShape
                    useTileColor: true
                    tileColor: host.effectiveTrayButtonColor
                    // Si usa la paleta heredada, dejar ver el degradado
                    // debajo de la bandeja. Un color propio explícito se
                    // mantiene intacto.
                    tileOpacity: host.soledadGradientEnabled &&
                                 !host.trayButtonColorOverride
                        ? 0 : host.effectiveTrayButtonOpacity
                    outlineStyle: host.outlineConfig.tray.style
                    outlineWidth: host.outlineConfig.tray.width
                    outlineColor: host.displayOutlineTrayColor
                    outlineOpacity: host.outlineConfig.tray.opacity
                    onClicked: host.toggleTray()
                    TapHandler {
                        enabled: host.traySecondaryEnabled
                        acceptedButtons: Qt.RightButton
                        onTapped: {
                            const point = trayToggleButton.mapToItem(null,
                                trayToggleButton.width / 2, trayToggleButton.height / 2)
                            host.requestTraySecondaryToggle(point.x)
                        }
                    }
                    QQC2.ToolTip.visible: false
                    QQC2.ToolTip.text: "Cajón de sistema: clic izquierdo, fila; derecho, panel secundario"
                }
