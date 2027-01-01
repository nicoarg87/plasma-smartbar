import QtQuick
import QtQuick.Controls as QQC2

// Interruptor de bandeja en la fila única de Soledad.
IslandButton {
                    id: trayToggleButton
                    required property var host
                    text: host.traySecondaryOpen ? "▼" : (host.trayExpanded ? "▶" : "◀")
                    Accessible.name: host.trayExpanded ? "Contraer bandeja del sistema" : "Expandir bandeja del sistema"
                    Accessible.description: host.traySecondaryEnabled ? "Clic derecho: panel secundario de indicadores." : "Fila de indicadores del sistema."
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
                    // Mantener la geometría al alternar ◀/▶/▼.
                    preferredButtonWidth: 40
                    // Activación por teclado/accesibilidad del Button; el ratón
                    // pertenece exclusivamente a la superficie siguiente.
                    onClicked: host.toggleTray()
                    MouseArea {
                        anchors.fill: parent
                        z: 100
                        acceptedButtons: Qt.LeftButton | Qt.RightButton
                        preventStealing: true
                        propagateComposedEvents: false
                        onPressed: function(mouse) { mouse.accepted = true }
                        onClicked: function(mouse) {
                            mouse.accepted = true
                            if (mouse.button === Qt.LeftButton) {
                                host.toggleTray()
                            } else if (mouse.button === Qt.RightButton && host.traySecondaryEnabled) {
                                const point = trayToggleButton.mapToItem(null,
                                    trayToggleButton.width / 2, trayToggleButton.height / 2)
                                host.requestTraySecondaryToggle(point.x)
                            }
                        }
                    }
                    QQC2.ToolTip.visible: false
                    QQC2.ToolTip.text: "Cajón de sistema: clic izquierdo, fila; derecho, panel secundario"
                }
