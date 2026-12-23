# T47-EB21 — Matriz de compatibilidad experimental

Fecha: 23/12/2026. Norma main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`. Corte de producto `3ea7ad09d60fbfba961ea510398d9b7dd76ddcd1`. No constituye certificación de beta, lista de sistemas plenamente soportados ni autorización para sustituir el panel KDE.

## Evidencia por entorno

| Entorno x86_64 | Versiones verificadas en evidencia | Compilación/paquete | Ejecución comprobada | Límite |
|---|---|---|---|---|
| CachyOS, equipo mantenedor | GNU 16.2.1; Qt 6.12.0 y Plasma 6/Wayland constan como entorno de pruebas previo, no reconsultados en el log actual | FF 960d994e→3ea7ad09; cinco hashes de assets, build e instalación correctos | Supervisor independiente iniciado según salida del mantenedor | No acredita recorrido individual de rueda ni supervivencia/identidad de ambos procesos; uso normal, no repetir instalación ni pedir confirmación redundante |
| Arch Linux, contenedor | Qt base 6.12.1-2, declarative 6.12.1-1, Plasma workspace 6.8.4-1, KWin 6.8.4-3 | [Job 158292037652 aprobado](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51245519879), NATIVE_PACKAGE_INSTALL | Paquete, activación por usuario, dependencias ELF, retirada y KDE preservado | No equivale a CachyOS, no inicia escritorio Plasma/KWin/Wayland |
| Debian 13 trixie, contenedor | Qt Core 6.8.2+dfsg-9+deb13u2, Plasma workspace 6.3.6-2, KWin Wayland 6.3.6-1+deb13u1 | [Job 158292037298 aprobado](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51245519879), NATIVE_PACKAGE_INSTALL | Qt Core lectura de apariencia, audio privado 5/5, instalación/retirada, dependencias ELF y KDE preservado | No sesión Plasma/KWin/Wayland; no validar hardware físico |
| Ubuntu 24.04, runner | Qt 6.4.2, GCC 13.2 | [Paquete experimental aislado](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51245519762), PACKAGE_ARCHIVE/INSTALL | [Qt superficies 22/22](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51245519760), fixtures con Qt 6.4.2; adaptador de persistencia legacy cuando corresponde | No distribución de runtime soportada por esa sola evidencia: QtCore.Settings moderno y módulos QML requeridos, no inicio real de KWin |
| Otras distribuciones, versiones y arquitecturas | No verificadas en este corte | Pendiente | Pendiente | No presentar como incompatibles ni soportadas sin prueba |

CI anterior de runtime `33bad851898f221bf52fd2998c224e4a917a5f16`; el corte `3ea7ad09d60fbfba961ea510398d9b7dd76ddcd1` difiere sólo en prueba Node, verificado por compare. [Node 172/172](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51245525429) en corte exacto instalado.

**Despliegue T60 comunicado:** SHA-256 del paquete local `40be72d146525bc4c64af474b7870d962abfddf5b28569fd0963c50747b1f290`; compilación de C++ exitosa hasta 100 %, advertencia WrapVulkanHeaders no fatal, stop dirigido, selección instalada `3ea7ad09d60fbfba961ea510398d9b7dd76ddcd1`, supervisor iniciado; no conservar PID ni rutas privadas. Evidencia aportada por mantenedor (no inspección remota); resultado funcional específico de rueda queda por uso habitual.

## Degradación de dependencias opcionales: EB21

Corte sólo de pruebas `37876883929c18eaf680942a40b8e660b287f62f`, dos archivos añadidos y un CMake de pruebas modificado; sin cambios de producto (compare exacto). Se revisaron proveedores Bluetooth, red, batería, applets, clipboard, SNI y audio; se añadieron casos del consumidor NativeBatteryIndicator real con y sin preprocesador SMARTBAR_HAS_DBUS y bus D-Bus privado, no simulación de hardware real ni consulta de servicios del equipo anfitrión. El caso distingue ausencia confirmada de batería, UPS, servicio ausente, datos inválidos y recuperación; los estados sin entrada no abren configuración. Ensayos correspondientes preexistentes de Bluetooth, NetworkManager, clipboard, SNI sin D-Bus, applets y audio se reejecutan en Debian y Arch. Primer [ensayo 51247718608](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51247718608): Arch 16/16 (job 158299266910, log cotejado; 3 Bluetooth, 3 red, 3 clipboard, 2 batería, 2 applets, 2 audio, 1 SNI sin DBus); Debian falló antes de configurar (job 158299267464: CMake no encontró make, omisión propia en dependencias del contenedor, no defecto del producto). Corrección sólo de workflow `c1649835cdf0218611a1c4e66f7264ab222b6127`; compare con corte instalado conserva 2 añadidos y un CMake de tests modificado, runtime intacto. [Repetición ambos contenedores 51247989926](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51247989926) en ejecución; [Node 172/172 exacta](https://github.com/nicoarg87/plasma-smartbar/actions/runs/51247989937) log cotejado. No declarar la prueba Debian aprobada hasta obtener log.

## Límites y próximos casos

- Plasma/KWin nativo: decoraciones SSD/CSD, Brave y fullscreen, escritorios virtuales y multimonitor/DPR, interacción con panel existente, Wayland sin interferencia. No repetir casos históricos aprobados sin evidencia de regresión; ampliar sólo huecos.
- Dependencias esenciales de sesión (Qt/Wayland, TaskManager y LayerShellQt) no se tratan como hardware opcional; debe haber diagnóstico al no poder arrancar, sin depender de un escritorio simulado.
- Rendimiento en equipos modestos, energía y FPS física no probados por contenedores; metas orientativas T40 — CPU 5%, PSS 200 MiB — y energía/cadencia nativas pendientes. No inferir rendimiento físico por diferencias de runner.
- T50/T04-B y T56/#50 pendientes antes de beta, secuencia vigente. No publicar beta.
