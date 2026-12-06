# Manual maestro de diseño y funcionamiento

**Ratificación 06/12/2026 — editor de posiciones (#4):** perfil predeterminado permanente separado, editable numéricamente en px desde la derecha y aplicable sin modificar excepciones; perfiles individuales muestran desplazamiento, permiten edición exacta y restablecimiento exclusivamente de la aplicación elegida. Se conserva la acción explícita «Fijar posición para todas las apps» que retira excepciones con respaldo. Editor con secciones separadas, tamaño adaptado al área disponible y desplazamiento si es necesario; preservar apilamiento, fullscreen y retorno configurable. La confirmación nativa del mantenedor valida la corrección global anterior `d39746b`.

**Aclaración del mantenedor 06/12/2026 (#4):** «Fijar posición para todas las apps» establece una referencia común para todas las aplicaciones maximizadas y deja sin efecto las excepciones anteriores, conservando una copia local de las anteriores. Solo una nueva acción individual explícita crea una excepción posterior. Mantener retorno configurable a derecha sin maximizadas, fullscreen y reglas de apilamiento. No sobrescribir perfiles por arrastre.

**Ratificación 06/12/2026 — diagnóstico y compatibilidad (#26):** el usuario puede consultar siempre el informe local y los errores técnicos disponibles antes de decidir enviarlo; también si rechaza envío, para diagnosticar por su cuenta. Si falta detalle, indicarlo y permitir enviar informe mínimo revisable. Consentimiento por informe; sin envío automático. Clasificación por distribución, versiones Plasma y SmartBar, gravedad, módulo/firma y ámbito Soledad, Malvina, ambas o general/compartido (desconocido si no hay evidencia). Detectar dependencias/capacidades, aislar fallos y degradar de forma segura; hardware confirmado ausente, como Bluetooth, implica ocultar indicador sin afectar arranque. No simular hardware ni confundir error de detección con ausencia. Transporte, retención e interfaz exacta pendientes.

**Informes voluntarios de fallos (#26), solicitud 05/12/2026:** ante fallo o cierre inesperado ofrecer al usuario enviar un informe breve al desarrollador o rechazar el envío; autorización explícita por informe, sin envío automático. Facilitar estadísticas de errores recurrentes con informes recibidos. Diseño de transporte, interfaz exacta, campos y retención a evaluar, sin modificar política de logs locales ni panel KDE. Ver #26.

**Icono del selector rápido SO (#47), ratificación 05/12/2026:** mostrar exclusivamente el icono de la aplicación sobre el logo existente, sin fondo, borde ni recuadro redondeado propio. Conservar dimensiones, posición, desaparición al retirar el cursor y comportamiento de rueda ya aprobado.

**Selector rápido SO por rueda — solicitud 05/12/2026 (#47):** al girar la rueda sobre el botón SO, sea imagen/GIF o texto, recorrer las aplicaciones del cajón de ventanas abiertas y activar la seleccionada inmediatamente, sin abrir el cajón. Mostrar su icono pequeño temporalmente sobre el logo, restaurar al retirar el puntero sin modificar la imagen ni tema. Primer corte: arriba avanza desde SO hacia afuera, abajo retrocede, recorrido circular; si una aplicación agrupa ventanas, preferir activa no minimizada, luego superior por apilamiento, fallback a primera UUID vigente. No minimizar, cerrar ni lanzar programas con rueda; preservar clics, pulsación larga, perfiles y grosor.

**Miniaturas SO — estética de las islas, ratificación 05/12/2026 (#16):** las vistas previas individuales y agrupadas heredan en vivo la temática de Soledad: colores, degradado, opacidad, respiración y contorno. El volumen y silencio integran la misma superficie sin recuadro de fondo independiente; deslizador e icono reutilizan los colores de acento y resplandor activos de SO, texto según su paleta. Conservar tamaño, selección/cierre, arrastre, rueda, muteo, preferencias independientes y audio por aplicación. No fijar un amarillo para todos los temas.

**Audio SO — rueda del mouse, ratificación 05/12/2026 (#16):** desplazar la rueda sobre el deslizador de volumen en una miniatura individual o agrupada sube/baja el volumen de la aplicación sin pulsar botones. Conservar arrastre, silencio, identidad verificada, preferencias y límites 0–100; no alterar volumen general.

**Menú del agarre — precisión 04/12/2026:** eliminar del menú de uso real la entrada informativa «SO conectado a tareas reales (solo lectura)». El grupo de simulación y su separador aparecen exclusivamente en modo de pruebas; no se altera la conexión a tareas reales ni sus funcionalidades.


**Menú contextual del agarre — organización ratificada:** agrupar con separadores configuración y apariencia, comportamientos automáticos (autocontraer SO, autocontraer bandeja y volver a la derecha al desmaximizar), indicadores anclados, posición/perfiles por aplicación y, al final, diagnóstico/simulación. Conservar acciones, visibilidad contextual, casillas y preferencias; no añadir controles.


**Anclajes — precisión del mantenedor, 03/12/2026:** la selección de indicadores permanentes debe ser reversible. Anclar muestra temporalmente el indicador en primaria, también cuando está contraída, sin modificar su ubicación ni orden guardados. Desanclar lo retira de la fila contraída y restaura su ubicación habitual (si pertenece a primaria, permanece allí cuando está expandida). Mover mediante arrastre conserva su semántica independiente. El menú de anclajes muestra el icono real de cada proveedor y distingue el acceso independiente al volumen de Plasma del indicador SNI habitual. Esta precisión reemplaza la promoción persistente de ubicación por anclaje de la decisión anterior.


**Bandeja — nuevos valores y anclajes ratificados:** al abrir la secundaria, conservar clics en Soledad y dentro de la secundaria; cerrarla al hacer clic fuera sin contraer la fila ni SO. Por defecto, fila expandida: audio, redes/Wi-Fi, batería cuando disponible y micrófono mientras su indicador de captura está activo; restantes en secundaria. Conservar ubicaciones explícitas, incluso anteriores. Fila contraída: ningún indicador por defecto; selección individual de anclajes persistentes mediante el menú del agarre. Anclar promueve a primaria, desanclar conserva ubicación, mover a secundaria quita el anclaje. No simular estados ni sustituir la acción propia de cada proveedor. La implementación de cierre externo por pérdida de foco en Wayland no equivale todavía a detectar todo clic global.


**Interruptor de bandeja — precisión posterior:** clic izquierdo alterna exclusivamente la fila horizontal; clic derecho alterna exclusivamente el panel secundario, incluso con fila abierta o cerrada. No vincular el cierre de la secundaria a cualquier cambio de estado de la fila. Conservar restricciones reales de espacio, fullscreen y autocontracción expresamente habilitada.


**Desplazamiento de bandeja secundaria — decisión posterior:** flechas con movimiento suave, rueda del mouse sobre el recuadro desplaza horizontalmente; durante un arrastre sostenido cerca de los extremos, desplazar automáticamente hasta llegar al destino sin soltar. Al salir de la zona de borde o finalizar el arrastre, detener el avance; no activar indicadores, alterar dimensiones ni mostrar barra de scroll.


**Navegación de bandeja secundaria — decisión 03/12/2026:** reemplazar la barra de desplazamiento superpuesta por flechas laterales independientes, visibles solo si existen iconos por mostrar hacia ese lado. Si todos caben, ocultar ambas. Las flechas no invaden las áreas de clic/arrastre de los indicadores ni modifican ancho o grosor de Soledad; no contraen la bandeja.


**Bandeja #24 — reordenamiento y proporciones, 03/12/2026:** el mantenedor solicita reordenar horizontalmente indicadores en ambas zonas y limitar la secundaria a las dimensiones de Soledad. Implementado orden persistente compatible con ubicaciones previas (`fbaff49`), entrega posicional (`7b5d50e`, `f7c0019`), integración primaria y secundaria (`962ad8a`, `0421c7b`), operación primaria independiente (`fb5d194`). Se adopta desplazamiento horizontal interno como decisión técnica para mantener una fila. Dos escenarios de lógica V8 positivos sobre fuente publicada; prueba de sesión ampliada (`3080b0f`), ejecución Node completa y validación Qt/Wayland pendientes. No se modifica panel KDE ni preferencias de autocontracción.


**Precisión de bandeja secundaria — 02/12/2026:** clic derecho sobre la flecha abre/cierra el panel flotante hacia abajo en posición superior, izquierdo mantiene la expansión horizontal. El panel secundario hereda en vivo degradados, colores, transparencia, respiración y contorno de Soledad. No confundir estos gestos sobre la flecha con la activación individual del indicador. Arrastre bidireccional y persistencia requieren validación nativa.

**Bandeja de dos niveles — decisión 02/12/2026:** fila horizontal de indicadores seleccionados, panel flotante secundario bajo flecha mediante clic derecho, arrastre bidireccional sin activar servicios ni cambiar grosor; clic izquierdo breve sobre un indicador abre su acción habitual en ambas zonas, clic derecho conserva menú contextual. Guardar ubicación sin duplicar indicadores ni confundir arrastre con activación. Mantener las reglas de autocontracción y seguridad existentes; nuevos defaults y tratamiento especial de privacidad pendientes de ratificación.

**Ratificación de Malvina — 02/12/2026:** durante el desarrollo experimental los tres buscadores Web y los tres permisos de consulta IA se inicializan activados cuando no existe una preferencia guardada; en el paquete de distribución los seis valores iniciales son desactivados. Respetar preferencias explícitas, restricciones técnicas y autorización por proveedor; Gemini continúa sin envío de consulta. No se habilita transmisión a proveedores personalizados.

**Ratificación de bandeja SNI — 02/12/2026:** los menús contextuales muestran iconos temáticos junto a las opciones, preferentemente los nombres provistos por la aplicación, con respaldo semántico cuando sea inequívoco; nunca ejecutar acciones por el icono de presentación. Abrir manualmente la bandeja conserva su expansión al elegir opciones, salvo autocontracción explícitamente habilitada o falta real de espacio. El menú contextual puede cerrarse tras la selección sin cerrar la bandeja.

**Ratificación del 02/12/2026 — bandeja real:** la bandeja permanece expandida al utilizar una opción de un indicador salvo autocontracción habilitada expresamente o limitación de espacio ya aprobada. Abrir/cerrar el menú no contrae la bandeja. Los menús contextuales SNI heredan por defecto los colores, degradado, respiración y opacidad de Soledad; el usuario puede elegir fondo sólido propio configurable, sin alterar la isla, otros paneles ni preferencias de autocontracción. No repetir validaciones funcionales aprobadas sin cambio relevante.

**Decisión vigente del mantenedor — 02/12/2026 (posterior a la división T04):** prioridad al desarrollo funcional autorizado, comenzando por la bandeja real (#24), con mantenimiento continuo y corrección secuencial de problemas concretos. Se suspende la obligación de completar todo el saneamiento antes de desarrollar: T04-A y T04-B quedan diferidas, no resueltas. T05–T51 permanecen pendientes, ordenables por dependencia/riesgo, con auditoría integral antes de estabilizar una versión; T21–T27 se vinculan a la bandeja sin cierre anticipado. Las auditorías expresamente ordenadas mantienen su secuencia. Registrar todos los problemas solicitados, resolver uno por uno, verificar y continuar sin órdenes redundantes; no confundir falta de validación con defecto ni repetir pruebas aprobadas sin causa. Mantener seguridad, arquitectura modular y criterios de aceptación. No habilitar acciones SNI inseguras sin evidencia. Último CI [46923551768](https://github.com/nicoarg87/plasma-smartbar/actions/runs/46923551768): 61/100, 39 fallidas sin clasificación completa; correcciones `ff7af40` y `47cbb1c` verificadas. Plantilla vigente `4be9fabf1a3e9aa5e31145bdbc929c63995b8b57`.

> **Revisión documental:** 01/12/2026. Esta fecha identifica la revisión de encabezados y trazabilidad, no una nueva versión del software ni una nueva validación funcional. Las fechas de decisiones y pruebas se conservan; consultar [evidencia vigente](ESTADO_PROYECTO.md#evidencia-vigente--01122026).
## Proyecto: Plasma SmartBar Islands

**Política MIT universal del proyecto — ratificada expresamente el 29/11/2026:** **todos los archivos y materiales originales de Plasma SmartBar que no sean imágenes** se distribuyen bajo **MIT**, incluyendo QML/Qt/C++, scripts Fish/Bash/Node, pruebas, configuración, manifiestos, metadatos, textos, manuales, documentación, herramientas, prototipos y recursos no gráficos propios. **Única excepción por tipo: imágenes** (PNG, SVG de imagen, GIF, wallpapers, logos y demás arte visual), que conservan sus licencias específicas documentadas; las imágenes originales autorizadas por el mantenedor se dedican a **CC0 1.0 Universal** en la medida de sus derechos. El proyecto no puede relicenciar componentes externos ni atribuirse derechos sobre materiales ajenos. La licencia MIT actual del repositorio permanece en `LICENSE` y `KPlugin.License`. Cualquier mención de una licencia distinta como política actual es un error histórico que no rige. Ninguna modificación de las reglas de licencia queda delegada a colaboradores o IA.


> **Corrección rectora del 29/11/2026:** el estado «especificación conceptual; todavía no existe un prototipo funcional» que figura en la ficha histórica de 16/11 **ya no describe el estado actual**. Existe prototipo experimental en `prototype/v0.1-islas-so` con ensayos funcionales en CachyOS. **No** existe versión distribuible/instalable validada para uso diario. Consultar [ESTADO_PROYECTO](ESTADO_PROYECTO.md) para evidencia y riesgos actuales.
>
> **Licencia ratificada por el mantenedor: MIT** para código/documentación/metadatos propios; recursos gráficos originales autorizados bajo CC0 1.0 Universal en la medida de sus derechos. No aplicar una licencia alternativa al material original no gráfico del repositorio oficial. **Terminal interactiva del mantenedor: Fish** sobre CachyOS; los ejemplos para copiar/pegar deben ser comandos Fish (usar `and`, no `&&`); un script con cabecera Bash puede ejecutarse desde Fish mediante `bash ruta/script.sh`. Esta regla es operativa, no cambia el diseño.
>
> **Prevalencia:** el historial anterior se conserva por trazabilidad, pero las decisiones posteriores confirmadas y el estado vigente tienen prioridad; un test unitario no sustituye pruebas QML/KWin/Wayland ni convierte prototipos en software listo para instalar.


**Versión histórica de referencia:** 0.41 — Contorno SO configurable con y sin ventanas  
**Fecha de esa versión de referencia:** 16 de noviembre de 2026  
**Plataforma de referencia:** Linux con KDE Plasma 6, KWin y Wayland; CachyOS es la plataforma inicial de desarrollo y pruebas  
**Estado:** especificación funcional de un proyecto con prototipo experimental en `prototype/v0.1-islas-so`, parcialmente validado en CachyOS; no hay versión estable instalable. Repositorio oficial: https://github.com/nicoarg87/plasma-smartbar. Consultar Estado para evidencia actual.  
**Propósito adicional:** Este documento debe poder entregarse a otra conversación o a un desarrollador para continuar sin empezar de cero.

> **Para otro chat o desarrollador:** Este manual es la referencia de verdad. Respetar las decisiones CONFIRMADAS y separar los detalles POR DEFINIR, los complementos FUTUROS y las SUGERENCIAS TÉCNICAS. No inventar diseños ni crear renders sin que el autor lo pida. La última infografía sobrecargada y las láminas contradictorias se descartaron. El objetivo inicial no incluye reproductor multimedia ni efectos sofisticados. La meta de distribución es **Linux con KDE Plasma**, independiente de la distribución; GNOME, Cinnamon, Windows y macOS quedan fuera de alcance.

---

**Evaluación y resolución de problemas (ratificación 02/12/2026):** el [protocolo de seis pasos y las reglas contra bucles](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md#criterios-obligatorios-de-evaluación-resolución-y-cierre--ratificados-02122026) rigen los trabajos documentales y de ingeniería, sin modificar el diseño funcional. Evaluar contra el alcance y criterios de aceptación, ejecutar y verificar la corrección, registrar evidencia, cerrar formalmente y continuar sin confirmaciones redundantes. Aplicar también el informe obligatorio de resolución incompleta o fallo de la misma plantilla: etapa pendiente, ejecución/evidencia, errores propios o impedimentos concretos, alternativas y corrección/reanudación, e intervención humana mínima si procede. No sustituir ejecución por informe; sincronizar todos los registros antes de comunicar cierre.

## Reglas operativas consolidadas — 29/11/2026

Este apartado reúne decisiones posteriores del mantenedor y prevalece sobre los ejemplos y estados históricos de las secciones numeradas. Las secciones 17 y siguientes conservan la evolución por fecha; no son instrucciones para repetir pruebas. La [Constitución](CONSTITUCION_TECNICA.md) y las decisiones expresas posteriores rigen el diseño; el [Estado](https://github.com/nicoarg87/plasma-smartbar/blob/prototype/v0.1-islas-so/docs/ESTADO_PROYECTO.md) y la [Continuidad](https://github.com/nicoarg87/plasma-smartbar/blob/prototype/v0.1-islas-so/docs/CONTINUIDAD_CHATGPT.md) documentan evidencia y pendientes en la rama experimental.

- **Soledad:** isla principal, con botón de inicio SO, Cajón de aplicaciones (ventanas abiertas) y Cajón de sistema (bandeja). El Launcher de aplicaciones instaladas es un panel flotante separado, con acceso a aplicaciones/archivos según las funciones implementadas. La apertura no contrae SO ni bandeja; seleccionar una aplicación del launcher lo cierra sin confundirlo con el cajón de ventanas. No presentar la búsqueda global de archivos como validada.
- **Gestos de SO:** en el ensayo conjunto, decisión ratificada el 23/11 y reiterada el 25/11: izquierdo breve abre el launcher, derecho el cajón de ventanas. La preferencia reversible `soLeftClickOpensLauncher` se conserva; el gesto sostenido es acceso alternativo al launcher. El orden inverso de 14/11 y 18/11 es un antecedente, no la instrucción para el ensayo conjunto actual. El [issue #32](https://github.com/nicoarg87/plasma-smartbar/issues/32) corrigió el predeterminado a true en componente, editor, KConfig y visor, conservando los valores explícitamente guardados (incluido false). Verificado mediante regresiones aisladas y tres pruebas Node aprobadas por el mantenedor en CachyOS sobre `900719b`; cierre del issue en el alcance de coherencia de predeterminados. No acredita una nueva prueba visual Qt/KWin/Wayland.
- **Agarre:** izquierdo arrastra, derecho abre opciones; la configuración se abre desde los seis puntos. La habilitación de Malvina se administra en Configuración, sin duplicar su acción en el menú del agarre (ratificación 23/11). No abrir ajustes mediante clic derecho en SO.
- **Malvina:** isla secundaria izquierda de búsqueda Web/IA, habilitada y autooculta por defecto; siempre visible es opción voluntaria, deshabilitación es independiente. Puede aparecer por encima de ventanas normales y maximizadas; fullscreen real la oculta. Estado de ventana desconocido exige protección de seguridad. No prometer compatibilidad integral de entrada/pestañas.
- **Geometría:** modo derecho predeterminado, SO expande hacia izquierda; modo centrado alternativo aprobado (issue #9), SO expande hacia derecha, sin mover controles fijos ni cambiar grosor. Coexistencia SO/bandeja cuando caben; si falta ancho prevalece la última expansión solicitada. No modificar ventanas ni pestañas.
- **Posición:** perfil general fijable y excepciones explícitas por aplicación; prevalece la ventana maximizada visualmente superior, no simplemente el foco. Al salir de una maximizada, usar la siguiente maximizada superior si existe; solo sin ninguna maximizada aplicar retorno general según preferencia. No guardar por arrastre sin orden explícita. Si el orden de apilamiento no es fiable, mantener la última posición segura.
- **Autocontracción (ratificación específica del 25/11, issue #23):** SO al elegir ventana, desactivada por defecto; bandeja tras usar icono, desactivada por defecto. El launcher de aplicaciones instaladas se cierra al elegir programa, sin casilla de autocontracción. Conservar preferencias explícitas. Sin temporizador ni cierre por pérdida de foco del cajón aprobados; el cierre exterior del launcher es independiente.
- **Configuración y efectos:** centro unificado, pie Cancelar/Aplicar sin botón Cerrar; X equivale a Cancelar. Preservar los temas, packs y preferencias confirmados; los efectos visuales aprobados no deben condicionar funcionamiento ni geometría del núcleo. MPRIS y audio real por aplicación no son requisitos del núcleo v0.1.
- **Evidencia:** prototipo experimental existente, no versión estable instalable; no repetir pruebas aprobadas sin modificación pertinente o regresión. No sustituir panel KDE, no añadir funciones ni rediseñar por inferencia.

---

## 1. De dónde surgió la idea

El autor utiliza **CachyOS con KDE Plasma** y planteó trasladar la gestión del escritorio a una **barra superior**. Su primer ejemplo fue una captura de un navegador maximizado, con anotaciones que señalaban la zona superior y un posible botón «SO» (sistema operativo). En sucesivas conversaciones se precisó que la intención no era agrandar una ventana ni crear un dock: era **fusionar visualmente los controles de las ventanas maximizadas con una barra superior inmutable**, además de administrar aplicaciones abiertas y bandeja desde dos controles compactos.

La idea evolucionó por correcciones sucesivas: primero el desplazamiento del botón SO al maximizar; después la bandeja contraíble, los menús horizontales, las herramientas secundarias y el reproductor; finalmente, la prioridad de las aplicaciones, el modo pantalla completa y la personalización modular. En los bocetos se cometieron errores que el autor corrigió: menús de aplicaciones verticales, barras engrosadas, pestañas de navegador bajadas, fichas de aplicaciones permanentemente visibles, flechas en sentido contrario y reproductor visible con bandeja cerrada. Esas versiones **no son especificaciones válidas**.

### Meta de experiencia

«Mostrar solo lo necesario; revelar lo demás cuando se necesita; nunca sacrificar el espacio ni el comportamiento de las aplicaciones para acomodar decoración del escritorio».

---

## 2. Términos y alcance

- **Barra principal:** sistema lógico de **islas visualmente independientes** y **grosor constante**, instalado **arriba (predeterminado) o abajo (configurable)**. La distribución tradicional superior sigue siendo la primera a desarrollar. Entre islas no hay fondo continuo obligatorio; su altura en cualquiera de los dos modos horizontales se puede configurar globalmente, pero **no cambia automáticamente mientras el sistema opera**.
- **SO:** botón del extremo derecho que despliega **solo aplicaciones y ventanas abiertas**, incluidas las minimizadas. **Por defecto presenta una ficha por aplicación, agrupando sus ventanas**; puede configurarse para mostrar una ficha por ventana. No abre el catálogo de programas instalados. Su visibilidad puede configurarse: contraído, expandido o adaptativo, con contracción automática al abrir aplicaciones con pestañas cuando la opción esté activada.
- **Malvina:** isla izquierda de búsqueda Web/IA, habilitada y autooculta por defecto; siempre visible y deshabilitación son opciones independientes. El launcher de aplicaciones instaladas se distingue del cajón de ventanas de SO.
- **Bandeja del sistema:** grupo horizontal normalmente contraído que contiene sonido, red, Bluetooth, notificaciones y controles accesorios. Si se habilita multimedia en una versión futura, pertenece aquí.
- **Flecha horizontal:** `◀` para **abrir la bandeja a la izquierda**, `▶` para **contraerla a la derecha**.
- **Flecha vertical:** en **modo superior**, `↓` abre herramientas secundarias bajo la barra y `↑` las cierra. En **modo inferior**, esos paneles deben abrir **hacia arriba**, con iconografía adaptada (a validar en usabilidad). El símbolo es personalizable y sigue dentro de la bandeja.
- **Subpanel/panel secundario:** **ventanita flotante bajo la barra**, como un calendario o panel de notas. No es otra fila de la barra ni un reemplazo de la pantalla de la aplicación.
- **Centro de control secundario:** subpanel con microiconos de herramientas: notas, calendario, adhesivas, clima, etc.
- **Centro general de configuración:** preferencias del propio proyecto; distinto del centro de control secundario.
- **Reproductor multimedia:** posible módulo FUTURO dentro de la bandeja, con interfaz compacta y subpanel al tocar carátula. El protocolo MPRIS **no es prioridad para la primera versión**.
- **Maximizada:** ventana grande integrada visualmente con la barra en el borde seleccionado. Los **controles SmartBar** de ventana se sitúan **arriba en modo superior y abajo en modo inferior**. El comportamiento de las decoraciones originales de las aplicaciones requiere validación; no se da por resuelto su traslado.
- **Pantalla completa real (fullscreen):** videojuego o video a pantalla completa; la barra y sus controles **no deben mostrarse sobre ese contenido**.
- **Escritorios virtuales:** espacios de trabajo lógicos; **no** son lo mismo que **monitores físicos**.

**Estados de una funcionalidad:** CONFIRMADO (regla acordada); OPCIONAL/CONFIGURABLE (el usuario elige); FUTURO (fuera del núcleo inicial); PENDIENTE DE PROBAR (resultado deseado cuyo mecanismo todavía debe validarse).

## 3. Invariantes estructurales — CONFIRMADO

1. **La altura visible de la barra es siempre inmutable durante el uso.** Puede existir una opción de tamaño en la configuración, como en los paneles de KDE, pero maximizar, abrir SO, cerrar la bandeja o mostrar fichas **no reajusta esa altura**.
2. **Todas las expansiones horizontales conservan exactamente el grosor del panel**; no hay doble fila, aumento de altura ni reducción de los botones.
3. Los controles `−`, `□`, `×`, el botón SO y la flecha de bandeja tienen regiones táctiles/clicables independientes, con tamaño y alineación vertical estables.
4. **Ni las pestañas del navegador ni el resto de la ventana se desplazan o redimensionan** al expandir SO o la bandeja. Si ocupan esa zona, el menú desplegado **las cubre temporalmente**.
5. La barra, el lanzador izquierdo, el botón SO, la flecha y los controles de ventana (cuando corresponden) tienen **prioridad de capa sobre una ventana maximizada y sus pestañas**; una pestaña no puede tapar al lanzador o bloquear el menú. Esto incluye **los botones permanentes** con menús contraídos.
6. **SO y bandeja pueden permanecer expandidos al mismo tiempo si caben en una sola fila.** Si físicamente no hay espacio para ambos, el último que se abre queda visible y se contrae el anterior; véase sección 34 (regla actualizada).
7. Los **subpaneles** (calendario, notas y, más adelante, reproductor) sí se despliegan hacia **abajo**, flotando sobre la aplicación y **sin alterar el panel**.
8. El **modo fullscreen real** tiene prioridad sobre los controles del escritorio. Se ocultan en videojuegos y videos a pantalla completa; maximizada no es fullscreen.
9. Ningún efecto decorativo, animación, variación de tema o módulo adicional puede modificar la prioridad de capas, secuencia de focos ni geometría acordada.
10. **La prioridad es abrir y seleccionar aplicaciones** antes que disponer de controles accesorios. El producto debe seguir siendo funcional con todos los efectos desactivados.

**Punto que se validará con prototipos:** la idea de que pestañas y panel ocupen una misma franja es clara visualmente, pero los navegadores poseen interfaces distintas. La superposición es posible como objetivo, aunque la convivencia de controles permanentes encima de una pestaña puede **ocultar su zona clicable** salvo que se reserve espacio o se integre por aplicación. No prometer compatibilidad universal ni proponer bajar las pestañas para resolverlo.

## 4. Componentes estables y distribución

### Malvina — isla secundaria izquierda

- **Habilitada y autooculta por defecto**, arriba a la izquierda; puede aparecer por encima de ventanas normales y maximizadas, salvo fullscreen real.
- Habilitación y autoocultamiento se gestionan separadamente en Configuración; siempre visible es una opción.
- Icono inicial posible: KDE o una **lupa**. Icono, tamaño dentro de la altura del panel y apariencia personalizables.
- La lupa abre búsqueda Web/IA de Malvina; el catálogo por categorías de aplicaciones instaladas corresponde al launcher de Soledad. Distinguir ambas funciones.
- Los paneles de búsqueda y launcher flotan hacia el interior de la pantalla y no son la expansión horizontal del cajón SO. No redimensionan el navegador.
- El acceso de configuración de Soledad se realiza desde el menú del agarre de seis puntos; los gestos de SO se destinan al launcher y al cajón según la preferencia reversible, no a abrir un menú de ajustes.

### Islas visuales superiores — CONFIRMADO (14/11/2026)

La organización por islas distingue **componentes funcionales y superficies visuales separadas**. No obliga a mostrar una franja de fondo conectándolas. La geometría superior permanece alineada y de altura constante.

- **Isla 1 (extremo derecho):** botón de identidad del sistema **SO**, con **logo configurable** (por ejemplo, la distribución que usa el usuario), y control horizontal de **bandeja expandible**. El Cajón de aplicaciones muestra exclusivamente las aplicaciones/ventanas **abiertas**; el botón SO ofrece además el acceso independiente al launcher. Si una ventana está maximizada, los botones `− □ ×` aparecen en **un grupo separado, fijo al extremo derecho** del borde de la ventana, y **no se desplazan junto a SO**. La isla 1 ocupa el espacio inmediatamente a su izquierda por defecto.
- **Isla 2 (Malvina, extremo izquierdo):** búsqueda Web/IA con apariencia personalizable y campo expandible, habilitada y autooculta por defecto. El launcher de aplicaciones instaladas pertenece al acceso de SO.
- **Isla 3 (junto a la isla 2):** campo o acceso visual persistente a **«Buscar aplicaciones…»**, **opcional, oculto/no añadido por defecto**. El usuario puede habilitarlo desde la configuración. No sustituye la función de búsqueda de la isla 2.
- **Fondo entre islas:** **transparente o ausente por defecto**. Es configurable una alternativa visual en la que el fondo parezca **continuo o entrelazado**, sin unir obligatoriamente las áreas funcionales ni alterar la altura.
- **Al maximizar:** las islas ocupan la misma franja superior que la interfaz maximizada y conservan prioridad de capa. Las pestañas del navegador **no deben desplazarse ni redimensionarse**; la convivencia de superposición y sus áreas clicables sigue **PENDIENTE DE VALIDACIÓN** en KWin/Wayland.
- **Al expandir SO o bandeja:** una sola fila horizontal y grosor constante; modo derecho predeterminado hacia izquierda y modo centrado alternativo con SO hacia derecha (issue #9). Ambas expansiones pueden coexistir si caben (sección 34).

Los ejemplos gráficos sirven para comunicar la distribución, pero **no certifican el comportamiento en KWin** ni autorizan introducir controles que no hayan sido aprobados.

### Aclaración de maximización y representación visual — 14/11/2026

**CONFIRMADO:** una ventana verdaderamente maximizada ocupa la pantalla disponible hasta sus bordes. **No debe aparecer una franja de título suplementaria creada por Plasma SmartBar encima de las pestañas del navegador.** Las islas se superponen en la misma franja superior de la ventana, no fuerzan una fila nueva ni empujan las pestañas hacia abajo.

Al maximizar, **la isla 1 se desplaza automáticamente hacia la izquierda lo necesario para dejar sitio, en el extremo derecho, a los controles minimizar, restaurar/maximizar y cerrar de la ventana**. Es una adaptación contextual de posición horizontal y **distinta del control de arrastre manual aprobado después**, que permite al usuario desplazar la zona derecha intencionalmente. Ninguno de esos mecanismos cambia la altura.

**Isla 3:** sigue existiendo como opción de configuración, pero **no se muestra por defecto ni en conceptos visuales de navegadores** salvo pedido expreso de ilustrar su activación.

**Límite técnico:** este resultado es una especificación visual y funcional deseada, no una integración demostrada en Brave/Firefox/Chrome bajo KWin/Wayland.

### Control compacto de arrastre horizontal — CONFIRMADO (14/11/2026)

**Necesidad funcional:** cuando una ventana maximizada (por ejemplo Steam) presenta botones o herramientas propias en la zona superior, el usuario debe poder **reubicar horizontalmente la isla 1 (zona derecha de la SmartBar)** mediante un agarre manual, sin cambiar la altura ni desplazar o redimensionar la ventana subyacente.

**Posición inequívoca:** el agarre está **inmediatamente a la derecha del botón SO**, no a su izquierda ni en el extremo de la bandeja. En el estado compacto se representa funcionalmente así: `[ ◀ ] [ SO ] [ ⠿ ]` (el pictograma `⠿` es solo marcador de agarre punteado). Con una ventana maximizada, los controles de esa ventana aparecen **anclados a un grupo fijo en el extremo derecho, independiente del agarre**. En posición de reposo se perciben contiguos: `[ ◀ ] [ SO ] [ ⠿ ]   [ − ][ □ ][ × ]`; si el usuario arrastra isla 1 hacia el centro, el grupo `[ − ][ □ ][ × ]` **NO se mueve**. Inicialmente se consideró un signo de tres o cuatro puntos; la **decisión vigente posterior es exactamente seis puntos, dispuestos en dos columnas de tres filas (2 × 3)**, discretos y claramente arrastrables. El diseño no debe convertirse en un botón grande, pero necesita un área accesible para agarrarlo.

**Estabilidad al desplegar:** abrir/cerrar la **bandeja del sistema** o expandir/contraer **SO** revela contenidos horizontalmente según el modo aprobado (SO hacia izquierda en modo derecho, hacia derecha en modo centrado), sin que el botón SO ni el agarre **salten de posición, cambien de lado, se oculten o se vuelvan difíciles de localizar**. Este agarre queda como referencia fija en el grupo derecho mientras el usuario no lo arrastra y no cambia el estado general de la ventana. No es un elemento del contenido expandible. Su posición relativa al botón SO no cambia.

**Movimiento deliberado:** arrastrar el punteado reubica la isla 1 horizontalmente a voluntad del usuario. Esto es diferente del **reposicionamiento automático de la isla al maximizar/restaurar**, requerido para dejar sitio a controles de ventana. Debe conservar acceso a los controles de ventana, flecha de bandeja y botón SO, sin salir de la pantalla ni modificar áreas de trabajo del navegador. La política exacta de límites, persistencia de posición y coordinación entre desplazamiento manual y maximización **queda PENDIENTE DE DISEÑO TÉCNICO Y PRUEBAS EN KWin/Wayland**.

**Etapa:** comportamiento funcional y diseño aprobados, **todavía NO IMPLEMENTADOS NI PROBADOS**. Incluirlo en la fase de mejoras de ergonomía/configuración, sin exigirlo para la prueba mínima v0.1. No activar animaciones de desplazamiento como requisito.

### Grupo derecho de controles

- **Flecha de bandeja** horizontal.
- **Botón SO** (aplicaciones actualmente abiertas).
- **Agarre compacto punteado** inmediatamente a la derecha de SO, estable al abrir bandeja o SO; permite desplazar horizontalmente la isla 1 cuando se implemente.
- **Minimizar, restaurar/maximizar y cerrar** de la ventana activa **cuando esté maximizada**.
- Las apps abiertas no se listan persistentemente; sus fichas **solo existen cuando se abre SO**.
- La bandeja contraída no muestra accesorios; en una fase futura, multimedia estará dentro de ella.

### Orden de prioridad al dibujar

1. Sin fullscreen: controles de Soledad y Malvina cuando aparece están disponibles por encima de ventanas normales y maximizadas, sin imponer visibilidad permanente de Malvina.
2. SO y bandeja pueden cubrir temporalmente las pestañas del navegador durante su expansión.
3. Fullscreen real: el video/juego deja oculta la barra.

Los diagramas ASCII representan el **orden funcional**, no anchuras exactas ni un render terminado.

## 5. Estados de uso confirmados

### A. Sin ventana maximizada

Extremo derecho en **modo compacto inicial**: `[ ◀ ] [ SO ]`

- Según configuración, SO también podrá iniciar expandido o utilizar visibilidad adaptativa sin alterar la altura.
- Flecha cerrada a la izquierda, botón SO a su derecha.
- Nada de fichas de Dolphin/Konsole/Brave de forma permanente.
- Las ventanas normales conservan sus propios botones tradicionales.

### B. Ventana maximizada

Extremo derecho: `[ ◀ ] [ SO ] [ − ] [ □ ] [ × ]`

- Aparecen los controles de ventana a la derecha.
- Soledad se posiciona según perfil general o específico y prioridad visual de la maximizada superior, preservando los controles fijos. El núcleo funciona sin depender de animaciones.
- Se mantiene la altura fija; no se baja ni reestructura la fila superior de un navegador.
- Al restaurar, si queda otra ventana maximizada, aplicar el perfil de la maximizada visualmente superior; pasar al estado A únicamente si no queda ninguna, según preferencia de retorno.

### C. SO expandido: selector de aplicaciones abiertas

Ejemplo **del modo predeterminado agrupado**: `[ ◀ ] [ Dolphin (3) ] [ Konsole ] [ Brave ] [ SO ] [ − ] [ □ ] [ × ]`

- Se abre horizontalmente en una fila, hacia la **izquierda en modo derecho** y hacia la derecha en el modo centrado alternativo, dentro del **mismo grosor**, mediante fichas compactas.
- Solo programas/ventanas abiertos, incluyendo los minimizados, no el catálogo de apps instaladas.
- **CONFIRMADO: agrupación por aplicación activada por defecto.** Si existen tres ventanas de Dolphin, SO muestra **una única ficha Dolphin**, no tres fichas consecutivas. El indicador `(3)` es ilustrativo; la forma gráfica exacta de señalar la cantidad puede personalizarse.
- **Al pulsar una ficha agrupada con varias ventanas**, se presenta un selector de esas ventanas para elegir cuál activar. Este selector secundario debe identificar cada ventana mediante nombre y, cuando esté disponible, miniatura. Su ubicación y forma exactas todavía deben diseñarse; no confundirlo con convertir el selector SO principal en menú vertical de cascada.
- **OPCIONAL/CONFIGURABLE: modo desagrupado.** El usuario puede elegir en las preferencias que SO muestre cada ventana en una ficha independiente, incluso tres fichas Dolphin una al lado de la otra. La elección es global por defecto, con posibles reglas por aplicación solo como mejora futura.
- La agrupación **reduce** la necesidad de desplazamiento horizontal, pero no elimina la navegación de una sola fila cuando hay muchas aplicaciones.
- La flecha de bandeja permanece en el extremo izquierdo del grupo; no desaparece.
- La expansión puede **tapar** pestañas del navegador; no desplazar, achicar ni reordenar ese navegador.
- Las fichas pueden mostrar una **miniatura real de la ventana al pasar el puntero**: ejemplo, Dolphin mostrando sus archivos. En modo agrupado, la vista previa puede indicar que existen varias ventanas y facilitar su distinción; **el clic** sobre una ficha agrupada con varias ventanas abre el selector entre ellas. Reutilizar las previsualizaciones de KDE/KWin si las APIs lo permiten.
- **Muchas ventanas:** desplazar horizontalmente con rueda de mouse, gesto equivalente de touchpad y/o flechas pequeñas de navegación. Una sola fila; sin agrandar la barra.
- Si el usuario selecciona una ficha, la ventana correspondiente debe activarse. **CONFIRMADO el 25/11:** el cajón SO permanece abierto por defecto; la autocontracción tras seleccionar se habilita únicamente por preferencia explícita.
- Cierre manual con el gesto asignado al cajón SO; no implementar autocierre por temporizador o salida del puntero sin nueva aprobación. El cierre tras seleccionar es configurable.
- **Escritorios virtuales:** el autor propone una integración opcional del selector de escritorios **al extremo izquierdo del desplegable SO**. Cada escritorio podría mostrar ícono y, al posar el puntero, una miniatura del escritorio. Clic para cambiar de escritorio. También puede ofrecerse como widget discreto independiente según configuración.

### C.1. Visibilidad adaptativa del selector SO — CONFIRMADO COMO OPCIÓN

La barra no debe obligar al usuario a abrir SO de nuevo cada vez que cambia de aplicación. Se incorporarán **tres modos de presentación** como opción en el centro general de configuración (propuesta de presentación a coordinar con las reglas confirmadas):

- **Contraído:** SO inicia/permanece cerrado salvo que el usuario lo pulse. Es el esquema minimalista original.
- **Expandido:** SO puede permanecer desplegado para alternar repetidamente entre programas, conservando las fichas horizontales en una sola fila de altura invariable.
- **Automático/adaptativo:** SO puede mostrarse desplegado mientras convenga y **contraerse automáticamente al abrir o activar una aplicación con interfaz superior ocupada**, como Brave, Chrome o Firefox con pestañas, cuando el usuario habilite dicha regla. Los disparadores exactos (por nombre de app, por tipo de ventana o detección de pestañas) deben investigarse; no asegurar detección universal de pestañas.

**Selección de aplicaciones:** al elegir una ficha individual o una ventana concreta dentro de una ficha agrupada, la ventana se activa y **SO permanece abierto por defecto**. El usuario puede activar «Autocontraer cajón SO al elegir ventana». La contracción automática y el modo permanentemente expandido deben coordinarse con esta preferencia para evitar estados contradictorios; se definirán reglas explícitas de precedencia en el prototipo.

**Acceso a configuración:** clic derecho sobre los seis puntos y entrada de configuración de Soledad. Los gestos de SO son para el launcher y el cajón; no añadir controles de ajustes permanentes.

**Invariantes:** si SO queda expandido mientras una ventana con pestañas se activa, sus fichas pueden tapar pestañas, pero **no** desplazar ni reducir la ventana. Video/juego en fullscreen real siempre oculta la barra.

### D. Bandeja expandida

- `◀` abre a la izquierda y se convierte en `▶` para cerrarla.
- Aparecen controles habituales de sistema, sin modificar altura de franja.
- El botón de herramientas secundarias `↓` solo aparece **dentro de esta bandeja expandida**; `↑` cuando su panel inferior esté abierto.
- Si SO estaba abierto, permanece abierto cuando ambas expansiones caben; si falta ancho útil, se contrae SO y prevalece la bandeja recién abierta.
- Contraer bandeja oculta sus iconos, subpaneles dependientes y cualquier futuro reproductor compacto.

### E. Centro secundario y herramientas bajo la barra — ampliación posterior al núcleo

- Pulsar `↓` en la bandeja abierta presenta una **ventanita flotante debajo de la barra**, inicialmente con microíconos seleccionables de calendario, notas y otras herramientas.
- Pulsar `↑` la cierra sin cambiar el panel superior.
- La misma lógica visual puede abrir un calendario mensual, notas adhesivas, tiempo, impresoras, pantallas y discos. Los módulos deben ser configurables.
- Por ahora se define comportamiento y familia visual, no se exige implementar todos en la primera versión.

### F. Reproductor compacto y ampliado — FUTURO, NO MVP

- Más adelante se podrá habilitar un mini reproductor **dentro de la bandeja expandida**. No permanece cuando la bandeja se contrae.
- Clic sobre carátula abre **subpanel** debajo de la barra, con proporción coherente con calendario/notas; puede mostrar título, artista, progreso, reproducción, volumen y abrir app de origen.
- Utilizar MPRIS si corresponde, pero **su integración no condiciona la primera entrega**.

### G. Pantalla completa real

- Video o juego fullscreen oculta barra, lanzador, SO y bandeja, y los paneles flotantes no deben interferir.
- Al volver del fullscreen reaparece el panel según las ventanas visibles.
- En varios monitores, la política se probará por pantalla/ventana fullscreen.

## 6. Capas visuales y aplicaciones con pestañas

**Comportamiento pedido:** el navegador permanece tal como estaba. No se mueven las pestañas ni su tamaño, y las expansiones superiores **se dibujan por encima** cuando se necesite espacio. Al cerrarse el menú, se vuelven a ver las pestañas originales en su sitio.

**Prioridad de capa, no visibilidad forzada:** fuera de fullscreen, los controles esenciales de Soledad y Malvina cuando aparece deben poder superponerse a ventanas normales y maximizadas. Malvina está habilitada y autooculta por defecto; la maximización no bloquea su aparición. El usuario puede elegir visibilidad permanente o deshabilitarla en Configuración.

**Matiz técnico honesto:** superponer un botón significa también que la pestaña situada *exactamente debajo de ese botón* no se puede clicar mientras esté tapada. El usuario acepta expresamente ese comportamiento temporal con menús expandidos; lo que hay que probar es la convivencia en estado contraído, donde una interfaz adaptada podría reservar solo las áreas de botones. La integración con Brave, Firefox y otras apps de decoración propia depende de sus diseños y de capacidades de Plasma/KWin.

**Full screen real:** no se dibuja la barra sobre juegos ni videos fullscreen. Es un caso distinto de ventanas maximizadas.

**Error prohibido:** añadir una barra separada que reduzca la altura del navegador o baje las pestañas para hacer lugar a SO o bandeja.

## 7. Personalización y animaciones — FUTURO POR ETAPAS

### Clic derecho, tema y búsqueda

- Las opciones de configuración de Soledad se abren desde el agarre de seis puntos. No asignar menús de ajustes al botón SO ni añadir accesos redundantes sin aprobación.
- Apariencia por separado: panel principal, expansión SO, bandeja, fichas y subpaneles. Colores sólidos o transparentes, opacidad, blur, separaciones y bordes, sin modificar geometría vertical.
- Iconos reemplazables: logo SO, lupa/lanzador, flechas y símbolo del centro secundario. El control predeterminado de herramientas es `↓`/`↑`; se puede reemplazar por cuatro cuadros u otro ícono.
- Altura de barra configurable como **preferencia global del usuario**, con equivalentes de píxeles lógicos y escala de pantalla, de modo similar a Plasma. **Una vez elegida, es fija en todos los estados**.

### Núcleo funcional independiente de los efectos

El núcleo debe funcionar correctamente con efectos desactivados y movimientos inmediatos. Esto facilita detectar fallas de tamaños, foco y ventanas. No eliminar los efectos, GIF y temas aprobados ni alterar sus preferencias; nunca deben condicionar el funcionamiento ni la altura constante.

### Después

Se podrán habilitar/deshabilitar deslizamientos, fundidos, blur, transparencias y estelas, reutilizando mecanismos de Qt Quick/KWin donde sea posible.

**Efecto opcional confirmado para una fase posterior: «gaveta de SO» (inspiración Magic Lamp de KWin).** Al minimizar una ventana normal o maximizada, esta se reduce visualmente hacia SO; **SO abre brevemente hacia la izquierda una ranura/ficha de altura igual a la barra**, se muestra el **icono/nombre de la aplicación minimizada** y la ranura se cierra sola. El estado real de la ventana pasa a minimizada y sigue localizable en SO; el efecto es **puramente visual**, nunca bloquea la minimización. La intención es un movimiento **rápido, alrededor de medio segundo como referencia inicial**, no un tiempo definitivo: se ajustará según pruebas de fluidez y accesibilidad. Solo funciona si los efectos están habilitados y el usuario lo permite; sin efectos la minimización ocurre normalmente. **No se incluye en el MVP, no existe implementación ni está validada la integración KWin/Wayland.**

El caso de **Nyan Cat** fue únicamente una ilustración del potencial de animaciones personalizadas. No se añade por defecto ni es un requisito para el núcleo; los paquetes futuros deben mantener áreas clicables, direcciones de flechas, rendimiento, seguridad y geometría inmutable.

**Prioridad:** primero funcionamiento, después pulido visual. Los temas no deben convertirse en un segundo motor de escritorio ni comprometer la accesibilidad.

## 8. Escritorios virtuales y monitores físicos — ACTUALIZADO

Se distinguen dos cosas diferentes:

1. **Escritorios virtuales:** espacios de trabajo de Plasma dentro de un monitor o sesión.
2. **Monitores físicos:** pantallas conectadas, con ventanas distribuidas entre ellas.

### Escritorios virtuales: nuevas preferencias expresadas

El usuario reconsideró la decisión anterior de ocultar siempre el indicador: **quiere un acceso práctico, sin convertirlo en una gran barra permanente**.

Modalidades a ofrecer/configurar:
- **Dentro de SO:** cuando se despliega la lista de aplicaciones, en su extremo izquierdo aparecen pequeños indicadores de escritorios. Hover = miniatura de vista previa; clic = cambiar de escritorio.
- **Ícono discreto independiente:** un botón pequeño en la barra que expande un selector de escritorios (sin aumentar el alto de la barra).
- **Visible siempre / oculto:** opción de preferencia del usuario.

**Pendiente de elegir como predeterminado:** integración dentro de SO o pequeño indicador autónomo. No afirmar que esté decidido. En todos los casos se reutilizarán mecanismos existentes de Plasma/KWin si es técnicamente viable.

### Monitores físicos

Indicadores permanentes **no son obligatorios** ni deben llenar la barra. Se contempla activarlos en configuración, con acceso discreto a las pantallas y ventanas correspondientes. Debe probarse si la barra se reproduce en cada monitor, se fija a uno o actúa contextualmente. No mezclar este tema con el selector de escritorios virtuales.

## 9. Interacciones, vista previa y subpaneles

### Coexistencia según espacio — CONFIRMADO EN SECCIÓN 34

SO y bandeja **pueden** permanecer abiertos simultáneamente cuando hay ancho útil suficiente. Si al abrir el segundo ya no caben ambos, se contrae el que estaba abierto y el recién solicitado queda visible. Contraer la bandeja sigue cerrando sus subpaneles y ocultando cualquier futuro controlador multimedia.

### Vista previa y selección de ventanas agrupadas — AGRUPACIÓN CONFIRMADA

- Por defecto el selector SO **agrupa las ventanas de la misma aplicación en una sola ficha**.
- Hover sobre una ficha SO, por ejemplo Dolphin, puede mostrar miniatura de la ventana real (como las previews del administrador de tareas de KDE) sin abrir otra fila ni cambiar el alto superior.
- Si hay varias ventanas de la misma aplicación, **clic en la ficha agrupada** abre el selector para distinguir y elegir una de ellas.
- Como **propuesta a prototipar**, ese selector puede ser un popup flotante con las miniaturas **debajo de la barra**, sin cambiar la altura del SO horizontal. Su presentación exacta no está confirmada; no confundir con el menú principal SO, que jamás se convierte en cascada vertical.
- En el **modo desagrupado opcional** cada ventana tiene ficha propia y puede activarse directamente.
- Aprovechar, cuando sea posible, las vistas previas y modelos de ventanas de KDE/KWin en lugar de implementarlos desde cero.

### ¿Qué significa «subpanel»?

No es una nueva barra horizontal. Es una **ventanita temporal que aparece debajo del botón relevante**, por ejemplo:
- clic en `↓`: aparece cuadro de herramientas con calendario, notas y clima;
- clic en calendario: se muestra una cuadrícula mensual utilizable;
- clic en carátula multimedia futura: aparece información y controles de la reproducción;
- gesto de launcher asignado en SO: búsqueda y catálogo de aplicaciones instaladas; la lupa Malvina abre Web/IA.

Todos comparten lenguaje de diseño y proporciones coherentes, pero pueden tener distinta anchura/altura según contenido. No se impone que todo sea cuadrado exacto.

### Cuando se cambia de estado — PROPUESTA A PROBAR

- Elegir una ficha **individual** activa su ventana y mantiene SO abierto por defecto. En una ficha **agrupada**, elegir una ventana concreta del selector también mantiene SO abierto por defecto. En ambos casos, el cierre del cajón requiere que la preferencia independiente de autocontracción esté activada.
- Si se cierra bandeja se cierra el subpanel dependiente.
- Abrir SO mientras hay un subpanel de bandeja lo cierra.
- Entrar en fullscreen oculta los subpaneles y controles de escritorio en el monitor correspondiente.
- Un autocierre opcional no se dispara mientras el puntero siga dentro del botón, selector o popup relevante.

La lógica exacta de foco y cierre se verificará con mouse, touchpad, teclado y herramientas de accesibilidad. **La regla ratificada el 25/11 es mantener SO abierto por defecto tras seleccionar una ventana, con autocontracción configurable.**

## 10. Recomendación de tecnologías — ACTUALIZADO Y VERIFICABLE

**Elección preferida: Qt 6 + QML/Qt Quick, desarrollando componentes nativos de KDE Plasma.** No elegir tecnología por supuesta novedad: elegir la que mejor se integra con el escritorio existente.

| Opción | Evaluación para ESTE proyecto |
|---|---|
| **Qt 6 + QML/Qt Quick** | Recomendado. Plasma utiliza QML y Qt Quick; ofrece controles visuales, integración con estilos de Plasma y futura animación fluida. |
| **GTK** | Framework maduro y moderno para aplicaciones Linux, pero no es la base natural de los widgets del panel de Plasma. No lo usaríamos como tecnología principal. |
| **Electron** | Usa Chromium y un modelo multiproceso web; sería una capa de recursos y complejidad innecesaria para este módulo estrechamente integrado con KDE. No elegido. |

**Componentes probables de la solución, sujetos a un prototipo técnico:**
- Plasmoid(s) con **QML** para interfaz superior, botones, lista/fichas y preferencias.
- Integración con **KWin** para detectar foco, maximización, minimización, fullscreen y activación de ventanas.
- Reutilización de componentes existentes de Plasma: lanzador, modelos de tareas, bandeja, vistas previas, temas y mecanismos de configuración, evitando recrearlos sin necesidad.
- Código adicional nativo solo donde QML/widget no cubra la integración requerida; no asumir que un script de KWin resuelve por sí solo cualquier superposición y decoración de aplicaciones Wayland.
- MPRIS reservado para una **fase posterior**.

**Tamaños:** emplear una preferencia de grosor como la de Plasma, trabajando con píxeles lógicos y respetando escalado HiDPI. No fijar aún un número universal de píxeles físicos.

**Limitación real:** algunas aplicaciones dibujan pestañas y decoraciones propias (client-side decoration). No todas permiten eliminarlas o integrarles controles externamente. Se deben probar Brave, Firefox y otras, sin prometer compatibilidad universal. El criterio aprobado sigue siendo **superponer antes que desplazar o reducir**.

**Fuentes de referencia para el próximo equipo:**
- KDE Plasma Widgets: https://develop.kde.org/docs/plasma/widget/
- API QML de Plasma: https://develop.kde.org/docs/plasma/widget/plasma-qml-api/
- API scripting de KWin: https://develop.kde.org/docs/plasma/kwin/api/
- Qt Quick/QML: https://doc.qt.io/qt-6/qtquick-index.html
- Qt comparación de tecnologías UI: https://doc.qt.io/qt-6/topics-ui.html
- Arquitectura multiproceso Electron: https://github.com/electron/electron/blob/main/docs/tutorial/process-model.md

## 11. Pruebas de aceptación: mínimo viable y fases futuras

### Imprescindibles para MVP funcional (sin efectos)

1. Panel arriba con altura configurada y constante, con controles SO y bandeja.
2. Malvina habilitada y autooculta por defecto, capaz de aparecer sobre ventanas normales y maximizadas; visibilidad permanente opcional y fullscreen real oculto. Verificar por separado el launcher de aplicaciones instaladas de SO.
3. Con alguna maximizada: controles `− □ ×` fijos a derecha sin cambiar grosor. Al restaurar la maximizada superior, conservarlos y aplicar el perfil de la siguiente si existe; retirarlos cuando no quede ninguna maximizada. No dar por resuelta la compatibilidad con controles originales.
4. El Cajón de aplicaciones abre **solo** programas/ventanas activos y minimizados en una fila horizontal, hacia izquierda en modo derecho o hacia derecha en modo centrado, con icono y nombre; **una ficha por aplicación por defecto**, agrupando ventanas. No aparece lista fija al estar contraído. El launcher es independiente.
5. Si una app tiene varias ventanas (p. ej., tres Dolphin), pulsar su ficha agrupada permite **elegir la ventana concreta y activarla**; el modo desagrupado debe poder habilitarse y mostrar una ficha por ventana.
6. Selector SO y bandeja con alturas idénticas a barra; sin desplazar pestañas de navegador, aunque las cubran temporalmente.
7. Bandeja cerrada muestra `◀` (abre); bandeja expandida muestra `▶` (cierra). Verificar visualización y no confundir indicadores pasivos con acciones reales.
8. Verificar que SO y bandeja coexistan en una sola fila cuando caben; si falta espacio al abrir una expansión, reducir el ancho o mover Soledad, se contrae la anterior y permanece la última solicitada.
9. Fullscreen real (video y juego) oculta barra y popup correspondiente; maximizada mantiene controles.
10. Comportamiento correcto sin una sola animación; clics y estados estables.
11. Fichas extra no engrosan el panel: navegación horizontal con rueda/touchpad y/o flechas.
12. Compatibilidad real probada al menos con Dolphin, Konsole, Brave y Firefox, documentando límites.

### Complementos siguientes — no bloquean MVP

13. Preview real de ventana al hacer hover y, en agrupadas, selector visual de ventanas reutilizando los mecanismos de KDE cuando resulte viable.
14. Selector de escritorios virtuales integrado en SO o indicador independiente configurable, con miniaturas.
15. Centro secundario `↓`/`↑` y herramientas básicas como calendario/notas, con popups de familia visual coherente.
16. Menús contextuales completos, personalización de iconos y temas, tamaño de panel configurable a nivel de preferencias.
17. MPRIS y controlador multimedia en la bandeja, posterior; clic sobre carátula abre popup inferior y al contraer la bandeja desaparece el controlador.
18. Animaciones y efectos especiales modulares, incluidos futuros efectos divertidos, sin romper el núcleo.
19. Configuración multimonitor avanzada y opciones de visibilidad de indicadores, con pruebas por pantalla.

**Criterio:** ningún complemento debe retrasar la entrega de un núcleo que ya permita abrir, activar, minimizar, maximizar, restaurar y cerrar correctamente las ventanas. Para el MVP, la visibilidad automática compleja puede quedar desactivada, pero el cierre tras selección y su preferencia forman parte del diseño aprobado.

## 12. Decisiones confirmadas — no volver a plantearlas como abiertas

- Plataforma de partida: CachyOS + KDE Plasma, preferentemente **Qt 6 + QML** para integrar el proyecto; **no Electron**.
- Barra arriba; **grosor fijo en todos los estados** (configurable globalmente por usuario, sin autoajuste durante interacción).
- Sin ventana maximizada: `[ ◀ ] [ SO ]`; con ventana maximizada: `[ ◀ ] [ SO ] [ − ] [ □ ] [ × ]`.
- Menú SO **horizontal en una sola fila**, hacia izquierda en modo derecho y hacia derecha en el modo centrado alternativo. **Agrupación por aplicación como predeterminada**, una ficha por app, con clic para elegir entre sus múltiples ventanas. **Vista desagrupada configurable**, una ficha por ventana. Nunca cascada vertical del menú principal ni lista permanente.
- Sobreposición de controles permanentes y desplegables encima de pestañas de un navegador maximizado; **no mover ni redimensionar** las pestañas ni el navegador.
- Malvina a la izquierda, habilitada y autooculta por defecto, con opción de siempre visible; el launcher de aplicaciones instaladas se abre desde SO. La maximización no bloquea Malvina y el fullscreen real sí.
- SO y bandeja pueden mostrarse **simultáneamente si físicamente caben**; si no, prevalece la última expansión solicitada.
- Flecha bandeja `◀` cerrado / `▶` abierto.
- Flecha secundaria `↓` abrir popup bajo barra / `↑` cerrar, con icono personalizable.
- Paneles bajo barra no cambian su grosor; pueden tener dimensiones acordes al contenido.
- Reproductor multimedia **no es prioridad inicial**; cuando exista irá en la bandeja y se ocultará al contraerla.
- Selector SO con navegación horizontal por rueda/touchpad y/o flechas discretas para muchas apps; hover puede revelar previews de ventanas sin alterar geometría.
- Escritorios virtuales con acceso **configurable**, preferiblemente explorando integración dentro de SO o icono independiente; miniaturas bajo hover como comportamiento deseado.
- Monitores físicos se configuran por separado de escritorios virtuales.
- Fullscreen real (video/juego) tiene prioridad y oculta la barra; maximizada no.
- El núcleo debe funcionar sin depender de efectos animados; conservar los efectos y temas ya aprobados, sin convertirlos en requisitos bloqueantes.
- Reutilizar widgets, modelos, vistas previas, controles y servicios de Plasma/KWin siempre que sea viable.
- No usar las láminas rechazadas como fuente de verdad.

## 13. Soluciones y bocetos descartados

- Agrandar la altura del panel al expandir SO, bandeja o cualquier otro grupo.
- Pestañas desplazadas a una franja inferior o aplicación achicada para dejar sitio a menús de la barra.
- Menú de aplicaciones abiertas en cascada vertical.
- Fichas Dolphin/Konsole/Brave permanentemente visibles con SO contraído.
- Centro secundario representado como un botón independiente fuera de la bandeja.
- Orientaciones erróneas de flechas: bandeja abierta `◀` o cerrada `▶`; subpanel abierto `↓` o cerrado `↑`.
- Reproductor fijo fuera de la bandeja que ocupe espacio cuando se intenta expandir SO.
- Gran panel multimedia o centro de control excesivo no solicitado.
- Electron como capa principal del panel KDE.
- Añadir MPRIS, animaciones complejas o efectos visuales como requisitos bloqueantes de la primera versión.
- Imágenes conceptuales gigantes, mezcladas o sobrecargadas que no respetan geometría y prioridades.

**Si cualquier boceto contradice este manual, prevalece la descripción funcional escrita.**

## 14. Cuestiones todavía pendientes (reales y acotadas)

1. **Navegadores con decoraciones propias:** validar en Brave, Firefox y otros que las capas y los controles sean accesibles en el mismo plano vertical. La prioridad de capas **ya está definida**; pendiente es el mecanismo técnico y su compatibilidad concreta.
2. **Diseño exacto del selector secundario de ventanas agrupadas:** la **agrupación por defecto y el modo desagrupado configurable ya están CONFIRMADOS**. Falta decidir solo la presentación visual y ubicación del selector que aparece al tocar una ficha con varias ventanas, y su comportamiento detallado con mouse/teclado. Las miniaturas al hover siguen siendo objetivo.
3. **Escritorios virtuales:** decidir opción predeterminada entre ficha/indicador dentro de SO (extremo izquierdo) o pequeño ícono independiente visible. Ambas alternativas deben ser configurables si resulta viable.
4. **Monitores físicos:** cómo aparece el panel en dos o más pantallas y qué lista SO de cada una. No confundir con escritorios virtuales.
5. **Foco y cierre fino de popups:** mantener SO abierto al elegir ficha es el predeterminado confirmado el 25/11; el cierre es configurable; falta validar prioridades de opciones autorizadas y recorridos con teclado/accesibilidad; temporizadores de cierre del cajón no están aprobados.
6. **Diseño final:** tamaños en píxeles lógicos, separación de fichas, opacidad, iconos y accesibilidad con escalado HiDPI. El usuario pide adoptar criterios habituales de Plasma y ofrecer configuración manual.
7. **Compatibilidad y seguridad de efectos personalizados:** se investigará después de que el núcleo esté estable; no exige una solución definida hoy.
8. **Algunas interacciones de herramientas secundarias:** calendario, notas y reproductor podrán cerrarse al cerrar bandeja, seleccionar app, abrir otro subpanel o entrar en fullscreen; detalles finos a validar con prototipo.

No repetir preguntas ya contestadas: coexistencia de SO/bandeja condicionada al ancho (sección 34), prioridad sobre pestañas, comportamiento fullscreen, posición de lanzador, flechas o necesidad de una altura fija.

## 14.1. Publicación libre y gobernanza — DECISIÓN ACTUAL
**Repositorio oficial:** https://github.com/nicoarg87/plasma-smartbar, mantenido por su propietario. La documentación fundacional tiene valor normativo para el proyecto oficial; véase [CONSTITUCION_TECNICA.md](CONSTITUCION_TECNICA.md), [GOVERNANCE.md](../GOVERNANCE.md) y [CONTRIBUTING.md](../CONTRIBUTING.md).

**Alcance:** extensión libre para distribuciones Linux con KDE Plasma 6 compatible, empezando por CachyOS. No se plantea portar a GNOME, Cinnamon, Windows ni macOS.

**Licencia vigente confirmada:** **MIT** para el código y documentación originales, según [LICENSE](../LICENSE). Permite uso, estudio, copia, modificación, redistribución, forks y comercialización, respetando la conservación de los avisos MIT y derechos de terceros. Sustituye las antiguas comparaciones de licencias de este manual.

**Dirección del proyecto:** el titular y mantenedor del repositorio oficial establece los objetivos funcionales y los criterios de diseño. Los colaboradores pueden abrir issues, proponer cambios mediante pull requests y crear forks, pero sus propuestas no se incorporan automáticamente. Nadie recibe permiso de escritura por contribuir. Una versión alternativa no representa por sí misma el proyecto oficial.

**Colaboración deseada:** revisión de bugs, pruebas entre distribuciones Plasma, corrección de fallos, rendimiento, accesibilidad y mejoras que respeten las reglas de geometría constante, foco, superposición y pantalla completa. Las grandes modificaciones de diseño requieren discusión y aprobación explícita antes de implementarse.

**Prioridad:** estabilidad y compatibilidad por encima de efectos decorativos. La primera versión funcional se construye sin animaciones complejas ni MPRIS. Cualquier reutilización de código de terceros debe ser compatible con los términos MIT del código propio y con las licencias de terceros aplicables y mantener avisos de autoría y licencias correspondientes.

**Protección de la rama main:** configurar las reglas de ramas y permisos desde la interfaz de GitHub; la existencia de esta cláusula por sí sola no activa las protecciones de GitHub. Ninguna regla puede impedir que otra persona haga un fork conforme a la licencia MIT y a los derechos de terceros.

**Registro del origen:** las decisiones de diseño y el manual se documentan con versiones y cambios. Las aportaciones posteriores son contribuciones de sus autores conforme a sus licencias; el rol de director funcional no supone poseer automáticamente los derechos de autor de todo código futuro.

## 15. Hoja de ruta histórica inicial (no usar como estado actual; consultar ROADMAP)

### Fase 1 — MVP núcleo estable, sin animaciones ni multimedia

1. Panel superior de altura configurable y estable; lanzador a la izquierda; SO y flecha a la derecha.
2. Detectar maximizada/restaurada; mostrar y manejar `− □ ×` de manera coherente.
3. Selector SO horizontal hacia la izquierda para listar aplicaciones **agrupadas por defecto**, activar ventanas desde fichas individuales o desde el selector del grupo, y permitir **modo desagrupado** mediante configuración; probar también minimizadas.
4. Bandeja horizontal que abre/cierra mediante `◀` y `▶`; coexistencia con SO si cabe, con prioridad al último abierto si falta espacio. SO permanece abierto por defecto al activar una ventana, con autocontracción configurable; preparar opciones de visibilidad adaptativa para probar en una etapa posterior sin comprometer el núcleo.
5. Garantizar capas sobre navegadores maximizados y ocultación total en fullscreen real.
6. Verificar estabilidad con Dolphin, Konsole, Brave y Firefox.
7. Fichas con scroll horizontal/gestos de touchpad y controles discretos de navegación en caso de desbordamiento.

### Fase 2 — Mejora de navegación y escritorio

1. Mejorar las previsualizaciones de ventanas al posar cursor sobre fichas y el selector visual de ventanas agrupadas (usar mecanismos KDE); mantener la selección funcional mínima desde la fase 1.
2. Escritorios virtuales: integración opcional dentro SO y/o icono discreto, con miniaturas.
3. Configuración general básica, clic derecho y variación global de altura de barra sin autoajustes.
4. Control de **arrastre horizontal compacto, de seis puntos (2 × 3)**, a la derecha de SO, con posición estable durante expansión de bandeja y SO; límites y coordinación con ventanas maximizadas por validar.
5. Centro secundario bajo barra, con calendario/notas básicos, si el núcleo ya es estable.

### Fase 3 — Complementos y personalización

1. Reproductor multimedia vía MPRIS dentro de bandeja; subpanel al tocar carátula.
2. Temas independientes, opacidad y blur opcionales, iconos modificables.
3. Animaciones suaves opcionales, desactivadas inicialmente, incluida la futura «gaveta de SO» al minimizar ventanas (referencia de duración aproximada 0,5 s, pendiente de pruebas).
4. Mejoras multimonitor, pruebas de monitores/escritorios y accesibilidad.

### Fase 4 — Ecosistema de efectos

Permitir paquetes de animaciones temáticas o humorísticas, con límites de rendimiento y seguridad. Nyan Cat es un ejemplo conceptual; no es una funcionalidad prometida.

**Orden obligatorio:** primero funcionamiento fiable; luego navegación; después complementos y apariencia.

## 16. Continuidad entre conversaciones — instrucción vigente

No copiar el texto conceptual de la primera etapa. Usar la [plantilla de instrucciones rectoras](PLANTILLA_INSTRUCCIONES_CHATGPT.md), las reglas operativas consolidadas de este manual, [Constitución](CONSTITUCION_TECNICA.md), [Estado del Proyecto](https://github.com/nicoarg87/plasma-smartbar/blob/prototype/v0.1-islas-so/docs/ESTADO_PROYECTO.md), [Continuidad](https://github.com/nicoarg87/plasma-smartbar/blob/prototype/v0.1-islas-so/docs/CONTINUIDAD_CHATGPT.md) y [Roadmap](../ROADMAP.md). El prototipo existe y está parcialmente validado. El texto anterior queda en el historial Git; no era una instrucción operativa vigente.

---

## 17. Cambios de la versión 0.5 respecto a 0.4

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

- **Arquitectura sugerida:** Qt 6 + QML/Qt Quick + integración Plasma/KWin; GTK no prioritario; Electron descartado para la barra.
- **MVP sin efectos ni MPRIS:** multimedia y personalización visual avanzada pasan a fases posteriores.
- **Capa superior:** se explicita que los **controles permanentes y el lanzador izquierdo** siempre están por encima de las pestañas cuando no hay fullscreen.
- **Lista SO:** navegación horizontal por rueda/touchpad/flechas; vista previa real de ventana al hover reutilizando KDE si se puede.
- **Escritorios virtuales:** se incorpora opción dentro de SO, con miniaturas, o botón independiente discreto; la elección del predeterminado aún no está cerrada.
- **Lanzador:** búsqueda rápida por lupa y catálogo de apps instaladas; clic derecho para ocultar o personalizar.
- **Tamaño:** altura configurable como propiedad global, pero inmutable durante uso; respetar píxeles lógicos/escala.
- **Subpaneles:** definición explícita de las ventanas flotantes debajo de barra, sus disparadores y cierre dependiente.
- **Compatibilidad:** se mantiene como prueba con navegadores y Wayland, sin inventar que todas las apps podrán integrar decoraciones automáticamente.


---

## 18. Cambios de la versión 0.6 respecto a 0.5

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

- **CONFIRMADO:** en SO la vista predeterminada **agrupa ventanas por aplicación**. Tres ventanas de Dolphin se representan en **una ficha Dolphin**.
- **CONFIRMADO:** hacer clic sobre una ficha agrupada con varias ventanas permite verlas individualmente y seleccionar la deseada.
- **CONFIRMADO:** el usuario puede activar **modo desagrupado** desde configuración; entonces cada ventana ocupa una ficha independiente.
- **DECISIÓN POSTERIOR APROBADA (24/11):** selector flotante de miniaturas reales de ventanas agrupadas al pasar el cursor por la ficha, horizontal por defecto y vertical opcional; selección individual mediante clic. El mantenedor confirmó el funcionamiento horizontal por hover en CachyOS. La persistencia de la miniatura individual al trasladar el cursor tiene corrección experimental publicada, pendiente de evidencia específica. Conservar altura, agrupación y accesibilidad (#16).
- Se actualizan las pruebas del MVP, el texto de traspaso y la sección de decisiones cerradas para que ningún chat futuro vuelva a preguntar si agrupar o desagrupar por defecto.


---

## 19. Cambios de la versión 0.7 respecto a 0.6

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

- **Alcance Linux/Plasma:** desarrollo distribuible entre distros compatibles con **KDE Plasma 6**, sin planes de portación a GNOME, Cinnamon, Windows o macOS.
- **SO adaptable:** puede permanecer expandido, permanecer contraído o cerrarse automáticamente ante activación de aplicaciones con pestañas; configurable y sujeto a pruebas en diferentes navegadores.
- **SO tras selección:** antecedente de la regla inicial; sustituido el 25/11 por permanencia abierta predeterminada y cierre configurable (issue #23).
- **GitHub:** objetivo explícito de repositorio público abierto, con documentación previa al código y fork/redistribución permitidos; ya publicado como repositorio inicial.
- **Licencias:** **MIT** es la licencia vigente del software/documentación propios; CC0 1.0 cubre los recursos originales autorizados por el mantenedor. La ausencia de licencia para material ajeno no concede permiso general de reutilización. Este apartado corrige una comparación histórica obsoleta de la v0.7.
- **Registro histórico v0.7 (exclusividad sustituida en v0.22):** altura constante, ventanas y pestañas no desplazadas, SO agrupado por aplicación por defecto, fullscreen oculta todo, multimedia y animaciones quedan para fases posteriores. La antigua exclusividad de SO/bandeja **ya no rige**: véase sección 34.

### Apéndice histórico de continuidad

Sustituido por la sección 16 y las reglas operativas consolidadas. No copiar resúmenes de etapas anteriores como instrucciones nuevas.

## 20. Constitución técnica y jerarquía de decisiones — NUEVO EN v0.8

La especificación funcional vigente es la de este Manual Maestro, bajo la dirección funcional del mantenedor oficial. Se distinguen: **(a)** invariantes obligatorias del diseño, **(b)** preferencias configurables, **(c)** ideas de futuras fases y **(d)** hipótesis técnicas a validar. Una sugerencia o pull request externo no cambia automáticamente un requisito confirmado.

**Orden de autoridad dentro del repositorio oficial:** requisitos confirmados de la constitución técnica y este manual > especificaciones aprobadas para una etapa concreta > propuestas e issues abiertos > bocetos o ilustraciones conceptuales. Ante una contradicción, documentar y pedir decisión al mantenedor antes de cambiar el comportamiento.

**Principios operativos:** no romper programas ni sus pestañas; respetar el fullscreen real; mantener grosor constante; conservar control de foco; no introducir efectos que cambien la geometría; preferir código existente compatible, rendimiento y pruebas; no anunciar compatibilidad universal sin haberla probado.

**Derechos de terceros:** los forks son libres conforme a MIT para el código propio y a las licencias correspondientes para otros materiales. Las decisiones de incorporación y publicación de la versión oficial permanecen en manos de los mantenedores autorizados. La marca o nombre del proyecto podrá regirse separadamente de la licencia del código, cuando se documente de forma adecuada.

**Evolución del manual:** registrar fecha, número de versión, requisito modificado, motivo y aprobación. No borrar la historia de decisiones cuando sea relevante para comprender el proyecto.

**Nota de vigencia:** las referencias antiguas que describen a GitHub como no creado, MIT como preferencia, o la licencia como no elegida corresponden a versiones históricas; fueron sustituidas por esta actualización y la sección 14.1 actual.


## 21. Historial de decisiones — 14 de noviembre de 2026 (v0.9)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CONFIRMADO:** la interfaz predeterminada se representa mediante **dos islas visibles**: isla 2 (lanzador izquierdo) e isla 1 (SO + bandeja, a la derecha). La **isla 3 (buscador visible)** es opcional y está oculta por defecto. El fondo que conecta las islas es transparente o inexistente por defecto, pero puede configurarse como **fondo continuo/entrelazado**. El logo de SO es configurable para identificar visualmente el sistema/distribución. Se mantienen todas las reglas de grosor constante, expansión a izquierda y fullscreen real.

**CONFIRMADO COMO FUNCIÓN FUTURA:** animación de minimización tipo «gaveta de SO», inspirada en KWin Magic Lamp, con una ficha temporal que muestra el nombre/icono del programa y se repliega automáticamente; aproximadamente medio segundo es solo referencia de diseño. Debe poder desactivarse sin perder ninguna funcionalidad.

**PENDIENTE TÉCNICO:** validar superposición frente a pestañas y coordinación del efecto con KWin; **no son funciones implementadas ni probadas**.

**AUTORIDAD:** los bocetos conceptuales pueden mostrar componentes extra o posiciones de controles inexactas; solo lo escrito como CONFIRMADO en las secciones normativas constituye especificación. No se altera la constitución de control de decisiones del repositorio oficial.


## 22. Decisión confirmada — control de arrastre de la isla 1 (v0.10)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Aprobación funcional expresa (14/11/2026):** el control para reubicar horizontalmente la barra en su sector derecho pasa de **propuesta** a **requisito aprobado**. Se instala **justo a la derecha de SO** y tiene apariencia mínima **punteada (seis puntos, dos columnas de tres; decisión posterior confirmada)**. No se coloca a la izquierda de SO ni se desplaza con la bandeja. Las expansiones se producen hacia la izquierda manteniendo SO y agarre anclados. Al maximizar, la isla puede correrse automáticamente para permitir los controles de la ventana y el agarre queda entre SO y esos controles. El usuario podrá desplazar horizontalmente esa isla mediante el agarre, con límites y reglas de persistencia pendientes de validar en KWin/Wayland. **No hay código ni pruebas todavía.**


## 23. Orientación horizontal superior e inferior — DECISIÓN CONFIRMADA (v0.11, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

### 23.1. Modos oficiales

- **Superior, predeterminado:** Isla 2 (lanzador de instaladas) a la izquierda; Isla 1 (bandeja, botón SO, agarre punteado y controles SmartBar de ventana maximizada) a la derecha. Mantiene la integración con la franja superior de la ventana que se ha diseñado hasta ahora. La Isla 3 de buscador visible continúa **oculta por defecto**.
- **Inferior, configurable:** las dos islas se sitúan **en el borde inferior de la pantalla**, conservando en esa franja sus papeles, el orden izquierda/derecha, el agarre inmediatamente a la derecha de SO y el grosor fijo. Las expansiones de SO y bandeja siguen siendo **horizontales, en una sola fila y hacia la izquierda**; nunca se añade una segunda fila por activar ventanas.
- **Controles de ventana con modo inferior:** al maximizar, los botones propios de **Plasma SmartBar** para minimizar, restaurar/maximizar y cerrar **deben verse abajo, anclados al extremo derecho de la ventana de manera independiente a isla 1**, en la parte baja de la ventana maximizada. No se deja un conjunto SmartBar arriba mientras el resto del proyecto está abajo. En modo superior, permanecen arriba. **No se presupone que se puedan trasladar o suprimir universalmente los botones originales que dibuja cada aplicación en su parte superior**: eso requiere investigación, compatibilidad comprobada y aprobación de alternativas si surge una limitación.
- **Subpaneles:** se abren hacia el **interior de la pantalla**, hacia abajo desde la barra superior y **hacia arriba** desde la barra inferior. La indicación de flecha secundaria debe reflejar la dirección intuitivamente; su diseño concreto queda para las pruebas de usabilidad.
- **Pantalla completa real:** oculta las islas independientemente de la orientación. **Bandeja y SO coexisten si hay espacio físico suficiente (sección 34)**, el agarre mantiene su posición mientras se expanden y el logo SO es configurable.
- **No alterar las aplicaciones:** el modo inferior no autoriza recolocar la barra de título real de navegadores u otras aplicaciones a la fuerza, duplicar controles peligrosamente, alterar su tamaño ni bloquear acciones indispensables. El resultado pretendido debe validarse en KWin/Wayland y aplicaciones con decoraciones propias.

### 23.2. Modos laterales: no incluidos en el compromiso inicial

Los bordes **izquierdo y derecho en orientación vertical** no son modos oficiales de las primeras versiones. No hay obligación de entregarlos o resolver cómo se distribuirían las fichas SO verticales. **Se deja la puerta abierta a experimentos futuros y a forks**, sin imponer su diseño ahora. La arquitectura debe evitar un acoplamiento innecesario al borde superior: separar **lógica de gestión de aplicaciones/ventanas**, **estado de expansiones**, **posicionamiento/anclaje**, **orientación**, **vista de fichas** y **efectos**, para que una futura orientación vertical pueda investigarse sin reescribir todo. Esta previsión **no demuestra** compatibilidad con un panel vertical.

### 23.3. Etapas y riesgos

**APROBADO COMO OBJETIVO:** tener ambos modos horizontales superior e inferior, con controles SmartBar junto a isla 1 en el borde elegido. **NO IMPLEMENTADO / NO PROBADO COMO SISTEMA FUNCIONAL:** existe una maqueta QML en la rama experimental v0.1, pero no se ha probado en KDE ni conectado a ventanas reales. El primer experimento v0.1 sigue concentrado en la base superior, sin reemplazar el panel existente del usuario. El modo inferior se validará después con un issue dedicado, especialmente por las decoraciones y botones originales de Brave, Firefox, Chrome, Steam, Qt y GTK.

El **Manual Maestro anterior (secciones sobre «barra superior»)** describe el **modo superior**, no limita la posibilidad aprobada de la orientación inferior desde esta versión. Las invariantes generales —grosor inmutable, una fila, configuración, rendimiento, seguridad, SO/bandeja coexistentes cuando caben, o prioridad al más reciente si falta espacio— se aplican a **ambos modos**.


## 24. Retorno automático del agarre al desmaximizar — DECISIÓN CONFIRMADA (v0.12, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Requisito confirmado por el director funcional:** el agarre discreto de seis puntos (2 × 3) **a la derecha de SO** no es solamente una marca decorativa; debe permitir **arrastrar horizontalmente la isla 1**, especialmente cuando una ventana está maximizada y sus controles interfieren con la aplicación. El botón SO y el agarre permanecen juntos y **no saltan de lugar** al expandir o contraer SO/bandeja. La altura sigue invariable.

**Comportamiento predeterminado:** cuando la ventana deja de estar maximizada, la isla 1 **regresa automáticamente a la posición original del extremo derecho**. Esto evita que quede desplazada sin necesidad. En la configuración de SmartBar habrá una preferencia **«Volver automáticamente a la derecha al desmaximizar»**, **activada por defecto** y **guardada** como opción del usuario. Si se desactiva, el desplazamiento elegido puede mantenerse al cambiar el estado de maximización.

**Excepción y límites:** el usuario puede desplazar intencionalmente la isla cuando corresponda; se limitará el recorrido para no perder SO, bandeja, agarre ni controles fuera de la pantalla. La política de multimonitor, posiciones recordadas y relación con aplicaciones que se decoran a sí mismas es pendiente técnico.

**Implementación provisional:** se incorporó en la rama experimental [`prototype/v0.1-islas-so`](https://github.com/nicoarg87/plasma-smartbar/tree/prototype/v0.1-islas-so/prototype/v0.1) un **agarre horizontal activo solo dentro de la maqueta QML**. El estado de ventana maximizada se **simula** desde un menú y los botones de control de ventana son ficticios. La opción de retorno se declaró con preferencia `autoReturnRight=true` en KConfig (se comprobará en CachyOS si se conserva entre sesiones). **Ni el arrastre ni la maximización se conectaron a ventanas reales de KWin y nada está probado ejecutándose en CachyOS todavía**. El [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) sigue siendo borrador y no forma parte de `main`.


## 25. Confirmación visual del agarre — v0.13 (14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**DECISIÓN CONFIRMADA:** el botón de arrastre de la isla 1 representa **seis puntos pequeños y visibles, dispuestos en dos columnas de tres**. Sustituye las alternativas anteriores de tres o cuatro puntos. Su posición no cambia: **inmediatamente a la derecha de SO**; al maximizar, antes de los controles de ventana. Su funcionalidad tampoco cambia: arrastre horizontal, SO y agarre estables al desplegar bandeja, regreso automático a la derecha al desmaximizar como preferencia activada por defecto y configurable. El punteado gráfico se dibuja con **seis círculos** en el QML experimental, no con un carácter de fuente. **Código disponible únicamente en el PR #3, no probado ejecutándose en CachyOS ni conectado a KWin real.**


## 26. Corrección tras prueba en CachyOS — controles de ventana fijos (v0.14, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CONFIRMADO POR EL MANTENEDOR:** los botones `−` (minimizar), `□` (restaurar/maximizar) y `×` (cerrar) **no deben moverse cuando se arrastra isla 1**. Permanecen **anclados en el extremo derecho de la ventana/franja horizontal**. El usuario observó el error en una captura de la maqueta v0.1: al arrastrar la isla del SO hacia el centro, el código desplazaba también los tres controles de simulación. Esta conducta queda **rechazada**.

**División de funciones:** isla 1 contiene únicamente la bandeja, SO y el agarre de seis puntos como elementos desplazables. Los tres controles pertenecen a **otro componente, independiente y anclado al borde derecho**, aunque sean contiguos en el estado predeterminado. La isla 1 se aparta automáticamente hacia la izquierda lo necesario para **reservar** el espacio de los controles al maximizar. Si después se arrastra manualmente isla 1 hacia el centro, los controles siguen fijos a la derecha. Al desmaximizar, los botones SmartBar desaparecen y la isla regresa a su extremo derecho según la preferencia configurable ya aprobada.

**Modo inferior:** se conserva la decisión de tener controles SmartBar **abajo**, pero igualmente **fijos en el extremo derecho inferior**; no siguen el movimiento de isla 1. La zona de bandeja y SO expande sus fichas hacia la izquierda sin trasladar los botones de ventana.

**Estado técnico:** se corrigió el **QML de la rama experimental del [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3)** separando los botones de muestra en un grupo propio con anclaje derecho. **Todavía NO probado tras esta corrección en CachyOS**. Esos tres botones siguen deshabilitados y no actúan sobre ventanas reales. La coordinación con KWin/Wayland y las decoraciones originales de cada aplicación sigue pendiente de investigación y validación.

**Autoridad y precedencia:** esta decisión posterior sustituye cualquier frase histórica del manual que pueda interpretarse como que los controles de ventana forman parte de la isla arrastrable o deben seguir a SO cuando éste se mueve.


## 27. Memoria de ubicación de isla 1 por aplicación — decisión confirmada (v0.15, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Autoridad de diseño:** el mantenedor confirma que **isla 1 es la principal** (SO, bandeja y agarre de seis puntos). Isla 2, lanzador izquierdo, es secundaria: puede ocultarse por preferencia sin suprimir isla 1. La visibilidad predeterminada de isla 2 se mantiene **activada**, sin introducir cambios nuevos de apariencia.

### 27.1. Secuencia que debe experimentar el usuario

1. El usuario abre Steam, Dolphin, Brave u otro programa y **maximiza y activa** su ventana.
2. Desplaza **solo isla 1** hacia la izquierda hasta evitar cubrir herramientas importantes del programa (por ejemplo, iconos de correo en Steam). Los controles de SmartBar `− □ ×` **permanecen fijos** a la derecha.
3. Hace **clic derecho sobre isla 1** y selecciona **«Recordar esta posición para Steam»** (el nombre se ajusta al programa activo). El ajuste se guarda localmente por aplicación, no automáticamente por cada arrastre.
4. Al volver a activar una **ventana maximizada** de Steam, isla 1 adopta **automáticamente su posición recordada**; al activar Dolphin, Brave u otro programa maximizado, utiliza la posición específica de ese programa si existe, o el valor general por defecto si no se configuró nada.
5. El usuario puede **volver a guardar**, **eliminar** la posición de esa aplicación y **restaurar valores predeterminados** sin modificar archivos manualmente.

**Regla de contexto vigente (23/11):** no mover isla 1 únicamente porque Steam esté abierto en segundo plano. Prevalece la ventana maximizada visualmente superior, no necesariamente la que tiene el foco. La posición no se guarda sin orden explícita.

### 27.2. Convivencia con reglas existentes

- La posición por aplicación prevalece para la maximizada visualmente superior. Al desmaximizarla, aplicar el perfil de la siguiente maximizada superior si existe; solo sin ninguna maximizada aplicar retorno general según preferencia. Conservar la última posición segura si los datos de apilamiento son inciertos.
- El movimiento es **horizontal**, en los modos superior/inferior, sin cambiar el alto común de las dos islas ni el tamaño de las ventanas y pestañas. Las fichas de SO y bandeja siguen expandiéndose a la izquierda, sin alterar el lugar de SO ni del agarre mientras permanecen abiertas.
- Los botones propios `− □ ×` de SmartBar **permanecen fijos en el extremo derecho**; una posición guardada **no mueve esos botones ni los controles originales** de Steam/otras aplicaciones. Su posible superposición continúa siendo una limitación técnica a probar.
- **El grosor global permanece fijo y configurable.** La idea separada de detectar el alto de la barra de Steam para ajustar automáticamente las islas **NO está aprobada**, pues cambiar de alto al alternar apps contradiría las invariantes vigentes. Puede investigarse alineación visual sin redimensionar ventanas.

### 27.3. Estado de implementación

**CONFIRMADO FUNCIONALMENTE; TODAVÍA NO IMPLEMENTADO, NO PROBADO.** Investigar en KDE Plasma 6/KWin/Wayland identificadores estables de aplicaciones, reconocimiento de ventana activa/maximizada, guardado local persistente y límites de pantalla/multimonitor. Steam puede tener comportamientos particulares por XWayland o decoraciones propias: no afirmar compatibilidad hasta una prueba. Consultar [issue #4](https://github.com/nicoarg87/plasma-smartbar/issues/4) para el desarrollo posterior a la primera prueba v0.1. **No reemplazar el panel actual del usuario.**


## 28. Casilla de alineación derecha e interacción sin pasos previos — DECISIÓN CONFIRMADA (v0.16, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Solicitud expresa del mantenedor:** si isla 1 está normalmente al lado izquierdo de los controles fijos `− □ ×` y el usuario la arrastra hacia el centro con los **seis puntos**, **«Alinear isla 1 a la derecha» debe destildarse sola**. La isla queda en el nuevo lugar sin necesidad de abrir antes el menú ni desmarcar la opción. Cuando el usuario **tilda «Alinear isla 1 a la derecha»**, isla 1 vuelve de inmediato junto a los controles fijos o, sin ventana maximizada, al borde derecho. Destildar la opción manualmente no fuerza un movimiento.

Esta casilla es un **indicador/control de alineación actual**, distinto de la preferencia global **«Volver a la derecha al desmaximizar»**, que sigue **activada por defecto** y guarda la opción del usuario. El retorno al desmaximizar se dispara en el **cambio de estado de maximizada a no maximizada**, no al terminar de arrastrar. Con una ventana maximizada, la isla puede permanecer desplazada libremente para no cubrir accesos de Steam. La casilla de alineación no guarda automáticamente perfiles por aplicación; esto exige **clic derecho → «Recordar esta posición para [aplicación]»** conforme a la sección 27.

**Composición inmutable:** mover isla 1 **NO mueve** `− □ ×`, que siguen fijos al extremo derecho. Las fichas se expanden horizontalmente a la izquierda, el grosor es constante y la isla 2 sigue independiente.

**Estado técnico:** en la rama de prueba [`prototype/v0.1-islas-so`](https://github.com/nicoarg87/plasma-smartbar/tree/prototype/v0.1-islas-so), QML incorpora estado `alignRightSelected`, destildado al arrastrar y alineación inmediata al activar la casilla. Se eliminó el retorno al **soltar** el agarre para no impedir que el usuario conserve el desplazamiento manual. **NO PROBADO AÚN en la instalación de CachyOS tras este cambio**, y no detecta ventanas reales. Mantener [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) en borrador. Las reglas del presente apartado, posteriores, prevalecen sobre formulaciones anteriores de este manual que puedan sugerir que la casilla de alineación es un bloqueo permanente del arrastre.


## 29. Sin desplazamiento involuntario al desmaximizar — observación en CachyOS (v0.17, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Probado y confirmado por el mantenedor:** el arrastre de isla 1 destilda la casilla de alineación derecha, y los botones ficticios `− □ ×` permanecen separados y fijos al extremo derecho del visor. La captura muestra la maximización simulada activada, la alineación destildada y la opción de retorno al desmaximizar disponible.

**Fallo observado:** con el retorno automático **desactivado**, desmarcar «Simular ventana maximizada» quitaba los controles ficticios y la isla 1 se desplazaba ligeramente hacia la derecha sin que el usuario la arrastrara. El motivo es geométrico: la maqueta posicionaba isla 1 respecto a un margen formado por el desplazamiento manual **más** la reserva de ancho para controles, y al desaparecer estos últimos eliminaba esa reserva sin compensarla.

**Regla vigente:** si **«Volver a la derecha al desmaximizar» está desactivado**, conservar **la posición visual horizontal de isla 1** cuando se retiran los controles. No basta con conservar el número interno del desplazamiento: debe compensarse la variación del espacio reservado. Se permiten solo correcciones imprescindibles para no quedar fuera de pantalla. Si el retorno **está activado**, al desmaximizar la isla vuelve a su posición habitual como antes. Los controles de ventana siguen anclados al extremo derecho y nunca se mueven junto con la isla.

**Parche, NO probado:** actualización de `setPreviewMaximized` en [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) guarda el margen visual anterior y recalcula el desplazamiento al desmaximizar sin retorno. Falta verificar en CachyOS con la secuencia que figura en [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1). No existe todavía integración con ventanas reales de KWin.


## 30. Ancho adaptable y anclajes al redimensionar — criterio confirmado (v0.18, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Observación del mantenedor en CachyOS:** al usar `plasmoidviewer`, la representación de SmartBar no parecía llegar al extremo derecho de su ventana; después de agrandar o maximizar el visor, la barra seguía con un ancho aparentemente fijo. Aunque `plasmoidviewer` es un ambiente de ensayo con márgenes y controles propios, el **comportamiento final no puede depender de medidas fijas del visor**.

**Regla funcional:** las **posiciones** de las islas se calculan sobre **todo el ancho útil actual del contenedor**. Isla 2 se ancla a la izquierda; isla 1 y, cuando corresponda, el bloque independiente `− □ ×` se anclan a la derecha, teniendo en cuenta el movimiento deliberado de isla 1 y las posiciones guardadas por aplicación cuando esa función exista. Al crecer o reducirse el ancho, las referencias se reajustan sin reiniciar el plasmoide. **No significa dibujar un fondo o una barra continua entre islas:** por defecto su apariencia sigue siendo separada, sin franja conectiva. El **grosor se mantiene constante** y SO/bandeja expanden solamente en una fila hacia la izquierda.

**Implementación y validación:** se agregó `Layout.fillWidth: true` al `PlasmoidItem` experimental, conservando `Layout.preferredWidth: 960` únicamente como sugerencia inicial, además del registro `SmartBar v0.1: ancho del contenido = …` en Konsole. **No se ha comprobado el resultado tras este parche en el CachyOS del mantenedor.** Es necesario agrandar/maximizar/restaurar `plasmoidviewer` y verificar si cambia el ancho reportado y si SO sigue el borde derecho. Si el contenido sigue con ancho fijo, investigar la geometría que proporciona el contenedor del visor antes de modificar paneles reales de KDE. Documentar posibles límites en ventanas demasiado estrechas o configuraciones multimonitor.


## 31. Conservar posición manual al maximizar — corrección de la transición inversa (v0.19, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Fallo real descrito por el mantenedor en CachyOS:** estando la isla 1 desplazada manualmente, las opciones de alineación derecha y retorno al desmaximizar desmarcadas, activar «Simular ventana maximizada» hacía que la isla 1 se moviera hacia la izquierda sin una nueva orden. El código sumaba automáticamente la reserva de espacio para el grupo fijo `− □ ×` al margen de la isla. Es el error inverso del desplazamiento al desmaximizar previamente registrado.

**Regla ya implícita en el diseño y ahora aclarada:** con la alineación contextual desmarcada, **mantener la misma posición visual de isla 1 al maximizar y al desmaximizar**, compensando el ancho de los controles fijos que aparecen o desaparecen. Al maximizar, **solo si la posición guardada invadiera los botones** es correcto mover la isla mínimamente hacia la izquierda para que estos permanezcan utilizables. Con «Alinear isla 1 a la derecha» marcada, la isla se ubica junto al bloque fijo en la posición normal. La preferencia independiente «Volver a la derecha al desmaximizar» sigue aplicándose al salir de maximizada si el usuario la mantiene activa.

**Implementado solamente en la maqueta QML del PR #3:** se modificó `SmartBarContent.qml` para guardar el margen visual anterior y compensar la reserva de controles en las dos direcciones. **Revisión estática solamente, no validado aún en el CachyOS del usuario después del parche**. El grupo de controles sigue fijo al extremo derecho; no interactúa con ventanas reales. Ver [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1).

## 32. SO con dos gestos y ocultación voluntaria de isla 2 — DECISIÓN CONFIRMADA (v0.20, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Función aprobada:** el botón **SO** de isla 1 mantiene su función de acceso a las **aplicaciones/ventanas abiertas** con un clic normal, y suma una **pulsación sostenida inferior a 0,5 segundos** (referencia inicial para ensayo: **400 ms**) para abrir un **lanzador de aplicaciones instaladas**. Después de un gesto largo, soltar el botón no debe provocar también el clic normal. El lanzador secundario será flotante hacia el interior del escritorio, sin ampliar el grosor constante de la barra, sin añadir filas y sin sustituir la lista de ventanas de SO.

**Decisión expresa del mantenedor sobre isla 2:** seguir **visible por defecto** por ahora; permitir **clic derecho sobre isla 2 → «Ocultar isla 2»** de forma sencilla. La visibilidad se guarda como preferencia en Plasma, y, si está oculta, puede recuperarse desde **clic derecho en SO → «Mostrar isla 2»**. El lanzador accesible mediante SO debe servir para usar un diseño de una sola isla cuando el usuario no quiera el botón izquierdo. **Isla 2 no se elimina del proyecto ni cambia su estado predeterminado.**

**Accesibilidad e independencia:** el menú contextual de SO ofrece también «Abrir lanzador», para que no dependa exclusivamente de mantener pulsado. Al desplegar este lanzador **permanecen visibles las expansiones de SO y bandeja que el usuario ya tenía abiertas**. En modo inferior futuro el panel flotante se colocará hacia arriba. El agarre de seis puntos, el grupo fijo `− □ ×`, el retorno manual y la separación de islas no cambian.

**Ocultación automática:** el usuario la mencionó como posibilidad adicional para el futuro. **PROPUESTA SIN DEFINICIÓN TÉCNICA NI APROBACIÓN PARA IMPLEMENTAR**: resta decidir si se oculta por inactividad, pérdida de foco u otra condición, y cómo reaparece. No activar por defecto ni diseñar ese comportamiento sin precisar su política.

**Implementación en rama experimental — no probada en CachyOS después de este cambio:** `SmartBarContent.qml` añadió temporizador de 400 ms para SO, menú flotante **con apps de muestra que NO se ejecutan**, clic derecho en isla 2 para ocultarla y menú contextual en SO para mostrarla nuevamente. Se agregó la configuración KConfig `showLauncherIsland=true` y su conexión con el plasmoide; en la ventana Qt de ensayo la visibilidad se maneja únicamente durante esa sesión. **Persistencia efectiva en KDE pendiente de verificar**. Todavía no enumera apps realmente instaladas y no está enlazado con ventanas reales. [Issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1) / [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3).

## 33. Lanzador SO flotante bajo la isla 1, no en la posición original (v0.21, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Fallo detectado en CachyOS con captura del mantenedor:** después de desplazar **isla 1 al centro** con los seis puntos y mantener SO unos 400 ms, el lanzador flotante de aplicaciones simuladas aparecía **en el extremo derecho de la pantalla**, separado de la isla. Se trataba de un error de anclaje, no de una decisión de colocar el lanzador allí.

**Regla funcional confirmada:** el lanzador de la pulsación sostenida de **SO sigue a isla 1**. En el modo superior se abre **debajo de la ubicación actual de isla 1**, centrado horizontalmente respecto de la isla cuando hay espacio y con ajuste a los límites útiles si está cerca de un extremo. No vuelve a la posición por defecto mientras isla 1 permanezca desplazada. Si la isla cambia de posición o se redimensiona el contenedor, las coordenadas del menú deben mantenerse ligadas a ella, sin desplazar los controles fijos `− □ ×`. En modo inferior futuro el flotante abrirá hacia arriba, conservando la misma relación horizontal.

**Causa en la v0.1:** el cálculo del popup utilizaba una transformación `soButton.mapToItem()` que podía conservar una coordenada anterior al arrastre. **Parche en rama experimental** [51aad39](https://github.com/nicoarg87/plasma-smartbar/commit/51aad39b0b448074779d15fd131cc7a6ed0e5032): el popup usa las propiedades reactivas `systemIsland.x` y `systemIsland.width` para centrar el menú debajo de la isla y limitar su posición al ancho del contenedor. **Código revisado, pero NO se ha probado todavía el arreglo en CachyOS**.

**Invariantes:** mantener clic corto SO para ventanas, pulsación larga SO para lanzador, altura inalterada, seis puntos junto a SO, isla 2 ocultable/visible por defecto, bandeja coexistente según espacio y controles de ventana independientes. La lista sigue siendo **simulada**: no contiene aún el catálogo de programas instalados ni ejecuta apps. Registro de la prueba en [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1); PR #3 permanece borrador.

## 34. Soledad, Malvina y convivencia condicional de SO y bandeja (v0.22, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CAMBIO CONFIRMADO por el mantenedor, con prioridad sobre las formulaciones antiguas de exclusividad:** las expansiones horizontales de SO y la bandeja de sistema **pueden quedar visibles a la vez**, siempre que quepan en el espacio real desde el borde izquierdo útil de **Soledad** hasta el límite de **Malvina** si está visible, preservando además el margen de los controles `− □ ×` cuando hay maximización. Abrir una expansión ya no contrae preventivamente la otra.

**Regla de prioridad:** al pedir abrir SO si la bandeja está abierta, SO debe expandirse y la bandeja **continúa** si ambas entran. Si **no entran**, se contrae solo la bandeja para dar prioridad a SO. A la inversa, al abrir bandeja desde SO abierto, ambos permanecen si caben; si no, se contrae SO. Al reducir ancho o arrastrar Soledad cuando ambas están abiertas, aplicar el mismo criterio de prioridad a la expansión abierta más recientemente. La solución no puede crear otra fila, modificar altura, mover Soledad involuntariamente, desplazar ventanas/pestañas o tapar los controles fijos. Si una sola expansión tampoco cabe, falta una prueba aparte de desbordamiento y navegación sin degradar invariantes.

**Nombres internos y de interfaz confirmados:** **Soledad** = isla 1 (bloque principal derecho con botón SO, bandeja y agarre de seis puntos); **Malvina** = isla 2 (lanzador izquierdo; habilitada y autooculta por defecto según la decisión posterior, con visibilidad permanente opcional y deshabilitación independiente). El texto abreviado **SO** del botón se mantiene por ahora. El proyecto, su licencia y el repositorio oficial continúan con el nombre **Plasma SmartBar / `nicoarg87/plasma-smartbar`**; si el mantenedor quiso decir también que todo el producto pasa a llamarse «Malvina», ese **cambio global de marca/infraestructura queda pendiente de aclaración antes de renombrar nada**.

**Corrección de accesibilidad de Malvina:** el mantenedor pudo ocultarla pero **no encontró cómo recuperarla**. Además del menú contextual de SO, al mantener pulsado SO y abrir el lanzador flotante debe aparecer, cuando esté oculta, un botón claramente visible **«Mostrar Malvina (isla 2)»**, que se activa con un solo clic. Esta ruta no requiere clic derecho ni se confunde con el gesto de abrir ventanas. La ocultación automática sigue siendo propuesta pendiente, NO implementada.

**Estado técnico:** en el [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) (borrador) la maqueta QML ya calcula un presupuesto de ancho disponible desde la posición actual de Soledad y el lugar ocupado por Malvina y controles. Mide el ancho real de las fichas al expandirse y solo cierra el conjunto anterior si ambas exceden el espacio. Agregó acceso «Mostrar Malvina» al lanzador flotante, mantuvo SO breve/largo e incorporó las etiquetas de nombres en menús y ayudas. **Código revisado, SIN prueba en CachyOS después de este cambio**, no es bandeja ni lista de ventanas reales. Se registró en [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1).

## 35. Autocontracción independiente de SO y bandeja — DECISIÓN CONFIRMADA (v0.23, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Nueva decisión funcional del mantenedor:** «siempre sea posible activar la autocontracción de cada uno», SO y bandeja **por separado**, desde una opción de configuración de acceso sencillo. Esto se suma, sin reemplazar, a la **coexistencia horizontal cuando hay espacio** y a la prioridad de la expansión recién abierta si falta ancho útil (sección 34).

**Comportamiento de SO (actualización del 25/11):** mantener **desactivada por defecto** la autocontracción al seleccionar una ventana. La casilla independiente permite activarla; se respetan los valores guardados. El usuario puede cerrar el cajón con su gesto asignado.

**Comportamiento de bandeja:** permitir una preferencia separada, **desactivada por defecto**, para contraerla después de usar un icono. La maqueta simula un clic sobre Wi-Fi/Audio/Bluetooth y actúa sobre la bandeja sin modificar ningún servicio real. En una integración futura hay que distinguir iconos que realizan acciones de los que abren menús o subpaneles para **no cerrar la bandeja antes de terminar la acción**. No se aprobó un temporizador de inactividad ni contraer por pérdida de foco.

**Interfaz de prueba:** clic en los **seis puntos → «Configuración de autocontracción»** permite tildar/destildar individualmente «SO: contraer tras elegir ventana» y «Bandeja: contraer tras usar icono». La declaración histórica de KConfig `autoCollapseSO=true` quedó sustituida por `false` para ambos cajones. Persistencia del cajón SO desactivado validada por el mantenedor el 25/11 en el ensayo conjunto (issue #23); la nueva alineación de KConfig se verifica por separado.

**Estado de validación:** el código se publicó exclusivamente en [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3), con fichas de SO y bandeja **simuladas**, y **todavía no fue ejecutado en CachyOS tras este cambio**. No se afirma que ya reconozca ventanas, bandeja ni catálogo de apps reales. La prueba completa y la recuperación de Malvina se documentan en [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1).

## 36. Separador visual y lanzador de Malvina bajo su propio botón — DECISIÓN CONFIRMADA (v0.24, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**PRUEBA POSITIVA comunicada por el mantenedor en CachyOS:** al abrir SO y después la bandeja, confirmó que **«está funcionando como se esperaba»** la convivencia de ambas expansiones. Esto valida ese escenario en la **vista Qt independiente**, no constituye integración de ventanas o bandeja reales.

**Primer detalle visual corregido:** al quedar simultáneamente visibles las fichas de SO y los iconos de bandeja, no se distinguían con claridad. **DECISIÓN:** una **línea vertical fina y discreta** separa ambos conjuntos cuando están abiertos a la vez, en medio de la misma fila. Se oculta si alguno se contrae. Se incluye en el cálculo de ancho para que no empeore la superposición ni cause saltos de SO, del agarre o de los controles fijos. No se altera el grosor constante, ni aparece una superficie continua entre islas.

**Segundo error observado:** al pulsar **Malvina (isla 2, izquierda)**, el lanzador de aplicaciones de muestra aparecía debajo de **Soledad (isla 1, derecha)** porque el único `QQC2.Popup` se ubicaba siempre en función de `systemIsland.x`. **DECISIÓN:** el lanzador debe abrirse **debajo de la isla que lo invoca**: clic en Malvina lo muestra en el extremo izquierdo, bajo Malvina; mantener pulsado SO unos 400 ms (o abrirlo desde su menú contextual) lo presenta bajo la posición actual de Soledad, incluso si fue arrastrada al centro.

**Comportamiento de estados (actualizado en v0.26):** abrir el lanzador desde **Malvina o Soledad** no debe contraer las fichas SO/bandeja que el usuario había dejado abiertas. La regla antigua de cerrarlas al abrir el menú desde Soledad **queda sustituida**. Se reutiliza el mismo componente de menú flotante con un origen explícito (`malvina` o `so`), y sus coordenadas permanecen ligadas reactivamente a la isla correspondiente. En modo inferior futuro deberá abrirse **encima** de cada isla.

**Implementación en rama experimental:** `SmartBarContent.qml` añadió `traySOSeparator`, visible si `trayExpanded && soExpanded` (rectángulo vertical de 2 píxeles lógicos y 24 de alto en la demo), y `installedLauncherSource`, que determina si el popup se ubica debajo de `launcherIsland` o `systemIsland`. Las llamadas de Malvina y de SO ahora indican expresamente su origen. **NO PROBADO TODAVÍA EN CACHYOS** después de esta modificación. El menú sigue presentando aplicaciones ficticias y no ejecuta programas reales. [Issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1), [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) en borrador.

## 37. Malvina: alternancia de clic para abrir/cerrar su lanzador (v0.25, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**ERROR DETECTADO EN CACHYOS:** el mantenedor comprobó que un clic en **Malvina (isla 2)** abría el lanzador de muestra bajo su isla, pero **el siguiente clic en ese mismo botón no lo cerraba**. Eso contradice la expectativa natural de un botón conmutador.

**Comportamiento confirmado en esta corrección:** 1er clic en Malvina abre el lanzador flotante bajo Malvina; 2º clic en Malvina **lo cierra**; 3er clic vuelve a abrir. Pulsar **Esc** y hacer clic fuera de la barra siguen cerrándolo. Si el lanzador está abierto desde SO, pulsar Malvina lo traslada debajo de Malvina en lugar de cerrarlo por primera vez. Soledad mantiene su pulsación sostenida de ~400 ms para lanzar el menú debajo de su posición.

**Causa y parche de QML:** `Popup.CloseOnPressOutside` cerraba el menú en el momento de presionar Malvina, pero después `onClicked` lo volvía a abrir. La rama experimental cambió a `CloseOnPressOutsideParent`, que no cierra por un clic dentro del contenedor padre de los botones, y añadió comprobación de `installedAppsPopup.visible` y el origen actual antes de abrir el menú. **Código implementado, pendiente de prueba en CachyOS después del cambio.** Sin modificaciones a las islas, su grosor, SO/bandeja o los controles independientes.

Véanse [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1), [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) y la guía de prueba en `prototype/v0.1/README.md` de la rama experimental.

## 38. Soledad: pulsación sostenida abre lanzador sin contraer las expansiones (v0.26, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**BUG OBSERVADO EN CACHYOS, NUEVA DECISIÓN CONFIRMADA:** el mantenedor abre el selector horizontal SO y la bandeja al mismo tiempo y, al **mantener presionado SO ~400 ms** para abrir el lanzador flotante de aplicaciones, la maqueta cerraba automáticamente ambos conjuntos. **Eso no debe suceder**: el lanzador es flotante e independiente, y ni SO ni bandeja deben contraerse simplemente por abrirlo.

**Causa y corrección:** `SmartBarContent.qml` contenía en `openInstalledLauncher(source)` una condición para el origen `so` que ejecutaba `soExpanded = false` y `trayExpanded = false`. Las dos asignaciones se quitaron. El menú sigue apareciendo debajo de la posición actual de Soledad cuando lo invoca SO y debajo de Malvina cuando lo invoca Malvina. El cierre por clic corto, botón de bandeja o Escape y la conmutación de Malvina no se modifican.

**Prioridades sin contradicción:** la regla de **falta de espacio entre SO y bandeja** continúa operando (última expansión horizontal abierta tiene prioridad); las preferencias independientes de autocontracción **SO al seleccionar ficha** y **bandeja tras usar icono** también. Pero **abrir el lanzador no equivale a seleccionar ninguna ficha o icono**, de modo que no dispara esas contracciones. Con suficiente ancho horizontal ambas expansiones pueden quedar visibles mientras también se muestra el menú flotante, sin aumentar grosor ni mover controles fijos.

**Estado:** parche publicado en rama experimental del [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3); **no probado todavía en CachyOS** después de este ajuste. Comprobar con `probar_ancho.sh` que SO y bandeja continúan abiertos mientras se abre/cierra el lanzador con pulsación sostenida. El prototipo sigue usando aplicaciones ficticias y no controla ventanas reales. [Issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1).

## 39. Clic breve en SO con lanzador abierto: cerrar solo el flotante (v0.27, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**PRUEBA ANTERIOR VALIDADA POR EL MANTENEDOR EN CACHYOS:** tras el parche que evitó que la pulsación sostenida de SO cerrara las fichas horizontales y la bandeja, confirmó «Ahora sí, quedó genial». El caso de **apertura de lanzador sin contraer las expansiones** pasó a PROBADO en la ventana Qt independiente.

**NUEVO BUG DETECTADO:** con el lanzador flotante de aplicaciones visible y las fichas de ventanas abiertas todavía expandidas, hacer **clic breve sobre SO** cerraba el lanzador, pero además **contraía las fichas SO**. El mantenedor desea que las fichas de las aplicaciones en funcionamiento **sigan desplegadas** después de cerrar el menú flotante.

**Regla confirmada:** cuando el lanzador está visible, un clic breve en SO cierra **solo ese menú** y termina el procesamiento del clic, sin modificar `soExpanded` ni `trayExpanded`. Cuando no hay lanzador visible, un clic breve en SO sí alterna normalmente las fichas de ventanas. Las preferencias de autocontracción al seleccionar fichas o usar iconos siguen independientes; no se cambian la altura, el agarre, el separador ni los controles fijos.

**Corrección en QML:** `toggleSO()` ahora comprueba `installedAppsPopup.visible`, llama a `installedAppsPopup.close()` y retorna inmediatamente en esa rama. El código se publicó en el [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3), **pendiente de prueba posterior en CachyOS**. No hay integración con ventanas reales ni instalación del panel. [Issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1).

## 40. Acceso visible para recuperar Malvina desde el agarre de Soledad (v0.28, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Error de descubribilidad reportado por el mantenedor en CachyOS:** después de ocultar **Malvina (isla 2)**, no encontró ninguna opción visible en Soledad que le permitiera volver a mostrarla. Aunque la maqueta incluía una acción de clic derecho en SO y una opción dentro del lanzador flotante de SO sostenido, esos accesos **no resultaron evidentes**.

**DECISIÓN HISTÓRICA, CON GESTO SUSTITUIDO EN v0.29 (SECCIÓN 41):** el agarre de seis puntos sigue ofreciendo el menú de opciones de Soledad, pero se abre mediante **clic derecho** o menú de teclado, **NO con clic breve izquierdo**. La **primera acción visible y seleccionable** de ese menú es **«Mostrar Malvina (isla 2)»** si la isla izquierda está oculta, o **«Ocultar Malvina (isla 2)»** si está visible. Un clic ejecuta la acción y conserva la visibilidad elegida hasta una nueva orden del usuario. El valor predeterminado de Malvina sigue siendo **visible**.

**Otros accesos:** el menú contextual de SO y el botón «Mostrar Malvina» del lanzador flotante siguen disponibles. Para hacer descubrible la nueva ruta, los textos de ayuda del agarre y SO indican cómo recuperar Malvina cuando está oculta. No se agrega un botón permanente ni se cambia el grosor, las posiciones confirmadas, las fichas SO, la bandeja ni las funciones de los seis puntos.

**Implementación:** `SmartBarContent.qml` en la rama experimental del [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) incorporó un `MenuItem` de visibilidad de Malvina al principio de `gripMenu`, accionando el mismo evento `requestLauncherIslandVisibilityChange()` ya vinculado a KConfig `showLauncherIsland`. **Pendiente de test en CachyOS**, y persistencia en plasmoide real no comprobada. En `probar_ancho.sh` la elección dura solo durante esa ventana Qt. [Issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1).

## 41. Seis puntos: arrastrar con izquierdo y abrir/cerrar opciones con derecho (v0.29, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**BUG CONFIRMADO POR EL MANTENEDOR EN CACHYOS:** al tocar el agarre de seis puntos para desplazar Soledad, se abre de forma molesta el menú «Opciones de Soledad». Al volver a pulsar sobre el mismo botón, el menú puede cerrarse y reabrirse inmediatamente. El mantenedor expresó preferencia por **clic derecho para abrir las opciones**, con doble clic izquierdo como otra posibilidad.

**DECISIÓN ACTUAL:** el **botón izquierdo** sobre los seis puntos se reserva a **arrastrar horizontalmente Soledad** y no abre ningún menú con clic simple ni al soltar el agarre. El **clic derecho** abre «Opciones de Soledad», y **otro clic derecho lo cierra**. No se agregó doble clic izquierdo como disparador para no volver a mezclar gestos de mover y configurar.

**Acceso inclusivo:** al enfocar el agarre, la tecla **Menú contextual** o **Mayús+F10** permite abrir/cerrar las opciones. Esc y clic fuera del agarre siguen cerrándolas. La ayuda flotante indica que el arrastre es con izquierdo y las opciones con derecho; no aparece durante el arrastre.

**Recuperación de Malvina:** el menú de opciones conserva en primer lugar **«Mostrar Malvina (isla 2)»** si está oculta y «Ocultar Malvina» si está visible. El acceso contextual de SO y el botón del lanzador flotante no se eliminan, la visibilidad permanente era el valor histórico, sustituido por la habilitación y el autoocultamiento por defecto. La sección 40 se mantiene como antecedente, pero su referencia a abrir el menú con clic normal izquierdo **queda sustituida por esta sección 41**.

**Implementación experimental:** en el [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3), `moveGrip` ya no tiene `onClicked` que invoque el menú; un `MouseArea` acepta únicamente `Qt.RightButton`, con función para conmutar `gripMenu.popup()/close()`. La política de cierre del menú preserva el segundo clic derecho. Un manejador de teclado permite tecla Menú y Mayús+F10. **No probado todavía en CachyOS tras la corrección**, ni aplicado al panel real. Registro en [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1).

## 42. Cerrar opciones del agarre también con clic izquierdo breve (v0.30, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**PRUEBA POSITIVA EN CACHYOS:** el mantenedor confirmó «Excelente, ahí pude con un clic derecho abrir y ver las opciones» tras separar el gesto de configuración y el arrastre. Detectó un detalle adicional: para cerrar las opciones debía volver a usar el botón derecho. Pidió **poder cerrarlas también con un clic izquierdo breve**.

**REGLA CONFIRMADA:** clic derecho en los seis puntos de Soledad **abre y cierra** el menú. Si está abierto, **clic izquierdo breve también lo cierra**. Si está cerrado, el clic izquierdo breve **NO lo abre**. Al **arrastrar con el izquierdo** se mueve Soledad sin tratar ese arrastre como un clic de cierre del menú; no se añaden nuevas formas de apertura, ni se cambia grosor, controles, separación entre islas o el estado de SO/bandeja.

**Accesibilidad y Malvina:** tecla Menú contextual, Mayús+F10 y Esc siguen disponibles. La primera opción del menú «Opciones de Soledad» continúa siendo «Mostrar Malvina (isla 2)» cuando Malvina está oculta, «Ocultar Malvina» cuando está visible. El doble clic izquierdo sigue sin ser gesto de apertura.

**Código de prueba, pendiente de validar en CachyOS:** `moveGrip` tiene un `onClicked` que únicamente hace `gripMenu.close()` si el menú está visible y **no hubo arrastre**. El inicio de la pulsación limpia el marcador `draggedDuringPress`; al activarse `gripDrag` se marca el gesto como arrastre para evitar cerrar. El `MouseArea` del derecho y el menú existente no cambian. Registro en [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1) y [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3), sin instalar barra definitiva.

## 43. Personalización del botón SO y de las islas (v0.32, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CONFIRMADO POR EL MANTENEDOR:** el logo del botón SO se dibuja **dentro de Soledad**, con la huella azul-violeta como imagen de prueba histórica, posteriormente excluida por falta de derechos acreditados. El GIF tropical exacto es el recurso predeterminado aprobado; usar texto SO si falta. Admite archivos propios de imagen fija (PNG/JPG/WebP/SVG) o **GIF animado**. La distribución puede empaquetar un logo predeterminado propio; la detección automática de la distro aún no se implementó. También debe poderse recuperar el texto «SO» si se desea o hay fallo de lectura.

**Editor de encuadre visual confirmado:** al elegir un archivo se abre una ventana de edición con vista previa, zoom/escala, desplazamiento vertical/horizontal para elegir la región y cinco formas de máscara: **cuadrado, círculo, rombo (cuadrado girado ♦), corazón (♥) y estrella (★)**. El mismo encuadre se aplica a los cuadros del GIF. El archivo de origen **no se modifica ni se recomprime**, de modo que se conserva su calidad original; la nitidez mostrada depende de su resolución y de la escala (no prometer detalles nuevos al ampliar demasiado). Se puede activar o pausar el GIF desde las opciones; ninguna otra animación de islas queda autorizada por eso.

**Escalado ajustado a la forma:** el editor ofrece **«Imagen completa (encajar)»**, que mantiene toda la foto o GIF dentro del recorte sin estirar la proporción, y **«Rellenar forma (recortar)»**, que usa todo el espacio y permite omitir bordes. Por defecto la primera opción; preferencia `soLogoFitMode=fit`, enlazada al QML, KConfig y vista de sesión. Al elegir relleno, el encuadre puede recortar según la máscara. Ninguno de los modos modifica la imagen original. **Funcionalidad programada; todavía falta probarla en CachyOS.**

**Fondo general opcional y colores individuales:** Soledad y Malvina permiten elegir tono, color y opacidad por separado. Existe un fondo general detrás de las islas, configurable en color y transparencia, **apagado por defecto**, para respetar la estética sin banda continua. No cambia la altura fija, la distribución horizontal ni el tamaño/posición de ventanas. El mantenedor llamó a ese fondo «como isla 3»; antes existía una isla 3 de búsqueda opcional, por lo que **se trata como capa de fondo adicional sin borrar la isla buscadora** hasta confirmar si desea cambiar nombres/números.

**NUEVO REQUISITO CONDICIONAL:** si el selector SO **NO tiene ventanas** abiertas que mostrar, el botón muestra el logo normal **sin borde luminoso ni animación del contorno**. Si SO sí tiene ventanas, se puede resaltar con contorno brillante que **respeta la forma seleccionada** (cuadrada, circular, rombo, corazón o estrella). Preferencias independientes: efecto desactivado, color fijo iluminado o tramo luminoso que recorre suavemente el borde; color/tono, grosor **0,5–2 px** y permiso de movimiento. El modo predeterminado experimental es **borde fijo sin movimiento**, evitando animación espontánea. No confundir «tener ventanas» con «mostrar SO expandido»: una ventana minimizada sigue contando cuando el modelo de tareas real la incluya.

**Requisito histórico actualizado (16/11/2026):** solo instanciar efectos y ejecutar temporizadores cuando el estado actual lo autorice; ahora está permitido (y es predeterminado) el brillo móvil con cero ventanas. No animar la geometría ni bloquear el botón. La vista experimental usa un lienzo de 32×32 y refresco opcional moderado (~15 fps); su consumo debe verificarse en CachyOS con las ventanas reales antes de integrarlo. Un GIF personalizado es animación independiente, configurable por separado.

**IMPLEMENTADO SOLO EN RAMA EXPERIMENTAL:** menú de seis puntos (clic derecho) con «Personalizar logo de SO», «Colores y transparencia de islas y fondo» y «Contorno de actividad de SO». Archivos `LogoArtwork.qml`, `LogoEditor.qml`, `SoActivityOutline.qml`, `SoActivityEditor.qml`, `AppearanceEditor.qml`, `IslandButton.qml` y el botón de `SmartBarContent.qml`; KConfig y vista Qt están conectados, pero **no ejecutados ni validados después del cambio en CachyOS**, ni probados en plasmoide instalado. En la maqueta se puede alternar **3 ventanas de muestra o cero** desde el menú de opciones para verificar la desaparición total del borde. Documentación y seguimiento en [issue #5](https://github.com/nicoarg87/plasma-smartbar/issues/5) y [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) (borrador). El panel KDE del mantenedor permanece intacto.

## 44. Correcciones de menú y representación del botón SO (v0.33, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**Decisión funcional posterior, aprobada por el mantenedor a partir de la ventana v0.1 de CachyOS y una captura.** Las indicaciones históricas de las secciones 32/34/40 que decían «clic derecho SO → menú contextual para mostrar Malvina» quedan **sustituidas** por esta sección. La funcionalidad de lanzar aplicaciones instaladas continúa siendo un objetivo futuro: en la maqueta solo hay nombres de prueba.

### SO: gestos claramente separados

- **Izquierdo breve sobre SO:** alternar las fichas de ventanas abiertas; conservar la regla más reciente de que, si el lanzador está abierto, el clic breve primero cierra únicamente ese flotante, sin contraer SO ni bandeja.
- **Derecho sobre SO:** abrir directamente el lanzador flotante de aplicaciones instaladas, situado debajo de la ubicación actual de Soledad. No desplegar menú intermedio. En v0.1 se simulan programas y no se ejecutan.
- **Izquierdo sostenido unos 400 ms:** mantener el mismo acceso al lanzador flotante sin desencadenar un clic breve al soltar. La tecla Menú o Mayús+F10 en SO ofrece alternativa accesible al derecho.
- Las expansiones de SO y bandeja no deben contraerse solo por abrir ese lanzador. Se conserva su regulación por capacidad horizontal y preferencias independientes.

### Seis puntos: ajustes en el lugar correcto

- **Derecho en el agarre:** abrir/cerrar «Opciones de Soledad» **debajo de la isla**, no encima ni a la altura del puntero, siguiendo la coordenada horizontal vigente incluso después de arrastrarla. Limitar a pantalla y no tapar SO, bandeja, agarre o controles. En modo inferior futuro, abrir hacia el interior (arriba).
- **Izquierdo sobre el agarre:** mantener arrastre horizontal; un clic breve cierra el menú solo si ya estaba abierto y no produjo arrastre; no abre opciones estando cerrado.
- **Primera entrada de opciones:** «Mostrar Malvina (isla 2)» u «Ocultar Malvina (isla 2)» según estado. Otras opciones de logo, colores y transparencia, contorno y autocontracción permanecen en ese menú. El clic derecho en SO ya **no** incluye controlar Malvina. Se conserva clic derecho en Malvina para ocultarla y el acceso de recuperación desde el lanzador cuando Malvina está oculta.

### Logo con una sola forma

- Cuando se muestra una imagen en SO, el marco permanente del botón no debe agregar un círculo redondeado visualmente diferente a la máscara elegida. Forma seleccionable: **cuadrado, círculo, rombo, corazón o estrella**.
- El contorno luminoso de actividad (off/fijo/recorrido) utiliza esa **misma forma**, no otra superpuesta; el estado con cero ventanas queda sujeto a la configuración; por defecto debe tener brillo móvil tras la corrección del 16/11. No deformar el logo ni alterar el tamaño de SO o el grosor fijo.
- El editor de logo conserva encuadre, zoom, desplazamiento horizontal/vertical, opciones encajar/rellenar y restablecer. **El mantenedor todavía no comprobó si todos estos controles funcionan**; no anunciar una corrección inexistente del editor.

### Implementación y criterios de validación

**IMPLEMENTADO SOLO EN LA RAMA EXPERIMENTAL DEL [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3), PENDIENTE DE EJECUCIÓN DESPUÉS DEL PARCHE.** Se modificaron `SmartBarContent.qml` (menú anclado a la raíz, `QQC2.Popup.Window` en Qt 6.8+, apertura directa del lanzador por derecho y ausencia de `soContextMenu`) e `IslandButton.qml` (marco redondeado oculto únicamente para botones con imagen). El resto de las fichas no cambia de aspecto. Actualizada la guía `prototype/v0.1/README.md`.

Se debe verificar en **CachyOS, sin sustituir el panel habitual**, apertura bajo Soledad con seis puntos, seguimiento del desplazamiento, cierre correcto con derecho/izquierdo/Esc; clic derecho SO directo al lanzador, izquierdo SO para ventanas, SO sostenido, conservación de expansiones; forma única de imagen con y sin efecto de actividad y los cinco recortes; usabilidad del editor, rendimiento y posibles avisos QML. Una lectura estática de código **no equivale a prueba ejecutada**. Seguimiento: [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1) y [issue #5](https://github.com/nicoarg87/plasma-smartbar/issues/5).

## 45. Una sola ventana de configuración de Soledad, con pestañas y Apply independiente (v0.34, 14/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**PROBLEMAS OBSERVADOS POR EL MANTENEDOR:** las tres ventanas experimentales para logo, colores y contorno exigían agrandarse manualmente para alcanzar opciones; «Aplicar» cerraba la ventana e interrumpía la configuración. Se pidió sintetizar estas funciones sin modificar el diseño ni la altura de la isla.

**COMPORTAMIENTO FUNCIONAL CONFIRMADO:**

- Desde **clic derecho en los seis puntos → «Configuración de Soledad…»** abrir **una sola ventana**. Las antiguas tres entradas individuales de los editores se sustituyen por una única entrada, no por controles permanentes adicionales.
- La ventana se divide en cinco pestañas de contenido independiente:
  1. **Logo SO:** fuente predeterminada o elegida, imagen/GIF, forma cuadrada/circular/rombo/corazón/estrella, encajar/rellenar, zoom y desplazamientos con vista previa, restablecimiento sin editar archivos originales.
  2. **Apariencia:** Soledad/Malvina/fondo, con colores, tonalidades, transparencia y capa de fondo opcional inicialmente apagada.
  3. **Contorno:** desactivado, brillo fijo o luminosidad móvil, color, grosor, permiso de movimiento y vista previa de estado con/sin ventanas.
  4. **Autocontracción:** controles independientes de SO (al elegir ventana, predeterminado desactivado desde 25/11) y bandeja (tras usar icono, predeterminado desactivado). La apertura del lanzador no es un disparador; no se añade temporizador.
  5. **Islas y posición:** mostrar/ocultar Malvina, alinear isla 1 a la derecha, volver a la derecha al desmaximizar (preferencia distinta), y **«Mover isla 1 a la derecha AHORA»** como acción inmediata. Las alternativas rápidas que ya existían en el menú de seis puntos se mantienen donde corresponda; la primera opción de ese menú sigue siendo Mostrar/Ocultar Malvina.
- Tamaño inicial suficiente para el contenido más amplio (editor de logo), limitado por el área disponible en pantalla. Cuando una pestaña necesita más espacio, ofrece **desplazamiento interno**, evitando tener que ampliar la ventana para ver opciones. Los botones «Aplicar» y «Cerrar» permanecen visibles **fuera del área desplazable**, al pie.
- **Aplicar** procesa los cambios de las pestañas y deja la ventana abierta, con posibilidad de seguir configurando. **Cerrar** sale del diálogo. Las modificaciones no aplicadas se descartan al abrir otra vez la ventana. La acción «Mover… AHORA» se ejecuta en el acto y no espera Aplicar.
- Si la persona mueve Soledad mientras configuración está abierta, pulsar Aplicar **no la vuelve a alinear sin consentimiento**: la casilla de alineación solo puede producir ese efecto si fue editada expresamente.
- **Isla adicional:** se mencionó como idea futura de interfaz, **pero no está aprobada su implementación ni su comportamiento**. No mostrar todavía botón operativo «Añadir isla», ni añadir isla real, ni renumerar la isla 3 buscadora.

**IMPLEMENTACIÓN EN PR #3 BORRADOR (pendiente de prueba real):** componente nuevo SoledadSettings.qml con TabBar/StackLayout y cinco ScrollView; SmartBarContent.qml centraliza la apertura, transmite las preferencias existentes a los handlers de Qt independiente o KConfig prevista. Las ventanas LogoEditor.qml, AppearanceEditor.qml y SoActivityEditor.qml siguen en el árbol como fuentes anteriores, pero **ya no se abren desde el menú de los seis puntos** ni se instancian en SmartBarContent. La ventana nueva no llama a close() al aplicar. Se debe revisar particularmente que los diálogos de elegir imagen y color funcionen, que las pestañas quepan en distintas resoluciones y que las preferencias se apliquen y conserven.

**VALIDACIÓN PENDIENTE:** probar en CachyOS/KWin/Wayland, siguiendo la guía de prototype/v0.1/README.md. La ventana Qt de prueba no modifica el panel KDE del usuario ni acredita persistencia KConfig real. [Issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1), [issue #5](https://github.com/nicoarg87/plasma-smartbar/issues/5), [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) (borrador).

## 46. Geometría de islas, formatos horizontales y ampliación de configuración (v0.35, 15/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**PEDIDOS CONFIRMADOS DEL MANTENEDOR:** la altura predeterminada 48 px del prototipo no es un límite inamovible; el usuario debe poder elegir **altura general y geometría de cada isla** sin que las expansiones modifiquen ese alto durante el uso. Soledad y Malvina disponen de alto, ancho y radio de esquinas configurables; Soledad conserva el ancho adaptable a las ventanas activas y puede configurar su ancho mínimo. La bandeja, las fichas y SO permanecen en **una sola fila**, expandiéndose horizontalmente hacia la izquierda, y los controles de ventana conservan anclaje independiente.

**Botón SO:** opción cuadrada actual o formatos anchos con **rectángulo recto, rectángulo redondeado, cápsula horizontal y óvalo**. El ancho se ajusta mediante un control específico y no obliga a cambiar altura de barra. Cuando se usa formato horizontal, logo y contorno luminoso toman la geometría de ese formato; en modo clásico se mantienen las cinco máscaras confirmadas (cuadrado/círculo/rombo/corazón/estrella). No se dibujan dos marcos encima. El área de clic y las ayudas deben continuar accesibles.

**Rotación en el editor:** junto a zoom, horizontal y vertical se incorpora una barra de **−180° a +180°**. Imagen estática y **cada cuadro GIF** reciben el mismo giro visual, de modo no destructivo. Se almacena el ángulo por separado de forma, encuadre y escala, con retorno a **0°** mediante Restablecer.

**Nuevo orden de las seis pestañas:**
1. Logo SO (incluye formato y ancho SO, recorte, GIF, zoom y rotación).
2. Contorno (actividad opcional y estado de ventanas).
3. Apariencia (colores/transparencia por isla y fondo).
4. Islas y posición (alto general e individual, ancho mínimo Soledad/ancho Malvina, radio de esquinas, visibilidad Malvina y posición).
5. Autocontracción (SO y bandeja independientes).
6. Acerca de (licencia, nombre, autor y enlaces confirmados).

Cada pestaña editable tiene un **Restablecer** propio: lleva sus ajustes a los valores iniciales (Logo: logo original, forma cuadrada, rotación 0°; Contorno: borde fijo opcional, color y grosor iniciales; Apariencia: colores/opacidad iniciales; Islas y posición: alturas 48/44/44, radios 22/22, anchos automático/52 y posicionamiento inicial; Autocontracción: SO no y bandeja no (ratificación 25/11)). El botón principal **Aplicar** mantiene la ventana abierta y guarda; **Cerrar** cierra. «Mover isla 1 a la derecha AHORA» sigue actuando sin esperar Aplicar. «Acerca de» no tiene Restablecer porque no edita preferencias.

**Acerca de:** presentar **Plasma SmartBar**, autor público **nicoarg87**, correo para consultas **nicoarg87@gmail.com** (confirmado explícitamente por el mantenedor), licencia **MIT** y repositorio oficial `nicoarg87/plasma-smartbar`. Un botón «Enviar una consulta por correo» abre el cliente de correo mediante `mailto:`. Mostrar un aviso visible: **«SIN NINGUNA GARANTÍA»**, aclarando que no se ofrece garantía de comerciabilidad ni de aptitud para un propósito determinado, en la medida permitida por la ley, y vincular el archivo oficial [LICENSE](../LICENSE) con el texto completo de la licencia MIT. **No mostrar referencias ni botones PayPal/Cafecito por ahora**, a solicitud expresa del mantenedor. No exponer más información personal.

**Diferido sin implementación:** nuevos iconos personalizables de bandeja y del agarre, subpestañas anidadas de iconos y opción para añadir isla extra. No redefinir isla 3 ni alterar funciones previas sin aprobación.

**IMPLEMENTADO A NIVEL QML EXPERIMENTAL, NO PROBADO EN CACHYOS TRAS ESTOS CAMBIOS:** `LogoArtwork.qml` (giro foto/GIF y máscaras nuevas), `IslandButton.qml` y `SoActivityOutline.qml` (formas de botón, ancho y contorno), `SmartBarContent.qml` (alto general/geometría de islas), `SoledadSettings.qml` (pestañas, sliders y Restablecer), `main.xml` (valores KConfig), `main.qml` (configuración prevista para plasmoide) y `preview_redimensionable.qml` (configuración de sesión del ensayo). El contenedor Plasma puede controlar el alto del panel y esa integración no se ha validado; no sustituir el panel existente del usuario. Criterios de prueba en `prototype/v0.1/README.md`. Seguimiento en [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3), [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1), [issue #5](https://github.com/nicoarg87/plasma-smartbar/issues/5).

## 47. Opciones de terminación visual y orden de Acerca de (v0.38, 15/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CAMBIOS APROBADOS POR EL MANTENEDOR TRAS PROBAR EL MENÚ:**

**Acerca de:** la información debe aparecer en orden previsible: (1) nombre del proyecto y autor **nicoarg87**; (2) correo de contacto **nicoarg87@gmail.com** y botón para preparar consulta por email; (3) URL del **repositorio oficial GitHub** y botón para abrirlo; (4) explicación de la licencia **MIT**; (5) aviso destacado **SIN NINGUNA GARANTÍA**, incluyendo ausencia de garantía de comerciabilidad y de adecuación para propósito particular, en la medida legal aplicable, y acceso a [LICENSE](../LICENSE). Sin PayPal, Cafecito ni mensajes de donación.

**Forma predeterminada de isla 1 (Soledad):** lado **izquierdo redondeado** y lado **derecho cuadrado/recto**; el botón de **seis puntos** debe ser **cuadrado** inicialmente. Las formas son personalizables: Soledad ofrece redondeada completa, cuadrada completa, redondeada izquierda/recta derecha, recta izquierda/redondeada derecha y punta triangular izquierda opcional (derecha recta); Malvina ofrece las cuatro opciones básicas, con redondeada completa por defecto. Las opciones se ubican en la pestaña **«Islas y posición»** y se guardan por separado en las preferencias. **Restablecer islas y posición** devuelve estas formas iniciales y conserva el funcionamiento habitual de los gestos.

**Botón de bandeja de sistema simulada:** además de la flecha de abrir/cerrar, se puede elegir una presentación **redondeada (inicial)** o **cuadrada**, sin cambiar la función del clic ni los iconos de ejemplo. El agarre puede alternar entre cuadrado (inicial) y redondeado. El reemplazo de flechas, iconos personalizados y submenús internos avanzados **permanece diferido**, al igual que añadir isla extra. Se mantiene el ancho configurable del botón SO, su forma y la rotación de imágenes/GIF.

**Punta triangular izquierda:** se añadió como formato opcional de ensayo. La isla reserva ancho adicional, dibuja el fondo mediante `Canvas` solo cuando esa forma está seleccionada, y mantiene la flecha de bandeja en la zona amplia, fuera de la punta. Es una **implementación experimental** que necesita comprobar tamaño, clics, foco, accesibilidad y desplazamiento sin superponer ni tapar elementos. No se activa por defecto.

**Aspectos técnicos y compatibilidad:** Qt 6.7 introdujo `Rectangle.topLeftRadius`, `topRightRadius`, `bottomLeftRadius` y `bottomRightRadius`, pero Qt 6.8 aún los documenta como tecnología preliminar; los estados de selección y guardado están conectados en `SmartBarContent.qml`, `SoledadSettings.qml`, el visor Qt, el envoltorio Plasma y KConfig. **La existencia de código y los chequeos estáticos NO demuestran funcionamiento en CachyOS/Wayland**. No instalar sobre el panel existente, mantener [PR #3](https://github.com/nicoarg87/plasma-smartbar/pull/3) en borrador e [issue #1](https://github.com/nicoarg87/plasma-smartbar/issues/1) abierto hasta que el mantenedor verifique.

**Prueba reversible:** desde la rama `prototype/v0.1-islas-so`, actualizar con Git y ejecutar `bash prototype/v0.1/probar_ancho.sh`. Comparar forma inicial, opciones cuadradas/redondeadas/mixtas/triangular, botón de bandeja y agarre, arrastre de ida/vuelta, menú de seis puntos, SO/bandeja en una sola fila, seis pestañas y botón Restablecer, sin mover controles de ventana ni cambiar el grosor durante el uso.

## 48. Licencias por separado, logo tropical y ajuste del botón SO (v0.39, 16/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CONFIRMADO POR EL MANTENEDOR:** ratificar el software y la documentación propios bajo **MIT**, sustituyendo la política anterior, sin imponer esa licencia a las imágenes. Imagen tropical con palmera, barra rústica y atardecer producida en ChatGPT autorizada bajo **CC0 1.0** para permitir su uso comercial, reproducción e impresión en productos por terceros, conforme a los derechos disponibles. El archivo original exacto se recibió después y se entrega solo en un **ZIP de prueba local; aún no está incorporado a GitHub**. Ver [Licencias de recursos gráficos](LICENCIAS_RECURSOS_GRAFICOS.md).

**Golden Dog:** suspender la huella/logo como recurso predeterminado o alternativa empaquetada hasta acreditar su origen, licencia y permiso de redistribución. No asumir que el hecho de estar en otra distribución permite copiarla. Durante la espera, el prototipo usa el texto **SO** como opción segura sin reemplazar el archivo tropical ausente por otra ilustración.

**CONFIRMADO PARA LA PRUEBA DE SO:** sustituir controles separados de «forma del recorte» y «formato del botón» por un solo desplegable de forma que incluya **cuadrado, círculo, rombo, corazón, estrella, rectángulo recto, rectángulo redondeado, cápsula y óvalo**. Mantener el ancho configurable en formatos anchos. Agregar al modo de imagen **«Estirar (deformar)»**, junto a «Encajar» y «Rellenar». El estiramiento debe mantenerse con zoom posterior, sin perder los controles de escala/encuadre y sin modificar el archivo original. Aclarar que ampliar una imagen de baja resolución no genera detalle nuevo.

**ESTADO:** implementación en rama experimental `prototype/v0.1-islas-so`, PR #3; **prueba visual/funcional pendiente en CachyOS y en KWin/Wayland**. La imagen tropical exacta requiere recuperación; el logo no verificado queda fuera de los recursos distribuidos. Cambiar el texto de licencia de «Acerca de» a MIT y ofrecer referencia separada a CC0.

## 49. Autoocultamiento de Malvina (16/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**REQUISITO VIGENTE, posterior a decisiones sobre visibilidad inicial:** Malvina permanece **habilitada pero oculta visualmente** por defecto. Reaparece al mantener el puntero durante **600 milisegundos** en su lugar, y vuelve a ocultarse al salir (temporizador de tolerancia de **250 ms**). La apertura del lanzador desde Malvina la mantiene visible mientras se usa. El usuario puede desactivar el autoocultamiento en «Configuración de Soledad» → «Islas y posición»; entonces Malvina queda visible normalmente. El control independiente «Mostrar Malvina» deshabilita/habilita la isla, no el comportamiento al pasar el puntero.

**IMPLEMENTADO COMO PRUEBA QML:** `HoverHandler` pasivo + temporizadores y preferencia persistible KConfig `autoHideMalvina=true` en la rama experimental. No agregar capturadores de clic en un espacio invisible, no desplazar pestañas ni redimensionar ventanas o grosor por el efecto. **PENDIENTE DE VALIDACIÓN:** eventos de ratón y regiones de entrada de Plasma/KWin/Wayland cuando las pestañas de un navegador estén bajo la posición de Malvina; el visor aislado no acredita ese caso real.

## 50. Contorno de actividad SO ajustable (16/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CONFIRMADO POR EL MANTENEDOR:** cuando se elige «Luz que recorre el contorno» en «Configuración de Soledad» → «Contorno», ofrecer tres nuevos parámetros: **velocidad numérica en vueltas/s**, **longitud porcentual de la estela** y **trazo continuo/punteado/guiones**. Velocidad inicial 1,0 vuelta/s (de 0,1 a 3,0, incrementos 0,1, aceptando coma o punto); estela inicial 22 % del perímetro (de 5 a 85 %); estilo inicial continuo. Deben verse en la vista previa, restaurarse con «Restablecer contorno» y guardarse al pulsar «Aplicar», sin cerrar. El borde apagado/fijo, el color y el grosor previos permanecen intactos.

**PRUEBA V0.1:** Canvas con un segmento luminoso que recorre el perímetro de la forma seleccionada y patrones alternados con `Context2D.setLineDash`. Solo se ejecuta el reloj de repintado si la condición con/sin ventanas está habilitada y está activado el efecto de movimiento. Valores conectados al visor independiente y a las claves KConfig `soActivityOrbitSpeed`, `soActivityTrailPercent`, `soActivityTrailStyle`. El tiempo por vuelta y longitud pueden verse aproximados en máscaras geométricas complejas. **No se ha ejecutado Qt en la sesión de esta implementación; probar en CachyOS** y mantener el panel cotidiano intacto.

## 51. Contorno de SO cuando NO hay ventanas (16/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CAMBIO APROBADO Y PRIORITARIO SOBRE EL DISEÑO PREVIO:** cuando **no hay ventanas abiertas**, mostrar **por defecto la luz girando alrededor de SO** para señalar el acceso al buscador de aplicaciones. Al abrir una o más ventanas, la luz **deja de mostrarse por defecto**. Se permiten dos casillas independientes en «Contorno»: «Mostrar contorno cuando NO hay ventanas» (sí, predeterminado) y «Mostrar contorno cuando HAY ventanas» (no, predeterminado). Esto permite invertir la condición, activar ambos estados o ninguno; el efecto «Desactivado» apaga todo. Los modos de borde fijo y luz en movimiento, color, grosor, velocidad numérica, largo de estela y tipo de trazo siguen disponibles.

**INTERACCIÓN:** con 0 ventanas, un clic izquierdo breve en SO abre el lanzador/buscador; con 1+ ventanas abre/cierra el listado de tareas. Se mantienen clic derecho y pulsación sostenida para el buscador. En v0.1 las apps y ventanas son simuladas; abrir una app de muestra no crea una ventana real ni reemplaza la integración KDE TasksModel.

**IMPLEMENTACIÓN:** `IslandButton.qml` selecciona la condición sin cargar el contorno en botones de bandeja/fichas; `SoActivityOutline.qml` repinta solo cuando el estado está habilitado. `SoledadSettings.qml` muestra casillas y vista previa 0/3; `SmartBarContent.qml`, vista Qt, envoltorio de Plasma y KConfig transportan/guardan los dos valores. Nuevas claves `soActivityShowWhenEmpty=true` y `soActivityShowWhenOpen=false`, efecto inicial `soActivityStyle=orbit`. No dar por probado el resultado en CachyOS/Wayland hasta ejecutar la ventana Qt.


## 52. Predeterminados visuales y protección de autoaparición (16/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**SO inicial:** logo tropical suministrado por el mantenedor, formato **cápsula horizontal**, ancho inicial propuesto **96 px**, modo **Estirar** predeterminado; máscara y otros modos siguen editables. La imagen exacta no se vuelve a generar ni alterar y todavía requiere extraer el PNG original del ZIP de la conversación a `assets/so-tropical.png` para usarla en el checkout GitHub. Cualquier versión nueva debe conservar este default salvo cambio autorizado.

**Contorno provisional solicitado para prueba (falta OK final):** orbit, velocidad **1,5 vueltas/s**, grosor **0,75 px**, cola **75 %** del perímetro, patrón **guiones**, sin ventanas prendido y con ventanas apagado. El valor puede ajustarse manualmente y «Restablecer contorno» devuelve los valores de prueba. No confundir prueba solicitada con validación artística final.

**Apariencia inicial:** Soledad oscura, alfa **50 %**. El dictado de color contenía siete cifras hexadecimales; se emplea `#010111` (seis cifras) **provisionalmente**, pendiente de confirmación exacta. Tanto el botón para abrir la bandeja como los iconos de bandeja y el agarre de seis puntos **heredan color y opacidad de Soledad**; cada categoría ofrece un interruptor para usar un color y opacidad personalizados, configurables mediante el selector del sistema. Restablecer vuelve a heredar. No mezclar con los colores independientes de Malvina ni habilitar el fondo continuo sin autorización.

**Protección histórica sustituida el 23/11:** inicialmente se bloqueaba también ante maximización; la regla vigente permite Malvina sobre ventanas normales y maximizadas, y la oculta ante fullscreen real. **Visor QML:** bloqueo ensayable mediante simulaciones de ventana maximizada/pantalla completa. **Plasmoide real:** mientras falta una fuente KWin/Wayland confiable, política de seguridad «estado desconocido → no autoaparición». No afirmar que se resuelve el apilamiento o la transferencia de clics en otras aplicaciones; probar específicamente en CachyOS con juegos/videos, múltiples monitores y estados de fullscreen, sin instalar sobre el panel en uso.


## 53. GIF definitivo en el botón SO (16/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CONFIRMADO:** el recurso animado generado por ChatGPT que aportó el mantenedor (`playa definitiva.gif`) **sustituye al PNG anterior como imagen predeterminada de SO**. Mantenerlo intacto y reproducirlo en bucle dentro del **botón de cápsula horizontal, 96 px de ancho inicial, modo Estirar**. Los gestos y controles del SO ya aprobados no se modifican. Permitir pausa de GIF desde «Logo SO» con el checkbox existente y respetar máscaras, zoom y recorte sin modificar el archivo.

**VERIFICACIÓN DEL ARCHIVO:** GIF 439 × 217 px, 16 cuadros, intervalo 140 ms, bucle ≈ 2,24 s, SHA-256 `a10b34548abae1d3e699d5b92a23f38745b349f9cf73ebc59806fce6f56f5621`. **RUTA** `prototype/v0.1/package/contents/ui/assets/so-tropical.gif`. El código de `SmartBarContent.qml` y `SoledadSettings.qml` debe marcar el archivo predeterminado como GIF animado y elegir `AnimatedImage`, no esperar un archivo personalizado para animarlo. El mismo recurso se preserva **sin transcodificar** en el ZIP de prueba del chat.

**PROCEDENCIA Y DERECHOS:** imagen creada con ChatGPT y seleccionada por el mantenedor; mismo criterio gráfico CC0 1.0 que la imagen tropical previa, sujeto a derechos existentes (software MIT aparte), según [inventario](LICENCIAS_RECURSOS_GRAFICOS.md). No incluir gráficos Golden Dog sin autorización.

**ESTADO DE VALIDACIÓN:** el mantenedor dice que el GIF es funcional en sus pruebas previas; la visualización y reproducción como **nuevo predeterminado** en la versión de la rama aún debe comprobarse en CachyOS después del cambio. No se reemplazó el panel instalado. El recurso binario no ha sido subido a GitHub: hace falta extraer el ZIP local en el checkout.


## 54. Hora y fecha dentro de SO por hover del agarre (16/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**DISEÑO FUNCIONAL:** hover de 180 milisegundos sobre el **agarre de seis puntos**, sin clic, muestra **hora local de 24 horas y fecha** durante tres segundos dentro del botón SO. El GIF animado se sustituye solo mientras aparece el texto y se restaura después. No se modifica la cápsula, grosor, ancho, posición de Soledad ni funciones de clic/arrastre del agarre. La acción se cancela al presionar/arrastrar/abrir el menú.

**EDITOR EN «Logo SO»:** selección de familia tipográfica mediante FontDialog, tamaño de fuente 9–28 px (16 inicial), color mediante ColorDialog (#ffffff inicial) y restablecer tipografía/color. `Aplicar` no cierra y actualiza vista Qt o KConfig según el envoltorio. Implementación en `IslandButton.qml`, `SmartBarContent.qml`, `SoledadSettings.qml`, `main.qml`, `preview_redimensionable.qml` y `main.xml`. Todavía no hay prueba gráfica de esta función en CachyOS.

**DIAGNÓSTICO MALVINA (VISOR):** maximizar la ventana que contiene la maqueta no es una aplicación externa maximizada, de modo que el hover de Malvina debe poder funcionar ahí. Solo los estados «Simular ventana maximizada» y «Simular pantalla completa», o el fullscreen propio del visor, bloquean el auto-hover experimental. El visor muestra la causa cuando está bloqueada. La futura conexión real KWin debe distinguir la ventana del plasmoide de las otras aplicaciones; hasta entonces el applet real bloquea autoaparición por falta de datos fiables.

## 55. Reloj compacto por encima de la fotografía animada (17/11/2026)

> **Registro fechado de la evolución:** sus instrucciones, estados y ejemplos corresponden al corte indicado. Para uso actual aplicar las reglas operativas consolidadas; los requisitos no sustituidos se conservan.

**CORRECCIÓN VIGENTE DEL MANTENEDOR, SUSTITUYE LA PARTE «GIF se sustituye» DE LA SECCIÓN 54:** tras el hover de 180 ms en los seis puntos, durante tres segundos la **hora y fecha deben dibujarse ENCIMA del GIF de SO**, nunca reemplazándolo. El GIF permanece visible y reproduciéndose, sin pausas, borrado, recreación o reinicio de su animación. Al terminar, desaparecen las letras y queda exactamente el mismo GIF en ejecución. No alterar ancho, alto, forma cápsula, estiramiento ni uso del agarre.

**APARIENCIA DEL TEXTO:** valor inicial 11 px (en lugar de 16), fecha aún más pequeña, Sans Serif, blanco, borde de contraste contra la foto; fondo del reloj transparente. Sigue habiendo controles para personalizar la familia, tamaño y color en «Logo SO», y botón de restablecer. Ajustar texto automáticamente al espacio del botón (Qt Quick `Text.Fit` con dimensiones explícitas). KConfig `soClockFontSize` ahora tiene `default=11` pero no anular configuraciones personales existentes.

**PRUEBA PENDIENTE:** ejecutar el visor Qt CachyOS y observar el GIF durante los tres segundos completos para confirmar que no desaparece ni vuelve al primer cuadro cuando termina; comprobar legibilidad, tamaños y cancelación por gesto. Implementación en rama del PR #3, sin reemplazar el panel.

## Arquitectura modular aprobada — 17/11/2026

**DECISION FUNCIONAL:** separar el codigo de Soledad, Malvina, coordinacion general, adaptadores KDE, configuracion y reglas de seguridad para evitar acoplamiento y crecimiento monolitico. Se preservan la geometria, los gestos, la apariencia, los atajos confirmados y la disposicion de islas. La configuracion global sigue teniendo una entrada central, con secciones propias por modulo.

Malvina expone solicitudes al contenedor y no controla ventanas KDE. Su buscador se limita a seleccionar proveedor y solicitar apertura HTTPS mediante una politica compartida de validacion; las URLs web requieren el marcador `{query}`, con consulta codificada. Los sitios de IA se abren sin envio automatico del prompt. La seleccion de navegador especifico y Super+Espacio global siguen pendientes de integracion real KWin/Wayland.

**Implementacion parcial:** `MalvinaIsland.qml`, `MalvinaSearch.qml`, `MalvinaProvidersPage.qml` y `MalvinaUrlPolicy.js` en la rama de prueba v0.1; la division de grandes componentes de Soledad y la comprobacion en CachyOS siguen pendientes. Referencia: [Arquitectura modular](ARQUITECTURA_MODULAR.md).

## Malvina — flujo de teclado confirmado (17/11/2026)

**Confirmado por el mantenedor:** Google es el proveedor inicial. Escribir texto y pulsar Enter busca de inmediato con el proveedor seleccionado. Tab desde el campo de texto enfoca la fila de proveedores Web; Tab sucesivo recorre Google, DuckDuckGo, Yahoo, ChatGPT, Gemini y Claude; Mayus+Tab vuelve hacia atras. Espacio (o clic) sobre un proveedor **solo lo selecciona**, conserva la consulta y devuelve foco al campo de busqueda. Enter desde el campo es la unica accion que ejecuta la busqueda/apertura. La seleccion del proveedor no debe abrir el navegador. El panel de proveedores flota sin modificar la altura de la isla.

**Alcance IA:** Enter abre la pagina del proveedor IA; no envia el texto automaticamente ni afirma hacerlo. Esta limitacion queda pendiente de integracion aprobada. Estado: implementado experimentalmente en `MalvinaSearch.qml`, pendiente de pruebas reales de foco y teclas con Qt/KDE en CachyOS.

## Corrección de navegación por filas de Malvina (17/11/2026)

Tras prueba real del mantenedor, el intento anterior de mover el foco a botones de un Popup Qt con Tab no funcionó: escribió «cerveza» y Tab no seleccionó Web/IA. **Comportamiento confirmado:** Tab 1 resalta fila Web, Tab 2 resalta fila IA, Tab 3 retorna al campo; Mayús+Tab invierte el recorrido; flechas horizontales eligen candidato de la fila; Espacio confirma proveedor y devuelve edición del texto conservado; Enter ejecuta búsqueda o abre el sitio IA. El foco real queda en el campo para evitar interferencias entre Popup y controles. Visualmente se muestra `▶ Web` o `▶ IA` y el proveedor destacado. **Código corregido en rama experimental, todavía pendiente de retest en CachyOS.**

## Malvina — autorización explícita para enviar consultas a IA (17/11/2026)

**CONFIRMADO:** en opciones de Malvina habrá un permiso separado, inicialmente apagado, por cada proveedor de IA compatible (por ejemplo ChatGPT, Gemini y Claude). Antes de aceptar se deberá informar de forma legible qué datos saldrán del equipo, el destinatario concreto, cuándo ocurre el envío (solo al pulsar Enter), limitaciones de privacidad/terceros, y cómo desactivar el permiso. El usuario debe confirmar activamente; no marcar casillas por defecto ni vincular el permiso a la elección del proveedor con Tab/Espacio. Permitir revocación sin tocar configuración del sistema ni pedir `sudo`.

**COMPORTAMIENTO:** con permiso ausente o integración no compatible, mantener el modo actual de abrir el sitio sin transferir automáticamente el texto. El permiso no concede acceso a ventanas, claves, archivos ni privilegios administrativos. No confundir apertura de página con envío, ni API con conversación personal web. Accesibilidad por teclado y mensajes entendibles obligatorios. **Pendiente de implementar interfaz, evaluar APIs/URLs oficiales, persistencia, pruebas y tratamiento seguro de secretos si en el futuro fuesen necesarios.**

## Malvina: buscadores web con IA y sesiones personales en navegador (17/11/2026)

**COMPORTAMIENTO CONFIRMADO:** el usuario escribe, selecciona un proveedor Web o Chat IA con Tab/Espacio y ejecuta la acción con Enter. Un buscador web puede integrar sus propias respuestas IA; no se requiere ni se supone una autorización de Malvina para que el proveedor web procese la búsqueda normal, aunque sí deben respetarse sus condiciones y privacidad. Para una integración de **envío directo al chat**, se requiere previamente autorización informada y revocable por proveedor de Malvina, desactivada por defecto.

Si el sitio solicita autenticación, la persona inicia sesión personalmente en el navegador cuando lo considere necesario; Malvina no maneja credenciales o cookies de sesión. Ni la sesión iniciada ni la autorización de Malvina acreditan automáticamente que exista una URL o API oficial que inicie un mensaje dentro de ese chat web. Cuando no sea compatible, abrir la página sin enviar texto y explicarlo sin prometer capacidades inexistentes. **Pendiente de investigación y pruebas específicas por proveedor.**

## Ayuda contextual del botón lupa Malvina (17/11/2026)

**CONFIRMADO:** al posicionar el puntero sobre la lupa, mostrar ayuda de búsqueda que incluya `Super + Espaciadora`, aclarando provisionalmente `ventana activa` porque el atajo disponible ahora es local a la ventana Qt de prueba. Una vez validado e implementado el atajo global KDE, actualizar esta precisión sin cambiar el gesto o el texto base de búsqueda. Implementado experimentalmente, pendiente retest en CachyOS.

## Malvina — cierre de la búsqueda por clic exterior (17/11/2026)

**CONFIRMADO por el mantenedor:** si Malvina tiene abierto el campo de búsqueda o su panel de proveedores y se hace clic fuera de ambos, deben cerrarse el campo y sus herramientas. Si el autoocultamiento de la isla está activado, Malvina vuelve a ocultarse; si el usuario desactivó el autoocultamiento, la isla queda visible en estado contraído. Los clics dentro del campo y de los proveedores siguen funcionando, y no deben bloquearse las acciones de Soledad u otros elementos. Pulsar Esc conserva el cierre ya existente.

**IMPLEMENTACIÓN experimental pendiente de prueba:** detección pasiva de clic exterior en `SmartBarContent.qml`, cierre por `CloseOnPressOutsideParent` de la ventana flotante de proveedores y cierre al perder actividad la ventana Qt. Un clic sobre una ventana ajena no debe capturarse ni impedir su activación; el comportamiento del panel real en KWin/Wayland sigue pendiente de validación.

## Preferencias operativas de Malvina — permisos IA y navegador predeterminado (17/11/2026)

**IMPLEMENTADO en rama experimental:** la página MalvinaProvidersPage contiene tres casillas separadas de autorización futura (ChatGPT, Gemini, Claude), desactivadas por defecto. Informa destinatario, envío solo al pulsar Enter cuando exista integración verificada, revocación mediante desmarcar y Aplicar, y no acceso a claves, archivos ni permisos sudo. Las opciones se cargan al abrir Configuración y se guardan al Aplicar mediante señales del núcleo, KConfig del plasmoide y preferencias locales del visor Qt. La lista de navegador muestra «Predeterminado del sistema (KDE)», única opción operativa ahora: la selección de un navegador específico requiere integración nativa posterior y la interfaz no debe aparentar que ya funciona.

**LÍMITE EXPLÍCITO:** guardar un permiso no activa envíos; Malvina sigue abriendo la página de IA sin pasar el texto. Esta función fue implementada solo a nivel de preferencias, pendiente de prueba en CachyOS y de evaluar proveedores para envío a chat web. Evitar confundir el navegador predeterminado del sistema con permisos de envío de consultas a IA.

## Malvina — controles de proveedores Web e IA y navegador (17/11/2026)

**CONFIRMADO Y CODIFICADO EN RAMA EXPERIMENTAL:** la página de Malvina, dentro del centro único de configuración, muestra el navegador **Predeterminado del sistema (KDE)**, que es el método actualmente compatible. El selector de navegadores específicos está deshabilitado explícitamente para no simular integración nativa inexistente. La apertura se hace mediante `Qt.openUrlExternally` sin privilegios de sistema.

**BUSCADORES WEB:** Google, DuckDuckGo y Yahoo tienen casillas independientes de habilitación (true de fábrica, para preservar el comportamiento previo). Al deshabilitar uno y pulsar Aplicar, su botón no se puede elegir y no se ejecuta la búsqueda si estaba seleccionado. En Web, Enter envía la consulta a la página del buscador elegido, según sus condiciones.

**CHAT IA:** ChatGPT, Gemini y Claude tienen consentimiento informado individual para un eventual envío directo (false de fábrica). Marcar un permiso y Aplicar **solo almacena una preferencia**, no implementa ni habilita hoy el envío de texto: el comportamiento actual sigue siendo abrir el sitio de IA. Mensaje explícito en la página de opciones. No se capturan cookies, claves ni contraseñas y no se usa sudo.

**PENDIENTE:** pruebas visuales y funcionales en CachyOS, recarga de preferencias locales/KConfig, gestión de todos los buscadores Web deshabilitados, integración opcional de navegador específico, método oficial para chat IA y autorización efectiva antes de cualquier transmisión.

## Primer ensayo experimental de enlaces a ChatGPT, Gemini y Claude (17/11/2026)

**CONFIRMADO:** autorización separada por proveedor en Configuración → Malvina, desactivada por defecto, para preparar la consulta al pulsar Enter; sin `sudo`, sin manejar cookies o sesiones y con login realizado por el usuario dentro del navegador.

**IMPLEMENTADO EN CÓDIGO DE PRUEBA:** `MalvinaUrlPolicy.js` contiene `resolveAiPrefill(index,url,text,autorizado)`. Valida destino HTTPS y solo agrega `?q=` con `encodeURIComponent` a `https://chatgpt.com/`, `https://gemini.google.com/app` y `https://claude.ai/new`. La consulta no se incorpora a URLs personalizadas. `MalvinaSearch.qml` usa los tres permisos persistidos desde `SmartBarContent.qml`. Sin permiso sigue abriendo el sitio sin texto. Elegir por Tab/Espacio no navega ni envía; solamente Enter abre la URL.

**PRECAUCIÓN:** `q` no es una API universal ni garantiza completar el campo. Algún proveedor puede ignorarlo o enviarlo de inmediato. Claude documenta `q` para enlaces de su aplicación de escritorio, que no constituye garantía de equivalencia con el navegador web. Gemini depende de implementaciones web cambiantes y no se confirmó mecanismo oficial público estable. ChatGPT también requiere comprobar el efecto real. La advertencia de privacidad aparece en la configuración. **SIN PRUEBA Qt/CachyOS luego del cambio**; no declarar funcionalidad estable. [Fuentes Claude](https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link) y [Gemini](https://support.google.com/gemini/answer/13275745).

## Gemini web — comportamiento tras fallo reportado (17/11/2026)

**Confirmado:** la persona puede mantener o retirar permiso específico Gemini desde opciones de Malvina. **Probado con fallo:** `https://gemini.google.com/app?q=...` no precarga la consulta en su prueba CachyOS. La URL web con `q` no cuenta con soporte oficial estable documentado; por eso la política experimental desactiva la inclusión de texto para Gemini, aun si existe permiso, hasta hallar un mecanismo verificado. Enter sobre Gemini abre solo su página, como antes, con login a cargo del usuario. Esto no afecta el funcionamiento de buscadores web con IA propia.

**Implementado sin probar nuevamente:** la pantalla avisa la limitación y la política garantiza que no se adjunta texto al enlace Gemini. **Pendiente:** una vía de integración web fiable y aprobada. Evitar extensiones ajenas o permisos amplios como requisito obligatorio.

## Claude con cuenta iniciada — comportamiento validado (17/11/2026)

**Resultado de prueba del mantenedor:** la integración experimental `?q=` de Claude desde Malvina funciona después de que la persona se registra/inicia sesión en Claude en su navegador. Al usarla sin sesión, el servicio puede solicitar autenticación. No se debe exigir contraseña a Malvina ni otorgarle permisos de sistema; la cuenta se gestiona en la web del proveedor. El permiso de Malvina sigue siendo explícito, individual y revocable. Esta prueba positiva no garantiza funcionamiento futuro ni acredita cómo actúa Claude ante la consulta (precarga o envío automático). **Estado: probado en un entorno real, aún experimental**.

## Nombres descriptivos editables de enlaces Web e IA (17/11/2026)

**CONFIRMADO:** en opciones de Malvina, cada proveedor Web (Google, DuckDuckGo, Yahoo) y chat IA (ChatGPT, Gemini, Claude) presenta dos campos diferentes: «Nombre visible» y dirección URL. El nombre es decidido por el usuario, con nombre existente como valor inicial, máximo de 48 caracteres y no vacío; al aplicar se valida. Las filas de proveedores muestran ese nombre personalizado. Cambiar el nombre no cambia la URL, el permiso, el servicio o el comportamiento de la búsqueda. La asignación de autorizaciones permanece por identificador interno, no por etiqueta.

**IMPLEMENTADO EN RAMA EXPERIMENTAL:** propiedades de nombres y persistencia conectadas entre MalvinaProvidersPage, SoledadSettings, SmartBarContent, MalvinaSearch, main.qml/KConfig, main.xml y visor independiente con ajustes locales. **PENDIENTE PRUEBA REAL QT/CACHYOS:** editar nombre, aplicar, seleccionar con Tab, reiniciar visor y comprobar persistencia sin romper URL o autorización. No se agregaron ni eliminaron proveedores mediante esta modificación.

## Malvina — edición larga, borrado y estado del cursor (17/11/2026)

**Confirmado por el mantenedor:** el texto del campo de búsqueda se ve centrado verticalmente, con tipografía legible y proporcionada. Al extremo derecho, una X borra toda la consulta. `Mayús + Enter` agrega un salto de línea sin buscar; pegar texto largo debe permitir verlo y editarlo extendiendo **solo el editor hacia abajo**, sin variar la altura de la isla. Enter desde el editor ejecuta la consulta completa (incluye saltos de línea) contra Web o IA con sus permisos ya definidos. El editor flotante tiene altura limitada y desplazamiento vertical.

**Nuevo criterio de foco:** mientras Tab/Mayús+Tab navega por filas Web/IA, el cursor de texto no titila; la selección activa se resalta. Al confirmar un proveedor con Espacio o clic, el cursor retorna al editor correspondiente. La selección por sí sola no ejecuta búsqueda.

**Implementado experimentalmente en MalvinaSearch.qml:** campo de una línea con fuente normal de 14 px y centrado vertical; botón X; editor flotante TextArea multilínea con límite de altura aproximado de 220 px y scroll; activación por Mayús+Enter, pegado de texto muy largo o saltos de línea; control de visibilidad del cursor según estado de navegación; texto compartido entre campo y editor. **Pendiente de pruebas QML/CachyOS:** tamaño y alineación en diversas escalas KDE, clic exterior, transferencia de foco al editor, Enter/Mayús+Enter, Tab, espacio y texto largo, superposición de ambos popups y recorte del visor. No cambiar grosor de barra ni redistribuir Soledad.

## Corrección de UX Malvina: un único campo expansible y X visible (17/11/2026)

**FALLO REPORTADO:** la versión previa creaba un segundo recuadro emergente de edición al pulsar Mayús+Enter, complicaba la selección Web/IA y la X no aparecía. **REQUISITO CONFIRMADO:** siempre debe existir un **único campo de escritura**: se ensancha a la derecha cuando el contenido lo requiera, hasta aproximadamente media pantalla y sin invadir Soledad, y crece hacia abajo cuando hay nuevas líneas o texto largo. La isla conserva grosor. El mismo campo preserva el texto y el foco durante elección Web/IA por Tab, Espacio/clic y Enter. La X debe estar **dentro del extremo derecho del campo**, visible con texto y borrar todo.

**IMPLEMENTACIÓN EXPERIMENTAL:** eliminados `editorPopup`, `longInput` y el doble editor; `MalvinaSearch.qml` ahora utiliza un único `QQC2.TextArea` en `ScrollView`, dentro de una superficie que aumenta altura hacia abajo y mantiene su anclaje en la isla. `Mayús+Enter` inserta salto de línea en el mismo control, Enter ejecuta; Tab cambia de sección y oculta cursor; Espacio/clic restaura edición. La X está superpuesta a la derecha del mismo campo. Ancho máximo proporcionado por `SmartBarContent.qml` según media ventana hasta 520 px; el límite evita invadir Soledad y acota crecimiento. Se ajustó detector de clic exterior a altura real del editor y política de popup de opciones para no cerrar al clicar en la extensión del campo.

**NO PROBADO EN CACHYOS TRAS CORRECCIÓN:** verificar QML, edición, X, anchos, desbordamientos, selección y teclas. El comportamiento de foco/clic y geometría real en KWin/Wayland sigue pendiente de validación.

## Un solo campo expandido debe recibir todos los clics (17/11/2026)

**REQUISITO CONFIRMADO por prueba negativa:** al abrir la lupa y empezar a escribir, el mismo campo se amplía hacia la derecha aproximadamente hasta el límite de media ventana disponible, sin invadir Soledad; al agregar renglones con Mayús+Enter, el editor crece hacia abajo y toda su superficie recibe clics, foco y selección, sin transparencias interactivas ni clics transferidos al fondo. No se agrega una segunda área de texto. La X permanece visible al escribir.

**IMPLEMENTADO SOLO COMO PARCHE EXPERIMENTAL:** se conserva un único `TextArea` en `MalvinaSearch.qml`, pero su contenedor interactivo se aloja en un `QQC2.Popup` no modal anclado sobre el espacio del campo original (no es otro editor). Esto permite capturar clics fuera de los 34 px de la isla sin aumentar el grosor de la barra. La expansión horizontal usa el máximo disponible al escribir y reserva espacio para engranaje/lupa; los controles Web/IA continúan debajo. **Pendiente validar visualmente y con clics en CachyOS.**

## Malvina: ordenar filas y proveedores con arrastre (17/11/2026)

**CONFIRMADO:** el usuario puede arrastrar Web/IA verticalmente para decidir cuál fila aparece arriba, y mover horizontalmente Google/DuckDuckGo/Yahoo o ChatGPT/Gemini/Claude dentro de su propia fila. La posición superior y la primera opción disponible a la izquierda constituyen la **prioridad por defecto para cada nueva búsqueda**. Tab navega primero la fila superior; las flechas recorren sus opciones; Espacio confirma selección provisional, Enter ejecuta. Al abrir una nueva búsqueda se restablece la prioridad definida en opciones, sin borrar el texto del campo por este solo motivo. Si el primer buscador Web está deshabilitado, se usa la siguiente opción habilitada de esa fila; la lista de orden no cambia los permisos.

**IMPLEMENTADO EXPERIMENTALMENTE:** `MalvinaSearch.qml` usa órdenes estables `webOrder`, `aiOrder` y `webFirst`, reordena mediante `DragHandler` sobre los botones y permite invertir fila al clicar su rótulo; valida que cada orden contenga exactamente los tres IDs esperados. `MalvinaProvidersPage.qml` incorpora inversión accesible desde preferencias e informa prioridad. `SmartBarContent.qml` comunica cambios a KConfig o visor, `main.qml`/`main.xml` y `preview_redimensionable.qml` guardan el orden; `SoledadSettings.qml` recibe estado y permite aplicar la inversión. La selección sigue basada en los identificadores y no en etiquetas, para preservar seguridad y consentimiento.

**PENDIENTE:** validar arrastre Qt en CachyOS, umbral de arrastre, colisión con clic, posición visual, persistencia tras reiniciar, Tab tras invertir y ancho/filas en distintas escalas; no se instaló panel KDE.

## Malvina: hasta diez proveedores visibles por fila, listado completo o compacto (17/11/2026)

**CONFIRMADO:** desde Configuración Malvina se añaden proveedores con nombre descriptivo y URL HTTPS. Se admiten hasta **diez Web** y **diez IA** visibles simultáneamente, contando los originales y los personalizados. No se exige un mínimo de tres: el usuario puede ocultar/restaurar los originales y quitar los que añadió. Si deja una IA o un buscador, solo aparecen esas opciones. Si no queda ninguno, Enter no debe iniciar navegación externa. Ocultar la isla completa se gestiona exclusivamente desde preferencias de Soledad.

**PREFERENCIA DE LISTADO:** IA tiene predeterminada la **fila horizontal completa**, que ajusta la anchura de cada ficha al espacio de la ventana disponible; alternativamente, la opción «lista recortada con desplazamiento horizontal» muestra fichas a tamaño fijo y scroll horizontal. Las Web se muestran también en una fila. No cambiar la altura de la isla ni añadir líneas de fichas dentro de una categoría. Las fichas de proveedores emplean `IslandButton` y las preferencias del marco de las fichas Soledad, separando sus acciones y la política de consentimiento.

**IMPLEMENTADO EN RAMA EXPERIMENTAL:** `MalvinaSlots.js` administra IDs estables, hasta diez visibles, orden, ocultos y URLs validadas; `MalvinaProvidersPage.qml` ofrece alta, edición, eliminación, mostrar/restaurar y modo IA completo/compacto; `MalvinaSearch.qml` renderiza listas dinámicas y conserva selección/orden por IDs, sin heredar permisos de IA a proveedores nuevos. `SoledadSettings.qml`, `SmartBarContent.qml`, `main.qml`/`main.xml` y `preview_redimensionable.qml` transmiten y persisten dichas preferencias. Archivo de prueba `test_malvina_slots.cjs` creado. **SIN PRUEBA EN CACHYOS NI EJECUCIÓN DOCUMENTADA DE TESTS**; issue [#12](https://github.com/nicoarg87/plasma-smartbar/issues/12).

**Pendiente:** verificar barra flotante visual completa con 10 IA, modo compacto y scroll real, arrastre entre posiciones, edición, ocultar/restaurar, tamaño de ventana pequeño, guardado como estética favorita y carga tras reinicio. No usar API o automatización insegura para chats nuevos.

## Fondo del editor y botones de Malvina (17/11/2026)

**Confirmado:** al modificar los colores/degradado/opacidad de Malvina y pulsar Aplicar, tanto isla como campo de escritura deben reflejar esa apariencia. Antes, el campo usaba un azul fijo y los botones Qt tenían relleno propio. Ahora el campo toma las propiedades cromáticas de Malvina; engranaje y lupa tienen fondo normal transparente y selectores independientes de forma «Cuadrado (inicial)» o «Redondo» en Configuración de formas. Los valores se guardan en KConfig y en preferencias locales/favoritas del visor. Mantener un solo editor, X, desplazamiento y altura de isla fija. **Sin prueba Qt/CachyOS tras los cambios.**

## Estilo coincidente de isla y campo de búsqueda Malvina (17/11/2026)

**CONFIRMADO:** el **campo único de búsqueda** comparte la apariencia configurable de Malvina: color, opacidad, degradado, dirección y también **forma/radio de sus esquinas**. La forma del propio campo sigue la forma seleccionada para la isla (cuadrada, redondeada o esquinas mixtas); engranaje y lupa conservan sus selectores de forma individuales. No se añade un segundo recuadro de escritura. El cartel de la lupa debe ser compacto y desaparecer con el buscador expandido; el foco permanece indicado sin un borde celeste dominante.

**IMPLEMENTADO en rama de prueba; no probado aún en CachyOS.** Validar formas, gradientes, tamaños y cambios después de Aplicar, sin afectar a Soledad.

## Malvina: personalización de botones y respiración de gradiente (17/11/2026)

**FORMAS CONFIRMADAS Y PROGRAMADAS EN RAMA:** dos selectores independientes para engranaje y lupa: Cuadrado (inicial), Cuadrado con esquinas redondeadas, Circular y Cápsula. Los botones de 34×32 px usan un radio adecuado a cada silueta y borde fino visible sin ocultar el fondo. Se reutiliza lenguaje visual de Soledad donde corresponde; formas de recorte complejas de SO todavía no están adaptadas a estos controles pequeños.

**COLORES:** Malvina ya permite escoger tono principal, segundo tono de degradado, dirección y opacidad. En Apariencia → Malvina se añadió «Copiar colores y degradado de Soledad a Malvina», que copia los valores actuales una vez; después pueden editarse independientemente. Al aplicar, isla y campo de escritura reciben color y gradiente.

**RESPIRACIÓN:** nueva casilla «Sincronizar respiración del degradado de Malvina con SO», visible cuando el degradado de Malvina está activado. Usa fase/velocidad de Respiración luminosa de SO y slider propio de intensidad 0–100%; se aplica sin modificar la sincronización de Soledad. La variación implementada modula la opacidad del gradiente, como el mecanismo ya establecido para Soledad, no intercambia cromáticamente los tonos. El efecto requiere SO en modo respiración y condiciones de actividad correspondientes; no se activa solo por marcar casilla. Se guarda junto a los ajustes de favoritos del visor y KConfig. **Código no probado en CachyOS.**

## Figura editable de la isla Malvina con opciones de Soledad — 17/11/2026

En Configuración → Geometría de las islas → Forma de Malvina, se ofrecen seis figuras: **Redondeada (inicial)**, **Cuadrada**, **Izquierda redondeada / derecha recta**, **Izquierda recta / derecha redondeada**, **Punta triangular izquierda / derecha recta** y **Cápsula**. Las formas redondeadas y mixtas admiten ajuste de radio mediante «Esquinas Malvina»; el deslizador no aparece en cuadrada, punta triangular ni cápsula, ya que su radio es fijo/no corresponde. La forma se guarda junto a otros parámetros de geometría y en «Guardar estética favorita» del visor.

La punta triangular comparte la forma de referencia de Soledad, reservando la esquina estrecha para no alojar botones o entradas de texto en el vértice. Las opciones de colores, transparencia, degradado y respiración siguen activas. El campo de escritura comparte la forma cápsula y las esquinas existentes; con punta triangular se mantiene funcionalmente redondeado para evitar recortes del texto hasta validación de una geometría específica. **Implementado en rama experimental; no probado en CachyOS.** No incluye figuras complejas del botón SO como estrella/rombo/corazón.

## Guardado fiable y restauración de preferencias (18/11/2026)

**Requisito confirmado:** cada modificación en las opciones de Malvina/Soledad debe persistir con «Aplicar» y «Guardar estética favorita», incluso al actualizar la rama y relanzar el visor. Se mantiene el almacenamiento Qt Settings ya utilizado para `appearanceV1` (últimos ajustes) y `favoriteSoledadV1` (favoritos explícitos), sin borrarlo ni introducir valores inventados. El usuario no necesita pegar una lista de opciones en el chat para mantener el estado; los datos permanecen locales.

**Corrección experimental:** el visor omitía los manejadores de cambio para **24 propiedades nuevas de Malvina**: orden de proveedores, altas/bajas, visibles, nombres, permisos, formas de controles y respiración. Ahora cada cambio reinicia el autoguardado. «Aplicar» también emite una señal tras actualizar todos los valores para guardarlos en ese momento; cerrar el visor fuerza el último guardado. `SoledadSettings.applyChanges()` dejó de bloquear todas las opciones por una URL/nombre de proveedor inválido: en ese caso sí guarda la apariencia y otras preferencias, señala la corrección pendiente de URL/nombre, pero no escribe esas URL/nombres inválidos.

**Sin comprobación en CachyOS:** probar primero «Guardar estética favorita» antes de cerrar un visor antiguo con ajustes aún presentes en pantalla; después actualizar Git, relanzar, cambiar formas/colores, Aplicar, cerrar/abrir, comprobar preferencia y restauración de favorito. No tocar panel KDE instalado.

## Predeterminada personal del visor (18/11/2026)

En el visor experimental, «Fijar actual como predeterminada» captura todos los parámetros actualmente elegidos (Soledad, Malvina, colores, geometrías, gradientes, Web/IA, permisos y orden), guardándolos en Qt Settings local bajo `personalDefaultV1`. «Restaurar predeterminada» vuelve a esa instantánea sin borrar la estética favorita (`favoriteSoledadV1`). «Aplicar» y cierre siguen guardando último estado (`appearanceV1`); el reinicio recupera último estado, no fuerza la predeterminada personal por encima de cambios más recientes. Para establecer los valores del usuario como defaults globales públicos en GitHub es necesario que el usuario proporcione la configuración local, no inferirla a partir de capturas. **No probado en CachyOS**.

## Menú de configuración reorganizado — 18/11/2026

La ventana se titula «Plasma SmartBar · Configuración» e incluye una navegación lateral desplazable, con tres grupos. **SOLEDAD · Isla 1:** Logo e imagen SO; Efectos luminosos SO; Fichas de ventanas. **MALVINA · Isla 2:** Buscadores Web e IA; Figura y tamaño Malvina; Colores Malvina. **COMPARTIDAS:** Posición y geometría; Comportamiento; Colores Soledad y fondo; Ayuda. Los accesos saltan a las páginas existentes para conservar señales de Aplicar, bindings, KConfig, Qt Settings y estética personal/favorita. Dentro de Geometría se diferencian encabezados para figura de Soledad, figura/controles de Malvina y controles compartidos. Los nombres de subpestañas indican qué sección modifican.

**Corrección del editor:** ScrollView y TextArea del buscador de Malvina ahora usan fondo transparente para que la forma del fondo del Popup, su degradado y el extremo derecho redondeado no queden ocultos por estilos rectangulares de Qt. Es una corrección de superficie, no añade editores ni cambia comportamiento. **Estado: codificado en rama experimental, pendiente de probar en CachyOS**, especialmente navegación en ventana pequeña, acceso directo al selector de forma, clics, foco y radios de esquina.


## Modificación aprobada del sistema de paletas del GIF — 19/11/2026

La función de elección de colores se rehace a petición explícita del mantenedor. **Entrada:** el GIF/imagen instalado como logo del botón SO. **Acción:** botón «Analizar GIF y mostrar tres colores» que lee un fotograma representativo en Canvas 64×64 y agrupa píxeles cromáticos por tono/luminosidad para presentar hasta tres colores frecuentes (no inventar colores faltantes, no confundir sugerencia con aplicación). **Interacción:** cada muestra tiene selector de color, HEX editable y botón Copiar; puede elegirse como primer o segundo color de la isla seleccionada. El usuario puede editar libremente los códigos HEX para Soledad y Malvina, intercambiar valores mediante copiar/pegar, activar/desactivar el degradado y elegir cualquiera de las cuatro direcciones. **Aplicar** guarda los valores reales seleccionados y no altera la otra isla. El color y efecto luminoso de SO se configuran por separado.

El antiguo flujo «Derivar fondo del contorno» se retira del editor de degradados, y «Crear automáticamente desde el logo SO» deja de cambiar ambas islas sin elegir muestras: ahora conduce al selector explícito. La respiración puede mantenerse habilitada sin obligar a activar el degradado. Los JSON de Atardecer, Noche y Personalizado, `appearanceV1`, la favorita y predeterminada local se conservan; la nueva edición no migra ni borra las preferencias previas.

**ESTADO:** codificado en la rama experimental; **no probado gráficamente en CachyOS**. Test de extracción `prototype/v0.1/tests/test_palette_extractor.cjs` y validación funcional detallada en [issue #15](https://github.com/nicoarg87/plasma-smartbar/issues/15). No fusionar a main ni modificar el panel real sin pruebas.


## Selección de 2 o 3 tonos del GIF en el degradado (19/11/2026)

Por decisión expresa del mantenedor, se corrige el flujo de paleta: **Analizar GIF** ofrece hasta tres colores y selecciona automáticamente **los dos primeros como colores activos** del degradado de la isla desde la que se abrió el análisis, con degradado activo y modo de **2 colores predeterminado**. El usuario puede sustituir cualquiera de los destinos por tono 1/2/3 desde selectores compactos, editar cada muestra, copiar/pegar HEX, modificar valores manuales, elegir **3 colores** opcionalmente y mantener cuatro direcciones. En el modo de tres colores se pinta: inicio = color 1; centro = color 2; final = color 3. La muestra de degradado del editor se ve al 100 % para distinguirla de la transparencia real. La edición de un tono de la paleta que esté ya seleccionado actualiza los colores activos correspondientes de esa isla, no de la otra. Solo «Aplicar» persiste valores, sin regrabar favoritos ni temas; luz SO independiente.

Se mantienen los dos colores existentes de perfiles previos; las nuevas claves de tercer color y recuento por isla son opcionales con defecto 2. La ruta abarca Soledad (normal y punta), Malvina (normal y punta), subpaneles, launcher, buscador, KConfig y persistencia del visor. Es una **implementación experimental pendiente de prueba gráfica en CachyOS**, ver [issue #15](https://github.com/nicoarg87/plasma-smartbar/issues/15).


## Menú compacto y respiración integrada en colores — 19/11/2026

La lista de accesos a **Soledad** queda: Anchura SO, Logo SO, Efectos luminosos, Color y transparencia, Figura y tamaño, Cajón y ventanas, Launcher y botón SO. «Anchura SO» tiene su editor propio al principio; se quitó su control duplicado del editor de recorte. Se quitaron los enlaces «DEGRADADO SOLEDAD» y «DEGRADADO MALVINA»; sus controles se conservan en el mismo scroll de «Color y transparencia» de cada isla. También se quitaron los botones internos «Color y opacidad / DEGRADADO / Respiración y fondo» de esas islas: ahora aparecen juntos opacidad, paleta GIF, 2/3 colores, dirección, respiración, intensidad y velocidad. El fondo continuo y los botones compartidos siguen en General.

Al habilitar un degradado, la respiración se activa por defecto en instalaciones nuevas con **sincronización SO activada**; no se bloquea por ventanas cerradas ni por efecto luminoso seleccionado. La velocidad sincronizada usa la del botón SO; cada isla puede regular la intensidad propia, desacoplar la sincronización y elegir velocidad de 0,1 a 3 ciclos/s sin modificar la luz SO ni la otra isla. En el estilo de logo «Respiración», el contorno puede compartir la fase del reloj común. Las superficies de Soledad, Malvina, buscador y subpaneles heredan los factores que ya se transmiten desde `SmartBarContent.qml`. El factor de intensidad de fondo dejó de multiplicarse por `soActivityPulseDepth`; está limitado a una amplitud del 65 % para no perder completamente el relleno. El reloj se detiene cuando no hay respiración visible o intensidad mayor que cero.

**Compatibilidad:** propiedades KConfig/Qt Settings nuevas `soledadGradientBreathingEnabled`, `soledadGradientBreathingSpeed`, `malvinaGradientBreathingEnabled`, `malvinaGradientBreathingSpeed`; se conservan los campos existentes de sincronización e intensidad y los favoritos/temas previos, sin migraciones destructivas. Al aplicar Atardecer o Noche no se fuerzan interruptores de respiración contra la instantánea guardada. Nueva prueba `prototype/v0.1/tests/test_breathing_menu.cjs` y tests previos. **No probado gráficamente en CachyOS.**


## Botón de inicio SO y valores iniciales de transparencia — 19/11/2026

La configuración lateral de Soledad comienza con **«Botón de inicio SO»** (logo y anchura unificados), seguida de **Efectos luminosos**, **Color y transparencia**, **Figura y tamaño**, **Cajón y ventanas**, y **Launcher y botón SO**. El editor «Logo y ancho» tiene la anchura de SO y vista previa de la imagen dentro de la misma pantalla; no queda una entrada de menú separada ni se duplica el slider. En el final de «Color y transparencia» de ambas islas, el botón **«Ir a Efectos luminosos → Brillo y respiración SO»** lleva directamente al subapartado 3 («Brillo y respiración»). Ahí se regulan intensidad del brillo, difusión, velocidad en ciclos/s, **duración en ms por ciclo** y profundidad 0–100 % de la respiración luminosa. Si no está activada la respiración del SO, se ve un botón claro para habilitar el estilo; la respiración de la isla conserva sus controles propios separados.

Se ajustó el `ScrollView` de los paneles para mantener barra vertical siempre visible y ancho útil reservado; en la paleta GIF las muestras se distribuyen en `GridLayout` adaptable, y las filas de selección del degradado se desdoblan para que los campos HEX y botones no sobrepasen el margen ni queden debajo del scroll. Mantener el modo de dos tonos por defecto y el tercero opcional.

Por aprobación explícita, el **valor inicial/fallback de opacidad** para Soledad, Malvina, launcher, panel Web/IA y fondo continuo opcional es **0.7** (70 % visible, 30 % transparente), sin forzar que se active el fondo opcional ni que los paneles flotantes tengan opacidad personalizada activada: heredan la de su isla. Los valores KConfig/Qt Settings preexistentes del usuario prevalecen. La configuración completa exacta que modificó el mantenedor en CachyOS **no se puede inferir desde GitHub**; se captura de forma local usando «Fijar actual como predeterminada» en el visor (`personalDefaultV1`), y «Restaurar predeterminada» para volver a ella.

**Estado técnico:** cambios codificados en rama `prototype/v0.1-islas-so`, validación estática PASS con cuatro pruebas de regresión; **pendiente prueba visual KDE/Qt en CachyOS**, sin instalar ni alterar el panel existente. Ver [issue #15](https://github.com/nicoarg87/plasma-smartbar/issues/15).


## Reagrupación final del botón SO y licencias — 19/11/2026


Aprobación del mantenedor que prevalece sobre descripciones anteriores: en el lateral de Soledad primero aparece **«Launcher y botón SO»**, luego **«Botón de inicio SO»** y después **«Color y transparencia»**, **«Figura y tamaño»** y **«Cajón y ventanas»**. El botón de inicio tiene dos **subpestañas visibles**: «Logo, ancho y texto» y «Efectos luminosos SO»; el contorno, el brillo y su respiración no son otra sección lateral. Se conservan los controles de estados, luz móvil, brillo y duración del pulso; un botón dentro de los efectos abre directamente «Color y transparencia → Degradado y respiración de Soledad». El botón inverso en color abre «Botón de inicio SO → Efectos luminosos → Brillo y respiración». Así no se mezclan velocidades de respiración del fondo con la del contorno.

Se amplió el ancho inicial del centro de configuración hasta **1180 px cuando cabe**, con mínimo dependiente del espacio de pantalla (hasta 850 px), y margen interior de **32 px** respecto al ancho disponible de los ScrollView. La fila inicialmente saturada de color / paleta GIF / HEX / Copiar se repartió en filas más cortas; el selector de tres tonos conserva diseño adaptable. **No se presume que todos los escalados de KDE estén verificados**: comprobar desplazamiento, capacidad de pulsar Editar y Copiar, y ventanas pequeñas.

**Licencia vigente del software y documentación propios: MIT**, incluido `KPlugin.License`. **Recursos GIF originales del botón SO creados por ChatGPT y aportados por el mantenedor: CC0 1.0 Universal**, respetando derechos y procedencia individuales, sin incluir recursos ajenos. Los binarios exactos de GIF siguen sujetos a verificación de inclusión en GitHub.

**Código:** [0274f6d](https://github.com/nicoarg87/plasma-smartbar/commit/0274f6dcc6f70a274ff7f336f40f80adc036cc5c), [6b4c3c2](https://github.com/nicoarg87/plasma-smartbar/commit/6b4c3c23ac3ff1aaa1d27f5843877d050433a384) y [test c9c59a9](https://github.com/nicoarg87/plasma-smartbar/commit/c9c59a957178226ac54d00aa8a2b6466a7a5e19f). **Implementado en rama experimental; prueba visual en CachyOS pendiente.**


## Isla y launcher y línea SO con respiración independiente — 19/11/2026

Por decisión posterior del mantenedor, el primer menú de Soledad se llama **«Isla y launcher»**. Desde ese menú se accede directamente a **Posición de la isla en la barra** (preferencias compartidas de colocación) y a **Figura y tamaño de Soledad**; conserva acciones SO, orden y opciones del launcher. **«Botón de inicio SO»** permanece como segundo menú y agrupa todas las opciones del logo y de sus efectos luminosos.

En **Botón de inicio SO → Efectos luminosos**, el primer apartado visible es **«Brillo y respiración»**. La línea que rodea al logo dispone de su propia velocidad (0,1–3 ciclos/s y ms por ciclo), profundidad de pulso 0–100 %, brillo exterior y difusión. Para nuevas configuraciones, la respiración es el estilo inicial y comienza a **0,3 ciclos/s**, sin forzar cambios sobre preferencias locales guardadas.

El degradado y paneles de Soledad/Malvina usan velocidades independientes **por defecto para configuraciones nuevas**. En la pantalla de la línea SO se ofrece un control para **sincronizar ritmo e intensidad del degradado Soledad con la línea** en un clic y otro para desvincularlo. En Color y transparencia, cada isla conserva la opción de compartir solo ritmo; Soledad tiene además opción de copiar profundidad de pulso (`soledadGradientSyncIntensity`) sin sobrescribir su intensidad guardada. La intensidad se obtiene de `soActivityPulseDepth` (profundidad de respiración) solo con opt-in; no se utiliza el brillo exterior de la línea como intensidad de fondo. Nada de esto cambia colores, opacidades, tamaño de barra ni GIF.

La nueva preferencia está conectada en `SoledadSettings.qml`, `SmartBarContent.qml`, `preview_redimensionable.qml`, `main.qml` y `main.xml`. Las preferencias Qt Settings `appearanceV1`, `favoriteSoledadV1`, `personalDefaultV1` y los temas mantienen compatibilidad: si una instantánea anterior no tiene esta clave, se usa su valor existente/predeterminado, no se borran otras opciones. Los defaults antiguos guardados de sincronización se respetan.

Código experimental, validación estática de navegación y persistencia positiva; pendiente verificación visual del contorno y gradientes en CachyOS, especialmente independencia de velocidades, interruptores de sincronización y reapertura.


## Solución del bloqueo de velocidad del degradado — 19/11/2026

**Causa técnica demostrada en el código anterior:** la velocidad del degradado de Soledad/Malvina estaba deshabilitada cuando `GradientSyncBreathing` seguía activado (perfiles antiguos restaurados); «Igualar intensidad de línea SO» era otra casilla, por lo que apagarla no habilitaba velocidad. La etiqueta mostraba entonces el valor de velocidad de SO (p. ej., 0,2 ciclos/s) mientras el deslizador quedaba inactivo. También se había escondido la velocidad de la línea SO al final de la página de efectos, limitada a `effectStyle=breathe`.

**Corrección operativa:** «Color y transparencia → Respiración del fondo y los menús → Velocidad propia del degradado» ofrece deslizador y botones ± **siempre operativos**. Modificarlos ejecuta `setIndependentGradientSpeed(target,speed)`, deja `GradientBreathingEnabled=true`, `GradientSyncBreathing=false` y, en Soledad, `GradientSyncIntensity=false`. La velocidad local guardada del degradado se conserva hasta que el usuario la edita; no se sobrescriben colores/opacidad ni la velocidad de la línea. Un texto informa cuál ritmo está activo y si seguía sincronizado. Para igualar ritmo o intensidad, las casillas siguen disponibles.

**Línea SO:** «Botón de inicio SO → Efectos luminosos → Brillo y respiración» muestra **primero** velocidad 0,1–3 ciclos/s y duración aproximada por ciclo (ms), además de **intensidad del pulso** con deslizador y ±. Ajustar cualquiera activa `breathe` y `allowMotion` en la vista de edición. La **vista previa del contorno** actualiza instantáneamente velocidad e intensidad y recalcula la muestra; la configuración efectiva de SmartBar sigue guardándose al pulsar Aplicar. Se presenta casilla de **Mostrar la línea SO cuando hay ventanas abiertas** para evitar confundir una opción de visibilidad apagada con una animación que no responde. Sincronizar o desvincular degradado sigue siendo opcional.

**Navegación:** el enlace de Efectos luminosos hacia degradado ejecuta `showSoledadGradientBreathing()` y desplaza el editor al apartado correspondiente, no a la cabecera distante. El usuario puede seguir editando sus colores y temas sin perder preferencias anteriores.

**Estado:** rama experimental [7ac071b](https://github.com/nicoarg87/plasma-smartbar/commit/7ac071bf32ad60d94cf9e7c4a091384b64d14394); regresión V8 basada en código y funciones JS de QML, 275 comprobaciones en total PASS; **prueba QML/CachyOS y usabilidad pendiente**.


## Guía vigente: Botón de inicio SO y acciones de Cancelar/Aplicar (19/11/2026)

**Navegación definitiva en Soledad**: «Isla y launcher» es el primer acceso; «Botón de inicio SO» el segundo. Al abrir **Botón de inicio SO**, ya no aparecen las antiguas pestañas «Logo, ancho y texto» y «Efectos luminosos SO»: ahora es **una sola página vertical**. Primero **Logo, ancho y texto**, con selector **Predeterminada tropical / Imagen propia / Texto SO**. Si se elige **Texto SO**, surgen debajo en el mismo apartado el editor de contenido, tipografía, tamaño, negrita, color, fondo, opacidad e imagen/GIF del fondo; si se usa imagen, estos controles se ocultan y se accede a encuadre, escala, dirección y rotación. «Restablecer logo y formato» está integrado inmediatamente después de los ajustes principales, no en una pestaña huérfana. Siguen los controles de reloj y fecha. Finalmente, **Efectos luminosos del botón SO** con muestra y subapartados Brillo y respiración (primero), Estados y color y Luz móvil. Velocidad, profundidad de pulso y sincronización del degradado se mantienen independientes.

**Pie fijo compartido por todo el centro:** botón **Cancelar** (izquierda) y **Aplicar** (derecha), sin «Cerrar». Cancelar o X nativa cierra y descarta preferencias cambiadas después del último Aplicar. Aplicar guarda preferencias y deja abierta la ventana; un nuevo Cancelar revierte solo las modificaciones posteriores. Se han incluido 139 valores, desde colores y GIF hasta opciones de Malvina y ventanas, en la copia de recuperación. Las modificaciones previas guardadas, temas y favorita nunca se sobrescriben al cancelar. Los cambios de tema preparados mediante Guardar/Actualizar/Recuperar quedan en espera hasta Aplicar, con protección de respaldo de Atardecer. Las acciones que posicionan la isla desde el editor se confirman con Aplicar para que también puedan cancelarse.

**Pruebas de usuario recomendadas en CachyOS:** abrir el visor; cambiar imagen a Texto SO y comprobar que el campo de texto aparece en el mismo bloque sin pestaña separada; recorrer hasta Efectos y usar velocidad de respiración; alterar varios parámetros de Malvina/Soledad, pulsar Cancelar y comprobar que reaparece lo anterior; editar y pulsar Aplicar, luego modificar otra cosa y pulsar Cancelar y comprobar que permanece lo recién aplicado. Repetir con X de la ventana. Preparar un tema personalizado y pulsar Cancelar, comprobando que **no se guardó**; preparar otro y Aplicar, verificando que queda. Probar las acciones de posicionamiento y la vuelta a los valores guardados.

**Estado:** rama experimental [12983ef](https://github.com/nicoarg87/plasma-smartbar/commit/12983eff1634240ff49276c33a61d35f5a2f7a95), [5eca518](https://github.com/nicoarg87/plasma-smartbar/commit/5eca51815222368930b18ae4e8637f6a2feeb4d8), [426a78f](https://github.com/nicoarg87/plasma-smartbar/commit/426a78f188a805410495a4151f9d74d3469e2f99). 470 aserciones de regresión sobre fuentes GitHub positivas; **falta comprobar renderizado y transacción real en Qt**.


## Tema Noche de fábrica — original fijo y recuperación (19/11/2026)

La decisión más reciente es que el **tema oscuro Noche de fábrica** debe venir incluido con el programa como recurso **fijo**. En «Temas» se muestra la opción «Restaurar Noche de fábrica»: recupera su propia imagen y **todos los parámetros visuales capturados en el original**, incluyendo contorno y respiración de SO, degradados, tamaños visuales, tipografía y colores de las islas. El usuario puede modificar libremente la apariencia activa después, y guardar sus cambios como **Personalizado** o favorito, pero dichos cambios no alteran el original. No mostrar miniaturas ajenas ni permitir «Fijar tema Noche» desde el editor del usuario.

**Distinción operativa:** «Noche de fábrica» se carga exclusivamente desde `assets/FactoryNightTheme.js` y los archivos `assets/factory-night-*`. `themeNightJson` y los demás datos locales del usuario se conservan para compatibilidad, pero no son el original del sistema. La tarjeta de Noche no intenta utilizar el logo activo, el GIF tropical ni una imagen nocturna distinta a la que acompaña al propio preset. Si falta el perfil exacto o la imagen, muestra estado pendiente en lugar de dibujar una miniatura falsa; la restauración permanece deshabilitada.

**Captura pendiente del mantenedor:** desde configuración de **Temas** elegir «Copiar mi apariencia actual para fijar Noche…», copiar el JSON y proporcionar el **archivo de GIF/imagen original en uso**. El JSON incluye la ruta de origen solo para copiar el binario al paquete; el empaquetador la elimina de los archivos públicos. El script `node prototype/v0.1/scripts/fijar_noche_fabrica.cjs ~/noche-actual.json` fija una vez el preset y copia los recursos al repositorio con huellas SHA-256; no admite reemplazar el original ya publicado sin decisión explícita y edición revisada en Git. El perfil actual del equipo **no está disponible en GitHub**, por lo cual sería falso decir que ya se capturó exactamente.

**Estado del código:** interfaz y mecanismo de empaquetado implementados en rama experimental; **falta el perfil original real, recursos exactos y prueba visual** antes de considerar Noche de fábrica listo para distribución. MIT para software/documentación propios y licencias de recursos separados.


## Atardecer de fábrica y preparación futura de Día — decisión vigente (19/11/2026)

**Atardecer de fábrica** recibe el mismo contrato que Noche de fábrica: tema del sistema con copia original fija, miniatura de su archivo gráfico propio y **«Restaurar Atardecer de fábrica»** para volver a sus colores, opacidades, respiración, contornos, dimensiones visuales, tipografía e imagen/GIF. El usuario puede modificar esos valores sobre la apariencia activa y guardarlos como **Personalizado** o favorita, pero no altera el preset de fábrica. No ofrecer botones para regrabar la fábrica desde la sección Temas.

**Estructura de temas:** `FactorySunsetTheme.js` y `FactoryNightTheme.js` son dos archivos diferentes; **Día** será una tercera elección futura con perfil independiente **que el autor preparará más adelante**. El nombre de clave `themeDayJson` es una ranura histórica que antes se utilizaba para Atardecer, **no** representa el futuro Día de fábrica: preservarla sin sobrescritura ni eliminación. No mostrar la imagen de Atardecer si su original no está presente y no inferirla de Noche, del GIF activo o de un tema antiguo. Una fábrica ausente se indica como **pendiente**, con botón Restaurar desactivado.

**Para fijar los valores exactos:** en CachyOS, con la apariencia Atardecer correcta y guardada con Aplicar, abrir **Temas → Copiar mi apariencia actual para fijar Atardecer… → Copiar JSON actual**; guardar el texto como `~/atardecer-actual.json` y disponer del **GIF/imagen original exacto** que muestra el botón SO. En la rama experimental se creó `node prototype/v0.1/scripts/fijar_atardecer_fabrica.cjs ~/atardecer-actual.json`, que tras validar datos copia el gráfico al paquete con nombre de fábrica, construye manifiesto SHA-256 y genera el preset `FactorySunsetTheme.js` una sola vez. La ruta del archivo original no se distribuye. Revisar permisos/licencia de imagen antes de publicar. Para Noche sigue existiendo exportación y empaquetador equivalentes, sin compartir recursos.

**Estado:** estructura visual, protección contra sobreescrituras, exportación y empaquetador implementados en GitHub. **Ninguna copia exacta del Atardecer actual fue recibida en esta sesión**, por tanto su `preset=null` y la restauración no están listas para el usuario final. Las 562 aserciones V8/FS sobre fuente de GitHub pasan, falta prueba Qt/CachyOS con ambos recursos incorporados.


## Uso del selector desplegable de temas (19/11/2026)

En **Configuraciones → Temas**, la pantalla muestra **un solo botón «Seleccionar tema ▾»**, inicialmente **contraído**. Hacer clic lo abre con una **lista vertical desplazable** (scroll), no una cuadrícula de cuadros. Dentro se distinguen **Temas de fábrica** (Atardecer, Noche, Día pendiente) y **Tus temas guardados**, con acción Restaurar/Usar al lado de cada nombre. Los temas de fábrica **solo** se habilitan cuando el programa realmente incluye su perfil/imagen exactos; ningún tema personal puede suplantar sus miniaturas o su original.

La lista de usuarios conserva **Personalizado guardado**, **Atardecer guardado anteriormente**, **Atardecer anterior** recuperable, **Noche guardada anteriormente** y también las instantáneas del visor **Mi predeterminada personal** y **Mi estética favorita**, *solo si existen*. Se pueden seleccionar sin borrarlas. Para crear más temas, escribir nombre en «Nombre: Mi tema, Día, Atardecer...» dentro del desplegable y pulsar **Guardar tema**: se genera una nueva entrada independiente y se guarda inmediatamente en el equipo. La biblioteca `themeLibraryJson` persiste por Qt Settings/KConfig y no tiene la limitación antigua de un solo tema «Personalizado». La preferencia personal y la favorita conservan sus claves originales.

El selector se vuelve a **contraer al cerrar o reingresar**. No mover aquí configuraciones de color ni rediseñar controles de las islas. El pie global **Cancelar (izquierda), Aplicar (derecha)** se mantiene. Pulsar «Guardar tema» confirma expresamente una nueva entrada; Cancelar no puede deshacer un guardado ya confirmado, sí cambios posteriores que no hayan sido aplicados.

**Código** [2f77b88](https://github.com/nicoarg87/plasma-smartbar/commit/2f77b88e343b38e7ed39c5bcff96a41ebb82ec0a), biblioteca [eb90097](https://github.com/nicoarg87/plasma-smartbar/commit/eb900979b96e33c76b5bb0694a386eb745991d04); **631 comprobaciones estáticas/JS aislado PASS**, falta ensayo visual en CachyOS de despliegue, scroll y persistencia al reiniciar.

## Ratificación vigente — 21/11/2026: licencias, anclajes y estabilidad

**Política de licencias reafirmada por el mantenedor:** el **código fuente, la documentación y los metadatos originales de Plasma SmartBar** se publican bajo **MIT** (archivo `LICENSE`). Los **recursos gráficos originales aportados por el mantenedor y generados mediante ChatGPT u otras herramientas de imagen por IA** se dedican a **CC0 1.0 Universal** en cuanto a los derechos que pueda conceder: incluye logotipos/GIF propios y **los wallpapers Día, Atardecer y Noche de Playa 24hs**. Ver `docs/LICENCIAS_RECURSOS_GRAFICOS.md` y el manifiesto de wallpapers. La autorización de licencia no demuestra que los binarios estén publicados ni resuelve por sí sola derechos de marcas o terceros (p. ej., Golden Dog sigue excluido hasta aclarar procedencia); no atribuir al proyecto derechos sobre imágenes personales de otros usuarios.

**Anclaje de isla 1 — requisito funcional confirmado y ratificado:** distinguir **posición predeterminada general** (Soledad junto a los controles de SmartBar, sin superponerlos; preferencia «Alinear isla 1 a la derecha» ya presente en el editor) de **posición opcional por aplicación activa y maximizada** (Steam u otra). En esta última, arrastrar Soledad desde el **agarre existente de seis puntos** y usar una acción contextual existente/prevista **«Recordar esta posición para [aplicación]»**, sin crear botón permanente nuevo. Al reenfocar y maximizar esa misma aplicación, recuperar su posición; si no tiene perfil, usar el valor general. Un desplazamiento manual no sobrescribe el registro hasta guardar explícitamente; al desmaximizar respetar retorno general configurable; perfiles editables/eliminables. Los controles propios de SmartBar `− □ ×` permanecen fijos en el borde derecho y separados de la isla, no se arrastran ni se desplazan las pestañas de la ventana. Usar identificador de aplicación estable, revisar XWayland/Steam, dimensiones, escalado, multimonitor y límites de pantalla. **CONFIRMADO COMO DISEÑO; PERFILES POR APLICACIÓN TODAVÍA NO IMPLEMENTADOS NI PROBADOS**: [issue #4](https://github.com/nicoarg87/plasma-smartbar/issues/4). Posiciones guardadas reducen superposiciones previsibles, pero **no acreditan por sí solas** convivencia con decoraciones y pestañas de cada aplicación ni fullscreen KWin/Wayland, pendientes de prueba.

**Regla actual de SO y bandeja, según las decisiones posteriores del 14/11 y las pruebas del mantenedor:** pueden coexistir **si hay espacio horizontal**, de lo contrario al desplegar uno se contrae el otro. Esta disposición posterior **sustituye la regla inicial de exclusión absoluta** que aparecía en resúmenes más antiguos. No modificarla silenciosamente.

**Proceso de desarrollo:** aceptar el modo de ideación rápida y ensayos narrados en CachyOS del mantenedor, pero **congelar nuevas decisiones no confirmadas** en el registro de propuestas; ninguna propuesta creativa autoriza añadir controles, botones, menús ni rediseños. Modularizar progresivamente sin modificar comportamiento, y priorizar la prueba **KDE real** de detección/activación/agrupación de ventanas, foco, max/fullscreen, controles y accesibilidad en una instancia aislada que NO reemplace el panel instalado. La versión v0.1 de visor tiene pruebas Node y configuración visual, pero NO constituye un plasmoide estable/instalable validado. Mantener PR #3 borrador hasta verificar.

## 23/11/2026 — Prioridad visual de Soledad: ventana maximizada superior

**CONFIRMADO POR EL MANTENEDOR:** la posición de Soledad depende de la ventana **maximizada visualmente más alta** en el apilamiento de KWin, no exclusivamente de la aplicación con foco. Si varias ventanas permanecen maximizadas, gana la situada encima de todas. Al desmaximizarla, Soledad adopta el perfil de la siguiente maximizada superior; una ventana normal activa no fuerza por sí sola el retorno a derecha. Solo cuando no haya ninguna maximizada se usa el retorno general, según preferencia. Esta aclaración es posterior y prevalece sobre formulaciones históricas de «solo activa/maximizada». No modificar perfiles sin clic explícito, ni controles originales, posición manual o fullscreen.

**IMPLEMENTADO SOLO EN ENSAYO EXPERIMENTAL:** lectura de `TaskManager.StackingOrder` además de `IsMaximized`, política pura `topmostMaximizedProfile`, revalidación de eventos asíncronos y conservación de coordenada si KDE devuelve índices `-1`/duplicados o el perfil superior no existe. Si existe una única maximizada basta su identificación; si hay varias, se necesita orden válido. Las pruebas de lógica se ejecutaron sobre 11 fuentes GitHub; **falta comprobarlo en CachyOS/KWin/Wayland nativo**. Varios escritorios/monitores y la prioridad respecto de pestañas de navegador continúan pendientes. [Issue #4](https://github.com/nicoarg87/plasma-smartbar/issues/4); [Constitución](CONSTITUCION_TECNICA.md), apartado 2.5.

## 23/11/2026 — Islas alineadas al borde superior

**REQUISITO CONFIRMADO:** quitar el hueco visual sobre Soledad y Malvina cuando la barra se encuentra arriba. Sus superficies deben comenzar en el borde superior de su contenedor; si el contenedor es una ventana LayerShell anclada al borde de pantalla, el margen exterior debe ser cero. No aumentar el tamaño de la barra ni modificar altura independiente de cada isla, curvas, botones, GIF, alineación horizontal o controles. La prueba aislada de Soledad utilizaba `top: 6`, eliminado; el componente compartido centraba las islas verticalmente, reemplazado por anclaje superior en ambos elementos. **Código experimental, no validado aún visualmente en CachyOS para ambas islas.** El visor de geometría `probar_ancho.sh` permite comprobar Soledad y Malvina sin instalar el plasmoide. La barra superior instalada por el usuario permanece intacta.

## 23/11/2026 — Malvina por encima de ventanas normales y maximizadas, excepto fullscreen

**DECISIÓN FUNCIONAL CONFIRMADA:** Malvina debe poder aparecer delante de las ventanas comunes y maximizadas. La maximización no la bloquea. El **fullscreen real** sí bloquea su visibilidad y entrada para no interrumpir video/juegos. La regla conserva por separado `launcherIslandVisible` (habilitada/deshabilitada) y `autoHideMalvina` (automática tras hover o siempre visible); **no** cambiar por defecto la preferencia de autoocultamiento por esta corrección.

**FALLO OBSERVADO:** en CachyOS el mantenedor vio Soledad correctamente arriba pero Malvina no apareció ni tras hover ni al usar las teclas de acceso. La causa precisa en la vista Qt todavía necesita un estado de diagnóstico: las opciones guardadas pueden tener Malvina deshabilitada, autooculta o una simulación bloqueante. `Meta+Space` es un `Qt.WindowShortcut`, no un acceso global de KWin. No reescribir opciones guardadas ni afirmar que la nueva regla corrige por sí sola todas esas causas.

**TEST EXPERIMENTAL:** `probar_malvina_superposicion.sh` lanza una ventana temporal LayerShell LayerTop con máscara nativa de entrada tan ancha como Malvina; `preview_malvina_input_mask.qml` observa las tareas KDE y oculta el ensayo cuando existe `IsFullScreen` no minimizada. En este ensayo **únicamente**, Malvina se presenta siempre visible para comprobar su capa incluso si el visor principal tiene autoocultamiento activado. No crea botones nuevos ni instala un plasmoide. Tests de estructura en fuentes GitHub: 62 comprobaciones PASS y regresión Soledad: 281 PASS en V8, no test Qt nativo. [Issue #4](https://github.com/nicoarg87/plasma-smartbar/issues/4).

## 23/11/2026 — Malvina arriba y fullscreen comprobados; clic/foco del buscador corregidos experimentalmente

**PRUEBA NATIVA DEL MANTENEDOR (CachyOS/KWin/Wayland):** Malvina se vio por encima de Brave y Steam tanto restauradas como maximizadas, incluso moviendo ambas por debajo de la isla. Una repetición con fullscreen de video YouTube y Steam Big Picture **no produjo interferencias**. Esta validación **corresponde a la versión anterior al parche de teclado/máscara**. Al pulsar la lupa, sin embargo, los clics sobre el campo alcanzaban pestañas/ventanas de Brave o Steam y no permitía escribir («cerveza» fue el texto de prueba). **FALLA REAL CONFIRMADA en interacción**, no en apilamiento/fullscreen.

**CAUSAS EN CÓDIGO:** `preview_malvina_input_mask.qml` configuraba `LayerShell.Window.KeyboardInteractivityNone`, que impide el foco del teclado, y `refreshInputRegion` limitaba la máscara al único rectángulo inicial de Malvina; al extenderse el editor/Popup Web/IA, la superficie y región de entrada no cubrían de forma fiable el nuevo espacio. El menú Web/IA calculaba además su ancho a partir del mismo Window dinámico, con posible bucle QML.

**CORRECCIÓN IMPLEMENTADA SOLO PARA ENSAYO, AÚN SIN PRUEBA NATIVA:** foco LayerShell `KeyboardInteractivityOnDemand` (nunca `Exclusive`), geometría de editor y panel Web/IA expuesta desde `MalvinaSearch.qml` y `SmartBarContent.qml`, extensión bajo demanda del Window solo hasta las superficies desplegadas y máscara Qt `QRegion` de unión de isla + editor + opciones para que clics externos sigan pasando a KDE. Reaplicar la máscara tras los cambios de tamaño Wayland; base del ancho de opciones independiente del Window dinámico para evitar ciclos. El valor alternativo del ancho es `0` en el visor/plasmoide y no cambia su comportamiento existente. El puente C++ deja intacto `setIslandRect` del ensayo de Soledad.

**VERIFICACIONES LIMITADAS:** 100 pruebas estáticas y de estructura PASS del contrato Malvina y 281 aserciones PASS del ensayo Soledad con simulación V8 de archivos actuales; falta ejecutar Node nativo y el nuevo QML en KWin/Wayland. Próxima aceptación: con Brave o Steam max, clicar lupa y luego campo: no activar pestañas de debajo; poder escribir sin abrir ninguna URL; abrir Web/IA y usar sus controles; al cerrar, clic fuera vuelve a las aplicaciones; repetir fullscreen para descartar regresión. No guardar ni resetear preferencias. [Issue #4](https://github.com/nicoarg87/plasma-smartbar/issues/4).

