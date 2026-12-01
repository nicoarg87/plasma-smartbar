# Plasma SmartBar Islands

> **Revisión documental:** 01/12/2026. Esta fecha identifica la revisión de encabezados y trazabilidad, no una nueva versión del software ni una nueva validación funcional. Las fechas de decisiones y pruebas se conservan; consultar [evidencia vigente](docs/ESTADO_PROYECTO.md#evidencia-vigente--01122026).

**Barra inteligente, minimalista y modular para Linux con KDE Plasma 6: arriba por defecto, abajo como modo configurable previsto.**

> **Estado vigente al 29/11/2026:** el repositorio mantiene su rama principal `main` y la rama experimental `prototype/v0.1-islas-so`. El prototipo se ejecutó en CachyOS/KDE Plasma 6 y ya cuenta con ensayos funcionales de tareas/ventanas reales, agrupación, vistas previas y comportamientos de las islas. La bandeja KDE real muestra indicadores SNI, pero sus clics siguen deshabilitados por seguridad; un lector aislado interpretó dos menús reales con 21 entradas. **No existe una versión instalable validada para uso diario**, ni se considera demostrada la compatibilidad integral de controles/pestañas/fullscreen bajo KWin/Wayland. Modo inferior pendiente.
>
> **Política vigente:** todo material **original no gráfico** del proyecto (código, scripts, configuraciones, pruebas, documentación, metadatos y recursos propios que no sean imágenes) se publica bajo **MIT**; **las imágenes** siguen sus licencias específicas (originales autorizadas: CC0 1.0 Universal, hasta donde existan derechos). **No se relicencian dependencias ni materiales de terceros**. En ensayos, la terminal interactiva del mantenedor es **Fish**; los comandos para copiar y pegar deben emplear sintaxis Fish.

## Idea principal
Plasma SmartBar Islands busca concentrar la gestión de ventanas en **islas de una barra horizontal de grosor constante**, sin llenar el escritorio de tareas visibles de forma permanente. **Se desarrolla primero arriba y se admite como modo oficial configurable abajo:**

- Un **lanzador izquierdo** permite buscar e iniciar programas instalados.
- Un botón **SO** a la derecha abre hacia la **izquierda** una fila horizontal de fichas de **aplicaciones ya abiertas**. Por defecto agrupa todas las ventanas de una aplicación en una ficha; puede desagruparse por configuración.
- Una **bandeja expandible** se abre horizontalmente a la izquierda. **SO y bandeja pueden permanecer abiertas simultáneamente si hay espacio; si no, al abrir una se contrae la otra**.
- Los botones de minimizar, restaurar y cerrar se integran arriba al maximizar una ventana.
- SO y bandeja pueden **cubrir temporalmente las pestañas del navegador**, pero jamás bajarlas, agrandar la barra o redimensionar la ventana.
- Video y juegos en **pantalla completa real** ocultan los controles superiores.
- Seleccionar una ventana **mantiene SO abierto por defecto** (issue #23, ratificación del 25/11); la autocontracción es configurable. El launcher siempre se cierra al elegir un programa.

**Regla de diseño central:** la altura configurada de la barra es **invariable durante todos los estados**, tanto **arriba** como **abajo**. Los paneles secundarios flotan **hacia el interior de la pantalla**, sin modificarla. Al maximizar, los controles de SmartBar están en el borde elegido: **superior o inferior**. Mover los controles **originales** de todas las aplicaciones no está garantizado y requiere pruebas con KWin/Wayland.

**Extensibilidad:** las orientaciones verticales izquierda/derecha quedan como experimentación futura, no como modos comprometidos. La arquitectura debe separar orientación/posición de la lógica de tareas. [Prueba de modo inferior #2](https://github.com/nicoarg87/plasma-smartbar/issues/2).

## Documentación rectora
- [Constitución técnica](docs/CONSTITUCION_TECNICA.md) — reglas innegociables y autoridad del diseño.
- [Manual Maestro](docs/MANUAL_MAESTRO.md) — especificación detallada, historia de decisiones, opciones y requisitos.
- [Arquitectura modular](docs/ARQUITECTURA_MODULAR.md) — responsabilidades, validación por capas y seguridad.
- [Gobernanza](GOVERNANCE.md) — quién dirige y cómo se aprueban los cambios.
- [Contribuir](CONTRIBUTING.md) — reportar bugs, discutir mejoras y enviar pull requests.
- [Hoja de ruta](ROADMAP.md) — desarrollo por etapas.
- [Continuidad entre conversaciones](docs/CONTINUIDAD_CHATGPT.md) — protocolo para retomar el proyecto sin perder decisiones.
- [Instrucciones para Proyecto ChatGPT](docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md) — texto listo para pegar en la configuración del proyecto.
- [Estado actualizado](docs/ESTADO_PROYECTO.md) — avances realmente hechos y próximos pasos.

## Tecnología y prioridades
Qt 6, QML/Qt Quick, KDE Plasma 6 y KWin. Prioridad: **rendimiento, estabilidad, compatibilidad y accesibilidad**. La primera versión se centrará en el núcleo funcional **sin animaciones complejas ni multimedia MPRIS**; los temas, efectos y herramientas llegarán más adelante.

## Código abierto y dirección
Este repositorio es **público**. El código y la documentación propia se publican bajo **licencia MIT** (ver [LICENSE](LICENSE)); los gráficos tienen su propia licencia y procedencia en [Licencias de recursos gráficos](docs/LICENCIAS_RECURSOS_GRAFICOS.md). Los **GIF, imágenes y wallpapers originales** creados mediante ChatGPT u otras herramientas de imagen por IA y aportados por el mantenedor, incluyendo **Playa 24hs (Día, Atardecer y Noche)**, se dedican a **CC0 1.0 Universal** en la medida de sus derechos. Los materiales de terceros y archivos ajenos cargados por usuarios no quedan autorizados automáticamente. Las publicaciones históricas conservan las autorizaciones concedidas originalmente; el proyecto actual usa MIT para código propio y CC0 para imágenes propias autorizadas.

**El mantenedor dirige la versión oficial.** Las personas interesadas pueden reportar errores, proponer funcionalidades o crear sus propias versiones; los cambios externos solo se incorporan al proyecto oficial después de revisión y aprobación. La Constitución Técnica y el Manual Maestro son la referencia funcional del repositorio.

## Estado actual
- [x] Repositorio público; cambio autorizado a MIT para código/documentación propia el 16/11/2026.
- [x] Especificación funcional y reglas de colaboración iniciales.
- [ ] Diseño e investigación de las APIs necesarias.
- [ ] Primer prototipo superior de barra y gestión de ventanas.
- [ ] Modo inferior con controles SmartBar en la parte baja, pendiente de pruebas técnicas.
- [ ] Pruebas de funcionamiento, foco, compatibilidad y fullscreen.
- [ ] Lanzamiento experimental.

**No usar las imágenes conceptuales previamente rechazadas como especificación.**


**Prueba actual v0.1:** interfaz con nombre público Plasma SmartBar Islands, imagen SO tropical incluida en ZIP de ensayo por separado, y Malvina con autoocultamiento predeterminado y hover retardado configurable. Código experimental en rama `prototype/v0.1-islas-so`; para instrucciones ver [README de prueba](https://github.com/nicoarg87/plasma-smartbar/blob/prototype/v0.1-islas-so/prototype/v0.1/README.md). No reemplazar el panel existente.
