# Auditoría de limpieza, coherencia y distribución — 21/12/2026

Autoridad nicoarg87: uso cotidiano satisfactorio; congelar nuevas funciones, optimizar y sanear sin modificar estética, controles, datos ni panel KDE. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`, Constitución, Manual, Estado, Continuidad, Roadmap, issues, Arquitectura y Plan consultados en orden. Referencia previa [auditoría general](AUDITORIA_GENERAL_2026-12-21.md). No se modifica ningún otro proyecto.

## AL-01: aislamiento y limpieza

- Inventario exacto: 20 ramas (main `e5a669d8b97ed5cbb2c6f8350ddff23756ab783d`, experimental `851e41448ee7cb598e7f31b32cb29bc902277174` y 18 ramas documentales), árboles no truncados. 637 blobs únicos: 632 textos recuperados completos por SHA, cinco imágenes/GIF inventariados por ruta y SHA Git. Main 68 archivos; experimental 506. Sin rutas ni fuentes operativas de otro proyecto detectadas. Los 98 renglones coincidentes con búsqueda amplia corresponden a fullscreen de SmartBar o a la auditoría previa; se conservan. No hay archivos duplicados byte a byte dentro de la rama experimental según SHA.
- Metadatos: 55 issues/PR (título y cuerpo) recuperados, sin coincidencias específicas del proyecto ajeno; refs de tags sin entradas, releases sin entradas. No se examinaron todos los comentarios, commits históricos, artefactos binarios pasados o contenido visual de imágenes; no se reescribe historial ni se eliminan ramas de documentación. En el archivo de distribución se comprueban realmente cinco SHA256 autorizados.
- Resultado: AL-01 sin defecto detectado en el alcance, no afirmar limpieza de todo historial ni inspección visual de los cinco binarios.

## AL-02: distribución experimental autónoma

- Constructor existente T48/T49: opción `--installer` crea un único tar.gz con carpeta versionada que contiene el archivo de ejecución habitual, gestor Python exacto del mismo commit, instrucciones y SHA256SUMS. Sin duplicar instalador, dependencias, preferencias ni lógica del programa. Mantiene construcción local, no sobrescribe destinos, no instala por sí mismo. Nota obsoleta de hashes en manifest corregida sin alterar licencias, recursos ni hashes.
- Código publicado `789cbe3aeb111deb1eae2b2bbcc0deef934f8f90`: tres archivos releídos idénticos, rama confirmada. Bash -n, ayuda y argumento inválido, JSON y YAML local aprobados. [Node 169/169](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50818474855), job 156834533500. [Paquete CI](https://github.com/nicoarg87/plasma-smartbar/actions/runs/50818474861), job 156834533598 success; registros INSTALLER_BUNDLE, PACKAGE_ARCHIVE, PACKAGE_INSTALL releídos. Artefacto 17444837362, 17956040 bytes ZIP, publicado para CI Ubuntu x86_64, retención 7 días. Instalación desde gestor incluido, comprobación de imports QML/JS, retirada, fixture KDE intacto, no autoinicio implícito. Comprobación de no sobrescritura de ambos formatos. No distribuir binario Ubuntu como nativo CachyOS.
- No se ejecutó instalación ni sesión gráfica en el equipo del mantenedor; bundle nativo pendiente de generación en su entorno. No constituye .pkg.tar.zst nativo ni publicación estable.

## AL-03: coherencia documental

README de ambas ramas tenía síntesis de noviembre que negaba instalación y acciones SNI ya operativas, tareas antiguas presentadas como vigentes. Actualizar presentación sin convertir antecedentes en requisitos ni declarar estabilidad plena. README experimental `986469fd7ca6cf3d50532466bc26d02476f36e77` releído; README main y enlace relativo roto de la auditoría comparativa 06/12 corregidos, información detallada centralizada en Estado/Plan e instalación T49. Manifest: AL-02. No se borran registros históricos ni políticas ratificadas.

## AL-04: rendimiento y fiabilidad pendientes

En la CI de paquete actual, prueba LauncherSurfaceMotion aprobada (incluye tamaño de encabezado y magnificación), pero el log emite `QML LauncherQuickAccess: Binding loop detected for property "entries"` en el fixture del popup. Es evidencia de advertencia en Qt aislada, no un fallo visible confirmado en CachyOS. Corregir ciclo demostrado, preservar orden, navegación, lupa y tamaños, exigir prueba Qt sin esa advertencia y regresión completa; no atribuir CPU/RAM antes de medir. AG-05 mantiene medición nativa comparable pendiente. #26 conserva prioridad rectora, no se amplía el transporte o las políticas sin ratificación.
