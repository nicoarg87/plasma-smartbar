#!/usr/bin/env bash
# Sesión experimental de las dos islas en LayerShell sobre KDE Plasma/Wayland.
# No instala ni reemplaza paneles; solo el botón de tema, por clic
# explícito, puede cambiar el fondo del escritorio activo con respaldo.
# Un solo binario temporal atiende dos procesos independientes y aislados.
set -euo pipefail
umask 077
HERE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

PREBUILT=0
if [[ "${1:-}" == "--help" ]]; then
    printf 'Uso: bash prototype/v0.1/probar_islas_juntas.sh [--prebuilt]\n'
    printf 'Con --prebuilt usa exclusivamente bin/smartbar_input_mask_probe del paquete.\n'
    printf 'Soledad + Malvina sobre KDE, panel habitual intacto. Ctrl+C para cerrar.\n'
    exit 0
fi
if (( $# == 1 )) && [[ "$1" == --prebuilt ]]; then
    PREBUILT=1
    shift
fi
if (( $# != 0 )); then
    printf 'Opción desconocida. Usá --help.\n' >&2
    exit 2
fi
if [[ "${XDG_SESSION_TYPE:-}" != "wayland" || -z "${WAYLAND_DISPLAY:-}" ]]; then
    printf 'Este ensayo requiere KDE/KWin bajo Wayland. Sin cambios.\n' >&2
    exit 2
fi
if (( PREBUILT == 1 )); then
    BIN="$HERE/bin/smartbar_input_mask_probe"
    if [[ ! -f "$BIN" || ! -x "$BIN" || -L "$BIN" ]] || ! command -v flock >/dev/null 2>&1; then
        printf 'Paquete incompleto o falta flock; no se inicia ni se recompila.\n' >&2
        exit 3
    fi
elif ! command -v cmake >/dev/null 2>&1 || ! command -v c++ >/dev/null 2>&1; then
    printf 'Faltan cmake o un compilador C++; no se instalará nada.\n' >&2
    exit 3
fi

LOG_ROOT="${XDG_STATE_HOME:-$HOME/.local/state}/plasma-smartbar/ensayos"
mkdir -p -- "$LOG_ROOT"
chmod 700 -- "$LOG_ROOT"
if ! command -v flock >/dev/null 2>&1; then
    printf 'Falta flock; no se inicia una sesión sin exclusión.\n' >&2
    exit 3
fi
if command -v flock >/dev/null 2>&1; then
    exec 9>"$LOG_ROOT/.islas-juntas.lock"
    if ! flock -n 9; then
        printf 'El bloqueo de sesión sigue ocupado; no iniciar duplicados.\n' >&2
        printf 'Para identificar los procesos que lo conservan (solo lectura):\n' >&2
        printf '  fuser -v %q\n' "$LOG_ROOT/.islas-juntas.lock" >&2
        exit 6
    fi
fi

# Ofrecer acceso al fallo anterior sin abrir ventanas ni bloquear el inicio.
if command -v node >/dev/null 2>&1; then
    node "$HERE/scripts/revisar_informe_local.cjs" --recuperar-cierre-previo ||
        printf 'AVISO: recuperación diagnóstica previa no disponible.\n' >&2
    node "$HERE/scripts/revisar_informe_local.cjs" --aviso-fallo-previo 9>&- ||
        printf 'AVISO: no se pudo consultar el diagnóstico de la sesión anterior.\n' >&2
fi

SESSION_DIR="$(mktemp -d "$LOG_ROOT/sesion-$(date +%Y%m%d-%H%M%S)-XXXXXXXX")"
printf 'started-v1\n' > "$SESSION_DIR/inicio-supervisor.txt"
printf '%s\n' "$SESSION_DIR" > "$LOG_ROOT/ultima_sesion.txt"
BUILD_DIR=""
if (( PREBUILT == 0 )); then
    BUILD_DIR="$(mktemp -d "${TMPDIR:-/tmp}/smartbar-juntas.XXXXXXXX")"
fi
SO_PID=""
MAL_PID=""
SESSION_END_REASON="unknown"
SESSION_END_ISLAND="unknown"
SESSION_END_WAIT_STATUS="unknown"
BUILD_CHECKOUT=""
BUILD_DIGEST=""
CATALOG_CREATED=0
CATALOG_FILE="$HERE/package/contents/ui/.smartbar-app-catalog-preview.json"
finish() {
    local status=$?
    trap - EXIT INT TERM
    # Solo finalizar los procesos que lanzó esta sesión.
    if [[ -n "$SO_PID" ]]; then kill "$SO_PID" 2>/dev/null || true; fi
    if [[ -n "$MAL_PID" ]]; then kill "$MAL_PID" 2>/dev/null || true; fi
    if [[ -n "$SO_PID" ]]; then wait "$SO_PID" 2>/dev/null || true; fi
    if [[ -n "$MAL_PID" ]]; then wait "$MAL_PID" 2>/dev/null || true; fi
    if [[ -n "$BUILD_DIR" && -d "$BUILD_DIR" ]]; then rm -rf -- "$BUILD_DIR"; fi
    if (( CATALOG_CREATED == 1 )); then rm -f -- "$CATALOG_FILE"; fi
    # Al finalizar el ensayo SNI, mostrar únicamente sus mensajes nuevos.
    # No borra, resume ni reescribe los registros completos de la sesión.
    if [[ "${SMARTBAR_ENABLE_REAL_TRAY:-0}" == "1" &&
          -f "$SESSION_DIR/soledad.log" ]]; then
        printf '\n=== Acciones SNI de esta sesión (últimos mensajes) ===\n'
        if ! grep -E 'SmartBar (SNI|bandeja):' "$SESSION_DIR/soledad.log" | tail -n 32; then
            printf 'No hay mensajes de interacción SNI registrados.\n'
        fi
    fi
    printf 'SmartBar supervisor: finalizacion=%s isla=%s estado_observado=%s\n' \
        "$SESSION_END_REASON" "$SESSION_END_ISLAND" "$SESSION_END_WAIT_STATUS"
    # Informe revisable separado de los logs; nunca se envía. No alterar
    # el estado de salida ni impedir la limpieza por un fallo diagnóstico.
    case "$SESSION_END_REASON" in
        normal_exit|interrupted|terminated) ;;
        *)
            if (( status != 0 )); then
                local report_tmp=""
                if command -v node >/dev/null 2>&1 &&
                   report_tmp="$(mktemp "$SESSION_DIR/.informe-XXXXXXXX")" &&
                   node "$HERE/scripts/informe_supervisor.cjs" \
                       "$SESSION_END_REASON" "$SESSION_END_ISLAND" "$SESSION_END_WAIT_STATUS" "$SESSION_DIR" "$BUILD_DIGEST" "$BUILD_CHECKOUT" \
                       9>&- >"$report_tmp" &&
                   [[ -s "$report_tmp" ]] &&
                   mv -- "$report_tmp" "$SESSION_DIR/informe-local.json"; then
                    printf 'Informe local revisable (sin envío): %s\n' "$SESSION_DIR/informe-local.json"
                else
                    [[ -z "$report_tmp" ]] || rm -f -- "$report_tmp" || true
                    printf 'AVISO: informe local no disponible; consultar los logs originales.\n' >&2
                fi
            fi
            ;;
    esac
    if (( status != 0 )) && [[ "$SESSION_END_REASON" != interrupted && "$SESSION_END_REASON" != terminated ]]; then
        # Marca mínima de fallo para recuperar acceso incluso si el informe no se generó.
        # Sin consentimiento, datos personales ni nueva política de retención.
        printf 'failure\n' > "$SESSION_DIR/fallo-local.txt" ||
            printf 'AVISO: no se pudo registrar la marca local de fallo.\n' >&2
        # Ofrecer acceso explícito a la sesión afectada, incluso sin informe.
        # Nunca ejecutar el visor en EXIT: no bloquear limpieza, salida ni reinicio.
        printf 'Visor gráfico local (opcional, desde la raíz del repositorio): node prototype/v0.1/scripts/ver_diagnostico_local.cjs %s\n' "${SESSION_DIR##*/}"
        printf 'Para revisar desde la raíz del repositorio: node prototype/v0.1/scripts/revisar_informe_local.cjs %s\n' "${SESSION_DIR##*/}"
        printf 'Agregá --logs para consultar los registros privados. No se envía nada.\n'
        if [[ -f "$SESSION_DIR/informe-local.json" ]]; then
            printf 'Decisión provisional individual (sin envío): node prototype/v0.1/scripts/decidir_informe_local.cjs %s\n' "${SESSION_DIR##*/}"
        fi
    fi
    printf 'finished-v1\n' > "$SESSION_DIR/fin-supervisor.txt" ||
        printf 'AVISO: no se pudo registrar el cierre del supervisor.\n' >&2
    printf '\nSesión terminada. Logs conservados en: %s\n' "$SESSION_DIR"
    exit "$status"
}
trap finish EXIT
trap 'SESSION_END_REASON=interrupted; SESSION_END_ISLAND=unknown; SESSION_END_WAIT_STATUS=unknown; exit 130' INT
trap 'SESSION_END_REASON=terminated; SESSION_END_ISLAND=unknown; SESSION_END_WAIT_STATUS=unknown; exit 143' TERM

# Diagnostic only: no effect activation or panel changes; do not inherit the lock.
if ! bash "$HERE/scripts/probe_kwin_highlight.sh" 9>&- >"$SESSION_DIR/kwin-highlight.log" 2>&1; then
    printf '%s\n' 'SmartBar KWin: diagnóstico no completado' >>"$SESSION_DIR/kwin-highlight.log"
fi

if (( PREBUILT == 0 )); then
    BUILD_BEFORE=""
    if command -v node >/dev/null 2>&1; then
        BUILD_BEFORE="$(node "$HERE/scripts/diagnostico_procedencia.cjs" checkout "$HERE" 9>&- 2>/dev/null)" || BUILD_BEFORE=""
    fi
    printf 'Compilando puente Qt en directorio temporal...\n'
    if cmake -S "$HERE/native_probes" -B "$BUILD_DIR" -DCMAKE_BUILD_TYPE=Release 9>&- >"$SESSION_DIR/compilacion.log" 2>&1; then
        :
    else
        SESSION_END_WAIT_STATUS=$?
        SESSION_END_REASON="startup_failure"
        SESSION_END_ISLAND="shared"
        tail -n 60 "$SESSION_DIR/compilacion.log" >&2
        exit 4
    fi
    if cmake --build "$BUILD_DIR" --parallel 2 9>&- >>"$SESSION_DIR/compilacion.log" 2>&1; then
        :
    else
        SESSION_END_WAIT_STATUS=$?
        SESSION_END_REASON="startup_failure"
        SESSION_END_ISLAND="shared"
        tail -n 60 "$SESSION_DIR/compilacion.log" >&2
        exit 5
    fi
    
    if [[ -n "$BUILD_BEFORE" ]]; then
        BUILD_AFTER="$(node "$HERE/scripts/diagnostico_procedencia.cjs" checkout "$HERE" 9>&- 2>/dev/null)" || BUILD_AFTER=""
        if [[ "$BUILD_BEFORE" == "$BUILD_AFTER" ]]; then BUILD_CHECKOUT="$BUILD_BEFORE"; fi
    fi
    BIN="$BUILD_DIR/smartbar_input_mask_probe"
else
    printf 'Usando puente Qt precompilado del paquete.\n'
fi

# Generar solo el catálogo efímero ausente; no sobreescribir datos existentes.
if [[ ! -e "$CATALOG_FILE" ]]; then
    if command -v python3 >/dev/null 2>&1 &&
       python3 "$HERE/catalogo_aplicaciones.py" "$CATALOG_FILE" \
           9>&- >"$SESSION_DIR/catalogo.log" 2>&1; then
        CATALOG_CREATED=1
    else
        printf 'AVISO: catálogo local no disponible; launcher de muestra.\n' >&2
    fi
else
    printf 'Catálogo ya existente: se preserva sin reescrituras.\n'
fi

# Usar la apariencia real guardada en el visor original, sin tocar
# sus Qt Settings, temas inmutables, preferencias de KDE ni wallpapers.
# La copia compartida local se crea UNA sola vez y después solo cambia
# mediante Aplicar en las islas; nunca se reinstalan defaults al arrancar.
APPEARANCE_FILE="$LOG_ROOT/appearance-runtime.json"
if [[ ! -e "$APPEARANCE_FILE" ]]; then
    QML_READER=""
    if command -v qml6 >/dev/null 2>&1; then
        QML_READER="$(command -v qml6)"
    elif [[ -x /usr/lib/qt6/bin/qml ]]; then
        QML_READER=/usr/lib/qt6/bin/qml
    fi
    if [[ -n "$QML_READER" ]] && command -v node >/dev/null 2>&1; then
        if env QT_QPA_PLATFORM=offscreen "$QML_READER" \
           "$HERE/scripts/leer_apariencia_playa.qml" \
           9>&- >"$SESSION_DIR/apariencia-origen-privado.log" 2>&1; then
            if ! node "$HERE/scripts/importar_apariencia_conjunta.cjs" \
                "$SESSION_DIR/apariencia-origen-privado.log" "$APPEARANCE_FILE" 9>&-; then
                printf 'AVISO: no se pudo importar la apariencia previa.\n' >&2
            fi
        else
            printf 'AVISO: lector Qt no disponible; no se modificó la apariencia.\n' >&2
        fi
        # El registro bruto contiene la apariencia del usuario; eliminar
        # los datos fuente una vez terminada la importación.
        rm -f -- "$SESSION_DIR/apariencia-origen-privado.log"
    else
        printf 'AVISO: falta qml6/node para importar la apariencia existente.\n' >&2
    fi
fi

if command -v node >/dev/null 2>&1; then
    BUILD_DIGEST="$(node "$HERE/scripts/diagnostico_procedencia.cjs" artifact "$BIN" 9>&- 2>/dev/null)" || BUILD_DIGEST=""
fi
MESSAGE_PATTERN='[%{time yyyy-MM-dd hh:mm:ss.zzz}] %{type}: %{if-category}%{category}: %{endif}%{message}'
# Soledad: ventana fija y máscara de entrada ya ensayadas; posiciones por AppId.
# LayerShell se declara en el QML raíz; no forzarlo sobre las ventanas Popup.
# FD 9 is shared only with the native islands. The native guard sets
# CLOEXEC before Qt starts, so external applications never inherit it.
env -u QT_WAYLAND_SHELL_INTEGRATION SMARTBAR_CONTINUOUS=1 SMARTBAR_SUPERVISOR_PID="$$" \
    SMARTBAR_SHARED_APPEARANCE_PATH="$APPEARANCE_FILE" \
    SMARTBAR_WALLPAPER_HELPER_PATH="$HERE/scripts/wallpaper_playa_kde.cjs" \
    QT_QPA_PLATFORM=wayland QML_XHR_ALLOW_FILE_READ=1 \
    QT_MESSAGE_PATTERN="$MESSAGE_PATTERN" \
    "$BIN" "$HERE/preview_soledad_input_mask.qml" \
    >"$SESSION_DIR/soledad.log" 2>&1 &
SO_PID=$!
# Malvina: capa Top independiente y teclado OnDemand. No imponer LayerShell
# globalmente a Configuración; su ventana conserva decoración KDE normal.
env -u QT_WAYLAND_SHELL_INTEGRATION SMARTBAR_CONTINUOUS=1 SMARTBAR_SUPERVISOR_PID="$$" \
    SMARTBAR_SHARED_APPEARANCE_PATH="$APPEARANCE_FILE" \
    QT_QPA_PLATFORM=wayland QML_XHR_ALLOW_FILE_READ=1 \
    QT_MESSAGE_PATTERN="$MESSAGE_PATTERN" \
    "$BIN" "$HERE/preview_malvina_input_mask.qml" \
    >"$SESSION_DIR/malvina.log" 2>&1 &
MAL_PID=$!

# Evidencia privada, opcional y no bloqueante; no afecta el arranque.
if [[ -n "$BUILD_DIGEST" ]] && command -v node >/dev/null 2>&1; then
    node "$HERE/scripts/resource_session.cjs" "$SESSION_DIR" "$BUILD_DIGEST" "$BUILD_CHECKOUT" "$SO_PID" "$MAL_PID" 9>&- ||
        printf 'AVISO: procedencia de sesión no disponible.\n' >&2
fi

printf '\nIslas experimentales iniciadas (Soledad PID %s; Malvina PID %s).\n' "$SO_PID" "$MAL_PID"
printf 'KDE y su panel inferior permanecen sin modificaciones.\n'
if (( PREBUILT == 0 )); then
    printf 'Sin autocierre: mantené esta Konsole abierta o minimizada. Ctrl+C detiene ambas.\n'
else
    printf 'Sesión precompilada supervisada; INT o TERM detienen ambas islas.\n'
fi
printf 'Malvina se autooculta; acercá el cursor a la esquina superior izquierda.\n'
printf 'Los perfiles de Soledad y las preferencias de Malvina siguen separados.\n'
printf 'La apariencia visual se comparte localmente, sin tocar los temas originales.\n'
printf 'Sesión experimental LayerShell, no un plasmoide del panel; miniaturas y wallpaper disponibles según los proveedores de KDE/Wayland.\n'
printf 'Logs privados: %s\n' "$SESSION_DIR"
printf 'En otra Konsole: tail -f "%s/soledad.log" "%s/malvina.log"\n' "$SESSION_DIR" "$SESSION_DIR"

# Si se cierra inesperadamente una isla, cerrar la otra para no dejar un
# experimento parcial superpuesto al escritorio.
FINISHED_PID=""
WAIT_STATUS=0
if wait -n -p FINISHED_PID "$SO_PID" "$MAL_PID"; then
    WAIT_STATUS=0
else
    WAIT_STATUS=$?
fi
# wait -p puede no asignar PID si no queda un hijo esperable. No inferirlo.
FINISHED_ISLAND="unknown"
case "${FINISHED_PID:-}" in
    "$SO_PID") FINISHED_ISLAND="soledad"; SO_PID="" ;;
    "$MAL_PID") FINISHED_ISLAND="malvina"; MAL_PID="" ;;
esac
printf 'SmartBar supervisor: isla=%s estado_wait=%s\n' "$FINISHED_ISLAND" "$WAIT_STATUS"
SESSION_END_ISLAND="$FINISHED_ISLAND"
SESSION_END_WAIT_STATUS="$WAIT_STATUS"
# El estado de wait no demuestra por sí solo una señal ni un fallo de arranque Qt.
if [[ "$FINISHED_ISLAND" == unknown ]]; then
    SESSION_END_REASON="wait_unknown"
elif (( WAIT_STATUS == 0 )); then
    SESSION_END_REASON="normal_exit"
elif (( WAIT_STATUS >= 128 )); then
    SESSION_END_REASON="ambiguous_exit"
else
    SESSION_END_REASON="unexpected_exit"
fi
if (( WAIT_STATUS == 0 )); then
    printf 'Una de las islas terminó; se cierra la sesión conjunta.\n'
else
    printf 'Una isla terminó con error. Últimas líneas de ambos logs:\n' >&2
    # Mostrar únicamente el tramo final en caso de fallo, sin tocar
    # los registros completos que permanecen guardados por sesión.
    for island in soledad malvina; do
        printf '\n=== %s ===\n' "$island" >&2
        if [[ -f "$SESSION_DIR/$island.log" ]]; then
            tail -n 18 -- "$SESSION_DIR/$island.log" >&2
        fi
    done
    printf '\nLogs originales conservados en: %s\n' "$SESSION_DIR" >&2
    exit 7
fi
