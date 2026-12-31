# T50-A02 — Clasificación inicial de candidatos a operaciones de sistema

Revisión leída `9d2a951ea9073405b6a4a245adb2081c1b0bd47c` (31 archivos de detector heurístico T50-A01); se cotejaron líneas y contexto en origen. Categorías descriptivas, no certificación de seguridad completa de cada llamada, proveedor o entorno.

## Construcción, instalación/ensayo y limpieza local acotada
- `prototype/v0.1/distribucion/empaquetar_nativo.sh` — líneas 40, 56, 57, 60, 93
- `prototype/v0.1/distribucion/test_instalacion_nativa.sh` — líneas 7
- `prototype/v0.1/empaquetar_experimental.sh` — líneas 36, 110, 116, 147
- `prototype/v0.1/instalar_experimental.py` — líneas 128
- `prototype/v0.1/probar_islas_juntas.sh` — líneas 42, 89
- `prototype/v0.1/probar_malvina_superposicion.sh` — líneas 19
- `prototype/v0.1/probar_soledad_entrada_fija.sh` — líneas 20
- `prototype/v0.1/scripts/diagnosticar_pack_local.sh` — líneas 20

## Texto de ayuda, no ejecución sudo
- `prototype/v0.1/probar.sh` — líneas 10

## Aperturas explícitas de usuario, proveedores y enlaces
- `prototype/v0.1/native_probes/local_file_actions.h` — líneas 87, 122, 124
- `prototype/v0.1/native_probes/local_file_open_with.h` — líneas 87
- `prototype/v0.1/native_probes/native_applet_access.cpp` — líneas 243
- `prototype/v0.1/native_probes/native_battery_indicator.cpp` — líneas 135
- `prototype/v0.1/native_probes/native_bluetooth_indicator.cpp` — líneas 162
- `prototype/v0.1/native_probes/native_network_indicator.cpp` — líneas 135
- `prototype/v0.1/native_probes/soledad_input_mask_main.cpp` — líneas 123, 187, 193, 205
- `prototype/v0.1/package/contents/ui/MalvinaRuntimeIsland.qml` — líneas 227
- `prototype/v0.1/package/contents/ui/SoLauncherPopup.qml` — líneas 616
- `prototype/v0.1/package/contents/ui/SoledadAboutPage.qml` — líneas 35, 50, 60, 77, 87

## Diagnóstico/lecturas y soporte de ensayo
- `prototype/v0.1/inspeccionar_wallpaper_kde.sh` — líneas 14, 21, 55, 58
- `prototype/v0.1/scripts/diagnosticar_carga_grabacion.cjs` — líneas 16, 153
- `prototype/v0.1/scripts/diagnostico_metadatos.cjs` — líneas 33, 48
- `prototype/v0.1/scripts/diagnostico_procedencia.cjs` — líneas 11
- `prototype/v0.1/scripts/inspeccionar_bandeja_sni_detalle.cjs` — líneas 22
- `prototype/v0.1/scripts/inspeccionar_menu_sni_aislado.cjs` — líneas 28
- `prototype/v0.1/scripts/inventario_indicadores_plasma.cjs` — líneas 15
- `prototype/v0.1/scripts/medir_recursos.cjs` — líneas 38
- `prototype/v0.1/scripts/revisar_informe_local.cjs` — líneas 99
- `prototype/v0.1/scripts/sellar_tres_temas_fabrica.cjs` — líneas 32, 94

## Operaciones de wallpaper KDE/paquete del fundido
- `prototype/v0.1/scripts/wallpaper_fade_package.cjs` — líneas 41
- `prototype/v0.1/scripts/wallpaper_playa_kde.cjs` — líneas 46, 61, 62

## Hallazgos nuevos

- **Información obsoleta en Ayuda de Soledad.** Indicaba que el arte estaba únicamente en ZIP hasta subirlo al repositorio, y el enlace a Manual Maestro apuntaba a experimental, no a main normativo. T46 verificó bytes de cinco recursos en el paquete, arte original y licencia separados. Corte `48d18b974af09439af6032488507c6dabc5599bd`: sólo comentario/texto y enlace de documentación, preserva botones, estilos, envoltura, preferencias y funciones. Prueba negativa original y positiva candidata, Node 179/179 [52898613111](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52898613111) job 163767654561, [auditoría 52898613140](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52898613140) job 163767654724 success. No afirmar inspección visual física ni cierre de T50. Otras CI de integración se siguen ejecutando al registro.
- **Diagnóstico auxiliar de wallpaper**: `inspeccionar_wallpaper_kde.sh` llama qdbus/evaluateScript con timeout de 10 s si existe timeout, pero a falta del ejecutable ejecuta llamada sin límite. El script consulta metadatos de escritorios, no cambia wallpaper; riesgo de bloqueo de diagnóstico auxiliar, no causa acreditada de cortes de audio o CPU. Próximo: exigir timeout disponible y simular ambas rutas, sin modificar helper productivo ni solicitar acceso real.
- No inferir de los restantes candidatos que sean defectos: limpiezas de directorios temporales, apertura elegida, metadata/sondeos acotados, transición de fondo. Revisión T50/T20 sigue abierta en alcance de identidad, límites y proveedores (p. ej. instalación explícita del plugin de wallpaper y rutas de apertura auxiliares). No se ejecutaron acciones de sistemas del mantenedor.

## Evidencia relacionada T56

El run privado anterior [KWin 6.8.3 52895175705](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52895175705), job 163756494472, terminó success: 31 passed, 0 failed, 0 skipped; 9 passed adicionales, 0 failed, 0 skipped. Mensaje de FUSE no fatal en ese entorno. Incluye proveedor real/modelo privado, liberación y reinicio, no un KWin instalado ni CSD Brave. No supera espera upstream ni autorización de modificar KWin. Rector `71070525519803c0f92c50eb62d683ad3e84daec`.
