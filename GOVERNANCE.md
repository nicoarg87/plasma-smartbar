# Gobierno y mantenimiento del proyecto oficial

> **Política de licencia vigente (ratificación del propietario, 29/11/2026):** TODO el material **original del proyecto que no sea una imagen** se distribuye bajo **MIT**: código fuente, QML/Qt/C++, scripts, pruebas, herramientas, configuración, manifiestos, metadatos, recursos no gráficos, documentación y textos. **Excepción: imágenes** (PNG, GIF, SVG de imagen, logos, iconografía gráfica y wallpapers), con su licencia específica; los originales autorizados por el mantenedor se dedican a **CC0 1.0 Universal** solamente en la medida de sus derechos. **Los materiales, bibliotecas y dependencias de terceros conservan sus licencias, titulares y avisos; nunca se relicencian automáticamente bajo MIT o CC0.** La licencia del código original permanece MIT en `LICENSE` y los metadatos KDE. **GPL-3.0 no es la licencia vigente de Plasma SmartBar.**
>
> **Regla obligatoria de entorno:** el mantenedor usa **Fish** como shell interactiva en CachyOS (KDE Plasma 6/KWin/Wayland). Los comandos para copiar en su terminal deben ser válidos en Fish: usar líneas sucesivas y `and` para encadenarlas; no utilizar `&&` ni construcciones exclusivas de Bash como comandos interactivos. Los scripts internos `.sh` con cabecera Bash se invocan desde Fish con `bash ruta/script.sh`. No pedir nuevamente qué shell utiliza.
>
> **Prevalencia y pruebas:** las decisiones posteriores ratificadas prevalecen sobre ejemplos históricos. Separar **confirmado, implementado, probado con Node, probado en QML/KWin/Wayland y pendiente**; no presentar resultados de simulación como integración real. Preservar el panel KDE y los logs. No repetir pruebas aprobadas si no hubo cambios relevantes o regresiones.

## Dirección funcional
El repositorio oficial **nicoarg87/plasma-smartbar** es administrado por su mantenedor. El mantenedor establece visión, experiencia de uso, prioridades y aprobación final de cambios de diseño, ayudándose de colaboradores para ingeniería, pruebas y revisión de código.

## Qué puede hacer la comunidad
- Leer el código, reportar fallos y sugerir mejoras.
- Crear forks y redistribuir versiones propias de acuerdo con la licencia MIT del código y la licencia específica de cada recurso gráfico.
- Enviar pull requests para que el proyecto oficial considere integrar cambios.
- Participar en discusiones técnicas y documentación.

**Ningún fork ni PR modifica la versión oficial sin una integración autorizada.** Mantener una versión distinta no convierte esa versión en oficial.

## Cómo se incorporan cambios
1. Registrar issue o propuesta; referirse a la [Constitución técnica](docs/CONSTITUCION_TECNICA.md) y al [Manual Maestro](docs/MANUAL_MAESTRO.md).
2. Para bugs o compatibilidad: describir reproducción, entorno y prueba de no regresión.
3. Para cambio funcional o visual importante: esperar aprobación de diseño antes de implementar.
4. Enviar PR con cambios acotados y pruebas; solicitar revisión técnica y funcional.
5. El mantenedor autorizado acepta, pide cambios o rechaza. Las versiones oficiales se etiquetan y documentan.

## Reglas de seguridad y acceso
- No conceder permisos de escritura ni de administración a desconocidos o solo por tener aportes valiosos.
- Habilitar protección/reglas de la rama main y revisar permisos desde GitHub Settings (tarea de configuración externa a este archivo).
- No añadir secretos, claves, datos personales ni código de terceros sin verificar licencias.
- Nunca ejecutar código de PR no confiable con secretos de GitHub.
- Mantener criterios de rendimiento, accesibilidad y compatibilidad como bloqueadores de publicación.

## Cambios a la constitución
Requieren discusión pública o privada documentada y aprobación explícita del mantenedor. Se actualizan en un PR separado con explicación de los requisitos alterados y su impacto.

## Licencia y autoría
El código y la documentación propia del repositorio se distribuyen bajo MIT (archivo [LICENSE](LICENSE)); los recursos gráficos tienen licencias separadas, documentadas en [LICENCIAS_RECURSOS_GRAFICOS.md](docs/LICENCIAS_RECURSOS_GRAFICOS.md). La licencia MIT permite usos comerciales y crear forks, preservando los avisos requeridos. Las publicaciones históricas conservan los permisos originalmente concedidos bajo sus respectivas licencias; MIT es la licencia actual del código propio. El control del repositorio oficial es independiente de los derechos sobre contribuciones de terceros y de eventuales marcas.
