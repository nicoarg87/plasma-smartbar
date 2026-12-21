# Estabilización previa a beta — 21/12/2026

## Decisión del mantenedor y alcance

El mantenedor ratifica congelar funciones nuevas, corregir rendimiento, estabilidad y compatibilidad antes de distribuir una beta oficial. Conservar diseño, animaciones, configuraciones, perfiles y panel KDE. No cambiar la denominación formal experimental. Diagnóstico #26 sigue vigente; transporte, retención e interfaz reservados, no activar envío. Referencia rectora main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`; aislamiento proyecto Plasma SmartBar Islands verificado, sin intervención en repos ajenos.

## EB-01 — Distribución: suspender publicación automática

Corte de empaquetado `8a9eec02c426411fad88616b361eed385eeeb170`: [run 50824924040](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50824924040), Arch job 156856865431 y Debian 13 job 156856865940 aprobados; logs NATIVE_PACKAGE_INSTALL con instalación por gestor, activación privada, dependencias ELF y retirada, fixture KDE preservado. Job de publicación 156858259483 ya completado antes de suspenderlo; API confirma prerrelease `experimental-native-8a9eec02c426` (ID 491361623, prerelease=true), no beta ni estable. No se elimina evidencia ni versión histórica.

Corrección de criterio: se preparó distribución antes de finalizar saneamiento; el empaquetado compatible es evidencia de ensayo, no certificación. `5b1324615194e040563ff8093da36e1e50e62ed3` elimina trabajo de publicación y permiso de escritura de Releases, conserva artefactos internos de CI y README corregido. Dos blobs releídos idénticos; [run 50825601087](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50825601087) ambos trabajos aprobados, no job de publicación. En corte siguiente amplía rutas disparadoras de CI nativa ante cambios del runtime. No es instalación en escritorio CachyOS. No publicar nueva release hasta evaluación T50/T04-B y decisión del mantenedor.

## EB-02 / T40 — Sondeo diagnóstico de ventanas redundante en reposo

Defecto concreto: `preview_soledad_input_mask.qml` ejecutaba `diagnosticWatch` cada 1000 ms con running:true también en instalación continua, pese a comentarios que lo limitaban al ensayo de 90 s. Cada llamada reconstruía snapshot de ventanas, analizaba perfiles, filtraba, ordenaba y serializaba firma aunque nada cambiara. La función no modificaba ventanas. No atribuir porcentaje del CPU observado a este caso.

Corte `14cd54826c027ef816319198078b6eecf16af4d6`: timer periódico exclusivamente durante ensayo corto. La sesión continua conserva trazas por cambios de identidad, foco, maximización, minimización, fullscreen, apilamiento y cantidad/delegados, inicio, cambio de perfiles y firma final tras reconciliación temporal. No cambia el ciclo de recuperación ni comportamiento visual, datos, animación o panel KDE. Se conserva diagnóstico local y no se introduce envío.

Prueba dirigida ejecutada contra código anterior: falla (running true en sesión instalada). Contra nuevo: WINDOW_AUDIT_IDLE modela 3600 ticks en una hora y verifica cero recorridos periódicos; ejecuta funciones diagnósticas originales modificadas con filas sintéticas, trazas por eventos, perfiles, firma asentada y deduplicación. Es evidencia de operaciones evitadas, no de CPU/GPU/RAM ni ejecución nativa de TasksModel.

Primera CI Node [50826086394](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50826086394), 169/170, falló test_fixed_input_region por contrato antiguo running:true. Error propio: faltó actualizar contrato anterior en primera publicación. Verificación local posterior detectó también aserción literal antigua de stop(), corregidas las dos sin quitar la exigencia de terminación (nueva prueba comprueba stop y diagnóstico asentado). Cinco ensayos Node locales dirigidos aprobados. Corte de pruebas `9fde98445e7b06101a000639cd79c07623e5fb02`: [Node exacto 50826444729](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50826444729), job 156862163246, **170/170**, logs WINDOW_AUDIT_IDLE y superficie fija comprobados. Comparación completa de árboles entre ambos cortes: único blob cambiado es test_fixed_input_region.cjs. Tres archivos de runtime/CI/prueba y la última prueba releídos exactos.

* [Qt gráfico/paquete 50826086356](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50826086356), job 156860904302 (SHA runtime `14cd54826c027ef816319198078b6eecf16af4d6`) success: TRAY_MOTION, QUICK_ACCESS_PIXELS 19/28/34, QUICK_ACCESS_ENTRIES, LAUNCHER_SURFACE, LAUNCHER_HEADER 267→322 y 8→10 slots, INSTALLER_BUNDLE, PACKAGE_ARCHIVE, PACKAGE_INSTALL registrados.
* [Debian/Arch 50826086339](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50826086339), mismo SHA runtime, jobs 156860904910 (Debian 13) y 156860904521 (Arch), ambos success con NATIVE_PACKAGE_INSTALL; no publicación externa. Acredita compilación, instalación, activación privada y retirada aislada, no escritorio KDE gráfico o compatibilidad real de la instalación CachyOS.

EB-02 corregido y verificado en alcance de código, pruebas Node y CI de paquete/Qt aisladas. T40 global permanece abierto; no afirmar prueba nativa del host modificado. La eliminación del sondeo no justifica extrapolar ahorro porcentual.

## Puertas de aceptación de beta (pendientes)

| Área | Estado y evidencia necesaria |
|---|---|
| T39/T40 rendimiento | Medir misma configuración y carga nativa; comparar CPU, PSS, hilos, motores DRM y energía si disponible. Última muestra nativa registrada 16/12/2026, instalación 2fa8fe7e: 15,279% CPU conjunta, 290,961 MiB PSS conjunta; energía 0/61. No comparar sin controlar diferencias de corte/carga. Meta orientativa 5% CPU y 200 MiB PSS, no criterio absoluto impuesto. |
| Estabilidad | Regresiones Node y Qt aisladas aprobadas; validar funcionamiento nativo sostenido, arranque único, recuperación y ausencia de errores nuevos. #24 y #52 siguen en observación; #26 diagnóstico local sin transporte automático. |
| T47 compatibilidad | Arch y Debian 13 x86_64 compilación y ciclo de paquete aprobados en contenedores; validar KDE Plasma 6/Qt6/KWin/Wayland nativos, pantalla completa, múltiples configuraciones físicas y dependencia ausente segura. No afirmar CachyOS certificado por usar contenedor Arch. |
| T46 licencias/distribución | Inventario y atribuciones finales, MIT y CC0 autorizadas, componentes de terceros y reproducción del empaquetado; mantener suspensión. |
| T50/T04-B | Auditoría integral final, contrastar criterios con evidencia, pendientes autorizados y resultado nativo, recién entonces evaluar publicación beta. |

Próxima acción: medición comparable de la instalación real con herramienta existente `node ~/plasma-smartbar/prototype/v0.1/scripts/medir_recursos.cjs --smartbar --installed --detail --graphics-energy idle 1000 61` (Fish; sin sudo ni envío de datos). Actualizar a corte verificado cuando corresponda, no exigir recorridos manuales ya aprobados. Si no hay medición disponible, no declarar optimización cuantificada; identificar cuellos demostrados sin alterar estética. 
