# Gobierno y mantenimiento del proyecto oficial

**Política MIT universal del proyecto — ratificada expresamente el 29/11/2026:** **todos los archivos y materiales originales de Plasma SmartBar que no sean imágenes** se distribuyen bajo **MIT**, incluyendo QML/Qt/C++, scripts Fish/Bash/Node, pruebas, configuración, manifiestos, metadatos, textos, manuales, documentación, herramientas, prototipos y recursos no gráficos propios. **Única excepción por tipo: imágenes** (PNG, SVG de imagen, GIF, wallpapers, logos y demás arte visual), que conservan sus licencias específicas documentadas; las imágenes originales autorizadas por el mantenedor se dedican a **CC0 1.0 Universal** en la medida de sus derechos. El proyecto no puede relicenciar componentes externos ni atribuirse derechos sobre materiales ajenos. La licencia MIT actual del repositorio permanece en `LICENSE` y `KPlugin.License`. Cualquier mención de GPL-3.0 como política actual es un error histórico que no rige. Ninguna modificación de las reglas de licencia queda delegada a colaboradores o IA.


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
El código y la documentación propia del repositorio se distribuyen bajo MIT (archivo [LICENSE](LICENSE)); los recursos gráficos tienen licencias separadas, documentadas en [LICENCIAS_RECURSOS_GRAFICOS.md](docs/LICENCIAS_RECURSOS_GRAFICOS.md). La licencia MIT permite usos comerciales y crear forks, preservando los avisos requeridos. Las publicaciones históricas conservan los permisos otorgados bajo sus licencias originales; esto no cambia la licencia MIT vigente del proyecto. El control del repositorio oficial es independiente de los derechos sobre contribuciones de terceros y de eventuales marcas.
