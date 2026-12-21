# Plasma SmartBar Islands

**Barra inteligente, minimalista y modular para Linux con KDE Plasma 6 y KWin/Wayland.**

> **Estado al 21/12/2026:** versión experimental instalable y reversible, utilizada cotidianamente por el mantenedor en CachyOS. Soledad y Malvina, gestión de ventanas, launcher de aplicaciones y archivos, favoritos y carrusel, temas y bandeja de sistema real se encuentran en uso. No es una beta o versión estable formal ni está certificada para todas las distribuciones, escalas, monitores o situaciones de pantalla completa.

## Diseño

- **Soledad:** gestión de ventanas y aplicaciones abiertas, launcher local y bandeja de sistema real. SO y bandeja pueden coexistir si caben; sus autocontracciones están desactivadas por defecto. El launcher se cierra al iniciar una aplicación.
- **Malvina:** acceso configurable a servicios de búsqueda web, IA y correo.
- La altura de la barra permanece fija; los paneles secundarios se abren hacia el interior, sin redimensionar ventanas ni pestañas. No se debe interferir con aplicaciones en pantalla completa.
- Los temas, efectos gráficos y preferencias existentes se conservan. El modo inferior y la compatibilidad integral requieren validación adicional.

## Instalación experimental

La rama de código es [prototype/v0.1-islas-so](https://github.com/nicoarg87/plasma-smartbar/tree/prototype/v0.1-islas-so). El [procedimiento de instalación y rollback](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/INSTALACION_EXPERIMENTAL_T49.md) explica cómo construir para el equipo de destino, verificar e instalar sin root, sin cambiar el panel KDE y sin borrar preferencias. El autoinicio se habilita mediante una orden explícita.

El constructor admite también `--installer`: genera un archivo autónomo que contiene el paquete de ejecución y el gestor de la misma revisión. Los artefactos de CI se construyen en Ubuntu, no deben instalarse como binarios nativos de CachyOS.

## Documentación rectora

- [Constitución técnica](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/CONSTITUCION_TECNICA.md) y [Manual Maestro](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/MANUAL_MAESTRO.md): autoridad y requisitos.
- [Estado actualizado](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/ESTADO_PROYECTO.md), [plan de saneamiento](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/PLAN_SANEAMIENTO.md), [hoja de ruta](https://github.com/nicoarg87/plasma-smartbar/blob/main/ROADMAP.md) y [arquitectura modular](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/ARQUITECTURA_MODULAR.md): evidencia y pendientes.
- [Gobernanza](https://github.com/nicoarg87/plasma-smartbar/blob/main/GOVERNANCE.md), [Contribuir](https://github.com/nicoarg87/plasma-smartbar/blob/main/CONTRIBUTING.md), [Continuidad](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/CONTINUIDAD_CHATGPT.md) e [instrucciones rectoras para ChatGPT](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md).

## Tecnología y prioridades

Qt 6, QML/Qt Quick, KDE Plasma 6, KWin y Wayland. La prioridad actual es estabilización, rendimiento, accesibilidad, diagnóstico y compatibilidad, sin sacrificar las funciones o los efectos aprobados. La terminal interactiva del mantenedor es Fish.

## Licencias y dirección

Este repositorio es público. El código y la documentación propios se publican bajo [MIT](LICENSE). Los recursos gráficos originales autorizados se dedican a CC0 1.0 Universal sobre los derechos que se puedan conceder; [inventario de licencias](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/LICENCIAS_RECURSOS_GRAFICOS.md). Los materiales y dependencias de terceros mantienen sus avisos y licencias.

El mantenedor dirige la versión oficial. Las contribuciones se incorporan después de su revisión y aprobación.
