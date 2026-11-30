# Cómo colaborar con Plasma SmartBar

> **Política de licencia vigente (ratificación del propietario, 29/11/2026):** TODO el material **original del proyecto que no sea una imagen** se distribuye bajo **MIT**: código fuente, QML/Qt/C++, scripts, pruebas, herramientas, configuración, manifiestos, metadatos, recursos no gráficos, documentación y textos. **Excepción: imágenes** (PNG, GIF, SVG de imagen, logos, iconografía gráfica y wallpapers), con su licencia específica; los originales autorizados por el mantenedor se dedican a **CC0 1.0 Universal** solamente en la medida de sus derechos. **Los materiales, bibliotecas y dependencias de terceros conservan sus licencias, titulares y avisos; nunca se relicencian automáticamente bajo MIT o CC0.** La licencia del código original permanece MIT en `LICENSE` y los metadatos KDE. **GPL-3.0 no es la licencia vigente de Plasma SmartBar.**
>
> **Regla obligatoria de entorno:** el mantenedor usa **Fish** como shell interactiva en CachyOS (KDE Plasma 6/KWin/Wayland). Los comandos para copiar en su terminal deben ser válidos en Fish: usar líneas sucesivas y `and` para encadenarlas; no utilizar `&&` ni construcciones exclusivas de Bash como comandos interactivos. Los scripts internos `.sh` con cabecera Bash se invocan desde Fish con `bash ruta/script.sh`. No pedir nuevamente qué shell utiliza.
>
> **Prevalencia y pruebas:** las decisiones posteriores ratificadas prevalecen sobre ejemplos históricos. Separar **confirmado, implementado, probado con Node, probado en QML/KWin/Wayland y pendiente**; no presentar resultados de simulación como integración real. Preservar el panel KDE y los logs. No repetir pruebas aprobadas si no hubo cambios relevantes o regresiones.

Gracias por querer colaborar. Existe un **prototipo funcional experimental en CachyOS**, pero todavía no hay un complemento estable y validado para instalar en el panel de uso diario.

## Antes de proponer cambios
Leé la [Constitución técnica](docs/CONSTITUCION_TECNICA.md), el [Manual Maestro](docs/MANUAL_MAESTRO.md) y las reglas de [gobernanza](GOVERNANCE.md).

La dirección funcional y de diseño del proyecto oficial corresponde al mantenedor. La comunidad es bienvenida para mejorar rendimiento, corregir bugs, investigar compatibilidad de Plasma/KWin y aportar pruebas. **Las propuestas no se fusionan automáticamente.**

## Reportar errores
Indicá versión de Plasma/KWin, distribución, Wayland/X11, pasos para reproducir, resultado esperado/observado y evidencias libres de datos personales. Antes de abrir un issue, comprobá si ya existe uno similar.

## Proponer funcionalidades
Describí qué problema resuelve la función y a qué sección del manual corresponde. Si modifica alguna regla confirmada, pedí discusión y aprobación **antes** de programarla. Evitá modificar el diseño fundamental por iniciativa propia.

## Enviar un pull request
- Trabajá en tu fork y rama; PRs pequeños y documentados son más fáciles de revisar.
- Incorporá pruebas cuando exista código ejecutable.
- No aumentes la altura de la barra durante cambios de estado; no desplaces pestañas ni alteres la prioridad fullscreen.
- Evitá dependencias innecesariamente pesadas y regresiones de rendimiento.
- Si reutilizás componentes ajenos, verificá compatibilidad con la licencia MIT del código y los avisos y licencias específicos de cada recurso gráfico y conservá los avisos aplicables.
- No incluyas secretos, credenciales, información privada ni recursos gráficos sin permiso.
- La aceptación requiere revisión técnica y aprobación del mantenedor.

## Primeras contribuciones útiles
Investigación documentada de APIs de Qt 6/QML, Plasma y KWin; inventario de controles existentes reutilizables; matriz de pruebas en CachyOS/Fedora KDE/Debian KDE; pruebas de maximización, fullscreen y manejo de foco.

## Nota sobre forks
Podés crear y mantener una variante independiente conforme a MIT para código propio y a las licencias individuales para recursos gráficos. Tu variante no debe presentarse engañosamente como una publicación oficial del mantenedor.
