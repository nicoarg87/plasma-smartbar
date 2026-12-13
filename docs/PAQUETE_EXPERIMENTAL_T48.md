# T48 — Paquete experimental reproducible
Fecha: 13/12/2026. Hito 02. Corte experimental: `9afec7a9798a2adf5c89bfb451891e4478388d3d`. Plantilla main: `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

## Implementación y alcance
- `5dad80d65f20ae1e86d6c735c788c471e3e837f5`: supervisor admite `--prebuilt` exclusivamente para bin/smartbar_input_mask_probe regular y ejecutable; flock obligatorio, conserva lock compartido con ensayo, logs, apariencia y dos procesos; no usa compilador ni borra binario precompilado. Sin cambiar flujo habitual ni panel.
- `a053f11ed000c5c603ddd7eac06907637249d4ef`: prueba Node con hijos reales desechables, entorno privado, rechazo de binario ausente/enlace, lock ocupado/ausente, modo no Wayland, no compilación, preservación de binario y preferencias. CI Node 147/147, run 49115909078 job 151085996237.
- `7af775734c95d306472d6abcee844e2e9c806871`: constructor local empaquetar_experimental.sh; git ls-tree/archive por SHA, selección explícita de scripts y recursos regulares, excluye cambios locales/ocultos y recursos gráficos no autorizados, compila CMake Release para toolchain local, incluye binario, módulos QML, LICENSE y atribución gráfica, BUILD_INFO.json y SHA256SUMS. Archivo tar.gz con nombre versionado por SHA y arquitectura, timestamps del commit, orden y propietario normalizados, gzip sin timestamp; publicación sin sobreescribir. Reproducibilidad de entrada/procedimiento y verificación del archivo, no identidad bit a bit del binario entre toolchains.
- `9afec7a9798a2adf5c89bfb451891e4478388d3d`: workflow real de construcción/validación del paquete. CI Node 147/147 run 49116356277 job 151087405115. CI paquete Ubuntu 24.04 x86_64 run 49116356769 job 151087406596 success. Log PACKAGE_ARCHIVE: fuente comprometida (QML alterado localmente en fixture no incluido), cinco hashes gráficos exactos (PNG/GIF tropical y tres wallpapers), ELF, dependencias NEEDED, manifiesto íntegro, ausencia de fixture privado/Git/tests/nativos de compilación, sintaxis/ayuda del supervisor y rechazo de sobrescritura con hash de archivo intacto. Artefacto CI 16677112432, 17876108 bytes (contenedor ZIP de Actions), retención 7 días, digest sha256:f019f61ebbbec399080222108e216a32fd0bde5da63fddb462d76e3f741ed5ec; no es release ni binario validado en CachyOS.

## Construcción local prevista (Fish)
Con rama experimental sincronizada sin forzar ni borrar archivos locales:
```fish
mkdir -p ~/smartbar-paquetes
and bash ~/plasma-smartbar/prototype/v0.1/empaquetar_experimental.sh ~/smartbar-paquetes
```
El constructor toma HEAD de Git, no las modificaciones del working tree, o SHA completo opcional. Requiere git, CMake, C++17, Qt 6 de desarrollo, tar/gzip/sha256sum, Node y readelf; dependencias opcionales D-Bus/Pulse/GIO según build. Runtime Bash >=5.1, flock, Python3, Node, Qt/Plasma 6, KWin/Wayland, módulos KDE TaskManager/LayerShellQt/KPipeWire y Qt Quick compatibles; no instala dependencias automáticamente. Ver BUILD_INFO del resultado. No usar el binario Ubuntu de CI como paquete nativo CachyOS sin acreditar compatibilidad.

## Límites y siguiente tarea
T48 satisface build y paquete verificables en alcance CI; no activa autoinicio ni instala en el equipo. No se acredita compilación reproducible bit a bit ni compatibilidad general. T49: instalación/desinstalación local reversible, lock obligatorio, selección/rollback de revisión sin mover QML de procesos activos, preservar configuración y recursos locales (incluidos JSON provisionales de temas y GIF propios que no forman parte del paquete). No borrar ni redistribuir datos privados; su migración/referencia local requiere verificación específica. Conservar panel KDE y preferencias; no activar autoinicio hasta comprobar rollback y convivencia. T52 diferida.
