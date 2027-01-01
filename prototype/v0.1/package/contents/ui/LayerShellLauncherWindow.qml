// Superficie flotante separada para el launcher en KWin/Wayland.
// No sustituye al panel KDE ni reserva espacio (exclusionZone -1).
// Se usa solo al ejecutar ambas islas mediante probar_islas_juntas.sh.
// Su borde superior comienza DEBAJO de la isla, nunca en y=0.
import QtQuick
import QtQuick.Window
import org.kde.layershell 1.0 as LayerShell

Window {
    id: shellLauncher
    property var ownerBar: null
    required property var marginFactory
    property bool runtimeActive: false
    property real topOffset: 52

    // Mantener mapeada la superficie física mientras se solicita el
    // launcher. Un cierre involuntario de Popup.Item no debe ocultar
    // el Window LayerShell que lo contiene.
    visible: runtimeActive && ownerBar !== null &&
             ownerBar.installedLauncherPopupVisible &&
             !ownerBar.realTrackedFullscreen
    width: Math.max(1, ownerBar ? Math.ceil(ownerBar.installedLauncherPopupWidth) : 1)
    height: Math.max(1, ownerBar ? Math.ceil(ownerBar.installedLauncherPopupHeight) : 1)
    color: "transparent"
    flags: Qt.Window | Qt.FramelessWindowHint
    title: "Plasma SmartBar — launcher experimental"
    // Ningún vínculo con la ventana superior de 44 px: es una capa
    // independiente y evita que Wayland reposicione un xdg_popup arriba.
    transientParent: null

    LayerShell.Window.anchors: LayerShell.Window.AnchorTop |
                               LayerShell.Window.AnchorLeft
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.exclusionZone: -1
    LayerShell.Window.keyboardInteractivity:
        shortcutFocus.pending ? LayerShell.Window.KeyboardInteractivityExclusive :
                                LayerShell.Window.KeyboardInteractivityOnDemand
    GlobalShortcutFocus {
        id: shortcutFocus
        targetWindow: shellLauncher
        onAcquired: if (shellLauncher.ownerBar) shellLauncher.ownerBar.focusInstalledLauncherFromShortcut()
    }
    function focusFromGlobalShortcut() { shortcutFocus.request() }
    // LayerShell espera QMargins; un objeto JS no se convierte de forma
    // fiable en Qt 6.8. Usar el valor nativo sin cambiar las coordenadas.
    LayerShell.Window.margins: marginFactory.create(
        ownerBar ? Math.max(0, Math.round(ownerBar.installedLauncherScreenLeft)) : 0,
        Math.max(48, Math.round(topOffset)), 0, 0
    )

    // Popup.Item no recibe eventos de ratón de OTRAS ventanas Wayland.
    // Por eso CloseOnPressOutside no alcanza con este alojamiento LayerShell.
    // El host solicita foco de teclado al abrir (necesario para escribir)
    // y se cierra cuando pierde ese foco por un clic exterior.
    // Nunca usar una ventana transparente de pantalla completa: bloquearía KDE.
    property bool launcherHadFocus: false
    Timer {
        id: dismissAfterFocusLoss
        interval: 130
        repeat: false
        onTriggered: {
            if (shellLauncher.visible && shellLauncher.launcherHadFocus &&
                !shellLauncher.active && shellLauncher.ownerBar &&
                shellLauncher.ownerBar.launcherRequestedOpen) {
                console.log("SmartBar launcher: cierre por pérdida de foco externo")
                shellLauncher.ownerBar.closeInstalledLauncher()
            }
        }
    }
    onActiveChanged: {
        if (active) {
            launcherHadFocus = true
            dismissAfterFocusLoss.stop()
        } else if (visible && launcherHadFocus) {
            // El botón SO puede recibir este mismo mouse-press. Esperar
            // su onReleased para impedir un cierre/reapertura en el clic.
            dismissAfterFocusLoss.restart()
        }
    }
    // El área de entrada de esta superficie es EXACTAMENTE el rectángulo
    // del launcher. No hay un Window de pantalla completa que bloquee KDE.
    onVisibleChanged: {
        if (visible) {
            launcherHadFocus = active
            console.log("SmartBar launcher LayerShell debajo de isla:",
                        "x=", ownerBar.installedLauncherScreenLeft,
                        "y=", Math.round(topOffset), "w=", width, "h=", height)
            Qt.callLater(function() {
                if (shellLauncher.visible) shellLauncher.requestActivate()
            })
        } else {
            dismissAfterFocusLoss.stop()
            launcherHadFocus = false
        }
    }
}
