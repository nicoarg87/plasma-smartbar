# Plasma SmartBar Islands — Guía vigente del prototipo experimental v0.1

**Corte documental: 14/12/2026 (instalador experimental; validación nativa pendiente). Rama:** `prototype/v0.1-islas-so`.

Este prototipo Qt 6/QML/C++ ya tiene funciones ensayadas en CachyOS con KDE Plasma 6 y KWin/Wayland. **Hay un paquete e instalador experimental de usuario en preparación de piloto; no es una versión estable ni un reemplazo del panel KDE.** La maqueta inicial con ventanas ficticias es solamente uno de sus modos de ensayo; no describe el estado general actual.

## Autoridad y entorno

- [Constitución técnica](../../docs/CONSTITUCION_TECNICA.md) y [Manual Maestro](../../docs/MANUAL_MAESTRO.md): requisitos confirmados.
- [Estado del proyecto](../../docs/ESTADO_PROYECTO.md), [Continuidad](../../docs/CONTINUIDAD_CHATGPT.md), [Roadmap](../../ROADMAP.md) y [arquitectura modular](../../docs/ARQUITECTURA_MODULAR.md): evidencia, prioridades y pendientes. Los estados posteriores ratificados prevalecen.
- Terminal interactiva: **Fish**. Los scripts Bash se invocan con `bash ruta/script.sh`. Licencia MIT para todo material original no gráfico; imágenes originales autorizadas CC0 1.0 Universal cuando los derechos lo permitan; terceros conservan sus licencias y avisos.
- No repetir pruebas manuales ya aprobadas salvo modificación relevante o regresión observable.

## Qué existe y qué está validado

| Área | Alcance de la evidencia |
|---|---|
| Soledad y Malvina | Ensayo conjunto experimental con superficies separadas de LayerShell; no equivale a un panel integrado estable. |
| Ventanas KDE | Detección real, actualización y agrupación por aplicación aprobadas en CachyOS; existen ensayos de posiciones por aplicación y vistas previas reales. No extrapolar a todas las acciones, escalas, monitores o aplicaciones. |
| Launcher | Catálogo de aplicaciones y panel flotante experimental; cierre exterior comprobado por el mantenedor. No confundirlo con el cajón SO de ventanas abiertas. |
| Malvina | Buscador Web/IA, superposición y ocultación ante fullscreen ensayados; consultar el estado vigente para el alcance exacto de cada prueba. |
| Apariencia | Personalización y temas/packs en desarrollo; preservar los valores y recursos del usuario. No reconstruir originales de fábrica desde registros antiguos. |
| Bandeja | Indicadores reales SNI experimentales **pasivos**: los clics reales están desactivados tras un SIGABRT. No afirmar que los menús, submenús o activaciones reales estén validados. |

## Procedimiento actual: actualizar y ejecutar pruebas automatizadas

Solo cuando corresponda una prueba de regresión o validación del código. Desde una copia existente del repositorio:

```fish
cd ~/plasma-smartbar
and test (git branch --show-current) = prototype/v0.1-islas-so
and git pull --ff-only
and node prototype/v0.1/tests/ejecutar_todos.cjs
```

Si la comprobación de rama falla, detenerse y revisar `git status` y `git branch --show-current`; no forzar cambios ni descartar archivos locales. El ejecutor descubre los archivos `test_*.cjs` compatibles con su patrón y devuelve un estado no cero si falla alguno. No inicia KDE. No se fija aquí un total histórico de pruebas: registrar la salida real del corte probado. Un resultado Node no acredita ejecución Qt/KWin/Wayland.

## Ensayo nativo conjunto (solo cuando exista motivo técnico)

Con la rama experimental actualizada y la sesión KDE Wayland activa:

```fish
cd ~/plasma-smartbar
and test (git branch --show-current) = prototype/v0.1-islas-so
and bash prototype/v0.1/probar_islas_juntas.sh
```

El script compila el puente Qt en un directorio temporal y lanza los procesos experimentales de ambas islas. Requiere herramientas de compilación y módulos Qt/KDE disponibles; no instala dependencias automáticamente. Mantener la terminal abierta; Ctrl+C finaliza la sesión. No instala un plasmoide ni sustituye el panel. Puede crear archivos locales de sesión y apariencia compartida; las acciones explícitas de configuración pueden persistir preferencias y la acción de tema prevista puede modificar el wallpaper con respaldo. No activar cambios de apariencia como parte de una prueba no relacionada.

La variante con `SMARTBAR_ENABLE_REAL_TRAY=1` se reserva para diagnósticos específicos autorizados del proveedor SNI; no es el procedimiento predeterminado. La bandeja real sigue pasiva. Ver [issue #24](https://github.com/nicoarg87/plasma-smartbar/issues/24).

## Criterios funcionales vigentes

- SO: en el ensayo conjunto, clic izquierdo breve abre el launcher de aplicaciones instaladas y clic derecho abre el cajón de ventanas, según las ratificaciones del 23 y 25/11. Respetar la preferencia reversible y las elecciones guardadas. El predeterminado se alineó en QML, KConfig, visor y editor (issue #32); los valores guardados conservan prioridad. Regresión aislada y tres pruebas Node aprobadas en CachyOS (`900719b`); no se realizó nueva validación visual Qt/KWin. El agarre de seis puntos se arrastra con izquierdo y abre opciones con derecho.
- SO y bandeja coexisten si caben en una sola fila; si falta espacio al abrir, arrastrar o reducir ancho, prevalece la última expansión solicitada. Abrir el launcher no contrae ninguna de las dos.
- Autocontracción independiente: SO y bandeja desactivadas por defecto (SO ratificado y persistencia comprobada 25/11, issue #23). El launcher se cierra al elegir programa. No modificar preferencias guardadas.
- Grosor constante durante expansiones; paneles flotantes independientes; controles de ventana fijos al extremo derecho. No mover pestañas ni redimensionar ventanas por las expansiones.
- Respetar la posición general y los perfiles por aplicación y la regla de apilamiento de la Constitución. Fullscreen real oculta las islas.
- No modificar el panel KDE habitual, borrar preferencias, sobrescribir recursos gráficos ni ejecutar antiguos empaquetadores de temas como rutina.

Estos criterios son requisitos de diseño, no una declaración de que todos los escenarios nativos estén aprobados.

## Diagnósticos, riesgos y pendientes

**Visor local experimental (#26):** desde la raíz del repositorio, `node prototype/v0.1/scripts/ver_diagnostico_local.cjs --ultima` abre una ventana de consulta con KDialog si está disponible; para una sesión anterior sustituir `--ultima` por su nombre. Añadir `--logs` únicamente si se desea ver los registros privados (últimos 64 KiB por archivo). Sin KDialog o sesión gráfica disponible, la misma consulta se muestra por terminal. No realiza envíos ni guarda consentimiento; no altera los informes ni las preferencias. Tras un fallo, el supervisor ofrece el comando del visor para la sesión concreta, incluso si solo quedan logs; no lo ofrece tras cierre normal, INT o TERM del supervisor. El visor no se abre automáticamente ni bloquea la salida y no incorpora controles a las islas. Validación gráfica nativa pendiente.


Los registros completos de la sesión se conservan en `$XDG_STATE_HOME/plasma-smartbar/ensayos/` (por defecto `~/.local/state/plasma-smartbar/ensayos/`). No borrarlos ni publicar datos privados. Reportar únicamente el fallo pertinente, el commit y la evidencia necesaria.

La seguridad y acciones reales SNI/DBusMenu, las combinaciones de integración KWin/Wayland, compatibilidad con decoraciones/pestañas, modo inferior y distribución estable siguen sujetas a sus criterios y estado documentado. No afirmar compatibilidad integral ni convertir una prueba parcial en aprobación global. Consultar [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1), [issue #4](https://github.com/nicoarg87/plasma-smartbar/issues/4), [issue #24](https://github.com/nicoarg87/plasma-smartbar/issues/24) y [issue #26](https://github.com/nicoarg87/plasma-smartbar/issues/26).

## Estructura de trabajo

- `package/contents/ui/`: componentes compartidos Qt/QML y módulos de lógica e interfaz.
- `native_probes/` y `preview_*_input_mask.qml`: puentes y ensayos nativos experimentales.
- `tests/`: pruebas automatizadas; `scripts/`: diagnósticos y herramientas auxiliares.
- `probar_islas_juntas.sh`: ensayo conjunto; `probar_ancho.sh` y `probar.sh`: ensayos de maqueta/visor para regresiones específicas, no el flujo general actual.

## Historial y trazabilidad

La guía acumulativa anterior (14–21/11/2026) se conserva íntegra en [HISTORIAL_PRUEBAS.md](HISTORIAL_PRUEBAS.md). Sus comandos y declaraciones de estado **no son instrucciones vigentes**. No ejecutar procedimientos antiguos de ZIP, instalación o fijación de temas sin una tarea específica y revisión actual. Para resultados posteriores consultar el Estado del Proyecto. No repetir las pruebas históricas por defecto.

### Medición voluntaria de recursos (T39)

Con las dos islas experimentales ya ejecutándose desde este checkout, en Fish:

```fish
node ~/plasma-smartbar/prototype/v0.1/scripts/medir_recursos.cjs --smartbar --detail --graphics-energy idle 1000 61
```

El selector `--smartbar` identifica el par único del mismo ejecutable y los QML exactos; rechaza ambigüedades, procesos ajenos o reutilización de PID. Sin reinicio, instalación, sudo, cambios de configuración ni envío. `--detail` añade PSS/hilos; `--graphics-energy` agrega contadores DRM observados y energía por zona package si el kernel permite leerlos. La energía no se atribuye a SmartBar; la ausencia de contadores no equivale a consumo cero. El JSON no incluye PID, rutas, identificadores DRM ni comandos. La etiqueta `idle` describe el escenario elegido; no certifica por sí sola que el escritorio esté inactivo. Los valores nativos se comparan únicamente con condiciones equivalentes y revisión/binario acreditados por procedencia. No repetir mediciones por rutina.


## Piloto permanente experimental (hito 02 / T49)

Consultar [procedimiento vigente y límites](../../docs/INSTALACION_EXPERIMENTAL_T49.md) en main. El constructor local `empaquetar_experimental.sh` toma un commit de Git y crea un tar.gz verificable; el gestor `instalar_experimental.py` instala solo para el usuario, con revisión activa/anterior, recursos privados separados y el mismo bloqueo de sesión que el ensayo. No usar un artefacto Ubuntu de CI como binario CachyOS sin comprobar compatibilidad. No borrar el checkout, los respaldos ni imágenes personales: las rutas originales se conservan. No habilitar autoinicio antes del primer arranque nativo comprobado. No instalar dependencias automáticamente, no cambiar panel ni usar sudo.
