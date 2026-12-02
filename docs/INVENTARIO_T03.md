# T03 — Inventario de problemas y dependencias (02/12/2026)

MIT. Corte experimental: e50f87f111064dbec1a330e7cb4e351339437d9b. Plantilla rectora main: 0454745ebc45349b18f9485cdbea5acbf5f07455. Alcance: inventario reproducible de fuentes versionadas, dependencias declaradas y hallazgos conocidos, no certificación de ausencia de defectos ni grafo exhaustivo de módulos (T28).

## Reproducción no destructiva

Desde una copia Git existente, sin cambiar rama ni preferencias, ejecutar en Fish:
```fish
git ls-tree -r --full-tree e50f87f111064dbec1a330e7cb4e351339437d9b
git grep -n -E '^import |find_package\(|target_link_libraries\(|command -v |require\(' e50f87f111064dbec1a330e7cb4e351339437d9b -- prototype/v0.1 .github
git show e50f87f111064dbec1a330e7cb4e351339437d9b:prototype/v0.1/native_probes/CMakeLists.txt
git show e50f87f111064dbec1a330e7cb4e351339437d9b:.github/workflows/validar-node-v01.yml
```
El árbol completo queda definido por el commit inmutable; la búsqueda de declaraciones es aproximada, no demuestra dependencias dinámicas ni ausencia de usos. No se ejecutaron estos comandos en CachyOS en este corte: se recuperaron fuentes directamente mediante GitHub y se verificaron sus blobs.

## Fuentes y dependencias verificadas por lectura

| Fuente (ruta relativa a prototype/v0.1 salvo CI) | Blob | Dependencias / responsabilidad |
|---|---|---|
| native_probes/CMakeLists.txt | f96a9c355f0a6168f775078838bdc658104b447d | CMake >=3.20, C++17, Qt6 >=6.2 Core/Gui/Qml/Quick; DBus opcional en compilación; AUTOMOC; puente y lector separado |
| tests/ejecutar_todos.cjs | 5d3644ff59c39c753d1dd9b76b045e0eebc2d5bc | Node fs/path/child_process; descubrimiento test_*.cjs; spawnSync sin timeout individual |
| .github/workflows/validar-node-v01.yml | 04d0816324e41ff14fa2913c485346a905f73cdd | Ubuntu, checkout v4, setup-node v4, Node 22, límite global 15 min; push experimental y dispatch |
| README.md | 7936b1f8aa427f97b46471c85c254d65d3c3f2bf | Guía del entorno Fish/CachyOS/KDE; pruebas y límites |
| probar_islas_juntas.sh | f6c159d065dfab6ca7462bad1c4d45c342f1ca67 | Bash, CMake, c++, Wayland; flock opcional, Python3 catálogo, qml6/Node importación; utilidades sistema; logs privados y dos procesos |
| preview_soledad_input_mask.qml | d24f4583b696e51b32922d1f400a16d1a1bf1261 | QtQuick, QtQuick.Window, QtCore, org.kde.layershell, org.kde.taskmanager, UI local, RealActiveWindow, SoledadPositionProfiles, RuntimeAppearance |
| preview_malvina_input_mask.qml | d57d749781901a809b416099ba41f30ea278e32f | QtQuick, QtQuick.Window, QtCore, org.kde.layershell, org.kde.taskmanager, UI local |
| package/contents/ui/main.qml | 00acb6e1128ccb9cd7514ede6cebaaef7d0d4b6c | QtQuick, QtQuick.Layouts, org.kde.plasma.plasmoid |

Qt6.2 es mínimo declarado del puente, no versión soportada de todo el QML. Compatibilidad real, versiones de terceros, licencias y dependencias transitivas quedan en T46/T47. Herramientas de análisis propuestas no son dependencias instaladas. El panel instalado no se modifica.

## Inventario de hallazgos existentes (auditoría 01/12)

| ID | Problema | Tarea responsable |
|---|---|---|
| A01 | Validación insuficiente de patch de apariencia | T15/T20 |
| A02 | Consultas D-Bus síncronas, riesgo de bloqueo | T22/T26 |
| A03 | Revisión global iconos y suscripciones sin comprobar | T23/T24 |
| A04 | Concentración de responsabilidades | T29/T30/T31 |
| A05 | Acoplamiento host/settings | T32/T33 |
| A06 | Defaults duplicados y mezcla visual/conductual | T13–T19 |
| A07 | Cobertura y CI insuficientes | T04/T06–T11 |
| A08 | Sin timeout individual | T05 |
| A09 | Código potencialmente obsoleto, no demostrado | T28/T36/T37 |
| A10 | Contradicción documental | T02 resuelta |
| A11 | Terceros, rendimiento, accesibilidad y Wayland | T39–T43/T46/T47 |
| A12 | Presets de fábrica no sellados | T44 |

## Issues abiertos (22 en consulta del corte)

#1 pruebas generales → T38/T43/T50; #2 modo inferior → T43; #4 posiciones → T18/T43; #5 logo → T33/T44/T46; #6 búsqueda → T34; #7 contorno → T33/T40; #8 texto y GIF → T33/T40; #9 centrado → T43; #10 fichas → T38/T41; #11 arquitectura → T28–T38; #12 proveedores → T20/T34; #13 presets → T44; #14 gestor archivos → T34; #15 paleta → T33/T44; #16 miniaturas/audio → T34/T38 (audio posterior a v0.1, no ampliar alcance); #17 pack → T44; #19 activación/minimización → T38/T43; #21 separador → T38/T43; #22 tooltips → T38/T41; #24 SNI → T21–T27; #25 modularización → T28–T38; #26 diagnóstico → T45. Mantener abiertos hasta aceptación específica.

## Hallazgo adicional

A13 — probado por lectura de probar_islas_juntas.sh (blob indicado): imprime «miniaturas y wallpaper real continúan pendientes» pese a validaciones parciales registradas en #16 y #17. Criterio: mensaje de arranque debe distinguir las pruebas aprobadas de las limitaciones reales, sin cambiar ejecución ni afirmar validación integral. Incorporar tarea T51, no reabrir T02 por un hallazgo nuevo de fuente ejecutable.

## Límites y aceptación

Inventario reproducible por commit y rutas, fuentes de construcción/ejecución verificadas, 12 hallazgos previos y 22 issues asignados, nuevo A13 identificado. No se ejecutaron compilación, suite Node, comandos sobre el escritorio ni análisis completo de cada archivo. El listado de árbol y la extracción declarativa son reproducibles por Git; el grafo detallado, auditoría transitiva, mediciones y pruebas se reservan a tareas específicas. No atribuir resultados no ejecutados.
