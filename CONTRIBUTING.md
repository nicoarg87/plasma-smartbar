# Cómo colaborar con Plasma SmartBar

**Política MIT universal del proyecto — ratificada expresamente el 29/11/2026:** **todos los archivos y materiales originales de Plasma SmartBar que no sean imágenes** se distribuyen bajo **MIT**, incluyendo QML/Qt/C++, scripts Fish/Bash/Node, pruebas, configuración, manifiestos, metadatos, textos, manuales, documentación, herramientas, prototipos y recursos no gráficos propios. **Única excepción por tipo: imágenes** (PNG, SVG de imagen, GIF, wallpapers, logos y demás arte visual), que conservan sus licencias específicas documentadas; las imágenes originales autorizadas por el mantenedor se dedican a **CC0 1.0 Universal** en la medida de sus derechos. El proyecto no puede relicenciar componentes externos ni atribuirse derechos sobre materiales ajenos. La licencia MIT actual del repositorio permanece en `LICENSE` y `KPlugin.License`. Cualquier mención de GPL-3.0 como política actual es un error histórico que no rige. Ninguna modificación de las reglas de licencia queda delegada a colaboradores o IA.


Gracias por querer colaborar. El proyecto cuenta con un **prototipo funcional experimental en CachyOS**, pero todavía no existe un complemento estable y validado para instalar en el panel de uso diario.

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
