# Hoja de ruta de Plasma SmartBar Islands

**Cierre verificado T04-A — 06/12/2026 (#25): 119/119, cero fallos.** Diez correcciones secuenciales autorizadas, un commit experimental por caso, relectura y CI por SHA. 1522 aserciones V8 con FS/assert/vm simulados según caso. [Comparación](https://github.com/nicoarg87/plasma-smartbar/compare/1e04cf2133513e8e135f6b9ec62daa4d17c61232...82fe52de5c980756187b55e7fd3d8b0b43568500): diez commits, exclusivamente diez archivos de prueba. CI final [47716196080](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47716196080), job 146292893642, éxito. Error propio: el ejecutor V8 inicialmente no retiró el shebang Node de sincronización; corregido antes de publicar. La interrupción del turno dejó pendiente el cierre documental, reconciliado aquí. Sin cambios funcionales, panel, preferencias ni nueva validación nativa. **T04-A cerrada; T04-B diferida hasta T50; 3/51 tareas completas.** Siguiente prioridad #26, diagnóstico e informes voluntarios, sin envío automático. T44 y demás hallazgos no cerrados. Plantilla main `279a61aa5d4ccb43ee722764234056bf8b93aae1`.

**Ratificación 06/12/2026 — retirada del atajo de alineación (#4):** eliminar del menú del agarre la acción contextual de retorno inmediato («Alinear isla 1 a la derecha ahora», «Centrar isla 1 ahora» y «Volver a posición de [app]»). El arrastre no guardado es temporal; al cambiar la aplicación/maximizada superior se recupera el perfil aplicable o la referencia general, respetando apilamiento, fullscreen y retorno automático configurable sin maximizadas. Esta decisión sustituye las especificaciones históricas del atajo inmediato; no elimina el modo centrado ni el retorno automático.


**Orden ratificado 06/12/2026:** (1) saneamiento de pruebas automatizadas T04-A; (2) diagnóstico e informes voluntarios #26; (3) rendimiento y recursos; (4) instalación permanente experimental reversible; (5) ampliación de compatibilidad; (6) estadísticas y mantenimiento. Reactivar T04-A ahora, T04-B conserva verificación integral final; T05–T51 mantienen identificadores y criterios. Esta prioridad reemplaza la prioridad funcional anterior sin cerrar pendientes ni levantar salvaguardas. No exigir pruebas manuales redundantes ni modificar el panel KDE.

**05/12/2026 — respaldo para terceros (#26):** validación cotidiana ampliada de indicadores/launcher/Malvina; solicitud de informes voluntarios de fallos y estadísticas de recurrencia, diseño técnico pendiente. Propuesta de integración antes del piloto permanente, no nueva prioridad ratificada.

**Validación nativa 05/12/2026 (#47):** selector SO por rueda e icono sin recuadro aprobados en CachyOS tras `8f7d107`. Observación de usabilidad: el desplazamiento de Soledad al cambiar a Steam maximizada interrumpe la continuidad bajo el puntero. Se difiere cualquier cambio por indicación del mantenedor; conservar perfiles (#4).

**Actualización 05/12/2026 (#47):** selector rápido SO por rueda validado por mantenedor en CachyOS; recuadro de icono eliminado en `8f7d107`, 66 aserciones V8 positivas, sin nueva prueba visual nativa. Cierre experimental por aceptación operativa.

**Actualización 05/12/2026 (#47/#16):** audio por aplicación y rueda de volumen confirmados en CachyOS con Brave/YouTube. Selector rápido por rueda SO no respondió; corrección `26085cf` publicada, 61 aserciones V8 positivas; evidencia nativa del gesto pendiente.

**Selector rápido SO (#47) — 05/12/2026:** rueda sobre logo para cambiar entre aplicaciones abiertas sin expandir cajón; primer corte experimental publicado y 47 aserciones V8 aprobadas. Pendiente evidencia nativa; ver Estado.

**Prioridad experimental 04/12/2026 — audio SO (#16):** mantenedor autoriza adelantar audio individual. Indicador, silencio y volumen por aplicación publicados; control en miniatura Brave validado por el mantenedor el 05/12/2026, incluido arrastre, volumen efectivo y muteo/desmuteo. Incidencia concreta cerrada; MPRIS y otras funciones de #16 permanecen pendientes. Ver Estado del Proyecto para evidencia y límites, sin pedir pruebas manuales.


**Regla vigente de aceptación operativa — 04/12/2026:** durante el desarrollo experimental, toda funcionalidad implementada se acepta por defecto para continuar, sin pedir pruebas manuales al mantenedor ni bloquear el avance por falta de validación individual. Reabrir solo el alcance afectado ante defecto comunicado por el mantenedor o evidencia nueva de defecto o regresión detectada por la IA. La IA conserva las verificaciones propias, la evidencia real y las salvaguardas de seguridad. No confundir aprobación operativa con ejecución de pruebas ni con certificación de una versión estable. Las indicaciones históricas de pruebas manuales quedan subordinadas a esta regla. Véase [plantilla rectora vigente](docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md#7-pruebas-y-validación), commit `8327918`.


**Prioridad actual 04/12/2026:** búsqueda recursiva por nombre validada por mantenedor en CachyOS; ampliación de navegación, selección múltiple, miniaturas y acciones de archivo publicada en rama experimental. Mantenedor confirma funcionamiento general y zoom nativo; ajuste de tamaño y posición publicado. Zoom ajustado aprobado en CachyOS. Privacidad y diálogo propio de Archivos publicados: inicio vacío y miniaturas opcionales. Entrada vacía, diálogo, apertura individual y ubicación con Konqueror confirmadas; tamaño compacto y tema heredado publicados. Bloqueo heredado tras Ctrl+C reproducido y corregido; prioridad inmediata recuperar arranque nativo sin matar aplicaciones ajenas. Selector alineado a derecha publicado. Arranque recuperado según uso posterior; ancho estándar sin oscilaciones y doble clic publicados. Estabilidad de dimensiones y doble clic aceptados por el mantenedor en CachyOS. Launcher aceptado operativamente por defecto; las comprobaciones individuales no realizadas se conservan únicamente como evidencia técnica, no como tareas manuales del mantenedor. Los defectos comunicados y funcionalidades aún no implementadas mantienen seguimiento. No repetir zoom ni pruebas ya aceptadas. Véase Estado del Proyecto e issues #6/#14.


**Antecedente histórico — prioridad del 04/12/2026 (sustituida el 06/12/2026):** bandeja aceptada provisionalmente; avanzar con launcher SO y búsqueda de archivos (#6, #14). Primer corte en rama experimental: búsqueda recursiva por nombre acotada; validar en CachyOS, luego continuar con gestor de archivos configurable y acciones de resultados conforme a requisitos ratificados. No asumir indexación global ni integración Baloo, no repetir pruebas manuales de bandeja aceptadas.


**Antecedente histórico — decisión del mantenedor del 02/12/2026 (prioridad sustituida el 06/12/2026; no aplicar como orden vigente):** prioridad al desarrollo funcional autorizado, comenzando por la bandeja real (#24), con mantenimiento continuo y corrección secuencial de problemas concretos. Se suspende la obligación de completar todo el saneamiento antes de desarrollar: T04-A y T04-B quedan diferidas, no resueltas. T05–T51 permanecen pendientes, ordenables por dependencia/riesgo, con auditoría integral antes de estabilizar una versión; T21–T27 se vinculan a la bandeja sin cierre anticipado. Las auditorías expresamente ordenadas mantienen su secuencia. Registrar todos los problemas solicitados, resolver uno por uno, verificar y continuar sin órdenes redundantes; no confundir falta de validación con defecto ni repetir pruebas aprobadas sin causa. Mantener seguridad, arquitectura modular y criterios de aceptación. No habilitar acciones SNI inseguras sin evidencia. Último CI [46923551768](https://github.com/nicoarg87/plasma-smartbar/actions/runs/46923551768): 61/100, 39 fallidas sin clasificación completa; correcciones `ff7af40` y `47cbb1c` verificadas. Plantilla vigente `4be9fabf1a3e9aa5e31145bdbc929c63995b8b57`.

> **Revisión documental:** 01/12/2026. Esta fecha identifica la revisión de encabezados y trazabilidad, no una nueva versión del software ni una nueva validación funcional. Las fechas de decisiones y pruebas se conservan; consultar [evidencia vigente](docs/ESTADO_PROYECTO.md#evidencia-vigente--01122026).

> **Corte histórico del 29/11/2026 (no representa el estado actual; consultar los avances posteriores):** en la rama experimental `prototype/v0.1-islas-so` se desarrolló y probó parcialmente un prototipo con ventanas/tareas KDE reales y con bandeja SNI visual. **Los clics SNI siguen inactivos** tras una falla de QtDBus; el inspector separado leyó dos menús reales con 21 entradas y se probaron módulos de política/revalidación con Node en CachyOS. Sigue sin existir una versión estable lista para instalar en el panel. El modo inferior y la convivencia integral con pestañas/decoraciones/fullscreen KWin/Wayland **no están certificados**. Regla ratificada: **MIT para todo lo original excepto imágenes**, que conservan su licencia propia; **materiales de terceros mantienen sus licencias y avisos**. La terminal interactiva del mantenedor es **Fish**: ejemplos de terminal compatibles con Fish, usando `and`, no `&&`.

> **Corte histórico (17/11/2026; no prevalece sobre las actualizaciones vigentes al comienzo del documento):** prototipo visual QML en rama experimental y diagnóstico independiente de **ventanas reales KDE probado en CachyOS**, con actualización dinámica de la lista. **SO todavía usa fichas simuladas; no hay versión instalable validada para uso diario.**
> Las etapas se subordinan a la [Constitución técnica](docs/CONSTITUCION_TECNICA.md).

## Fase 0 — Fundamentos y organización
- [x] Abrir repositorio público para Linux con KDE Plasma.
- [x] Establecer constitución, Manual Maestro y gobernanza; **MIT para todo el software/documentación propia**, ratificada por el autor; el historial anterior conserva sus permisos.
- [x] Redactar reglas de contribución y visión inicial.
- [x] Activar regla de protección de rama main (bloqueo de borrado y force push; confirmado 14/11/2026).
- [ ] Revisar periódicamente colaboradores autorizados y evaluar exigencia de PRs cuando haya equipo.
- [ ] Investigar qué piezas de Plasma/KWin/Qt pueden reutilizarse y bajo qué licencias.

- [x] Documentar separación entre licencia MIT del código y licencia de recursos gráficos (CC0 1.0 autorizado para imagen tropical de OpenAI; archivo exacto recuperado para prueba local, sin presumir su publicación ni empaquetado). No incluir logo Golden Dog de procedencia no verificada.
- [ ] Integrar imagen tropical original cuando esté disponible y registrar integridad/autoría; no usar sustitutos visuales como si fueran el original.
- [ ] Retest en CachyOS de forma única del botón SO (figuras normales y anchas) y ajuste `Estirar` + zoom y desplazamiento sin reescribir la imagen.

## Fase 1 — MVP funcional y estable (sin animaciones)
- [ ] **Modo superior predeterminado**, con islas separadas, cuyo grosor configurado permanece **constante** durante cada interacción. Diseñar la base de estados y vistas para permitir cambiar de orientación más adelante sin reescribir la gestión de ventanas.
- [ ] Detectar max/restauración y mostrar/ocultar controles de ventana según corresponda; **anclarlos al extremo derecho de manera independiente de isla 1**, sin seguir el arrastre de SO.
- [ ] Malvina (isla izquierda) para búsqueda Web/IA; launcher de aplicaciones instaladas de Soledad independiente del cajón SO. Funciones experimentales disponibles; conservar límites de validación del Estado.
- [ ] **Gestos SO vigentes:** izquierdo breve abre launcher de aplicaciones instaladas y derecho abre cajón de ventanas, con preferencia reversible; pulsación sostenida como acceso alternativo al launcher. Catálogo real disponible en ensayo experimental; predeterminados verificados con Node en CachyOS (#32). Validación integral Qt/Wayland pendiente.
- [ ] **Nombres de islas confirmados:** Soledad = isla 1 principal, Malvina = isla 2; evaluar con autorización explícita antes de renombrar el proyecto entero o repositorio. El botón SO mantiene su etiqueta actual.
- [ ] **Malvina opcional:** habilitada y autooculta por defecto; opción siempre visible voluntaria, deshabilitación independiente. Recuperación y configuración desde opciones aprobadas de Soledad. Validación integral de persistencia e interacción pendiente.
- [ ] **Autoocultamiento de Malvina — CONFIRMADO:** activado por defecto; aparición permitida sobre ventanas normales y maximizadas, ocultación ante fullscreen real. Implementación experimental; validar integración completa de foco, entrada y accesibilidad.
- [ ] Selector SO de una sola fila, expansión a izquierda, agrupación por aplicación y activación de ventanas.
- [x] SO permanece abierto por defecto al elegir ventana; autocontracción opcional, persistencia aprobada (#23), KConfig alineado y regresión Node aprobada (#36). No confundir con cierre obligatorio del launcher.
- [ ] **Separador ajustable entre bandeja y SO:** visible solo cuando ambas expansiones están abiertas; contabilizar su ancho. Ratificación #21 (24/11): arrastre horizontal, persistencia del ancho y doble clic izquierdo para restaurar ancho natural; fichas de ventanas con icono y nombre por defecto, respetando preferencias guardadas. Extraído a `SoledadTaskWidthSeparator.qml` el 26/11. Validación visual específica y persistencia pendientes.
- [ ] **Clic breve SO cierra solo el popup flotante si está abierto:** preservar fichas SO y bandeja desplegadas; sin popup visible, SO conserva el cierre/apertura normal de ventanas. Arreglo en PR #3, **pendiente de retest en CachyOS**.
- [ ] **Lanzador SO flotante sin cerrar expansiones:** con SO y bandeja visibles, mantener SO ~400 ms abre menú bajo Soledad **sin contraer ninguna expansión**. El mismo principio rige al abrir desde Malvina. Código corregido en PR #3, **pendiente de prueba en CachyOS**; mantener reglas separadas de capacidad y autocontracción por selección.
- [ ] **Lanzador propio de Malvina:** clic en Malvina abre menú flotante **debajo de Malvina**, no de Soledad; SO sostenido mantiene su menú debajo de su posición actual. Implementado reutilizando popup con origen explícito, **pendiente de prueba**.
- [ ] **Soledad y bandeja simultáneas según espacio:** SO y bandeja conservan sus fichas visibles juntos cuando caben, en una fila. Si no entran, al abrir uno se contrae el otro; si se estrecha la ventana o se mueve Soledad, conservar la última expansión solicitada. **Maqueta QML implementada, todavía no probada en CachyOS**.
- [ ] **Autocontracción independiente por configuración:** SO al elegir ventana y bandeja al usar icono, ambos desactivados por defecto. SO: persistencia comprobada 25/11 en ensayo conjunto (issue #23); KConfig alineado; regresión dirigida Node aprobada en CachyOS hasta `f69be75` el 01/12/2026 (issue #36 cerrado). La interacción contextual real de KMix fue validada en CachyOS el 02/12/2026 (#24); la cobertura restante de proveedores y acciones SNI conserva sus límites de seguridad y validación.
- [ ] **Cerrar menú de agarre también con clic izquierdo breve:** con opciones abiertas, izquierdo breve sobre los seis puntos las cierra; con menú cerrado izquierdo no abre nada y sigue permitiendo arrastrar. Apertura por derecho **probada en CachyOS**; cierre izquierdo programado en QML, **pendiente de prueba**.
- [ ] **Gesto del agarre separado de configuración:** clic izquierdo / arrastre mueve Soledad **sin abrir menús**; clic derecho abre/cierra opciones con pulsaciones sucesivas; teclado Menú o Mayús+F10 conserva acceso. Implementado en PR #3, **pendiente de prueba en CachyOS**; sustituye apertura de opciones por clic izquierdo.
- [ ] **Recuperación de Malvina desde opciones del agarre:** clic derecho en los **seis puntos de Soledad** → primera acción «Mostrar Malvina (isla 2)» cuando esté oculta; pasa a «Ocultar Malvina» cuando esté visible. Programado en maqueta v0.1, **pendiente de prueba en CachyOS**. No agregar botón permanente.
- [ ] **Recuperar Malvina fácilmente:** si se oculta la isla 2, mantener SO y pulsar una vez «Mostrar Malvina (isla 2)». Acceso agregado en maqueta QML, **pendiente de prueba**; se conserva el menú contextual de SO.
- [ ] Respetar fullscreen real; probar foco, maximización y pestañas de navegadores.
- [ ] Pruebas en CachyOS con Dolphin, Konsole, Brave y Firefox.

## Validación del segundo modo oficial — borde inferior
- [ ] Investigar y desarrollar el **modo inferior** como opción configurada, conservando isla 2 a la izquierda, isla 1 a la derecha, expansión en una fila y grosor constante.
- [ ] Mostrar los **controles SmartBar para la ventana maximizada en el borde inferior**, **fijos en el extremo derecho y separados del arrastre de isla 1**, no en una barra separada arriba.
- [ ] Investigar conflictos con controles originales de las aplicaciones (KWin, Brave/Firefox/Chrome, Steam, Qt/GTK). **No asumir que KWin puede trasladar universalmente las decoraciones originales**.
- [ ] Subpaneles flotan hacia el interior: **hacia arriba** cuando la barra está abajo; fullscreen real oculta todo.
- [ ] Validar en CachyOS sin reemplazar el panel principal ni alterar las ventanas. Issue de investigación: [#2](https://github.com/nicoarg87/plasma-smartbar/issues/2).

## Fase 2 — Navegación y ergonomía
- [ ] Desagrupar ventanas opcionalmente.
- [ ] Miniaturas al pasar el puntero y selector de ventanas agrupadas.
- [ ] Navegación de desbordamiento con rueda/touchpad/flechas.
- [ ] Modos SO contraído, expandido y adaptativo.
- [ ] Escritorios virtuales, configuraciones de clic derecho y preferencias.
- [x] **Agarre horizontal compacto (seis puntos, 2 × 3) a la derecha de SO** redactado en la maqueta QML de la rama experimental v0.1; permite arrastrar la isla 1 **solo dentro de la vista previa**, aún sin ejecutar ni verificar en CachyOS.
- [ ] Conectar el agarre al estado **real** de maximización en KWin/Wayland, validar límites, compatibilidad, varios monitores, y estabilidad al expandir SO/bandeja.
- [ ] **Retorno automático a la derecha al desmaximizar**, activado y guardado por defecto con opción de desactivarlo. La maqueta simula la transición y declara KConfig; verificar persistencia real en Plasma.
- [x] **Ancho adaptable en vista Qt independiente:** en CachyOS, el mantenedor confirmó que las islas siguen los bordes al redimensionar la ventana. Captura anterior de 1920 px lógicos. **Esto no valida todavía el applet dentro de Plasma**.
- [ ] **Ancho en contenedor Plasma:** investigar la asignación de geometría de `plasmoidviewer`, que NO crecía con su ventana aun con `Layout.fillWidth`; probar en un contenedor aislado, sin reemplazar el panel existente. Mantener grosor fijo y fondo transparente entre islas.
- [x] Retirar atajo de alineación inmediata del menú del agarre (#4); conservar retorno automático configurable. Implementación experimental `0dcbc09`; validación estructural, no nativa.

## Fase 3 — Herramientas secundarias
- [ ] Panel de calendario/notas y otras herramientas opcionales, flotantes debajo de la barra.
- [ ] Mejoras de accesibilidad y multi-monitor.
- [ ] Multimedia mediante MPRIS **solo cuando el núcleo esté estable**.

## Perfiles por aplicación — implementados experimentalmente y probados parcialmente
- [ ] Detectar aplicación de la ventana maximizada visualmente superior, no solo la activa; identificación implementada experimentalmente, pendiente de validar exhaustivamente en Plasma/KWin.
- [ ] **Clic derecho sobre isla 1 → «Recordar esta posición para [aplicación]»**: guardar y recuperar el desplazamiento horizontal al activar/maximizar ese programa. Mostrar opciones de modificar/eliminar perfil.
- [ ] El perfil de la maximizada visualmente superior prevalece; si se minimiza o cierra, reevaluar la maximizada restante. Usar posición general sin perfil y retorno configurable cuando no queda otra maximizada. Comportamiento ensayado parcialmente el 22/11; validar escenarios restantes.
- [ ] Validar Steam, Dolphin, Brave, persistencia, múltiples ventanas/monitores, límites de pantalla, sin mover controles fijos ni alterar grosor. [Issue #4](https://github.com/nicoarg87/plasma-smartbar/issues/4).
- [ ] Investigar **solo** alineación visual respecto a barras de título de apps. No adaptar altura automáticamente según aplicación sin nueva aprobación; grosor común configurable permanece constante.

## Arquitectura extensible; laterales solo experimentales
- [ ] Separar lógica de tareas, presentación, posicionamiento/anclaje y orientación. Evitar suposiciones de coordenadas superiores en la lógica compartida.
- [ ] **No prometer soporte oficial vertical izquierdo/derecho en las versiones iniciales**. Mantener posibilidad de pruebas y forks futuros sin sobrecargar el MVP.

## Fase 4 — Temas y animaciones personalizables
- [ ] Temas, transparencia, colores individuales, blur y transiciones opcionales.
- [ ] Extensibilidad para animaciones decorativas sin bloquear controles, alterar foco o geometría.
- [ ] Pruebas de rendimiento y estabilidad entre distribuciones Plasma.

## Aclaración de alcance
El diseño **por islas separadas** es el predeterminado; isla 3 (buscador visible) está oculta por defecto. La prueba v0.1 **incluye ya un agarre arrastrable de demostración**, sin conexión a las ventanas de KWin; el movimiento real y sus pruebas siguen pendientes. El código debe conservar acceso a SO, bandeja y controles de ventana y no alterar el alto de la barra.

## Criterio de aceptación continuo
Las modificaciones nunca deben modificar el grosor de la barra o de sus expansiones horizontales, reducir el espacio de la app para mostrar fichas, desplazar pestañas, violar fullscreen ni comprometer el control de ventanas. En orientación inferior los controles propios de SmartBar deben ubicarse abajo, junto a SO; la interacción con decoraciones originales necesita comprobación técnica.


## Personalización visual de SO e islas — mejoras confirmadas (14/11/2026)

- [ ] **Logo de SO personalizado:** GIF tropical exacto predeterminado aprobado (texto SO si falta), o imagen fija/GIF local elegida por usuario; huella Golden Dog excluida; modo texto SO, posibilidad de branding de distribuciones. Editor para escala, encuadre no destructivo y recorte **cuadrado/círculo/rombo/corazón/estrella**; aplicar el mismo recorte a GIF. **Implementado en código de PR #3, pendiente de prueba en CachyOS y persistencia en Plasma**. [Issue #5](https://github.com/nicoarg87/plasma-smartbar/issues/5).
- [ ] **Color y opacidad de cada isla:** Soledad y Malvina independientes; **fondo general opcional** con color/transparencia y desactivado por defecto. El fondo no cambia altura ni controles; la antigua isla 3 buscadora sigue reservada, numeración del fondo pendiente de decisión explícita.
- [ ] **Contorno SO configurable por estado (actualización 16/11/2026):** cero ventanas → luz giratoria por defecto; una o más → contorno apagado por defecto; casillas independientes habilitan cada estado. Efecto apagado/fijo/luz móvil, color, grosor, movimiento, velocidad, cola y trazo. **Implementado en rama v0.1, falta prueba real y conexión a KDE TasksModel**. El temporizador se limita a los estados habilitados; revisar recursos y accesibilidad.
- [ ] **No introducir animaciones generales de barra:** GIF elegido y contorno SO animado optativo son excepciones explícitas limitadas; nada de MPRIS, animaciones de fichas ni de minimización en MVP.


## Geometría editable, rotación y Acerca de (15/11/2026)

- [ ] Botón SO ancho configurable con formato cuadrado, rectángulo recto, redondeado, cápsula y óvalo; mantener una sola máscara/contorno y la fila horizontal.
- [ ] Altura global elegida por usuario (48 por defecto, constante mientras se expanden las islas), altos/anchos/radios de Soledad y Malvina independientes dentro del espacio. Verificar limitaciones del contenedor Plasma al solicitar altura de panel real.
- [ ] Rotar foto/GIF con control de −180° a +180° sin modificar fuente, manteniendo recorte y contorno coherentes.
- [ ] Pestañas reordenadas Logo → Contorno → Apariencia → Islas y posición → Autocontracción → Acerca de. Las cinco configurables tienen Restablecer; Aplicar guarda sin cerrar.
- [ ] **Acerca de (prueba pendiente):** autor público nicoarg87, correo para consultas **nicoarg87@gmail.com** (autorizado), licencia MIT con enlace al LICENSE oficial y aviso **SIN NINGUNA GARANTÍA**. Código en PR #3; verificar apertura de cliente de correo y legibilidad en CachyOS. **PayPal y Cafecito se posponen**; sin links ni botones de donaciones.
- [ ] Validar todos los cambios en CachyOS/Wayland usando exclusivamente ventana de prueba Qt; PR #3 y issues #1/#5 abiertos. Iconos personalizados del agarre y bandeja e isla extra siguen diferidos.

## Terminaciones por isla y orden de Acerca de — validar en CachyOS (15/11/2026)

- [ ] **Geometría predeterminada nueva:** Soledad redondeada izquierda / recta derecha y agarre cuadrado. Alternar Soledad entre redondeada, cuadrada, ambas mixtas y punta triangular izquierda (experimental); Malvina entre redondeada, cuadrada y ambas mixtas; agarre y flecha de bandeja cuadrado/redondeado. `Restablecer` vuelve a defaults. Verificar gesto de arrastre y barra fija.
- [ ] **Acerca de:** correo autorizado `nicoarg87@gmail.com`, repositorio GitHub inmediatamente debajo del contacto, licencia MIT y aviso SIN NINGUNA GARANTÍA por debajo. Verificar botones con teclado, sin donaciones.
- [ ] **Compatibilidad:** probar esquinas individuales de QtQuick Rectangle (Qt 6.7+, `tech preview` en Qt 6.8), Canvas triangular y ancho de isla con SO y bandeja abiertos. PR #3 experimental, issues #1/#5 abiertos; no modificar panel KDE en uso.

## Centro de configuración de Soledad en pestañas — decisión confirmada (14/11/2026)

- [ ] **Una ventana con seis pestañas (orden actual):** Logo SO, Contorno, Apariencia, Islas y posición, Autocontracción y Acerca de. Entrada única «Configuración de Soledad…» en el menú de los seis puntos. Código publicado en [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) con nuevo componente SoledadSettings.qml; **sin retest en CachyOS**. Verificar que no se instancien tres ventanas de personalización separadas.
- [ ] **Aplicar no cierra:** persistir preferencias de todas las pestañas al pulsar «Aplicar» y mantener la ventana abierta. «Cerrar» es un botón independiente, siempre visible. En la ventana Qt independiente los valores solo viven durante la sesión; validar KConfig real después.
- [ ] **Tamaño usable:** dimensión inicial que permita el contenido de logo (la pestaña más alta) y límites de pantalla; pestañas y controles con desplazamiento para evitar opciones ocultas en resoluciones menores. No modificar grosor de la barra al configurar.
- [ ] **Preferencias intactas:** autocontracción SO/bandeja separada, colores por isla, contorno condicional, visibilidad Malvina, alineación y retorno a la derecha. El atajo inmediato fue retirado por decisión del 06/12/2026. Comprobar que Aplicar no alinee Soledad si la casilla no se cambió.
- [ ] **Idea diferida:** posible botón «Añadir isla extra» (mencionado por el mantenedor, NO desarrollar ahora). No sustituir ni renumerar isla 3 buscadora existente, ni definir el comportamiento de otra isla sin decisión posterior.

**Siguiente prueba reversible:** rama `prototype/v0.1-islas-so`; `git pull` y `bash prototype/v0.1/probar_ancho.sh` con la ventana aislada; verificar las seis pestañas, aplicar sin cerrar, tamaño en pantalla pequeña, cerrar, colores/logo/GIF y opciones de comportamiento. Seguir documentando en issues #1 y #5, sin tocar el panel de KDE instalado.

## Nueva prueba: Malvina autooculta y logo tropical (16/11/2026)

- [x] Autoocultamiento de Malvina por defecto en rama v0.1, aparición tras hover 600 ms y ocultamiento tras salida 250 ms; opción para desactivar en Configuración.
- [x] Imagen tropical original adjuntada en ZIP de prueba, referencia predeterminada de SO en QML.
- [ ] Confirmar el comportamiento en el visor Qt de CachyOS y revisar la persistencia KConfig.
- [ ] Verificar en KWin/Wayland que el área oculta no dificulta clics sobre pestañas de ventanas subyacentes; el detector QML no garantiza transferencia de clics entre ventanas.
- [ ] Incorporar el PNG original al repositorio (ahora está solo en ZIP adjunto a la conversación).

## Contorno SO con parámetros de luz móvil (16/11/2026)

- [x] Control numérico de velocidad de la luz móvil (0,1–3,0 vueltas/s, paso 0,1; inicial 1,0) en «Contorno».
- [x] Longitud editable de la cola, 5–85 % del perímetro, inicial 22 %.
- [x] Estilo del trazo: continuo, punteado y guiones, para la luz móvil.
- [x] Cableado a vista previa de SO, aplicación de cambios, «Restablecer contorno» y KConfig en rama experimental v0.1.
- [ ] Probar en CachyOS con cero y varias ventanas simuladas, el cambio de velocidad, formas geométricas y trazo; verificar persistencia y coste de repintado.


## Contorno SO invertido para buscar aplicaciones (16/11/2026)

- [x] Mostrar luz móvil en SO con **cero ventanas por defecto**; apagarla con ventanas abiertas salvo habilitación explícita.
- [x] Dos casillas independientes para mostrar contorno sin ventanas y con ventanas; «Efecto: Desactivado» apaga ambos.
- [x] Clic izquierdo en SO sin ventanas abre buscador de aplicaciones simulado; con ventanas conserva listado de tareas.
- [x] Conectar opciones en QML del botón, vista previa, centro Contorno, Main y KConfig; `soActivityStyle=orbit`, `soActivityShowWhenEmpty=true`, `soActivityShowWhenOpen=false` al restaurar valores.
- [ ] Probar en CachyOS con simulación 0/3, ambas casillas, off/fijo/móvil, clic izquierdo, Aplicar/Restablecer, cero consumo cuando está desactivado y fluidez.
- [ ] Validar el cambio cuando KDE TasksModel informe ventanas reales; el visor v0.1 no detecta apps abiertas verdaderas.


## Defaults para probar e interacción segura (16/11/2026)

- [x] SO cápsula horizontal (96 px de ensayo), imagen tropical predeterminada con modo Estirar; editor y visor tienen defaults y Restablecer coherentes.
- [x] Contorno de prueba 1,5 vueltas/s, 0,75 px, cola 75 %, guiones; **pendiente aprobación final** después de la prueba.
- [x] Soledad color provisional `#010111` y opacidad 50 %; bandeja y agarre heredan color/alfa o permiten valores independientes.
- [x] En visor, impedir que Malvina se revele por hover cuando se simula maximizada/fullscreen o la ventana Qt está así.
- [x] En applet sin KWin real, bloquear autoaparición por estado de ventana desconocido, como medida precautoria.
- [ ] Validar aspecto, selector de colores, guardar/restablecer y QML en CachyOS.
- [ ] Detectar estado real de KWin/Wayland, ventanas maximizadas y fullscreen, por pantalla; permitir autoaparición solo cuando no interfiera en juegos, videos y clics.
- [ ] Incorporar imagen binaria exacta al repositorio GitHub (por ahora está solo en ZIP adjunto).


## GIF tropical definitivo en SO (16/11/2026)

- [x] Recibir y verificar GIF original generado con ChatGPT (439×217, 16 cuadros, 140 ms c/u, SHA-256 `a10b34548abae1d3e699d5b92a23f38745b349f9cf73ebc59806fce6f56f5621`). El mantenedor dice que lo probó y funciona.
- [x] Reemplazar referencia predeterminada `assets/so-tropical.png` por `assets/so-tropical.gif` y activar reproducción en modo «Predeterminada» en visor y editor.
- [x] Preparar ZIP local con GIF original intacto en ruta de assets y registro de licencia CC0 (recurso gráfico independiente del código MIT).
- [ ] Incorporar **binario GIF exacto** al repositorio GitHub; ahora solo en ZIP adjunto al chat.
- [ ] Probar carga del **GIF como Predeterminada** en CachyOS y confirmación de Estirar, cápsula horizontal, pausa, zoom y uso de recursos; no reemplazar panel existente.


## Reloj SO y recuperación de Malvina en visor (16/11/2026)

- [x] Mostrar hora/fecha temporal dentro de SO tras 180 ms de hover en agarre de seis puntos, mantener 3 s y volver al GIF sin alterar posición, tamaño ni gestos.
- [x] Agregar fuente, tamaño y color configurables en pestaña «Logo SO», restablecimiento y KConfig.
- [x] Corregir error del visor: maximizar **la propia ventana de prueba** no debe activar bloqueo de Malvina; solo simulaciones de aplicación max/fullscreen o fullscreen del visor.
- [x] Agregar diagnóstico visible que distinga Malvina bloqueada/deshabilitada/esperando hover y advertencia en lanzador cuando falta GIF.
- [ ] Probar reloj, colores/fuentes, arrastre y restauración del GIF; probar hover de Malvina en visor normal y maximizado con simulación desactivada.
- [ ] Integrar estado real de aplicaciones ajenas mediante KWin/Wayland. Mientras no esté, el plasmoide experimental bloquea autoaparición.
- [ ] Incluir binario GIF original en GitHub; por ahora se requiere ZIP adjunto.


## Prueba de conexión de solo lectura con KDE TasksModel (17/11/2026)

- [x] Ejecutar por primera vez el diagnóstico `probar_ventanas.sh` en CachyOS: **falló por siete declaraciones QML `required property` con mayúscula** antes de cargar el modelo.
- [x] Corregir en `preview_ventanas_reales.qml` usando `required property var model` y roles `model.AppName`, etc. ([commit 486db01](https://github.com/nicoarg87/plasma-smartbar/commit/486db01dc1930129d96c1b8cbd79878df477b3a1)); revisión estática de sintaxis y bindings.
- [x] **PROBADO en CachyOS 17/11/2026:** `bash prototype/v0.1/probar_ventanas.sh` carga y detecta ventanas reales; el mantenedor confirma que la lista cambia al abrir y cerrar aplicaciones (Alacritty, Brave y qml6 en captura).
- [ ] Tras prueba positiva, empezar el enlace de solo lectura de tareas reales con SO; no conectar acciones de cerrar/activar ni instalar el panel antes de validar.

- [ ] Conectar el mismo modelo en modo solo lectura al listado de fichas SO del visor experimental, sin tocar el panel CachyOS.
- [ ] Comprobar agrupación real de dos o más ventanas de una aplicación, ancho de una sola fila y estabilidad del bloque SO al actualizar tareas.
- [ ] Solo tras pruebas positivas, implementar activación/minimización por etapas, con pruebas KWin/Wayland de foco y fullscreen.


## SO con ventanas reales: primera integración aislada (17/11/2026)

- [x] Implementar `realTaskModel` opcional en `SmartBarContent.qml`, manteniendo su simulación previa sin cambios cuando el modelo real no está conectado.
- [x] Agregar en visor Qt un selector «Usar ventanas reales de KDE en SO (solo lectura)», con `TaskManager.TasksModel` y agrupación por aplicación.
- [x] Dibujar las fichas reales en el mismo `Row` de SO, contador real y etiquetas de agrupación; los clics **no activan ni cambian ventanas**. KConfig y `main.qml` permanecen sin integración real.
- [x] Revisar estáticamente referencias QML/roles y ausencia de comandos sobre ventanas.
- [ ] **PRUEBA DEL MANTENEDOR EN CACHYOS:** ejecutar `bash prototype/v0.1/probar_ancho.sh`, activar la casilla de tareas reales, expandir SO y comprobar altas/bajas y agrupación con varias ventanas de una misma app.
- [ ] Medir comportamiento cuando la suma de fichas excede el ancho útil de Soledad; evitar solapamiento o desplazar ventanas/pestañas y definir tratamiento de exceso sin cambiar requisitos.
- [ ] Recién después de validar el modo lectura, considerar selección/activación de ventanas reales en una segunda fase y con KWin/Wayland.

## Corregir superposición del reloj en SO (17/11/2026)

- [x] Mantener cargado y reproduciéndose el GIF de SO al mostrar hora/fecha.
- [x] Quitar rectángulo opaco del reloj; mostrar caracteres sobre la foto con contorno para legibilidad.
- [x] Disminuir tamaño inicial de hora de 16 px a 11 px, ajustar fecha, conservar tipografía/tamaño/color configurables y restablecimiento coherente.
- [x] Mantener gesto de 180 ms sobre seis puntos y desaparición **solo del texto** tras tres segundos.
- [ ] **Probar visualmente en CachyOS** continuidad del GIF sin reinicio, legibilidad, fuentes alternativas, restablecer y que el texto no sobresalga de la cápsula.
