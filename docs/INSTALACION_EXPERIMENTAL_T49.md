# T49 — Instalación experimental permanente reversible

**T49 — autoinicio habilitado, 14/12/2026:** mantenedor aporta salida de dos ejecuciones satisfactorias de enable-autostart y posterior run con puente precompilado, Soledad PID 397105 y Malvina PID 397106; supervisor informa panel KDE sin modificaciones y sesión privada registrada. Se confirma habilitación local y nuevo arranque manual, no ejecución automática al ingresar a KDE. No se solicita repetir comandos ni reiniciar por rutina. Pendiente único para cierre del hito 02: confirmar arranque automático en próximo ingreso normal. Conservar alcance experimental, datos y panel; T52 diferida. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**T49-R01 — confirmación nativa, 14/12/2026:** el mantenedor confirma que aplicó los comandos de actualización/construcción/instalación corregidos y SmartBar arrancó. Cierre del defecto de arranque por imports ausentes en el alcance comunicado; revisión prevista `963f01914632441ac2ed3e59b0a2f8a3e5de2c5b`, sin nueva salida de identidad ni auditoría visual integral. No repetir arranque manual ni mediciones. Siguiente: habilitar autoinicio reversible tras detener sesión instalada, comprobar siguiente ingreso normal a KDE; no reiniciar KDE ni eliminar recursos o revisión anterior. Hito 02 aún abierto para autoinicio. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.
Fecha: 14/12/2026. Hito 02. Plantilla rectora main: `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

## Alcance
El gestor local `prototype/v0.1/instalar_experimental.py` instala un paquete construido con T48 para la arquitectura actual, sin root, sin red, sin dependencias automáticas y sin modificar el panel KDE. La instalación no activa el arranque ni autoinicio. Usa Python 3.9+ en Linux, pidfd para detención dirigida, Bash y flock del supervisor. No constituye una versión estable ni una instalación del plasmoide.

- Versiones separadas bajo `$XDG_DATA_HOME/plasma-smartbar-experimental/releases/<SHA>` (por defecto ~/.local/share), selección activa/anterior escrita atómicamente, gestor persistente manager.py. Instalar el mismo contenido es idempotente; no sobrescribe una revisión con otros bytes.
- Extracción privada acotada a archivos regulares/directorios, rechazo de rutas ascendentes/absolutas, entradas duplicadas, enlaces, exceso de tamaño y manifiesto incompleto o inconsistente; comprobación ELF/arquitectura y manifiesto en instalación/arranque/rollback/retirada. Los hashes comprueban integridad, no autenticidad de un paquete de origen desconocido; usar solo el constructor del repositorio oficial. No es firma de distribución ni auditoría total de seguridad.
- Instalación, rollback, autoinicio y retirada requieren que no esté ejecutándose la sesión instalada ni el ensayo conjunto; lock compartido con el supervisor de desarrollo. El arranque de la versión elegida no recompila. Stop usa pidfd, boot ID, inicio del proceso, UID y argumentos exactos del gestor instalado; no usa killall/pkill ni reinicia Plasma. Se requiere el gestor por ruta absoluta para run.
- Preferencias vigentes se conservan en Qt/KDE y en el mismo directorio XDG_STATE_HOME/plasma-smartbar/ensayos (apariencia, diagnósticos). No reiniciar defaults. Con --source se copian exclusivamente los dos JSON privados de temas del ensayo (provisional Atardecer y pack runtime) a un directorio privado separado; cada revisión los referencia. No se reemplazan si difieren de una copia previa. Catálogo de aplicaciones se genera por sesión, no se importa como configuración.
- Se preservan literalmente las rutas de imágenes propias, incluidos GIF y respaldos originales; **no se trasladan ni se borran esos archivos**. No eliminar/mover checkout anterior, respaldos o imágenes que aún sean referenciados. No se certifica que todos los recursos privados reales estén disponibles; comprobarlo en uso normal del piloto. No se publica contenido privado.
- Rollback intercambia activa/anterior, no revierte preferencias. Autoinicio KDE es un único archivo .desktop de usuario, se crea solo por orden explícita y se rechaza una entrada ajena. Desinstalar retira versiones verificadas y autoinicio propio; conserva gestor, datos privados, registros y preferencias. Si una versión se alteró o contiene archivos no reconocidos, no se borra automáticamente. No efectuar limpieza destructiva.
- No usar el artefacto Ubuntu de CI como binario CachyOS. Construir localmente con Qt y dependencias compatibles. No afirmar equivalencia visual o energética nativa hasta evidencia.

## Primer piloto real (Fish)
Cerrar el ensayo anterior con Ctrl+C en su terminal. Desde una copia existente, verificar rama y actualizar sin forzar ni borrar archivos locales:
```fish
cd ~/plasma-smartbar
and test (git branch --show-current) = prototype/v0.1-islas-so
and git pull --ff-only origin prototype/v0.1-islas-so
```
Construir desde un SHA probado (véase Estado del Proyecto para el corte vigente). El constructor no incluye cambios locales. Instalar el archivo resultante con origen privado explícito:
```fish
mkdir -p ~/smartbar-paquetes
and bash ~/plasma-smartbar/prototype/v0.1/empaquetar_experimental.sh ~/smartbar-paquetes 963f01914632441ac2ed3e59b0a2f8a3e5de2c5b
and python3 ~/plasma-smartbar/prototype/v0.1/instalar_experimental.py install ~/smartbar-paquetes/plasma-smartbar-experimental-963f01914632-x86_64.tar.gz --source ~/plasma-smartbar/prototype/v0.1
```
El ejemplo fija el corte verificado del 14/12 en arquitectura x86_64. Si la arquitectura es diferente, usar el nombre real impreso por el constructor. No se sobrescribe un archivo ya existente. No borrar un paquete anterior para repetir el comando: revisar su identidad o usar otro directorio.
En instalación XDG predeterminada, iniciar desde una terminal:
```fish
python3 ~/.local/share/plasma-smartbar-experimental/manager.py run
```
Si XDG_DATA_HOME tiene otro valor, usar el gestor de ese directorio, siempre ruta absoluta. Uso normal, comunicar únicamente si ambas islas arrancan y si hay defecto. Mantener panel KDE. Si falla, conservar logs y resultado; no habilitar autoinicio.

## Operaciones posteriores
Con gestor instalado en XDG_DATA_HOME (por defecto ~/.local/share), ejecutar python3 con su ruta absoluta y uno de:
- status: selección y autoinicio, no cambia revisión.
- stop: solicita TERM solo al gestor identificado; esperar cierre real antes de otra operación.
- enable-autostart: únicamente después de confirmar primer arranque satisfactorio. Próximo ingreso KDE, no arranca inmediatamente.
- disable-autostart: desactiva entrada propia tras cerrar sesión instalada.
- rollback: volver a la revisión anterior verificada, si existe.
- uninstall: retirar versiones y entrada propia, preservar datos, sin modificar panel KDE.
No actualizar o retirar una sesión en ejecución. El ensayo original se conserva como alternativa reversible. No repetir mediciones de recursos por rutina.

## Evidencia
Primer gestor `cfa19c0c5394de6a6fef93756f20f50fd9535243`, pidfd `cd92cab444f3b1e01cb11f841252341391afba13`, prueba real aislada `32220241d65f2120a439a6adaf5ec84a2838f905`, integración Node `481516ffafc5bb772bf1cee5578148e54044d5de`: CI 148/148 run 49216291100 job 151407385369. CI de instalación de archivo real `c62120cd370a60473b2f00dc8e0d8f5277e1525f`: Node 148/148 run 49216356193 job 151407583670; paquete real Ubuntu, install/status/enable/disable/uninstall en HOME aislado, panel fixture intacto, run 49216356161 job 151407583380 success. No arranque Wayland.
Refuerzo stop UID/argv `11064c95b18a968f2789a392cb958c74b2350bf3`, prueba proceso ajeno vivo `061431e16bee455dd08683e3ca735a86e7a2e268`, metadatos inválidos `84a5da44c15ff8a06c607d67ca8a7b2a56b2a7d3`: Node 148/148 run 49216645972 job 151408514043. CI de paquete de ese SHA falló ANTES de compilar (run 49216645936 job 151408514089, apt exit 100: HTTP 403 Microsoft ajeno al proyecto). No confundir con error de instalación. Se limita APT a Ubuntu oficial firmado en `f4ce623237a38a1673646f16218c607e9c229c1b`, sin omitir firmas ni cambiar configuración del mantenedor. Verificación final por SHA `f4ce623237a38a1673646f16218c607e9c229c1b`: Node 148/148 run 49216765373 job 151408897919, paquete real y retirada aislada run 49216765656 job 151408898927 success (PACKAGE_ARCHIVE y PACKAGE_INSTALL). Rama experimental idéntica y cinco fuentes releídas. Subtarea de implementación y CI cerrada; T49 integral abierta únicamente para piloto nativo y correcciones que surjan. Entorno local de asistencia: WAYLAND_DISPLAY y XDG_SESSION_TYPE ausentes, no KWin ni SmartBar, UID 0; no es el equipo del mantenedor. No ejecutar instalación aquí.
T49 conserva prueba nativa real pendiente, autoinicio aún no activado en equipo del mantenedor. Hito 02 abierto, T52 diferida.

## Regresión T49-R01 y corrección
**T49-R01 — fallo de arranque nativo del primer paquete, 14/12/2026:** mantenedor aporta actualización FF a `f4ce623237a38a1673646f16218c607e9c229c1b`, cinco hashes gráficos correctos, compilación GNU 16.2.1/Qt runtime 6.12.0 exit satisfactorio, archivo SHA256 `66a6ab24b2174ac14dc27a7e9489933565de2b5fd08bb92827028996ac6372ee`, instalación correcta. Arranque de ambas islas falla en SoledadSettings.qml:15 por `assets/FactoryNightTheme.js` ausente; supervisor identifica Malvina exit 3, detiene sesión y conserva diagnóstico local sin envío. Causa demostrada: whitelist de empaquetado excluía los JS dentro de assets, pese a que los tres módulos Night/Sunset/Day existen y son importados. Error del asistente de selección y cobertura: CI verificaba hashes de lo incluido, no cierre de imports. Advertencias WrapVulkanHeaders y QColor deprecated no impidieron build; no causa de fallo. Corrección `267cfb7e16468308ef7e000393867e7acfcd5b25` incluye tres JS requeridos; `938e7282be9c8eb0cfebe8abafed7f541a641210` valida los tres módulos e imports locales literales QML/JS del paquete al instalar/arrancar/rollback; retirada permite verificar integridad sin exigir imports para poder retirar el corte incompleto. `9d8ec8c73a3af570c634e31a6c1d2c072489fec0` agrega casos negativos con manifiestos válidos pero módulos/imports ausentes; `963f01914632441ac2ed3e59b0a2f8a3e5de2c5b` CI comprueba tres módulos y amplía triggers. Node 148/148 run 49219328917 job 151417068498; paquete real e instalación/retirada aisladas con validación de imports run 49219328870 job 151417068227 success, rama idéntica, cuatro fuentes releídas. Corrección verificada en alcance empaquetado/CI; falta reintento nativo del paquete corregido, no equivale a carga real QML/Wayland. Conservar corte incompleto sin arrancarlo, rollback lo rechazará; no activar autoinicio aún. No tocar preferencias, recursos personales ni panel KDE. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.
