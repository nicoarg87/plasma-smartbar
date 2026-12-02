# Auditoría técnica estática — 01/12/2026

Alcance: lectura selectiva de fuentes vigentes del prototipo y documentos rectores; referencia inicial 49e1a6d. No equivale a auditoría exhaustiva de cada archivo, compilación Qt, benchmark, certificación ni ejecución nueva de la suite Node. No se modifica código en este registro.

**Seguimiento posterior al corte:** A10 corregido en Estado, Roadmap y Continuidad (PR #43) y issue #1; #36 cerrado (PR #42). El informe original siguiente conserva el diagnóstico histórico, no el estado operativo vigente. Consultar [plan de saneamiento](PLAN_SANEAMIENTO.md).

## Hallazgos priorizados

| ID | Evidencia | Prioridad | Criterio de aceptación propuesto |
| --- | --- | --- | --- |
| A01 | native_probes/soledad_input_mask_main.cpp, saveAppearancePatch acepta regex demo* en vez de lista concreta y tipos/rangos por clave | Alta | Rechazar claves desconocidas y valores inválidos; preservar datos existentes y escrituras atómicas |
| A02 | native_probes/status_notifier_bridge.cpp, refresh consulta propiedades D-Bus sincrónicamente, hasta 32 indicadores, timeout configurado 750 ms | Alta, riesgo no reproducido | Servicio lento simulado no bloquea UI; consultas acotadas y asíncronas |
| A03 | mismo refresh incrementa revisión global de iconos; bus.connect no comprueba resultado antes de registrar suscripción | Media | Actualizar solo iconos modificados; registrar y manejar fallos de suscripción |
| A04 | SmartBarContent.qml 2389 líneas, 319 declaraciones property, 61 function y 59 signal detectadas; SoledadSettings.qml 2083 líneas; preview_redimensionable.qml 1763 | Alta | Reducir responsabilidades y contratos, no imponer cuota de líneas |
| A05 | SoledadSettingsSync.js 156 referencias host y 157 settings; SoledadLogoPage.qml 314 settings; SoledadAppearancePage.qml 164 settings; SoledadLauncherHost.qml 56 host | Alta | Contratos acotados, sin fragmentar indiscriminadamente |
| A06 | Defaults repetidos en KConfig, QML, visor y adaptadores; RuntimeAppearance.visualKeys incluye comportamiento | Alta | Esquema tipado único, categorías explícitas y conservación de claves/persistencia |
| A07 | test_quick_so_autocollapse.cjs mezcla pruebas lógicas y coincidencias de texto/logs; workflow validar-node-v01.yml ejecuta Node 22 en push experimental, sin análisis QML ni compilación nativa en ese workflow | Alta | Añadir qmllint, Qt Quick Test, build C++ y checks dirigidos; mantener pruebas útiles |
| A08 | ejecutar_todos.cjs usa spawnSync sin timeout individual | Media | Tiempo límite por prueba y diagnóstico de fallo sin ocultar resultados |
| A09 | scripts y anfitriones experimentales múltiples; no se demostró código muerto | Media | Inventario de dependencias y usos antes de consolidar/archivar |
| A10 | ROADMAP experimental aún indica regresión Node de autocierre pendiente, ya aprobada f69be75; instrucciones externas #36 discrepantes | Media | Fuente de evidencia única, no reabrir pruebas aprobadas |
| A11 | Inventario de terceros, rendimiento, accesibilidad e integración Wayland integral pendientes de evidencia | Alta antes de distribución | Inventario SPDX, perfiles de rendimiento y pruebas dirigidas |
| A12 | FactoryDayTheme.js conserva preset=null; no inferir disponibilidad final de fábrica sin revisar recursos y ruta activa | Media, investigación | Identificar fuente efectiva de presets, preservar pack y preferencias aprobadas |

## Orden propuesto
1. Establecer base reproducible de CI (Node, qmllint, compilación C++, Qt Quick Test) y mediciones.
2. A01/A06: validar persistencia y esquema; regresiones de preferencias, sin migraciones destructivas.
3. A02/A03: SNI asíncrono y pasivo, pruebas con servicio falso, sin reactivar clics hasta validación.
4. A04/A05/A09: simplificar por responsabilidad; conservar políticas puras existentes.
5. A10/A11/A12: reconciliar evidencias, verificar recursos, licencias, accesibilidad y rendimiento antes de paquete estable.

Herramientas propuestas: Qt Creator, qmllint, Qt Quick Test, QML Profiler, clang-tidy, ASan/UBSan, CMake/CTest, ShellCheck, REUSE/SPDX; evaluar KConfigXT sin imponer nueva dependencia al prototipo. No introducir infraestructura o frameworks innecesarios. Resultados de CI actuales no certificados: consulta de commit 49e1a6d devolvió statuses vacío, lo que no demuestra ausencia de check runs.

No se cambia ningún requisito, preferencia, licencia ni panel KDE. Issue #36 sigue con pendiente externo. No se interviene proyecto-editor.
