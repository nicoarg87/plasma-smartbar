## Tipo de cambio
- [ ] Corrección de bug
- [ ] Prueba o compatibilidad
- [ ] Documentación
- [ ] Nueva función ya aprobada
- [ ] Propuesta que necesita decisión de diseño

## Qué problema resuelve
<!-- Describir brevemente. -->

## Relación con la constitución/manual
<!-- Enlaces a las secciones relevantes y cualquier requisito afectado. Los cambios de diseño fundamentales necesitan aprobación explícita. -->

## Pruebas y compatibilidad
<!-- Versión Plasma/KWin, distribución, Wayland/X11, resultados de pruebas; capturas si son útiles. -->

## Checklist
- [ ] No cambia la altura fija de la barra y de sus expansiones horizontales.
- [ ] No desplaza pestañas ni modifica indebidamente el tamaño/foco de ventanas.
- [ ] Respeta pantalla completa real y la **convivencia condicional SO/bandeja**: abiertas simultáneamente si caben, prioridad de la última si no hay espacio.
- [ ] No añade dependencias pesadas innecesarias ni secretos.
- [ ] **MIT para todos los materiales originales salvo imágenes**; las imágenes conservan su licencia específica (CC0 si corresponde). **No se relicencian terceros**.
- [ ] Si incorporé o reutilicé materiales o dependencias de terceros, registré **fuente, versión, titular, licencia, avisos y condiciones de distribución**; verifiqué las obligaciones correspondientes sin atribuirles MIT/CC0.
- [ ] Los comandos ofrecidos al mantenedor para su terminal son **Fish**; los scripts Bash internos se invocan con `bash ruta/script.sh` desde Fish.
- [ ] Distinguí las pruebas Node/mock de las verificaciones reales QML/KWin/Wayland; no marqué funcionalidades sin probar como aprobadas.
- [ ] Actualicé documentación y pruebas cuando corresponde.

**Nota:** un PR es una propuesta; la incorporación a la versión oficial depende de revisión y aprobación del mantenedor.
