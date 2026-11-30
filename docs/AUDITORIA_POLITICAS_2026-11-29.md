# Auditoría de coherencia normativa — 29/11/2026

**Repositorio oficial:** `nicoarg87/plasma-smartbar`. **Mantenedor y autoridad funcional:** `nicoarg87`. Esta auditoría documenta discrepancias, rectificaciones y límites de evidencia; no declara estable al prototipo experimental ni modifica decisiones funcionales.

## Reglas rectoras ratificadas por el mantenedor

1. **MIT para todo el material original del proyecto excepto imágenes:** Qt/QML/C++, scripts, pruebas, configuración, documentación, datos y archivos no gráficos originales, manifiestos y metadatos. `LICENSE` y `KPlugin.License` se mantienen en MIT.
2. **Imágenes exceptuadas:** cada imagen, logo, GIF, icono gráfico y wallpaper conserva su licencia específica. Las creaciones originales autorizadas por el mantenedor se dedican a CC0 1.0 Universal en la medida legal y de sus derechos; obras ajenas y marcas no quedan automáticamente autorizadas.
3. **Terceros:** código, componentes, recursos y dependencias de terceros mantienen sus condiciones, licencias, titulares y avisos. El proyecto **no puede aplicar unilateralmente MIT ni CC0 a terceros**. Antes de distribuir paquetes, documentar nombre/componente, fuente, versión, titular, licencia SPDX o texto, avisos requeridos y modalidad de enlace/distribución. No suponer compatibilidad sin verificar.
4. **Fish como shell interactiva del mantenedor** sobre CachyOS, KDE Plasma 6 y KWin/Wayland. Todos los comandos que se entreguen para pegar usan Fish: líneas secuenciales con `and` cuando dependen del éxito anterior. Los scripts Bash internos se pueden ejecutar con `bash ruta/script.sh` desde Fish.
5. **Gobernanza:** decisiones del mantenedor por encima de propuestas de IA/forks; no agregar controles ni cambiar requisitos confirmados sin aprobación. Mantener panel KDE y preferencias intactas.
6. **Evidencia y pruebas:** separar confirmado, implementado, probado con mocks/Node, probado en Qt/KWin/Wayland y pendiente; no repetir pruebas ya aprobadas sin cambio relevante ni regresión. Conservar los logs y trazas relevantes.

## Hallazgos y medidas aplicadas

| Hallazgo | Medida en la rama experimental | Medida para `main` |
| --- | --- | --- |
| Licencia contradictoria entre instrucciones externas y repositorio | Constitución, Manual, plantilla, continuidad, arquitectura, licencias, gobernanza y contribución ratifican MIT salvo imágenes y respetan terceros | PR documental [#27](https://github.com/nicoarg87/plasma-smartbar/pull/27) sin código experimental |
| Fish registrado solo en continuidad | Se elevó a Constitución, Manual, plantilla, arquitectura y resúmenes vigentes | Se elevó a documentos rectores en PR #27 |
| Encabezados antiguos que figuraban como estado actual | Síntesis vigente en README, ROADMAP y ESTADO; historia preservada | Síntesis equivalente en PR #27 |
| Issue #1 exigía exclusión absoluta entre SO y bandeja | Se anotó la sustitución por coexistencia condicional | Se corrigió directamente en el issue |
| Issue #6 describía funciones Web/IA como no implementadas | Se aclaró su carácter histórico y los avances de la rama | Se corrigió directamente en el issue |
| Issues #24 y #26 con introducciones históricas | Se identificaron lectura SNI pasiva y política de conservación de logs vigentes | Se corrigieron directamente en los issues |
| Test de licencia rechazaba menciones aclaratorias a licencias antiguas | Se mantuvo la prohibición de referencias operativas a licencias distintas y se agregaron controles de MIT salvo imágenes, terceros y Fish | Test pertenece al prototipo experimental; no se importa código a `main` |

## Evidencia técnica y límites

- El test `prototype/v0.1/tests/test_license_policy.cjs` fue ampliado para exigir MIT, excepción de imágenes, advertencias de terceros y Fish, además de los metadatos y manifiestos. **Su fuente vigente aprobó una evaluación JavaScript aislada con documentos leídos de GitHub**, no una nueva ejecución nativa en CachyOS.
- En `prototype/v0.1/native_probes/CMakeLists.txt` se observan dependencias Qt6 (Core, Gui, Qml, Quick y DBus opcional). **No se realizó una certificación de todas las licencias de terceros de la distribución ni una auditoría legal completa de compatibilidad de empaquetado**; registrar esa tarea antes de distribuir binarios.
- La bandeja real SNI está pasiva por seguridad tras la falla de QtDBus. La lectura de dos menús y 21 elementos, 15/15 pruebas del decodificador, 13/13 de elegibilidad y 12/12 de revalidación constan como probadas en CachyOS. **No hay clics SNI reales funcionales probados ni solución confirmada del riesgo de reentrada en QtDBus.**
- Las comprobaciones unitarias no acreditan por sí mismas la carga de QML, foco de ventanas, regiones de entrada Wayland, estabilidad de LayerShell, compatibilidad de pestañas ni comportamiento fullscreen completo. No se permite calificarlas como resueltas sin prueba específica.

## Pendientes antes de certificar un paquete estable

- Inventario verificable de terceros y cumplimiento de licencias/avisos según se distribuyan dependencias y recursos; **no relicenciar terceros**.
- Revisión técnica y pruebas selectivas de integración Qt/KWin/Wayland de los módulos recientemente extraídos, sin repetir pruebas manuales aprobadas que no cambiaron.
- Mecanismo seguro de activación y menú SNI que no reintroduzca el SIGABRT, con manejo de eventos, revalidación y permisos probados.
- Mantener el PR de prototipo [#3](https://github.com/nicoarg87/plasma-smartbar/pull/3) separado del PR exclusivamente documental [#27](https://github.com/nicoarg87/plasma-smartbar/pull/27).
- **Instrucciones activas del Proyecto en la interfaz de ChatGPT:** la plantilla del repositorio ya se corrigió. La configuración real del Proyecto de ChatGPT es independiente y no cambia automáticamente al modificar GitHub; el mantenedor debe actualizar ese campo para eliminar cualquier instrucción contradictoria aún presente.

**No declarar cerrada la auditoría técnica integral ni un software listo para uso diario mientras persistan los puntos anteriores.** Esta auditoría de políticas puede considerarse registrada y las contradicciones normativas principales fueron corregidas en las ramas indicadas.


## 29/11/2026 — Segunda auditoría: primera corrección de código SNI

**DEFECTO REPRODUCIDO ANTES DEL CAMBIO:** `sni_dbusmenu_action_policy.js` rechazaba opciones DBusMenu de `type="standard"`; el protocolo usa `"standard"` como tipo normal por defecto, a menudo omitido del diccionario de propiedades. La política anterior solo autorizaba `type=""`. **CORREGIDO EN RAMA EXPERIMENTAL**: se acepta únicamente `""` o `"standard"` para entradas habilitadas, visibles y sin hijos/submenú. `"separator"`, tipos personalizados, identidades/revisiones cambiadas siguen denegados. **No se enviaron eventos D-Bus ni se alteró QML o el panel KDE.**

**PRUEBAS NUEVAS:** `test_sni_dbusmenu_action_policy.cjs` pasa de 13 a **16 casos**, cubre tipo estándar explícito, tipo de proveedor desconocido y submenú declarado estándar; la suite de revalidación mantiene **12 casos**. **Evaluación JavaScript aislada con fuentes recién obtenidas de GitHub: 16/16 + 12/12 PASS.** Falta ejecución con Node nativo en CachyOS de estos dos archivos modificados/relacionados; no repetir el inspector D-Bus de 21 entradas ni pruebas visuales previas.

**PENDIENTE POR SEPARADO:** rechazo de nombres D-Bus conocidos (no únicos) por `validService`; todavía sin corregir. La configuración activa de instrucciones del Proyecto en ChatGPT es independiente de GitHub y requiere la edición directa del usuario (MIT salvo imágenes, terceros, Fish y convivencia condicional SO/bandeja).
