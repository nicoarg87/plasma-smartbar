# Plan obligatorio de saneamiento — 01/12/2026

**Avance 06/12/2026 — T04-A, extracción de paleta (#15/#25):** prueba obsoleta buscaba extractor y controles en SoledadSettings; se corrigen referencias a SoledadPaletteSampler y SoledadAppearancePage. Se detectó además referencia implícita `paletteSampler` en página extraída sin propiedad explícita: `5624b37` y `314b1ae` conectan dependencia requerida `paletteSamplerTarget` como en Logo/Temas, sin cambiar algoritmo ni comportamiento aprobado. `c28a651` actualiza prueba, conserva muestras RGB y comprueba cableado, ambos destinos, HEX y gradiente. 37 aserciones positivas en V8 con FS/assert/vm simulados; CI [47663794121](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47663794121) en ejecución al consultar. Sin prueba nativa Qt; último total confirmado 79/119. Plantilla main blob `cebb01955f73e401b9418f47fd3e905c89fc5ddb`.

**Verificación CI 06/12/2026 — T04-A:** [ejecución 47663307870](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47663307870), job 146125533062, commit `7254654`: 79/119 pruebas sin fallos, 40 fallidas por clasificar. `test_opacidad_dia90.cjs` y regresión complementaria `test_opacidad_uniforme_temas.cjs` aprobadas en Node real. Se conserva 90 % en defaults/captura histórica, 60 % exclusivo Playa y preferencias personales conforme a #17; 66 aserciones V8 previas con FS/assert simulados. Sin cambios funcionales ni prueba nativa. Caso resuelto en alcance de prueba; próximo `test_palette_extractor.cjs`. Plantilla main blob `cebb01955f73e401b9418f47fd3e905c89fc5ddb`.

**Avance 06/12/2026 — T04-A, opacidad Día (#17/#25):** `7254654` corrige exclusivamente `test_opacidad_dia90.cjs`. La regla histórica de aplicación universal al 90 % fue sustituida el 25/11 por 60 % exclusivo de Playa 24hs; defaults y captura histórica conservan 90 %, packs propios conservan sus valores. Se mantienen controles de respaldo, no duplicación y ausencia de botones nuevos. 66 aserciones positivas en V8 con FS/assert simulados. CI [47663307870](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47663307870) en ejecución al consultar. Sin cambio funcional ni prueba nativa; último total confirmado 78/119. Plantilla main blob `cebb01955f73e401b9418f47fd3e905c89fc5ddb`.

**Verificación CI 06/12/2026 — T04-A:** [ejecución 47662412415](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47662412415), job 146122704244, commit `026c76e`: 78/119 pruebas sin fallos, 41 fallidas por clasificar. `test_no_floating_so_tooltips.cjs` aprobado en Node real, 30 aserciones V8 con FS/assert simulados previas. Se conserva cobertura de ambos modos y acciones de ventanas; sin cambios funcionales. Caso resuelto en alcance de prueba; próximo `test_opacidad_dia90.cjs`. Plantilla main blob `cebb01955f73e401b9418f47fd3e905c89fc5ddb`.

**Avance 06/12/2026 — T04-A, caso tooltips (#22/#25):** `026c76e` actualiza exclusivamente `test_no_floating_so_tooltips.cjs`: verifica el delegado real extraído, ambos modos right/center, fichas simuladas, audio, selección/cierre y ausencia de tooltips en miniaturas y módulos asociados. 30 aserciones positivas en V8 con FS/assert simulados; CI [47662412415](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47662412415) en ejecución al consultar. No se modifica código funcional ni panel KDE. Último total confirmado 77/119; no cerrar caso hasta comprobar CI. Plantilla main blob `cebb01955f73e401b9418f47fd3e905c89fc5ddb`.

**Verificación CI 06/12/2026 — T04-A:** [ejecución 47660960649](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47660960649), job 146118142004, commit `7ce2067`: 77/119 pruebas sin fallos, 42 fallidas por clasificar. `test_native_applet_access.cjs` aprobado en Node real. La prueba esperaba Bóvedas primero tras traslado sin posición explícita; ahora verifica incorporación al final, inserción explícita, persistencia y ausencia de duplicación; 28 aserciones V8 con FS/assert/vm simulados y CI real positivo. Sin modificación funcional ni nueva prueba nativa. Primer arnés V8 falló por shebang, corregido. Seguimiento #25; próximo caso `test_no_floating_so_tooltips.cjs`. Plantilla main blob `cebb01955f73e401b9418f47fd3e905c89fc5ddb`.

**Verificación CI 06/12/2026 — T04-A:** [ejecución 47612339644](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47612339644), job 145964608579, commit `862c040`: 76/119 pruebas sin fallos, 43 fallidas pendientes de clasificación. `test_real_task_close_placement.cjs` aprobado en Node real; incremento de una prueba respecto del baseline 75/119. Sin cambios funcionales ni nueva prueba nativa. El saneamiento sigue abierto; próximo caso: `test_native_applet_access.cjs`.

**Orden ratificado 06/12/2026:** (1) saneamiento de pruebas automatizadas T04-A; (2) diagnóstico e informes voluntarios #26; (3) rendimiento y recursos; (4) instalación permanente experimental reversible; (5) ampliación de compatibilidad; (6) estadísticas y mantenimiento. Reactivar T04-A ahora, T04-B conserva verificación integral final; T05–T51 mantienen identificadores y criterios. Esta prioridad reemplaza la prioridad funcional anterior sin cerrar pendientes ni levantar salvaguardas. No exigir pruebas manuales redundantes ni modificar el panel KDE.

**Consulta obligatoria por turno (ratificación 01/12/2026):** antes de toda respuesta sustantiva o acción del proyecto, leer íntegramente la [plantilla rectora vigente de main](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md). Aplicar sus reglas, registrar revisión consultada en actuaciones técnicas y releer tras cambios normativos. GitHub main prevalece sobre copias antiguas y resúmenes, sin desplazar decisiones posteriores expresas del mantenedor. El [bloque de arranque](INSTRUCCIONES_ARRANQUE_CHATGPT.md) debe instalarse en el campo activo; la plantilla completa no se recorta. No afirmar instalación ni cumplimiento automático sin evidencia.


Ratificado por el mantenedor: resolver una tarea por vez, sin excepciones salvo autorización expresa suya. Fuente: [auditoría técnica](AUDITORIA_TECNICA_2026-12-01.md). Las tareas iniciales no limitan futuros hallazgos. No repetir pruebas ya aprobadas sin motivo técnico.

## Reglas de transición

Una sola tarea activa dentro del desarrollo o auditoría autorizada. Estados: pendiente, diferida, bloqueada por dependencia concreta, en ejecución, verificación, resuelta. La excepción ratificada del 02/12 permite desarrollo funcional sin cierre previo de todo el saneamiento. Un impedimento se registra como subtarea de la activa y se resuelve antes de avanzar. Hallazgos nuevos se incorporan con identificadores permanentes y criterios de aceptación; no se descartan ni se renumeran. Si una tarea no puede verificarse, permanece bloqueada; solo el mantenedor puede autorizar una excepción explícita, registrada con alcance y razón, sin etiquetar falsamente el problema como resuelto. Cierre exige diagnóstico, implementación o justificación comprobada de inexistencia del defecto, pruebas pertinentes, revisión de regresiones, evidencias y commits/issues, actualización documental y revisión de instrucciones. No modificar requisitos confirmados. No promover prototipo a main ni tocar panel KDE.


**Autonomía operativa ratificada el 01/12/2026:** ejecutar automáticamente las acciones autorizadas de diagnóstico, corrección, pruebas, verificación, documentación y cierre, sin pedir confirmaciones redundantes. Resolver impedimentos con herramientas disponibles antes de requerir intervención. No sustituir decisiones funcionales del mantenedor, no inventar permisos ni evidencias y no avanzar con tareas pendientes sin excepción expresa. Si una operación exige acceso no disponible, registrar el impedimento concreto y limitar la intervención del mantenedor a lo indispensable. La excepción de desarrollo funcional ratificada el 02/12/2026 se aplica según el plan vigente; no permite declarar cerrado un pendiente.

**Criterios operativos de evaluación y cierre — ratificación 02/12/2026:** aplicar íntegramente el [protocolo de seis pasos y reglas contra bucles](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md#criterios-obligatorios-de-evaluación-resolución-y-cierre--ratificados-02122026). Para cada tarea: diagnóstico con alcance y aceptación → corrección → verificación y regresiones pertinentes → documentación → cierre formal publicado y releído → continuidad. Si falla una etapa, corregir esa etapa; no reiniciar las aprobadas sin motivo técnico. Registrar hallazgos ajenos al alcance en la cola, no ampliar artificialmente la tarea activa. Comprobar cualquier impedimento antes de alegarlo. No terminar una actuación dejando un cierre ejecutable sin realizar. El cierre T02 se conserva. T03 cerrada en el corte posterior; consultar cola vigente. Este refuerzo no modifica requisitos funcionales ni criterios de aceptación. Aplicar también el informe obligatorio de resolución incompleta o fallo de la misma plantilla: etapa pendiente, ejecución/evidencia, errores propios o impedimentos concretos, alternativas y corrección/reanudación, e intervención humana mínima si procede. No sustituir ejecución por informe; sincronizar todos los registros antes de comunicar cierre.

## Cola vigente

**T02 — avance verificado:** el issue #1 se actualizó y releyó íntegramente: Node `test_quick_so_autocollapse.cjs` aprobado hasta `f69be75`, #36 cerrado, pendientes SNI/Wayland conservados. PR #43 corrigió Estado, Roadmap y Continuidad en ambas ramas. La revisión rectora consultada es `6a652983f8c434664fd0ccfc6ef415ca59060308`. No se ejecutaron nuevas pruebas funcionales ni se modificó código. T02 continúa activa para completar el contraste documental e issues restantes.


**T02 — consolidación 02/12/2026:** correcciones verificadas de fichas SO (#10/#21), miniaturas (#16), tooltips (#22), efectos (#7), temas (#13/#17), Malvina (#6/#11/#12), paleta (#8) y SNI (#24). Constitución y Manual sincronizados: `f4b20d3`, `e92e416`, `0902573`, `cf8bc79`; separador y Roadmap: `73356ae`, `3ceac20`, `b2575b6`, `aeef30e`. Estado consolidado en ambas ramas; pendientes funcionales no se declaran resueltos. Plantilla `6a652983`. Acceso GitHub de lectura comprobado; no consta rechazo de conexión en las interrupciones anteriores. T02 continúa activa hasta verificar el contraste residual completo.

**Cierre T02 — 02/12/2026:** reconciliación de contradicciones identificadas en Constitución, Manual, Estado, Continuidad, Roadmap, Arquitectura y seguimiento de issues abiertos (22 en el corte). A10 corregido por PR #43 y #36 cerrado; correcciones adicionales consolidadas en `c0ea222`; arquitectura de Malvina reconciliada en `612836f` y `00e7726`; #5 y #15 actualizados y releídos. Los requisitos históricos quedan subordinados a decisiones posteriores ratificadas; los pendientes funcionales, de licencias, empaquetado, pruebas y compatibilidad se conservan en las tareas correspondientes. Verificación documental por relectura de cambios publicados, sin nuevas pruebas funcionales ni cambios de código. Plantilla main `6a652983f8c434664fd0ccfc6ef415ca59060308`. Se cierra el alcance de contradicciones documentales identificadas, no se certifica ausencia universal de defectos; nuevos hallazgos se incorporarán en T03 y siguientes según el protocolo.

**Cierre T03 — 02/12/2026:** [inventario reproducible](INVENTARIO_T03.md), commits `2c3431c` y `5577908`, publicados y releídos; corte experimental `e50f87f111064dbec1a330e7cb4e351339437d9b`, ocho fuentes declarativas inspeccionadas, 12 hallazgos previos y 22 issues asignados. Nuevo A13 incorporado como T51. El árbol se reproduce por commit; no se ejecutó localmente el listado completo ni se certifican dependencias transitivas. T28 y T46 conservan sus alcances de grafo y terceros. Plantilla `0454745ebc45349b18f9485cdbea5acbf5f07455`. Sin cambios funcionales ni pruebas nativas nuevas.

**Antecedente histórico: división T04 — 02/12/2026 (orden de ejecución sustituido por la decisión vigente posterior):** T04-A activa: sanear las pruebas existentes, corregir comprobaciones obsoletas sin reducir cobertura, ejecutar la suite completa y clasificar individualmente cada fallo residual. Solo se difieren defectos funcionales demostrados, vinculados a tareas posteriores con evidencia y criterio de aceptación; los fallos no clasificados bloquean T04-A. T04-B diferida expresamente hasta T50: ejecutar y verificar toda la suite corregida tras las demás tareas, sin fallos pendientes. T05 puede activarse únicamente al cierre verificado de T04-A; T04 sigue abierta hasta T04-B. Se conserva el total de 51 tareas. Baseline CI `ca40574` 58/100; tras `f22ed5d` y `864003e`, [CI 46921291188](https://github.com/nicoarg87/plasma-smartbar/actions/runs/46921291188) confirma `test_system_tray_modules.cjs` aprobado y 59/100, 41 fallos pendientes de clasificación/corrección. Plantilla consultada `d742d61f430feee3ac29789d3198cffc323e1861`. Sin cambios funcionales.

**Decisión vigente del mantenedor — 02/12/2026 (posterior a la división T04):** prioridad al desarrollo funcional autorizado, comenzando por la bandeja real (#24), con mantenimiento continuo y corrección secuencial de problemas concretos. Se suspende la obligación de completar todo el saneamiento antes de desarrollar: T04-A y T04-B quedan diferidas, no resueltas. T05–T51 permanecen pendientes, ordenables por dependencia/riesgo, con auditoría integral antes de estabilizar una versión; T21–T27 se vinculan a la bandeja sin cierre anticipado. Las auditorías expresamente ordenadas mantienen su secuencia. Registrar todos los problemas solicitados, resolver uno por uno, verificar y continuar sin órdenes redundantes; no confundir falta de validación con defecto ni repetir pruebas aprobadas sin causa. Mantener seguridad, arquitectura modular y criterios de aceptación. No habilitar acciones SNI inseguras sin evidencia. Último CI [46923551768](https://github.com/nicoarg87/plasma-smartbar/actions/runs/46923551768): 61/100, 39 fallidas sin clasificación completa; correcciones `ff7af40` y `47cbb1c` verificadas. Plantilla vigente `4be9fabf1a3e9aa5e31145bdbc929c63995b8b57`.

Activa: T04-A, saneamiento de pruebas. T01–T03 resueltas; T04-B diferida; T05–T51 pendientes según dependencia/riesgo. 3/51 cerradas.

**Cierre T01 — 01/12/2026:** el mantenedor confirma que actualizó el campo activo de instrucciones y ordena continuar. Lectura íntegra de main realizada en este turno, blob `f8f4f6d1f8f4302be7765296ede945b9cf022a07`; plantilla y arranque sincronizados por PR #41 (`cef17c2`). La confirmación humana acredita la instalación, no una inspección directa del campo ni una garantía técnica de cumplimiento futuro. Se conserva la obligación de consulta por turno. Issue #36: Node aprobado hasta `f69be75`, autocontracción SO false ratificada; discrepancia externa resuelta por confirmación del mantenedor. No se repiten pruebas funcionales. T02 pasa a activa tras verificar el cierre.


| ID | Tarea | Criterio mínimo de cierre | Estado |
| --- | --- | --- | --- |
| T01 | Reglas rectoras y sincronización de instrucciones | Reglas y cola publicadas en ambas ramas; bloque de arranque activo reconciliado, incluido #36; comprobación de lectura íntegra por turno de la plantilla extensa de main. | Resuelta |
| T02 | Contradicciones documentales residuales | Contrastar documentos e issues y corregir estados vigentes, incluido A10. | Resuelta |
| T03 | Inventario completo de problemas y dependencias | Inventario reproducible de fuentes, dependencias, hallazgos y límites; ampliar cola con hallazgos nuevos. | Resuelta |
| T04 | Suite Node y CI existente (A/B) | T04-A: pruebas saneadas y fallos clasificados con evidencia; T04-B: suite final íntegra aprobada en T50. | A en ejecución; B diferida |
| T05 | Límites de ejecución por prueba | Timeout individual y prueba de proceso bloqueado (A08). | Pendiente |
| T06 | qmllint | Análisis reproducible con imports Qt/KDE correctos y errores resueltos. | Pendiente |
| T07 | Compilación C++/Qt automatizada | Build reproducible y evidencia de CI. | Pendiente |
| T08 | Clang-Tidy | Análisis y resolución de hallazgos aplicables. | Pendiente |
| T09 | ASan/UBSan | Pruebas nativas instrumentadas sin defectos pendientes. | Pendiente |
| T10 | Qt Quick Test | Pruebas de comportamiento de componentes, no solo texto. | Pendiente |
| T11 | Cobertura y fragilidad de tests | Inventario de cobertura y casos críticos; consolidar redundancias (A07). | Pendiente |
| T12 | ShellCheck | Scripts Bash analizados y hallazgos resueltos; Fish sigue como shell interactiva. | Pendiente |
| T13 | Claves y defaults | Inventario y contraste de todas las representaciones. | Pendiente |
| T14 | Esquema central tipado | Fuente de verdad verificable; adaptadores compatibles (A06). | Pendiente |
| T15 | saveAppearancePatch | Rechazar claves, tipos y rangos inválidos; conservar atomicidad (A01). | Pendiente |
| T16 | Separar apariencia, comportamiento y permisos | Categorías explícitas; temas no cambian comportamiento ni permisos. | Pendiente |
| T17 | Sincronización redundante | Eliminar duplicaciones justificadas sin alterar persistencia. | Pendiente |
| T18 | Compatibilidad de preferencias | Preservar claves y valores explícitos; pruebas de compatibilidad. | Pendiente |
| T19 | Recuperación de perfiles dañados | Pruebas de fallo seguro sin sobrescribir datos. | Pendiente |
| T20 | Seguridad de ejecución, URLs y datos | Revisar fronteras de confianza y exposición de datos; corregir hallazgos. | Pendiente |
| T21 | Contratos SNI | Revisar identidad, formatos, límites y dependencias de puente. | Pendiente (bandeja #24) |
| T22 | D-Bus asíncrono | Proveedor lento simulado no bloquea UI (A02). | Pendiente |
| T23 | Actualización individual SNI | No recargar iconos no modificados (A03). | Pendiente |
| T24 | Suscripciones y desconexiones | Comprobar resultados y recuperación ante cambios de propietarios. | Pendiente |
| T25 | Identidad, revalidación y DBusMenu | Validar nombres únicos/conocidos según protocolo y prevenir acciones obsoletas; no reactivar sin evidencia. | Pendiente |
| T26 | Proveedores defectuosos | Mocks de retrasos, caídas y datos malformados; sin abortos. | Pendiente |
| T27 | Interacción real bandeja | Prueba nativa dirigida de acciones SNI seguras; sin afectar panel. | Pendiente |
| T28 | Inventario de módulos | Grafo de dependencias, entradas dinámicas y referencias; no borrar por heurística. | Pendiente |
| T29 | SmartBarContent.qml | Separar responsabilidades demostrablemente (A04). | Pendiente |
| T30 | SoledadSettings.qml | Reducir responsabilidades con contratos explícitos. | Pendiente |
| T31 | Anfitriones y preview_redimensionable.qml | Adaptadores mínimos sin pérdida de funciones. | Pendiente |
| T32 | Acoplamiento de páginas y sincronizadores | Reducir accesos a objetos completos (A05). | Pendiente |
| T33 | Logo y apariencia | Revisar SoledadLogoPage y SoledadAppearancePage; preservar controles. | Pendiente |
| T34 | Malvina y launcher | Revisar MalvinaSearch y SoLauncherPopup; preservar interacción. | Pendiente |
| T35 | Scripts de temas y recuperación | Consolidar operaciones comunes sin perder respaldos. | Pendiente |
| T36 | Código obsoleto | Demostrar falta de uso antes de retirar o archivar (A09). | Pendiente |
| T37 | Sobreingeniería y dependencias | Eliminar complejidad injustificada con evidencia. | Pendiente |
| T38 | Regresiones de arquitectura | Pruebas dirigidas de contratos modificados y suite. | Pendiente |
| T39 | Métricas de rendimiento | Baseline reproducible con entorno y escenarios definidos. | Pendiente |
| T40 | CPU, RAM, GPU y animaciones | Medir, optimizar cuellos comprobados y comparar baseline. | Pendiente |
| T41 | Accesibilidad | Pruebas de teclado, foco, contraste y tecnologías asistivas. | Pendiente |
| T42 | Escalado y multimonitor | Pruebas de resolución, escala y desconexión. | Pendiente |
| T43 | Geometría y KWin/Wayland | Evidencia de decoraciones, pestañas, fullscreen y controles sin desplazamientos indebidos. | Pendiente |
| T44 | Temas de fábrica y Playa 24hs | Verificar presets efectivos, recursos autorizados, restauración y horarios (A12). | Pendiente |
| T45 | Estabilidad y recuperación | Fallos externos y recuperación reproducible; sin pérdida de datos. | Pendiente |
| T46 | Licencias y terceros | Inventario SPDX/REUSE, versiones, atribuciones y modalidad de distribución (A11). | Pendiente |
| T47 | Compatibilidad Qt/Plasma | Matriz soportada con pruebas y limitaciones explícitas. | Pendiente |
| T48 | Empaquetado reproducible | Build y paquete verificables, sin promover prototipo sin autorización. | Pendiente |
| T49 | Instalación y desinstalación | Validar en entorno aislado, proteger panel y preferencias. | Pendiente |
| T50 | Auditoría integral final | Resolver todo hallazgo nuevo; verificar evidencias y ausencia de pendientes no autorizados; ejecutar y cerrar T04-B. | Pendiente |

| T51 | Mensaje de inicio desactualizado (A13) | Corregir mensaje de probar_islas_juntas.sh para distinguir miniaturas y wallpaper parcialmente validados de pendientes reales; comprobar sin modificar ejecución. | Pendiente |

## Continuidad

Consultar este plan después de las fuentes rectoras obligatorias, antes de editar. Registrar resultados por ID con evidencia verificable. Revisar las instrucciones activas antes y después de cambios relevantes y al preparar un nuevo chat; comparar plantilla, Constitución y decisiones ratificadas. Actualizar documentación y proponer cambios exactos al campo del Proyecto si corresponde. El asistente no puede editar ese campo ni detectar automáticamente el cierre de un chat: preparar traspaso cuando el mantenedor lo solicite o anuncie cambio de conversación, y verificar al comenzar la siguiente. No depender de memoria conversacional.
