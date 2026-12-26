# Manual maestro de diseño y funcionamiento

**26/12/2026 — T56/#50, alcance funcional ratificado.** El mantenedor rechaza expresamente iniciar con una función limitada a marcos de KDE: «No, debe funcionar también en Brave y otros programas con marco propio». Mantener soporte SSD y CSD como criterio, gesto exacto y funciones existentes; no forzar marco de sistema ni requisito de mover puntero previamente. No se autoriza captura global, cambios en KWin instalado, panel, apps o permisos; T56 no implementada. [Estado](ESTADO_PROYECTO.md). Norma main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**26/12/2026 — T56/#50, aclaración y reanudación expresa del mantenedor.** Confirmó que la rueda de SO cambia ventanas y pide el gesto distinto de mantener clic izquierdo sobre marco/título y girar rueda; conservar arrastre sin rueda y terminar al liberar, ambos sentidos, ventanas individuales conforme T60. No confundir ni reabrir SO. No se ha ratificado limitar el alcance a marcos SSD ni modificar KWin instalado; prioridad T56 en el turno. Prototipo de política aislado, sin integración: [Estado](ESTADO_PROYECTO.md). Norma main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**23/12/2026 — T60/#47, selector por rueda de SO (decisión vigente).** Ante dos ventanas de Dolphin el mantenedor observa que sólo se activa una; ratifica que la rueda recorra cada ventana individual abierta, aunque comparta aplicación, incluidas minimizadas elegibles dentro del alcance existente del TasksModel. Sustituye la regla histórica de elegir un representante de cada grupo. Mantener agrupación visual predeterminada del cajón SO y opción desagrupada, icono temporal sin recuadro, giro arriba/abajo y vuelta circular, inicio desde SO hacia afuera y clics/miniaturas/perfiles existentes. Orden técnico estable por UUID dentro de cada grupo, no por foco/apilamiento; no persistir IDs ni ampliar filtros de escritorio/actividad/pantalla. Seleccionar únicamente filas individuales identificadas por UUID vigente y revalidar antes de solicitar activación; no minimizar, cerrar, lanzar ni expandir por rueda. No confundir con T56/#50 (gesto en barra de título aún pendiente). [Issue #47](https://github.com/nicoarg87/plasma-smartbar/issues/47). Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**21/12/2026 — T56/#50, requisito previo a beta recuperado en la lista de pendientes.** El mantenedor recuerda que falta mantener clic izquierdo sobre barra de título/zona arrastrable de una ventana y girar rueda para alternar aplicaciones abiertas, y señala que no constaba en el último resumen de pendientes de beta. La solicitud del 15/12 ya está registrada en [issue #50](https://github.com/nicoarg87/plasma-smartbar/issues/50), abierto; no se implementó. Error propio: omitir T56 en el resumen de beta y en su tabla de puertas, aunque Estado/Plan conservaban su condición diferida. No es una solicitud nueva ni una renuncia anterior. Mantener la rotación de SO existente, ambos sentidos y recorrido circular, terminar al soltar izquierdo, preservar arrastre normal sin rueda, rueda sola, pestañas y controles de terceros, fullscreen y liberación de botón/foco. La evaluación anterior (comentarios #50 del 16/12) verificó que la vía pública evaluada de KWin no acredita simultáneamente rueda/botón/liberación y zona de título semántica de decoraciones SSD/CSD (Brave incluido); las rutas internas de movimiento e intercepción presentan conflictos documentados. No afirmar imposibilidad universal, ni repetir la misma evaluación sin evidencia nueva, ni implementar con franja/overlay, intercepción global, permisos adicionales o modificación del KWin/panel instalado. T56 debe figurar explícitamente en la aceptación de beta: implementación segura y comprobada o decisión expresa del mantenedor sobre una limitación de compatibilidad, nunca un cierre implícito. T40 continúa en las partes independientes; conservar el objetivo de optimización integral y reserva de T56 hasta que haya integración segura o una decisión autorizada distinta. No hay cambio de runtime ni prueba funcional nueva en este registro. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**21/12/2026 — #24, comportamiento de bandeja ratificado.** Clic izquierdo en KMix/indicador SNI de volumen reconocido: solicitar apertura directa del mezclador de volumen local (ventana del applet Plasma, o Pavucontrol instalado si no inicia el primero); clic derecho: menú contextual conservado. En Indicadores visibles con bandeja contraída, ofrecer también applets locales verificados instalados pero no habilitados en el panel KDE, disponibles para añadir individualmente; no mostrar componentes ficticios, ni forzar su presencia, ni modificar el panel KDE. Mantener ubicación y selecciones previas. El acceso al mezclador no constituye deslizador embebido; no instalar dependencias sin autorización. T59 confirmado en uso. [Estado y evidencia](ESTADO_PROYECTO.md).

**21/12/2026 — T59/#55, regresión de encabezado del launcher y accesos en Archivos (decisión vigente).** El mantenedor instala bee022fcc5b861b540af6d517c344d970c0aea59 y observa «Aplicaciones» y «Archivos» cortadas, realce del carrusel menor y desaparición al alternar a Archivos incluso desde categoría expandida. El criterio anterior aseguró límites entre carriles pero no legibilidad, tamaño efectivo en un encabezado estrecho ni visibilidad de accesos en ambos modos; se reabre #55 y sustituye la antigua regla de ocultar el carrusel en Archivos cuando hay accesos. Causas de código: labelFactor comprimía el ancho reservado bajo presión del carrusel, métrica parcial de fuente podía elidir, visible condicionado a !filesMode y tamaño máximo de icono dependía del ancho de casillero. Corrección: LauncherModeLabel reserva medición real de ambas variantes de peso (negrita y normal), sin elisión, con 1,18 y 450 ms existentes; Flow conserva orden Aplicaciones/interruptor/Archivos/estrella/carrusel y dimensiones del popup, ajusta altura interna y utiliza fila siguiente si no caben etiquetas y carrusel útil. En Archivos conserva accesos, orden y acciones, permite F6 y Enter; no aceptar nuevos arrastres de apps desde Archivos, no mostrar destino vacío allí. En Archivos expandido usa fila adicional si permite mostrar más accesos que el espacio residual. Icono hasta 34 px sin reducirlo por densidad; escalas 0,55/0,825/1 y animación ratificadas, desactivación independiente, sin tocar datos, bandeja, Malvina ni panel KDE. Corte intermedio `512443e0fb3c842a03d2c02b8871c043300a73dc` Node 168/168 run 50794964914 job 156754374615 y Qt/paquete 50794964867 job 156754373959 aprobados, pero ensayo estrecho mostró 267→270 px, mejora insuficiente para aumentar ranuras; marcador peak undefined por referencia al delegado sustituido, no por fallo de la comprobación previa. Se exige aumento de ranuras y se captura la medida antes del cambio. Corte final `bf6e91ad25cab55e0a5299e546f1f1646ff25b95`: 8 fuentes releídas exactas, seis Node dirigidas locales (tras ajuste final se repiten carrusel y superficie), Node exacto 168/168 run 50795461008 job 156756081792 success; Qt/paquete exacto run 50795461051 job 156756082153 success, LAUNCHER_HEADER narrow=267 expanded=322 slots=8→10 peak=34 sobre popup de 285 px con diez accesos, palabras completas y sin elisión, carriles A/B sin superposición, alternancias Apps/Archivos simple y expandida. QUICK_ACCESS_PIXELS normal=19 neighbor=28 hover=34; MODE_LABEL_MOTION, QUICK_ACCESS_MOTION, LAUNCHER_SURFACE, PACKAGE_ARCHIVE/INSTALL aprobados. Ensayos Qt offscreen, no verificación visual nueva en escritorio CachyOS/Wayland nativo; observación de uso habitual sin exigir pruebas redundantes. Siguiente: observar T59; retomar T40 LogoArtwork cuando corresponda. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**21/12/2026 — T59/#55, realce de filas, preferencias independientes y corrección de panel superpuesto (decisión vigente).** El mantenedor confirma «quedó excelente» T58 y solicita magnificación leve de texto e icono en categorías y aplicaciones, conservar el realce del fondo, tres interruptores independientes activos por defecto (aplicaciones instaladas, carrusel de favoritos y bandeja) y eliminar la superposición del panel de categoría sobre carrusel/buscador mostrada en su captura. LauncherActionButton magnifica únicamente su contenido (1→1,14; SmoothedAnimation 450 ms, velocity -1, Eased; hover y navegación por teclado), conserva fondo, hit-test, arrastre, altura y accesibilidad. LauncherColumns provee una única superficie de popup y dos carriles recortados, no superpuestos e iguales al expandir, compatibles con orden A/B; modo Archivos vuelve a carril único. Encabezado Row de geometría explícita: ancho disponible menos interruptor, estrella, márgenes y etiquetas; limita la anchura del carrusel sin hacer crecer la columna. Las etiquetas activas conservan reserva y realce 1,18 cuando se habilita. Las preferencias booleanas launcherListMotion, launcherCarouselMotion y trayIconMotion son independientes, true por defecto, se validan estrictamente y persisten en perfil compartido del programa instalado, no en los temas; la primera controla también Aplicaciones/Archivos, la segunda la estrella, la tercera ambas vistas SNI. Ajustes: Soledad > comportamiento > Ampliación suave (Aplicaciones instaladas, Carrusel de favoritos y estrella); General/comportamiento compartido > Cajón de sistema (Bandeja: ampliación suave de los íconos). Desactivar no elimina estados de selección ni modifica gestos. No se modificó KDE, Malvina, perfiles de posición ni favoritos guardados. No se cambia denominación formal de la fase experimental por una beta. Cortes intermedios no distribuibles: cc09ebae01518873cb02639e039ff975c1bc68a0 (Node 164/168, contratos antiguos; Qt propiedad enabled duplicada); b611d1cfb8e751673209867d459109474ec15237 (Node 168/168, fixture completo de Qt 6.4 impedido por AnimatedImage.sourceSize de miniatura preexistente); 2a741b8fd3bc27cd25898dc28623205ff6560343 (adaptador exclusivo del fixture Qt 6.4; reproducción real de desborde, carrusel 322 px desde x277 en carril 437 px). Se sustituye dependencia de tamaños implícitos del RowLayout por Row con presupuesto explícito y pruebas actualizadas sin rebajar los límites. Corte definitivo `bee022fcc5b861b540af6d517c344d970c0aea59`: 27 archivos releídos exactos, cinco pruebas dirigidas locales de favoritos, carrusel, archivos, teclado y superficie; Node exacto 168/168 run 50723975025 job 156522424229 success; Qt/paquete exacto run 50723975096 job 156522424552 success con LAUNCHER_SURFACE row110=1,012743 peak=1,14, ambas disposiciones, carriles fijos y efectos independientes, diez accesos. TRAY_MOTION, MODE_LABEL_MOTION, STAR_MOTION, QUICK_ACCESS_MOTION, persistencia y PACKAGE_ARCHIVE/PACKAGE_INSTALL aprobados. Qt nativo aislado 20/20 run 50722920668 job 156519096129 sobre primer corte: los cinco blobs de política, almacén, prueba nativa, RuntimeAppearance y SmartBarContent son idénticos al definitivo; no afirmar ejecución nativa del SHA final. Ensayo completo Qt offscreen con íconos/catálogo sintéticos y adaptación de miniatura antigua solo en fixture; no prueba visual en escritorio del mantenedor ni integración Wayland física. Siguiente: observación de uso normal T59, sin exigir repetir pruebas ya aprobadas; retomar T40 LogoArtwork cuando corresponda. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**21/12/2026 — T58/#54, magnificación de bandeja y modo activo del launcher (decisión vigente).** El mantenedor acepta el movimiento T57 y solicita la misma ampliación suave y sutil en indicadores reales de Soledad, central y vecinos, más el realce de Aplicaciones/Archivos al cambiar por clic, interruptor o Tab. TrayIconWave/TrayIconWave.js siguen la coordenada fraccionaria del puntero incluso entre fichas, sin envolver ni ampliar fuera de la fila; escala nominal 1→1,20 (centro), 1,12 vecinos inmediatos, SmoothedAnimation 450 ms, velocity -1, reversión Eased. SystemTrayRealView y LayerShellTraySecondary comparten la onda; IslandButton transforma solo el cargador de imagen con límite de ancho/alto, no el botón, el arrastre, rutas SNI ni el grosor. LauncherModeLabel reserva ancho máximo fijo de ambos nombres en negrita; escala visual activa 1,18/inactiva 1, misma animación, señal de selección accesible y clic; el carrusel usa el presupuesto restante, por lo que según el ancho y la fuente puede mostrar menos iconos a la vez, sin modificar dimensiones ni orden. No se toca KDE, Malvina, preferencias, ni se afirma resolución integral de #24. Los cortes a6fca3a51a1bd4f21adacc6bc829c0362cd38053 y 0dc3e65d09daef3c53f31890bb6526f80d50f88e no son distribuibles: Node 166/167 por contrato antiguo de etiquetas (test_launcher_file_actions), Qt falló referencia trayWave no definida; segunda revisión además eliminó referencia residual modeLabelMetrics y fijó coordenada de viewport. Corrección final 9d5a46e4b1c7b77eaa8781f4bad0ed3e382f944a: propiedad QML explícita del Repeater, contratos de etiquetas actualizados y comprobación de transformación visual. Seis Node dirigidas locales, 11 fuentes releídas exactas; Node exacto 167/167 run 50719402620 job 156507908291 success, Qt/paquete exacto run 50719402593 job 156507908107 success. Logs TRAY_MOTION at110=1,02015 (objetivo 1,20; vecinos 1,12; ficha 40×34 invariable; paso por separación, clic y menú), MODE_LABEL_MOTION at110=1,01814 (objetivo 1,18; Tab, foco, clic y geometría), estrella y carrusel existentes, persistencia y PACKAGE_ARCHIVE/INSTALL aprobados. Qt offscreen con render de arte de prueba en bandeja, no prueba visual nativa KDE/Wayland ni ejecución física de proveedores; observación de uso normal, no exigir ensayo manual. Próxima etapa: observación habitual T58/T57 y retomar T40 LogoArtwork cuando corresponda, sin reabrir #24. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**20/12/2026 — T57/#53, magnificación continua y lenta (decisión vigente).** El mantenedor confirma que la onda está implementada en el corte anterior, pero 150 ms OutCubic se perciben como salto inmediato; solicita ampliación más lenta, fluida y gradual al recorrer los iconos. Se sustituye por SmoothedAnimation de Qt Quick (450 ms, velocity -1 para no aplicar velocidad predeterminada de 200 unidades/s en escala, reversión Eased) en estrella y accesos, con seguimiento continuo del objetivo y retorno gradual. LauncherQuickCarousel.js calcula centro fraccionario por posición horizontal, también en separaciones de 2 px, y escala interpolada suave por distancia, con pequeñas mesetas en centros para tolerar redondeo y sin envolver visualmente fuera del viewport; mantiene escalas nominales 0,55/0,825/1 en reposo, vecino y centro, estrella 1→1,6. En los accesos se acota la transformación renderizada al intervalo 0,55–1 durante el seguimiento; la selección de teclado mantiene centro entero, prioridad del último input y F6/Enter. El hit-test discreto, rueda, flechas, orden, persistencia, arrastre, puntero, colores, nombres y dimensiones no cambian. Corte `7e6aeef74dc84370639a9ef1807914826d1edff0`: tres pruebas dirigidas Node locales y fixtures generados; cinco fuentes releídas exactas. Node exacto 166/166 run 50717325570 job 156501360546 success. Qt/paquete exacto run 50717325568 job 156501360448 success. Logs STAR_MOTION at110=1,06045 return110=1,52433; QUICK_ACCESS_MOTION at110=0,599 at225=0,75544 return110=0,95466, verifica escala intermedia y retorno tras 110 ms (no salto), transición en el espacio entre celdas, teclado y geometría; QUICK_ACCESS_PIXELS normal=19 neighbor=28 hover=34 slots=4. Regresiones de arrastre, anclaje directo, persistencia dos procesos, tema y PACKAGE_ARCHIVE/INSTALL aprobadas. Sin fallos en primera CI de este corte, ni evidencia de nueva apariencia nativa KDE/Wayland; esta última queda para observación de uso normal. No se modifica panel KDE, Malvina ni preferencias. Próxima etapa: observación habitual de T57 y T40 LogoArtwork cuando corresponda. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**20/12/2026 — T57/#53, onda visual y anclaje directo (decisión vigente).** El mantenedor confirma funcionamiento del corte anterior 798d9c1. Solicita estrella dorada al hover, ampliación animada ≥50 %, iconos de accesos con onda central ~75 % y vecinos inmediatos ~50 %, puntero flecha y anclaje directo desde cualquier categoría sin requisito de favorito. Se amplía también el mismo gesto a resultados de búsqueda; no se modifica la lista de favoritos. SoLauncherPopup mantiene destino visible vacío en modo Aplicaciones con catálogo real habilitado, no en Archivos; LauncherFavoriteDrag usa gesto local izquierdo y puntero flecha; las dos filas usan ID explícito y canPin del LauncherFavoritesStore exige ID válido en catálogo real y permiso existente, persistencia quickDesktopIds independiente (sin duplicados ni agregar favoritos). Estrella sólida dorada por hover/foco visual o vista activa, escala 1→1,6. Carrusel mantiene densidad, orden persistido, rueda, flechas, vuelta circular, F6/Enter, retirada, paleta y nombres; último input de navegación determina centro, solo vecinos visibles inmediatos; escala 0,55→1 centro (aprox. +82 % nominal), 0,825 vecinos (+50 % nominal); los dos efectos usan 150 ms OutCubic, sin modificar dimensiones ni celdas de interacción. Primer corte eb9772fa4cc718c18f32aae2ca0118bcf4c8d4b3: Node aprobado, CI Qt run 50714933864 job 156493778074 falló referencia no definida en fixture de categoría y medición de escala normal, estrella, persistencia y onda aprobadas. 5217cc79d8e4eb89fe63f74f15c70c5200218cdc corrigió referencias explícitas y dejó aprobado arrastre directo; Qt run 50715231333 job 156494747349 falló porque la prueba seguía leyendo emphasisSlot=0 al preparar escala normal. 0d391f33fdc7d0b0c57783c6d3dbf3ce06b37600 obliga entrada/salida real de puntero y espera escala asentada antes de medir, sin rebajar criterio. El filtro de CI omitía cambios a fixtures Qt del launcher; se incorporan sus tres scripts como rutas disparadoras para validar por SHA exacto. Corte final `6276b0d311c87d1b52546ae3b14225a9d43a2b8c`: tres pruebas Node locales y fixtures generados; siete fuentes releídas exactas, Node 166/166 run 50715523885 job 156495667067; Qt/paquete run 50715523947 job 156495667791 success. Logs LauncherFavoriteMenuLazy test_star_alignment (color, escala, cambios intermedios de animación y geometría), LauncherFavorites_write/read (no favorito persistido), LauncherQuickAccess test_direct_pin_from_category_and_lookup, test_wave_animation, test_visual_density_and_rendered_scale y demás casos (11/11 con init/cleanup); QUICK_ACCESS_PIXELS normal=19, neighbor=28 (+47 % por redondeo), hover=34 (+79 %), slots=4 en 157 px; PACKAGE_ARCHIVE e INSTALL aprobados. Sin afirmar apariencia nueva nativa de KDE/Wayland. No se modifica panel KDE, Malvina ni preferencias. Siguiente: observación habitual del corte; retomar T40 LogoArtwork cuando se solicite. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**20/12/2026 — T57/#53, densidad y realce visual en Soledad.** El mantenedor aporta captura del carrusel del corte anterior: hueco antes de la flecha y escala visual insuficiente. Causa geométrica reproducida: en ancho de 157 px, flechas de 16 px y margen 4 dejaban 121 px; no cabían cuatro celdas de 30 px más separaciones. Se reducen flechas a 12 px cuando hay ancho suficiente, se calcula capacidad con mínimo 26 px y se reparte el ancho restante entre las celdas visibles; sin modificar la geometría del launcher. El estilo de Qt podía limitar el tamaño efectivo del icono anterior; ahora se dibuja un icono centrado de hasta 34 px con escala visual explícita 0,55→1, usando la fuente cuando está disponible y el tema como alternativa. El icono ampliado puede superar levemente la fila de 30 px sin cambiar su altura ni su ancho. Se conservan el orden persistido, giro circular, gestos, nombres emergentes, teclado, retirada y paleta. Primer corte `2430bf6b6a20a1457daf9e52cf94d7b3641ec1ff` no distribuible: Node 166/166 run 50711484717; Qt/paquete run 50711484718 job 156482749634 falló test_visual_density_and_rendered_scale al comprobar borde de delegado; los otros casos de carrusel aprobaron. Se conservan coordenadas fraccionarias y se verifica borde inicial/final en coordenadas del viewport tras asentarse el layout. Corte final `798d9c15ea7bc9d31c5c2b3dc1b5170cdfbc537d`: Node dirigido local y fixture generados, dos fuentes releídas exactas; Node 166/166 run 50711646481 job 156483260447; Qt/paquete run 50711646499 job 156483260642 success. Log QUICK_ACCESS_PIXELS: icono sintético renderizado normal=18, hover=34, slots=4 en ancho 157; teclado también supera 50 %, borde final comprobado, resto de casos de arrastre/rotación/paleta y persistencia en dos procesos aprobados. PACKAGE_ARCHIVE y PACKAGE_INSTALL releídos. Validación automatizada aislada, no afirma apariencia de todos los iconos KDE nativos ni de la versión nueva en escritorio del mantenedor. No se intervino panel KDE, Malvina ni preferencias. Siguiente: observación habitual de T57; retomar T40 LogoArtwork cuando corresponda. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**20/12/2026 — T57/#53, perfeccionamiento de carrusel (decisión vigente).** El mantenedor confirma que el arrastre de favoritos a accesos rápidos funciona en su equipo; solicita reordenar los accesos, realce de al menos 50 %, vuelta circular continua e integración cromática con el launcher. Esta decisión sustituye expresamente el desplazamiento no circular y realce 20→24 del registro anterior. LauncherQuickCarousel.js separa rotación de ventana visible y orden persistido; rueda, flechas (si hay desborde) y teclado recorren cíclicamente último→primero y viceversa, sin cambiar prioridades. LauncherFavorites.move y LauncherFavoritesStore.moveQuick permiten insertar antes/después por desktop ID persistiendo en quickDesktopIds, sin cambiar favoritos; indicador de inserción dorado y avance al sostener arrastre sobre flecha para acceder a elementos no visibles. Se mantienen F6, Enter, Tab, retirada por clic derecho y nombre emergente al hover. Icono 20→30 px (+50 %) en casillero fijo de 30 px; ancho limitado a la fila, sin ampliar launcher. Fondo IslandPopupSurface hereda colores, gradiente, dirección y opacidad del launcher, mezcla 28 % del color de contorno y eleva ligeramente opacidad para diferenciarlo. No se altera panel KDE, otras islas, perfiles ni datos anteriores. Corte `db204452720826c052274e66c9ec8b07d0ae470b`: tres pruebas Node dirigidas locales y generación de fixtures; siete fuentes releídas exactas; Node 166/166 run 50709612851 job 156476872691 success; Qt/paquete run 50709612834 job 156476872900 success. Logs releídos: LauncherQuickAccess test_carousel, test_drag_drop_and_click, test_keyboard_and_hover, test_reorder, test_reorder_narrow y test_theme (8/8 con init/cleanup), LauncherFavorites_write/read en dos procesos, PACKAGE_ARCHIVE y PACKAGE_INSTALL; instalación y retirada aisladas sin modificar KDE. Sin fallos en esos ensayos ni en la primera CI de este corte. Cierre automatizado, no presume validación visual o Wayland nativa de esta versión. Siguiente: observación habitual al actualizar; cuando se solicite, retomar T40 LogoArtwork según orden ratificado. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**20/12/2026 — T57/#53, accesos rápidos de favoritos y carrusel de Soledad.** El mantenedor confirma «funciona perfecto entra a favoritos» de T55/#49 y solicita arrastrar icono/nombre de favorito hasta el costado derecho de la estrella, recuadro redondeado creciente solo dentro de la fila existente, desplazamiento horizontal por rueda y flechas, clic derecho «Quitar acceso», y realce leve al pasar el puntero o seleccionar con teclado, Enter ejecuta. Implementación modular LauncherFavoriteDrag/LauncherQuickAccess, gesto local izquierdo sin DnD externo; arrastrar copia, conserva favorito, IDs separados `quickDesktopIds` persistidos y deduplicados en LauncherFavoritesStore, iconos y nombres resueltos del catálogo vigente, retirar acceso sin quitar favorito. Visible en Apps y Favoritos, oculto en Archivos; si se quita un favorito ya anclado, se conserva su acceso salvo retirada explícita. Posición y ancho limitado a la fila, etiquetas pueden elidirse en columnas estrechas; ListView horizontal recortada, sin bucle infinito, rueda y flechas. Casillero fijo 26 px, icono 20→24 px por hover o selección. F6 local entra y vuelve al buscador (decisión técnica para preservar Tab), izquierda/derecha recorre y revela selección, Enter una ejecución sin repetición, Tab mantiene alternancia Apps/Archivos, Escape no se redefine. Clic o Enter usa selectApplication y cierra launcher. No cambia geometría, panel KDE, otras islas ni preferencias previas. Cortes no distribuibles c9fc414 (menú de retirada no ejecutó), c2e8462 (aserción de tamaño de MenuItem cero; hipótesis inicial de identidad no confirmada), e5c741b (hover/teclado aprobado pero retirada produjo tercera apertura inesperada). 524832d aprobó arrastre/rueda/flechas/retirada y paquete exacto antes de ampliación de hover/teclado. Corte final `cfafe5092b63076cc2e46fd5de19bc5702971db9` separa clic derecho y protección durante despacho de menú, con prueba sin lanzamiento simultáneo. Seis pruebas Node dirigidas y fixtures generados localmente, ocho blobs releídos exactos. Node 166/166 run 50666979074 job 156342210311 success; Qt/paquete run 50666979079 job 156342210237 success; logs LauncherQuickAccess test_carousel/test_drag_drop_and_click/test_keyboard_and_hover, LauncherKeyboardNative, persistencia en dos procesos, PACKAGE_ARCHIVE y PACKAGE_INSTALL releídos. Alcance automatizado cerrado; apariencia e interacción Wayland nativa posterior a T57 no acreditada. No exigir pruebas manuales redundantes. Siguiente: observación habitual de T57; retomar T40 LogoArtwork en tareas de rendimiento según orden vigente. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**20/12/2026 — T55/#49, posición y legibilidad de favoritos (decisión vigente).** El mantenedor confirmó que añadir favoritos y la acción de clic derecho funcionan, pero los controles se veían poco. Ratifica estrella a la derecha de «Aplicaciones / Archivos», en la misma fila y altura, con el grupo entero alineado a la izquierda, por comodidad de teclado. Alterna la misma lista, sin doble panel; estrella sólida de 23 px máximo, blanca/inactiva y dorada/activa con contorno oscuro; control de 30 px y menú contextual de fondo oscuro opaco derivado del tema, texto blanco de 14 px y dimensiones legibles. Se preservan Tab, flechas, Enter, foco, catálogo, archivos, persistencia, proporciones y preferencias; etiquetas eliden solo si falta ancho. Primer corte `052303f6a5b779e41df3bf38518dae58da04c9a5` no distribuible: Node 164/165 run 50663586657 por contrato propio de alineación derecha no actualizado; paquete run 50663586658 por dependencia QtQuick.Layouts ausente del entorno de ensayo. Corregidos contrato y dependencia de CI, y posición final solicitada en `f3d1a474546cdac58c584832600df045f870f351`. Cinco ensayos Node dirigidos en contenedor aprobados y ref/blobs verificados. Node exacto 165/165 run 50664030849 job 156333003520 success; Qt offscreen y paquete exacto run 50664030929 job 156333004132 success, logs LauncherKeyboardNative, LauncherFavorites_write/read, LauncherFavoriteMenuLazy test_lifecycle y test_star_alignment, PACKAGE_ARCHIVE e INSTALL releídos. Corrección cerrada en alcance automatizado; apariencia en KDE/CachyOS real tras el cambio no comprobada aquí. No exige prueba manual redundante. No se modificó panel KDE, Malvina ni datos. Siguiente: continuar T40 desde el estado anterior (LogoArtwork, instancia de fondo sin imagen) cuando el mantenedor lo solicite; T56 continúa con las limitaciones registradas. Plantilla main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**16/12/2026 — T55/#49: decisión vigente de un único panel de favoritos.** El mantenedor descarta expresamente la expansión lateral. Una estrella alterna la lista principal entre categorías y favoritos, sin columna adicional; segundo clic vuelve a categorías. Añadir/quitar con clic derecho, persistencia por desktop ID, búsqueda y teclado. Corte 67d8c10d1b4c4e95aeb2a2c24d4835c726679b5a elimina categoría ficticia, restaura anclajes originales y limita altura de favoritos a la vista normal de categorías independientemente del número guardado. Conserva panel lateral únicamente para categorías normales, Archivos y almacenamiento previo. Issue #49 reabierto con criterio actualizado. Node exacto run 49804785588 job 153445916078 success, paquete 49804785490 job 153445914857 pendiente al registrar. Corte anterior 75ce4137 falló 163/164 por aserción propia duplicada con prefijo incorrecto, sustituida por los nuevos contratos. No instalar corte anterior. 

**16/12/2026 — T55/#49, ratificación de conservación visual del launcher.** El mantenedor objeta el esquema ilustrativo de la respuesta anterior y ratifica que solo desea incorporar favoritos al launcher actual, sin rediseño ni deformación. El esquema no es captura ni recurso del software; error de comunicación propio. Comparación del diff de57ca5b: fórmulas de ancho/alto, columnas, filas, filtros, colores y estilos existentes no se sustituyeron; se detecta riesgo real de cabecera interna más alta por botón de 28 px y alteración del subtítulo de categorías por wrap. Corte 75ce4137885c57612352a716dac8c6dbd7ed7740 reduce estrella a ancho 22, fija sus tres alturas a implicitHeight del título existente y restaura disposición del subtítulo previo; texto del título conserva estilo pero puede elidirse si el ancho no alcanza. Favoritos siguen en subpanel derecho existente, con dimensiones de categoría; no se modifica tema ni configuración. Pruebas estáticas de límites agregadas; CI Node 49803677053 y paquete 49803676839 en curso al registrar. No afirmar equivalencia visual pixel a pixel ni prueba Wayland real. No se exige nueva instalación para inspección; distribuir revisión corregida solo tras CI. T56 permanece pendiente de integración segura. Plantilla c58cc896c7ab8898f33f79f3a4bf20e053494e6e.

**15/12/2026 — pausa expresa del mantenedor, aceptación operativa y cola de reanudación:** confirma «ahora está funcionando bien» tras la actualización indicada para `2e9ed5f27cd1058ec9d6c6b1ba596f2fcd2b134a`. Aceptación general del funcionamiento comunicado, no inferir SHA instalado leído, duración medida, prueba completa de horario ni consumo energético. #17/T44 conserva pendientes de sincronización cromática de islas y medición nativa. **#24, defecto activo prioritario al retomar:** clic derecho en indicadores visibles de bandeja (Control de audio, Steam y, según mantenedor, todos los probados) rompe/cierra el cuadro y no muestra menú, ventana alternativa ni opciones. Amplía el reporte previo limitado a indicador sin icono; no presumir misma causa ni terminación del proceso. Inspección estática del corte 2e9ed5f: SystemTrayRealView.qml c8985ef y LayerShellTraySecondary.qml a65c6b0 reciben RightButton; LayerShellSniMenu.qml f1d3a52 usa reader.readMenu y closeMenu si falla; ruta común candidata, no causa demostrada. Próximo paso al reanudar: recuperar logs de sesión ya afectada, identificar proceso afectado o solo cierre de superficie, rastrear ambas vistas y lector aislado, comprobar fallo sin acciones reales inseguras, corregir y automatizar regresión (Audio, Steam y proveedores restantes; menú real si disponible, degradación segura si no), sin modificar panel KDE. No repetir clics que provocan fallo ni abrir permisos. **Nuevas funciones en cola:** T54 ampliada [#48](https://github.com/nicoarg87/plasma-smartbar/issues/48): Tab alterna Apps/Archivos con foco en búsqueda; flecha abajo desde Apps entra a categorías o resultados si hay consulta, flechas recorren selección visible, Enter abre categoría y ejecuta app seleccionada, launcher se cierra; Espacio descartado para activación, conserva escritura; mantener Super y Super+Espacio ratificados. T55 [#49](https://github.com/nicoarg87/plasma-smartbar/issues/49): estrella en extremo izquierdo del launcher, menú de favoritos a la derecha de proporciones similares a categorías, clic derecho en app ofrece Añadir a favoritos, persistencia; propuesta de identidad desktop ID, deduplicación y quitar favorito, sin cambiar tamaño aprobado. T56 [#50](https://github.com/nicoarg87/plasma-smartbar/issues/50): sobre marco/título arrastrable, mantener botón izquierdo y girar rueda para rotar ventanas/apps como en SO; soltar desactiva, rueda sola conserva pestañas Brave y arrastre normal sin rueda. Viabilidad KWin/Wayland y CSD pendiente; no capturar globalmente entrada ni modificar atajos ajenos. Orden: defectos de estabilidad antes de funciones nuevas, sin alterar prioridades ratificadas; continuar casos pendientes según plantilla. Pausa expresa: solo documentación e inspección estática, ninguna modificación de código, prueba manual requerida ni reinstalación. Plantilla main c58cc896c7ab8898f33f79f3a4bf20e053494e6e.


**15/12/2026 — #17/T44, ratificación y aplicación del límite de fundido:** mantenedor autoriza máximo de 60 s para reducir actividad gráfica y conflictos horarios, conserva 3 s predeterminados y duración configurable, solicita desplegar y validar cambios. `2e9ed5f27cd1058ec9d6c6b1ba596f2fcd2b134a` limita editor a 1–60 segundos o 1 minuto, retira horas por incompatibilidad con máximo, valida límite en JS, C++ y helper/renderer Qt; preferencias heredadas superiores se proyectan al límite al leer sin reescribir archivos, guardado explícito mediante control existente. CI exacta Node 160/160 run 49674597243 job 153007509177 success; Qt offscreen 3/3, paquete e instalación aislada run 49674597207 job 153007509019 success; logs de mezcla de píxeles, aceptación de 60000 ms, rechazo de 60001, cancelación, paquete y diagnóstico comprobados. No se ejecutó animación completa de 60 s ni medición energética nativa; cuatro franjas implican hasta cuatro minutos de fundido programado por día en funcionamiento normal, sin contar solicitudes manuales. Mantiene bloqueo simultáneo y reintento de reloj. Primer intento de publicación excedió cantidad de llamadas, rama intacta verificada, se dividió creación de blobs y publicó un solo commit atómico. Pendiente instalar este corte compilado localmente y activar explícitamente plugin con respaldo, reconfigurar 20:00/30 s si desea (la versión instalada anterior no persistía estos valores). Sin acceso al escritorio local desde ChatGPT; no acreditar despliegue ni validación gráfica KDE. Fundido sincronizado de islas y medición de energía incluyendo plasmashell/KWin pendientes. No alterar panel ni animaciones globales. Plantilla c58cc896c7ab8898f33f79f3a4bf20e053494e6e.


**15/12/2026 — #17, duración configurable y consumo:** mantenedor ratifica mantener fundido de wallpaper configurable y valor inicial de 3 s hasta evaluar personalmente otros tiempos; advierte riesgo de actividad gráfica sostenida y conflicto con franjas al permitir horas (hasta 24 h). No autoriza todavía un nuevo límite ni cambio del valor de fábrica. Inspección de `4101fcb39729ea937846583854cffd40df44e53f`: FadeSurface.qml usa NumberAnimation de opacidad durante toda la transición, libera la imagen saliente y no tiene temporizador de animación en reposo; el helper impide transiciones simultáneas y el reloj difiere la franja mientras hay fundido. Esto evita acumulación, no garantiza bajo consumo durante horas ni cumplimiento puntual de franjas si la duración las excede. Riesgo abierto para T44/rendimiento: medir impacto incremental de renderizado y energía también en plasmashell/KWin, comprobar que retorna a reposo; evaluar límite máximo razonable (propuesta 60 s inicialmente, sin aplicar) y tratamiento de duración incompatible con intervalo horario, sin recortar silenciosamente preferencias ni sacrificar estética. Mantener configurabilidad, 3 s por defecto y controles actuales; no recomendar ensayos de horas mientras no se cuantifique su impacto. Despliegue nativo del motor y sincronización cromática de ambas islas siguen pendientes conforme al registro siguiente. Plantilla c58cc896c7ab8898f33f79f3a4bf20e053494e6e.


**15/12/2026 — #24, confirmación batería y regresión menú sin icono:** mantenedor confirma que ahora ve batería (validación nativa de aparición, no apertura KCM ni transiciones de carga). El antiguo punto aparece como B1/B; al hacer clic derecho en indicador de secundaria la barra se cierra. Identidad del proveedor y causa del cierre aún desconocidas; abreviatura era fallback de título/ID, no estado. Ratifica usar `?` sin imagen. `7bb6b60478af5d1ee6b2db34f10f4317a83d01f4` reemplaza fallback por interrogación y contiene temporalmente el gesto contextual solo para indicadores sin icono (ambas vistas y barrera central de LayerShellSniMenu, conserva identidad, drag, menús con icono y acciones locales, no abre ventana ni consulta ese menú). No afirmar que se corrigió causa de crash: falta log de sesión afectada. CI inicial Node 156/157 por expectativa previa del test de superficie; corregida y ampliada simulación real de openFor en `17c5edd8e8a4cdc9a398a91edacbd2eddf545342`, Node final 157/157 run 49652667531 job 152929424399 success; paquete exacto de código 49652479798 job 152928757604 success, logs PACKAGE_ARCHIVE/INSTALL verificados; commit posterior solo prueba. Mantenedor confirma que Pasar al tema siguiente sigue sin cambiar; no aportó aún diagnóstico manager status y logs. Pedir un único extracto de sesión afectada sin reproducir crash; no sobrescribir pack ni cambiar wallpaper manualmente. T54 en cola tras defectos, sin implementación global. Plantilla c58cc896c7ab8898f33f79f3a4bf20e053494e6e.

**15/12/2026 — #24, icono SNI representado por punto; atajos T54 en cola:** mantenedor confirma que persiste el punto al expandir bandeja y que cambio de tema/wallpaper sigue fallando, no confirma nueva batería. Diagnóstico: SystemTrayRealView y LayerShellTraySecondary dibujaban literalmente «•» al faltar iconSource; StatusNotifierBridge leía solo Id/Title/Status/IconName, no IconPixmap, por lo que un proveedor con imagen real sin nombre no se representa. No se conoce aún la identidad concreta del ítem del mantenedor. `af2c7bc24e6e54b17a60c1b0956a7c8b3cd143c4` incorpora lectura de IconPixmap asíncrona solo si nombre inválido/no resoluble, después de las cuatro lecturas anteriores, conserva límite simultáneo, 750 ms, no autoarranque ni acciones; firma plana a(iiay), máx. 16 imágenes de 128×128, ARGB big-endian y PNG local de hasta 48 px/32 KiB; fallback textual de hasta dos caracteres reales del título/ID, «?» si no hay identidad utilizable, sin inventar icono. No modificar KDE, acciones, permisos, geometría ni anclajes. Primera CI Node 155/157 por dos guardas del decodificador recursivo DBusMenu históricamente inseguro. `ec770e20f4c396282daad0d1f33d81ae5d18bd62` incorpora prueba de IconPixmap por bus privado y JS compatible QML; `d05874cafaacb391fd06c01180090f4f8c35b6c4` separa helper plano sni_dbus_icon_pixmap.h para mantener intactas guardas contra DBusMenu; Node 157/157 run 49649138058 job 152916768828 success, log verificado. `1dab807774c03aab08c817ae30a5bdde425850a5` ajusta prueba Qt a snapshot idéntico sin exigir señal espuria; CI final Node 157/157 run 49649284483 job 152917275241 success; Qt 20/20 run 49649284279 job 152917274552 success (incluye prueba por bus privado del pixmap ARGB con tamaño inválido descartado y regresión de latencia; SNI_LATENCY verificado, la prueba termina con error si el pixmap no es válido); paquete exacto 49649284360 job 152917275839 success, logs PACKAGE_ARCHIVE y PACKAGE_INSTALL verificados. El corte anterior Qt 49648958340 falló por exigir una señal entriesChanged al refrescar una imagen idéntica, corregido en 1dab807. Corte distribuible 1dab807774c03aab08c817ae30a5bdde425850a5. No acreditar todavía renderizado Qt/QML local ni causa exacta del ítem. Próximo consultar CI, corregir fallos; pack cuatro etapas sigue siguiente defecto. **T54 (solicitud expresa, no implementada):** Super sola abre launcher Apps de Soledad con foco inmediato en búsqueda; escribir filtra aplicaciones instaladas, flechas arriba/abajo recorren resultados con selección visible y scroll, Enter abre exclusivamente selección vigente y cierra launcher. Super al abrir launcher revela Malvina solo visualmente, sin activar su editor, sin robar foco ni cambiar autoocultamiento guardado; al cerrar volver al comportamiento normal. Super+Espacio abre Malvina con foco listo para escribir, sin abrir Soledad. Preservar permisos, fullscreen, clics, diseño, archivos y preferencias. Revisar colisiones de Meta con Plasma/KWin y Meta+Espacio, no sobrescribir atajos KDE ni usar captura global indiscriminada; integración Wayland reversible y explícita, separación del teclado local. SoLauncherPopup ya tiene focusInput/appMatches/Enter que abre matches[0], falta recorrido flechas/selección coherente; arquitectura registra atajo global pendiente. Registrar como cola tras defectos actuales, no presentar como implementado. Plantilla c58cc896c7ab8898f33f79f3a4bf20e053494e6e.

**15/12/2026 — T52, precisión del alcance cromático y validación Mail:** mantenedor confirma apertura de correo tras Tab y Enter en instalación local; no acredita búsqueda de mensajes ni revisión instalada exacta. Ratifica mantener diseño, forma, dimensiones, iconos, distribución y buscador Malvina intactos; ningún botón SO en Malvina. La demostración anterior era solo ilustrativa, no diseño. Heredar por defecto color exterior del brillo SO del tema activo; manual mediante selector existente compartido, override independiente y extracción wallpaper todavía pendientes. Solicita respiración luminosa: `6f522b975ca2521b432c0b6a32e7c34fb283512a` reutiliza factor de respiración de Malvina existente solo para categoría y ficha seleccionadas con Tab y popup visible, opacidad 75–100%, sin nuevo temporizador ni activación de respiración si deshabilitada, sin geometría ni controles nuevos. Test `d837624d83c862099d9651cac0573f9e4b1669eb`; Node 155/155 run 49643969541 job 152898198464 y 49644012603 job 152898346610 logs verificados. Paquetes anterior 49642337094 job 152892345046 y nuevo exacto 49643969366 job 152898197449 success; logs PROVIDER_ICON_STORE, PACKAGE_ARCHIVE y PACKAGE_INSTALL verificados. Commit posterior d837624 solo altera test. La actualización distribuible es 6f522b975ca2521b432c0b6a32e7c34fb283512a. Validación gráfica pendiente. Próxima incidencia #24-N5 batería: código NativeAppletAccess exige ID en extraItems, metadatos y ejecutable; no es indicador nativo de carga, ni su ausencia acredita ausencia de hardware. Arch powerdevil distribuye org.kde.plasma.battery.so; falta evidencia de detección local actual. No alterar panel KDE ni inventar estado. Siguiente diagnóstico mínimo de solo lectura de extraItems, metadatos/ejecutable y UPower, antes de decidir corrección. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**15/12/2026 — T52, foco cromático compartido SO/Malvina:** mantenedor solicita que al entrar con Tab la categoría IA/Web/Mail y proveedor elegido utilicen el color luminoso de SO, sin color arbitrario; desea elección manual y sugiere aprovechar colores de wallpaper. Se reutiliza el color exterior `displaySoActivityGlowColor` de SO (mapeado a `glowColor` en RuntimeAppearance, ya editable y guardado por tema), sin nuevo esquema de preferencias. `MalvinaSearch.qml` `f3da3cfbfe73d0a2b950e0442502f88b089c0f32` separa foco de contorno normal; `MalvinaRuntimeIsland.qml` `1d27215a3a1031b7655bbaa1740659c0bf0405ad` conecta color compartido; `SoledadLogoPage.qml` `9009dbab4d2995cb419bb23d6d26b07482c4990b` explica efecto del selector manual existente. Mantener cursor, grosor diferenciado, Enter único, Mail sin consulta, permisos, fondos y geometría. No añadir animación. El selector manual existente cambia el brillo de ambos componentes; no implementado un override exclusivo Malvina ni extracción directa de wallpaper (solicitud del 07/12 pendiente); no confundir paletas ya elegidas manualmente con extracción automática. CI inicial 154/155 run 49642336965 job 152892344958 por expectativa anterior del color, actualizada en `f9d4358ff33d44c49af20b9d1e6c2d3f96ab047d`; CI final Node 155/155 run 49642378747 job 152892498008 success, log verificado; paquete 49642337094 job 152892345046 en ejecución en última consulta. Cableado exacto SO/Malvina confirmado: SoledadMainButton.activityGlowColor y MalvinaSearch.providerFocusColor usan host.displaySoActivityGlowColor. Validación gráfica del nuevo color pendiente. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**15/12/2026 — T52, ratificación de Enter único, foco y Mail:** mantenedor confirma funcionamiento nativo del primer Tab y resaltado al navegar IA/Web, Enter doble anterior y cursor al volver a edición. Sustituye expresamente el doble Enter: Enter desde edición ejecuta proveedor confirmado, desde selección confirma y ejecuta en mismo gesto; Espacio solo confirma, Shift+Enter conserva multilínea, autorrepetición no duplica despacho, candidato inexistente no ejecuta destino anterior. Mantener cursor nativo visible solo al editar; clic/escritura devuelve foco lógico al campo. Mantenedor aclara que resaltado debe responder a paleta personalizada; el dorado fijo #ffd27a anterior no lo hacía. Derivar color de contorno Malvina ya vinculado a tema, aclarado 2.1 en selección/1.7 en edición y grosor reforzado, sin animación nueva. Mail autorizado abre URL HTTPS fija elegida incluso con texto, conserva consulta local y la muestra gris, aviso de que no se transmite; búsqueda real sigue pendiente, sin permisos nuevos, Mail tercera, sin activar servicios deshabilitados. Implementación `5ea47c8bce68bd14d7949b7740571f9283052566`, comentario de contrato `f2f63263aceedb996d76bd8dfbcfd182d2dbce64`; pruebas de funciones reales con señales simuladas en `90717564b7cf3c9e8331db71ac5d8d221200e1ec` aprobó su caso, CI parcial 152/155 por tres expectativas antiguas, corregidas en `5ae5a325b0e960fc988ab6dcf35e482cee9902c2`, `70a42ed45d2e27977d2d3cd89299e831eaf219f4`, `cbb9e4288183a3966730d4a3606121c83b827d84`; CI final Node 155/155 run 49640346318 job 152885241964 success, log verificado; paquete exacto run 49640150358 job 152884589580 success, logs PACKAGE_ARCHIVE y PACKAGE_INSTALL verificados. Cambios posteriores al paquete solo en pruebas. Validación gráfica y apertura Mail local no acreditadas aún. Incidencias batería, punto y pack de cuatro etapas pendientes. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**15/12/2026 — ratificación T52 y validación nativa:** mantenedor informa apertura por categorías y búsqueda de aplicaciones (Aliator y KAppTemplate) tras instalar 3793eee; cierre de regresión general launcher en alcance comunicado, no acredita reapertura Alacritty específica. Confirma resaltado visible al mover flechas en IA/Web, búsqueda directa ChatGPT, selección y consulta Claude y Google: cierre de regresión visual y ruta de búsqueda en alcance comunicado. Aclara que primer Tab desde edición entra en la categoría actualmente visible (por defecto izquierda), no salta a la siguiente; siguientes Tab recorren categorías, Shift+Tab invierte después de entrar; flechas conservan selección; distinguir modo de elección con dorado y mayor grosor, sin animación adicional; conservar Enter directo desde edición y confirmación/segundo Enter desde selección, orden, permisos y datos. Implementado `7c31281373c730b935a7a3e9bf611e994f6ffbf9`; Mail: reporta Enter con consulta 'cerveza' no abre Gmail; corresponde a restricción existente, Mail solo abre URL fija habilitada con campo vacío, no se transmite texto hasta verificar búsqueda y autorización específica. No presentar como búsqueda disponible. CI inicial 154/155 run 49637751814 job 152875965310 por expectativa previa del test del primer Tab; actualización de regresión `41a57f20e402217f6d0c98860a8fea298097eb48` verifica primer Tab, ambas prioridades, recorrido inverso y Mail con/sin texto; CI Node 155/155 run 49637838626 job 152876270757 success, log verificado (primer Tab y Mail con/sin texto); paquete exacto 49637751770 job 152875965421 success, logs PACKAGE_ARCHIVE y PACKAGE_INSTALL verificados. Falta validación gráfica del nuevo modo de selección; no se ha implementado búsqueda de mensajes. No modificar panel KDE; batería, punto sin icono y pack cuatro etapas siguen abiertos. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**15/12/2026 — T52, regresión de teclado y resaltado en uso instalado:** mantenedor confirma cierre de todas las terminales sin terminar SmartBar tras nohup/disown; validación nativa limitada al arranque desacoplado, autoinicio histórico aprobado, no prueba nueva de reinicio. Malvina: Tab recorre las pestañas, pero derecha/izquierda hace desaparecer el contorno al salir de la primera ficha; mantener marcado el proveedor real, predeterminado por orden izquierdo, Enter directo desde edición, Tab selecciona primera opción habilitada y flechas recorren fichas según orden visual. Conservar confirmación explícita previa al envío cuando se navega por fichas, permisos y Mail sin transmisión. Inspección: OutlineStyle.qml Canvas omite pintura si invisible y no pedía repintado al hacerse visible; causa de código compatible con el síntoma, aún no confirmada gráficamente. Corrección experimental `74ce4cd5db2d50ed1f8d4b88cce5dd306d4e52be` solicita paint al hacerse visible/disponible, sin temporizador ni cambios de diseño. Paquete exacto run 49633160549 job 152859500473 success (PACKAGE_ARCHIVE y PACKAGE_INSTALL verificados); prueba de contrato y recorrido `0ff1ebeb1542a5828954a501e103a391664d7f33` Node 155/155 run 49633215444 job 152859700050 log verificado; nueva regresión de funciones QML reales con señales simuladas `451f41191b42f28298b1e30d0bf7295ee101c04e`, CI Node 155/155 run 49633461569 job 152860596107 success, log verificado (predeterminado, Tab, flechas y destino confirmado). El corte final solo añade pruebas a la corrección distribuible; no se acredita renderizado Qt. Sin prueba gráfica Qt/Wayland de la corrección. Otros defectos comunicados: batería ausente en ambas zonas/anclajes, un indicador como punto, y avance de pack personal Día→Atardecer→Noche→Atardecer (amanecer)→Día; conservar cuatro etapas incluso con tema repetido, horarios, recursos y geometría, no restablecer ni deduplicar. Diagnóstico y corrección de esos defectos abiertos, sin tocar KDE. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**T52 — corrección ratificada 15/12/2026:** el mantenedor comunica confusión/pérdida aparente de configuración al cambiar proveedor Mail, solicita lista simultánea de servicios habilitables, alta desde sugerencias sin escribir URL, conservación de imágenes y encuadres entre reinicios, eliminación del tooltip recortado al revelar Malvina y Tab que cambie directamente de pestaña según orden visual, flechas horizontales/verticales para fichas. Mail mantiene autorización individual y apertura sin transmitir texto; búsqueda de mensajes aún no acreditada. Enter confirma selección y siguiente Enter ejecuta, conservando el criterio previo de confirmación explícita; Shift+Tab invierte el recorrido. No confundir cambio de selección con pérdida real de datos (no se inspeccionó configuración local).

**T52 — ratificación y uso nativo del mantenedor, 15/12/2026:** en el corte `56b556115935c8d2a5e004d68ae66ddb0b11ebe1` el mantenedor confirma arranque, estética general del panel de Malvina, apartado Mail, habilitación de Gmail, importación de imagen, forma circular, Aplicar y aparición del icono personalizado. Valida solo ese alcance, no búsqueda Mail. Reporta fichas de proveedores desalineadas y solicita tres columnas iguales, alineadas con las tres pestañas, contenido centrado, filas adicionales hacia abajo (hasta cuatro para diez fichas), sin scroll. Este criterio sustituye fila horizontal única/desbordamiento horizontal; el orden sigue de izquierda a derecha y luego hacia abajo. Mantener arrastre entre filas, selección, modos, datos, permisos y grosor de isla; conservar preferencia histórica IA compacta almacenada, sin efecto de ancho diferenciado en la cuadrícula común. También solicita acceso directo al editor de imagen en Web/IA por proveedor, igual a Mail; la vista Presentación previa no era suficiente para encontrarlo. Reutilizar el editor, carga perezosa, mantener originales y ajustes privados.

**SO launcher — incidencia de reapertura Alacritty, 15/12/2026:** mantenedor informa que elegir Alacritty con una ventana abierta no creó otra ventana. Criterio: el launcher de instaladas solicita un nuevo inicio a cada selección, no activa únicamente una ficha abierta; respetar semántica del proveedor y aplicaciones de instancia única, no matar procesos ni forzar flags arbitrarios. Inspección `SoLauncherPopup.qml` → `SoledadLauncherHost.qml` → `preview_soledad_input_mask.qml` → `native_probes/soledad_input_mask_main.cpp` en `8d22761b92a9892dbdced6b032e2a3620554220d`: cada selección válida invoca `launchDesktopEntry` y se delega `kioclient6 exec` de .desktop local; no hay deduplicación por ventana existente en esta ruta. `startDetached` solo confirma despacho del cliente, no nueva ventana; el log 'aplicación KDE iniciada' es insuficiente para acreditar ventana. Upstream Alacritty.desktop declara Exec=alacritty y Desktop Action New con igual Exec (https://github.com/alacritty/alacritty/blob/master/extra/linux/Alacritty.desktop); configuración instalada y resultado KDE desconocidos. Pendiente diagnóstico mínimo de logs locales y entrada .desktop efectiva, sin cerrar consola, sin duplicar lanzamiento automáticamente. No cambiar backend por hipótesis. T52 y fallo de tema previo continúan abiertos.

**Ratificación posterior del mantenedor, 15/12/2026 — correcciones T52:** la captura y el uso comunicado confirman que la interfaz de pestañas anterior se ejecuta en el escritorio, pero presenta barra de desplazamiento visible, panel inferior desproporcionado y etiquetas genéricas repetidas. Se autoriza restaurar nombres reconocibles de fábrica Web/IA (Google, DuckDuckGo, Yahoo, ChatGPT, Gemini, Claude), sustituyendo el criterio histórico de etiquetas genéricas, sin distribuir ni descargar logotipos propietarios. Panel inferior alineado a la izquierda y ancho proporcional al buscador, ampliable para fichas visibles hasta límite de pantalla; desbordamiento desplazable sin barra visible, respetando opción IA compacta y altura de isla. Pictogramas y textos centrados. Mail debe tener pestaña directa en configuración, nombre, dirección HTTPS, autorización individual, servicios precompletados y edición de imagen local reutilizada; Gmail, Yahoo Mail y Proton Mail como opciones precompletadas deshabilitadas, otros añadibles. Habilitar apertura no equivale a consentir transmitir consultas; se conserva tercera y Enter con texto no envía nada hasta verificar búsqueda real. Se reporta además fallo del menú Soledad «Pasar al tema siguiente»; resolver sin sobrescribir pack, fondo manual, preferencias ni panel KDE.

**T52 — implementación publicada 15/12/2026:** corte experimental `7e52006ef41d96ca1a50475e60eed2b339dd1a6d`. Pista horizontal Web/IA/Mail, pictogramas originales, selección doble, prioridad izquierda y orden independiente persistido; Mail tercera hasta comprobar búsqueda. Modos icono y nombre / solo icono / solo nombre, inicial cuadrada o circular, editor de imagen local integrado. Nombres y URLs editables y proveedores adicionales guardados en el anfitrión experimental continuo. Mail admite proveedores HTTPS definidos por usuario: Enter con campo vacío abre su URL, con texto no transmite y comunica limitación. Búsqueda autenticada real por proveedor pendiente; no se da T52 por cerrada. Sin intervención sobre panel KDE o proyecto-editor. Pendiente instalación del nuevo corte en el equipo y validación cotidiana nativa.

**Uso del corte experimental:** Configuración de Malvina → Presentación, seleccionar proveedor y modo, figura, importar imagen local y ajustar encuadre; Aplicar confirma preferencias. Personalizados Mail permite añadir nombre y URL HTTPS; se conserva tercera y solo abre correo con consulta vacía. Orden por arrastre en la pista y fila, prioridad de izquierda a derecha. Nombres de fábrica genéricos en anfitrión continuo; usuario puede personalizarlos. La búsqueda real de mensajes no está habilitada. Compilar paquete del SHA exacto, detener sesión instalada por gestor, instalar y arrancar; sin sudo, sin reboot ni modificar autoinicio.

**Persistencia e imágenes:** `MalvinaExtended.js`, `MalvinaProviderStore.js`, `MalvinaPresentation.js`, `MalvinaSlots.js`, `MalvinaCategoryTab.qml` y `MalvinaProviderArtworkEditor.qml` separan orden, presentación y edición. QtCore.Settings del anfitrión continuo conserva claves históricas de orden, visibilidad, permisos y navegador, y añade `providersV1`/`extendedV1` en categoría `plasma-smartbar-v01-malvina-layer-probe-providers`; rechaza escrituras inválidas/futuras. No puede recuperar nombres/URLs/extras que el anfitrión anterior nunca persistió. Otros anfitriones de demostración no migrados. `provider_icon_store.h` importa exclusivamente por selección local explícita: PNG/JPEG/WebP según decodificadores Qt, máximo 10 MiB, 4096x4096 y 16 Mpx, normalización PNG hasta 1024 px, identificador SHA-256, directorio privado `$XDG_DATA_HOME/plasma-smartbar-private-icons` (por defecto `~/.local/share/plasma-smartbar-private-icons`), permisos 0700/0600. Temporal hasta Aplicar; cancelar descarta temporal; original intacto, deduplicación, sin descarga ni logotipo comercial distribuido. Copias privadas ya confirmadas no se eliminan automáticamente, incluso si dejan de referenciarse. Encuadre 50–400%, desplazamiento, ajustar/recortar/estirar, cuadrado/círculo; reutiliza `LogoArtwork.qml` manteniendo defaults de SO; carga de ficha solo en categoría/viewport visible y modo con icono, retorno a inicial ante error. Límites, normalización, etiquetas genéricas y retención son decisiones técnicas de esta implementación.

---

**T52 — prioridad, señalización y correo multiproveedor, ratificación 15/12/2026:** el orden horizontal persistido define el valor predeterminado de cada apertura de Malvina: primera pestaña a la izquierda y primer proveedor habilitado/disponible de esa categoría a la izquierda; no requiere selector separado de predeterminado. Al cambiar de pestaña seleccionar inicialmente su primer proveedor habilitado; seleccionar otro para la consulta actual no cambia el orden persistido. Destacar visualmente tanto pestaña activa como proveedor seleccionado, con brillo/contorno conforme a estética aprobada, no solo color; mantener foco y accesibilidad. Pictogramas genéricos sobre el texto de cada pestaña: globo terráqueo Web, sobre Mail, cerebro IA (opción preferida del mantenedor); originales del proyecto o componentes de sistema con derechos verificados, no logotipos comerciales. Mantener una pista de pestañas y fila de proveedores, sin aumentar grosor de isla. Mail usa la misma interacción de búsqueda cuando sea compatible: término y filtros en el servicio elegido, incluidos Yahoo Mail y Proton Mail como candidatos además de Gmail, no defaults comerciales ratificados. Verificar por proveedor, no equiparar documentación del buscador interno con soporte de URL externa. Fuentes oficiales de búsqueda interna: https://support.google.com/mail/answer/7190, https://help.yahoo.com/kb/SLN36721.html, https://proton.me/support/search; Proton limita búsqueda de contenido según habilitación. No se comprobó sesión autenticada ni contrato estable de precarga en Yahoo/Proton. Mail queda tercera hasta acreditar búsqueda real; cuando corresponda permitir cualquiera de las tres posiciones. Propuesta técnica conservadora para catálogo mixto: permitir prioridad Mail solo si su primer proveedor habilitado tiene búsqueda comprobada y autorizada; si no, no enviar texto ni sustituir silenciosamente el destino, indicar incompatibilidad. Mantener permisos por proveedor, acción explícita, HTTPS, navegador del usuario, sin lectura directa, credenciales ni actividad de fondo. Criterios pendientes de integración y pruebas; no modificar Soledad, ni alterar preferencias previamente guardadas.

**T52 — ratificación y aclaración del mantenedor 15/12/2026, distribución y Mail:** debajo de Malvina, una pista horizontal única de tres pestañas Web, IA y Mail (Correo), con selección activa marcada y una sola fila horizontal de proveedores de la pestaña activa. Arrastrar y soltar proveedores dentro de su categoría, desplazando los intermedios; guardar independientemente los órdenes de proveedores y de pestañas y conservar identidades, URLs, nombres, permisos, iconos, encuadres y modos. Web e IA intercambiables; Mail queda tercera mientras solo abra el servicio web. Únicamente si se demuestra que la consulta de Malvina permite buscar realmente mensajes en el servicio de correo, se autoriza permitir que Mail ocupe cualquier posición; tercera por defecto y no desplazar prioridad Web/IA existente. No confundir abrir bandeja con búsqueda. Investigar enlaces HTTPS de búsqueda del proveedor, sin cliente integrado, credenciales, APIs de lectura, automatización de sesión ni actividad de fondo. Gmail admite operadores de búsqueda documentados (https://support.google.com/mail/answer/7190); ruta de navegador #search observada en comunidad (https://support.google.com/mail/thread/178838657/access-page-2-and-beyond-of-sgmail-search-results?hl=en), no contrato público estable ni prueba nativa realizada. Validar por proveedor, codificar consulta y requerir acción explícita de búsqueda y autorización específica antes de transmitir texto; no enviar a destinos editados no verificados ni por cambiar pestaña/arrastrar. Si no es compatible, permitir abrir correo sin transmitir consulta y conservar Mail tercera hasta verificar capacidad real. Criterio técnico propuesto: si no cabe fila, desplazamiento horizontal sin segunda fila; no mover proveedores entre categorías. Mantener navegación por teclado, foco, ancho/altura acotados, orden y datos existentes, política de marcas y almacenamiento privado. Pendiente implementación y verificación.

**T52 — ampliación ratificada por el mantenedor, 14/12/2026:** cada proveedor Web, IA y Correo puede configurarse individualmente en tres modos: icono y nombre (`both`, predeterminado), solo icono (`icon`) o solo nombre (`text`). Si se muestra icono, usar imagen local personalizada válida o inicial tipográfica del nombre en su ausencia/error, con forma cuadrada/circular. Solo nombre no reserva espacio ni carga imagen; solo icono conserva nombre accesible y ayuda identificativa. Cambiar modo no elimina imagen, encuadre, nombre, URL, permisos ni orden. Conserva requisitos de privacidad y ausencia de marcas de fábrica. Esta ratificación sustituye la obligatoriedad anterior de mostrar simultáneamente icono y nombre.

**T52 — especificación funcional ratificada por el mantenedor, 14/12/2026 (sustituye criterio de solo texto anterior):** en las tres pestañas Web, IA y Correo cada ficha muestra icono y nombre por defecto (modos configurables según ampliación 14/12). Sin imagen personalizada, generar la inicial del nombre ingresado por el usuario con tipografía y colores propios, dentro del mismo espacio cuadrado o circular; ejemplo G/D/Y solo después de introducir esos nombres. Una imagen local elegida manualmente sustituye la inicial, no el nombre ni la URL; si no existe o no puede leerse, regresar a la inicial. Configuración individual con selección de archivo local, vista previa, forma cuadrada/circular, encajar/recortar/estirar, acercar/alejar y desplazamiento horizontal/vertical, guardar o cancelar; encuadre no destructivo, independiente del botón SO y del tema. No distribuir logotipos comerciales ni descargarlos automáticamente; no incluir nombres comerciales como etiquetas predeterminadas en instalaciones nuevas: conservar enlaces HTTPS y descripciones genéricas funcionales; el usuario escribe su nombre. Mantener identificadores internos y dominios necesarios para enlaces/consentimiento; no confundir evitar etiquetas comerciales con ocultar destino o permiso. Conservar nombres ya guardados por el usuario, órdenes, enlaces, permisos y demás preferencias al migrar, sin borrar datos ni reinterpretar identidad. Código original MIT, imágenes originales autorizadas CC0 1.0; imágenes importadas privadas locales, fuera de repositorio y paquete, respetando derechos de terceros. Aviso visible en configuración: «Plasma SmartBar Islands es un proyecto independiente y no está afiliado a los proveedores de servicios disponibles». No afirmar exención legal. Mantener navegación, ancho acotado y altura, sin actividad periódica ni cliente de correo. Criterios técnicos propuestos: reutilizar LogoArtwork.qml y extraer controles de encuadre de la ruta activa SoledadLogoPage.qml, no duplicar ni reactivar LogoEditor.qml legado; cargar solo imágenes visibles, validar formato y tamaño, preservar originales, no usar red para imágenes. Catálogo concreto de Correo, límites de archivos y mecanismo de persistencia siguen pendientes; etiquetas genéricas numeradas son una opción técnica, no texto definitivo.

**Antecedente T52 — criterio de presentación sustituido, 14/12/2026:** nombres de proveedores en texto plano por defecto, tipografía y estética propias; no distribuir logotipos de terceros ni incorporarlos automáticamente desde Internet. El mantenedor plantea permitir al usuario elegir manualmente una imagen obtenida por su cuenta y habilitarla por proveedor desde configuración; propuesta técnica: importar archivo local validado, mantenerlo fuera de repositorio/paquete y permitir volver al nombre, sin consultas de red en segundo plano. No afirmar que la descarga concede licencia ni que la personalización elimina toda responsabilidad. Preservar categorías Web/IA/Correo ya ratificadas, permisos y preferencias; detalles de importación, tamaños, formatos, modos visuales y catálogo de Correo pendientes de diseño. MalvinaSearch.qml ya representa proveedores con texto; no confundir la maqueta ilustrativa con implementación. No se cambia código en esta consulta de diseño.

**T53 — cierre en alcance probado, 14/12/2026:** mantenedor confirma que al pulsar la rueda sobre SO se minimizan y restauran las ventanas como se había planteado. Se acredita el gesto nativo comunicado, no una auditoría de todos los escritorios/actividades ni latencias o interferencias externas. CI previa Node 149/149 run 49229956413 en `b728bee72640341dd2e8dd9f81c105611fff2fa4`; paquete/instalación aislada run 49229767001 en `175565b5289e303fa141938f4db6d0ffd0bc94c5`, único cambio posterior test de rueda. No nueva lectura de identidad local. T53 cerrada en alcance probado, T52 activa; T47 sigue suspendida. No repetir pruebas ni reinstalación. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**Ratificación del mantenedor — 14/12/2026:** completar clic central SO (T53) antes de programar T52, incorporando el esquema conceptual compacto de pestañas Web, IA y Correo presentado en la conversación. T47 queda suspendida hasta retomar el orden vigente. No alterar requisitos de navegación, persistencia, estética y permisos previamente aprobados; no cliente residente de correo. T53 implementada en rama experimental, CI verificada, pendiente uso nativo (Estado). No reabrir T49/autoinicio.

**Solicitud del mantenedor — 12/12/2026, Malvina (T52, próxima programación; concepto de pestañas ratificado posteriormente el mismo día):** sustituir «Aplicaciones (maqueta)» y reorganizar las opciones accesibles por Tab en tres pestañas seleccionables Web, IA y Correo, con presentación compacta y una sola categoría de proveedores visible a la vez. Permitir organización horizontal de pestañas y de iconos según preferencia, y selección de los accesos que el usuario quiera mostrar/anclar dentro de cada categoría. Conservar proveedores existentes, órdenes y preferencias guardadas, navegación por teclado, búsqueda Web/IA, permisos y navegador configurado; no restablecer ni perder datos al migrar. Correo abre la página web del proveedor elegido (Gmail, Yahoo u otros) sin cliente integrado, credenciales, lectura, sincronización, notificaciones ni consultas en segundo plano. Reutilizar política de URL HTTPS y componentes comunes de presentación; no construir tres motores independientes ni mantener activos componentes no visibles sin necesidad. Mantener altura de isla, foco, fullscreen y estética aprobada. El concepto está aprobado para futura programación, no el diseño final: mecanismo exacto de arrastre/desplazamiento/anclaje, límites de Correo, catálogo, defaults, dimensiones y transición inicial quedan por definir; conservar capacidad existente de hasta diez Web y diez IA. Outlook/Proton son ejemplos, no defaults ratificados. Validar clic y teclado, reordenación y persistencia, ancho limitado y ausencia de actividad periódica adicional; respetar licencias de iconos. Diferir implementación hasta consolidar integridad y piloto del [hito 02](HITO_02_INSTALACION_EXPERIMENTAL.md). Estado: concepto aprobado, no implementado.

**Ratificación del mantenedor 07/12/2026 — T39:** optimizar CPU, memoria y energía para equipos de recursos limitados, sin sacrificar características visuales, efectos, animaciones, funciones ni capacidad de respuesta aprobadas. El mantenedor comunica uso habitual sin congelamientos ni problemas generales en su equipo Core Ultra 7/32 GB; no equivale a certificar estabilidad en otros equipos. Medir antes de modificar y conservar equivalencia visual; no introducir perfiles reducidos ni cambios de valores predeterminados sin autorización.

**Ratificación 07/12/2026 — separación temática y nuevas solicitudes:** geometría de islas independiente de temas/packs cromáticos; cambiar tema, GIF o wallpaper no impone silueta o dimensiones personales. Conservar imágenes, encuadre propio del recurso, paletas y transiciones; no borrar snapshots históricos, favoritos ni respaldos integrales. El filtro inicial protege formas/radios/dimensiones de islas y formas/medidas exteriores de controles; máscara y encuadre del logo siguen ligados al recurso, criterio técnico reversible. Mantener extracción de colores del botón SO. Nueva opción solicitada: sugerir colores a partir del wallpaper, voluntaria, sin vigilancia continua ni sustituir paletas guardadas sin Aplicar; determinar fuente local y compatibilidad, no cambiar fondo para analizar. Nueva función solicitada: clic central sobre SO alterna minimizar ventanas y restaurar las previamente visibles, conservando posición, tamaño y maximización; las ya minimizadas quedan como estaban (propuesta técnica conservadora), no cerrar ni afectar panel KDE; preservar clic izquierdo/derecho y giro de rueda. Alcance de escritorios/actividades y API nativa se verificará antes de implementar; preferir escritorio/actividad actuales y no ventanas ajenas. Ambas nuevas funciones quedan en cola, sin alterar prioridad #26; no implementadas aún.

**Orden operativo vigente:** consultar la prioridad ratificada el 06/12/2026 en [la plantilla rectora](PLANTILLA_INSTRUCCIONES_CHATGPT.md). Las prioridades anteriores son antecedentes, no órdenes activas.

**Ratificación 06/12/2026 — retirada del atajo de alineación (#4):** eliminar del menú del agarre la acción contextual de retorno inmediato («Alinear isla 1 a la derecha ahora», «Centrar isla 1 ahora» y «Volver a posición de [app]»). El arrastre no guardado es temporal; al cambiar la aplicación/maximizada superior se recupera el perfil aplicable o la referencia general, respetando apilamiento, fullscreen y retorno automático configurable sin maximizadas. Esta decisión sustituye las especificaciones históricas del atajo inmediato; no elimina el modo centrado ni el retorno automático.


**Ratificación 06/12/2026 — editor de posiciones (#4):** perfil predeterminado permanente separado, editable numéricamente en px desde la derecha y aplicable sin modificar excepciones; perfiles individuales muestran desplazamiento, permiten edición exacta y restablecimiento exclusivamente de la aplicación elegida. Se conserva la acción explícita «Fijar posición para todas las apps» que retira excepciones con respaldo. Editor con secciones separadas, tamaño adaptado al área disponible y desplazamiento si es necesario; preservar apilamiento, fullscreen y retorno configurable. La confirmación nativa del mantenedor valida la corrección global anterior `d39746b`.

**Aclaración del mantenedor 06/12/2026 (#4):** «Fijar posición para todas las apps» establece una referencia común para todas las aplicaciones maximizadas y deja sin efecto las excepciones anteriores, conservando una copia local de las anteriores. Solo una nueva acción individual explícita crea una excepción posterior. Mantener retorno configurable a derecha sin maximizadas, fullscreen y reglas de apilamiento. No sobrescribir perfiles por arrastre.

**Ratificación 06/12/2026 — diagnóstico y compatibilidad (#26):** el usuario puede consultar siempre el informe local y los errores técnicos disponibles antes de decidir enviarlo; también si rechaza envío, para diagnosticar por su cuenta. Si falta detalle, indicarlo y permitir enviar informe mínimo revisable. Consentimiento por informe; sin envío automático. Clasificación por distribución, versiones Plasma y SmartBar, gravedad, módulo/firma y ámbito Soledad, Malvina, ambas o general/compartido (desconocido si no hay evidencia). Detectar dependencias/capacidades, aislar fallos y degradar de forma segura; hardware confirmado ausente, como Bluetooth, implica ocultar indicador sin afectar arranque. No simular hardware ni confundir error de detección con ausencia. Transporte, retención e interfaz exacta pendientes.

**Informes voluntarios de fallos (#26), solicitud 05/12/2026:** ante fallo o cierre inesperado ofrecer al usuario enviar un informe breve al desarrollador o rechazar el envío; autorización explícita por informe, sin envío automático. Facilitar estadísticas de errores recurrentes con informes recibidos. Diseño de transporte, interfaz exacta, campos y retención a evaluar, sin modificar política de logs locales ni panel KDE. Ver #26.

**Icono del selector rápido SO (#47), ratificación 05/12/2026:** mostrar exclusivamente el icono de la aplicación sobre el logo existente, sin fondo, borde ni recuadro redondeado propio. Conservar dimensiones, posición, desaparición al retirar el cursor y comportamiento de rueda ya aprobado.

**Selector rápido SO por rueda — solicitud 05/12/2026 (#47):** al girar la rueda sobre el botón SO, sea imagen/GIF o texto, recorrer las aplicaciones del cajón de ventanas abiertas y activar la seleccionada inmediatamente, sin abrir el cajón. Mostrar su icono pequeño temporalmente sobre el logo, restaurar al retirar el puntero sin modificar la imagen ni tema. Primer corte: arriba avanza desde SO hacia afuera, abajo retrocede, recorrido circular; si una aplicación agrupa ventanas, preferir activa no minimizada, luego superior por apilamiento, fallback a primera UUID vigente. No minimizar, cerrar ni lanzar programas con rueda; preservar clics, pulsación larga, perfiles y grosor.

**Miniaturas SO — estética de las islas, ratificación 05/12/2026 (#16):** las vistas previas individuales y agrupadas heredan en vivo la temática de Soledad: colores, degradado, opacidad, respiración y contorno. El volumen y silencio integran la misma superficie sin recuadro de fondo independiente; deslizador e icono reutilizan los colores de acento y resplandor activos de SO, texto según su paleta. Conservar tamaño, selección/cierre, arrastre, rueda, muteo, preferencias independientes y audio por aplicación. No fijar un amarillo para todos los temas.

**Audio SO — rueda del mouse, ratificación 05/12/2026 (#16):** desplazar la rueda sobre el deslizador de volumen en una miniatura individual o agrupada sube/baja el volumen de la aplicación sin pulsar botones. Conservar arrastre, silencio, identidad verificada, preferencias y límites 0–100; no alterar volumen general.

**Ratificación 04/12/2026 — audio SO (#16):** se adelanta el desarrollo experimental del indicador de reproducción, silencio/reactivación y volumen por aplicación en fichas y vistas previas; cada opción configurable independientemente y fuera de temas. No alterar volumen general ni micrófono; si varias ventanas comparten sesión, presentar control compartido. Solo exponer controles con identidad verificable y proveedor disponible. MPRIS y reproductor general conservan su fase posterior.


**Regla vigente de aceptación operativa — 04/12/2026:** [Registro íntegro](PLAN_SANEAMIENTO.md). Aplicar la plantilla rectora; no equivale a prueba ejecutada.


**Launcher SO — navegación, selección múltiple y vistas previas, ratificación 04/12/2026 (#6, #14):** debajo de la ruta actual, una única fila de controles de igual altura, iconos y márgenes coherentes; de izquierda a derecha: Atrás, Adelante, Inicio (casita + texto), Abrir ubicación, Abrir (Abrir todos si hay selección múltiple), y engranaje al extremo derecho. Archivos entra vacío, sin enumerar automáticamente la carpeta personal ni cargar miniaturas, con el mismo ancho y alto del modo Aplicaciones previo. No crecer por cantidad de resultados ni selección: desplazamiento vertical. Solo dos anchos estándar de Aplicaciones (una columna o dos, acotados a pantalla); textos largos pueden activar el doble ancho, que permanece mientras la solicitud esté activa aunque cambien los resultados al escribir. Borrar búsqueda sin navegación recupera el ancho inicial. Mantener orden y altura uniforme de controles; en anchos reducidos permitir representación compacta por iconos con nombres accesibles y ayuda contextual, Inicio con casita y texto siempre que quepa. Escribir consulta o pulsar Inicio habilita resultados; borrar la consulta vuelve a vacío; cerrar limpia búsqueda y selección. Flechas recorren historial de carpetas; Inicio vuelve a personal y lista su contenido por solicitud explícita; sin botones Subir carpeta ni Abrir en gestor. El conjunto Aplicaciones–interruptor–Archivos se alinea al margen derecho de la segunda línea, mantiene separación y anchuras estables al cambiar modo o ensanchar el panel. Las etiquetas Aplicaciones y Archivos también seleccionan directamente su modo, mediante la misma transición del interruptor. Clic selecciona, Ctrl+clic añade/quita; doble clic izquierdo sin Ctrl abre exclusivamente el elemento pulsado (carpeta en launcher o documento con aplicación asociada); brillo por ficha reutiliza colores de respiración SO; Abrir entra en carpeta individual o abre documentos con aplicación predeterminada de su formato, Abrir todos debe abrir cada documento en ventana independiente cuando la aplicación lo permita, sin sustituir el documento previo; si el programa no ofrece esa capacidad, informar la limitación sin cambiar la asociación. Abrir ubicación abre carpetas contenedoras sin duplicar. Menú contextual Abrir con… permite elegir una aplicación compatible por tipo MIME, sin cambiar asociaciones del sistema; gestor elegible entre predeterminado y gestores instalados (Dolphin, Konqueror, Thunar y compatibles), preferencia local persistente. Engranaje abre un diálogo propio de configuración de archivos que hereda colores, degradado, transparencia, respiración y contornos de Soledad, no un menú de gestores: selector de gestores disponibles y casilla Mostrar vistas previas de imágenes, Aplicar/Cancelar; preferencia persistente, activada inicialmente para conservar el comportamiento previo. Desactivada impide cargar miniaturas y zoom; se conserva icono genérico. Miniatura fija a la derecha, zoom flotante al pasar el mouse, desaparece al retirar cursor/clic fuera, GIF animado en ampliación; sin alterar tamaño de fichas ni islas. Miniatura fija 64×48; ampliación reducida un 25 % respecto del primer corte, hasta 192×144 de imagen (marco 198×150), hacia el extremo derecho junto a la miniatura, centrada verticalmente en su fila y limitada al interior del launcher; prevalece el límite del marco cerca de los bordes. Conservar proporciones de imagen. Motor de búsqueda independiente y sin cambios. No ejecutar archivos seleccionados como programas; apertura documental explícita. La validación de búsqueda recursiva por «playa» fue aprobada en CachyOS; las nuevas acciones requieren validación propia.


**Menú del agarre — precisión 04/12/2026:** eliminar del menú de uso real la entrada informativa «SO conectado a tareas reales (solo lectura)». El grupo de simulación y su separador aparecen exclusivamente en modo de pruebas; no se altera la conexión a tareas reales ni sus funcionalidades.


**Menú contextual del agarre — organización ratificada:** agrupar con separadores configuración y apariencia, comportamientos automáticos (autocontraer SO, autocontraer bandeja y volver a la derecha al desmaximizar), indicadores anclados, posición/perfiles por aplicación y, al final, diagnóstico/simulación. Conservar acciones, visibilidad contextual, casillas y preferencias; no añadir controles.


**Anclajes — precisión del mantenedor, 03/12/2026:** la selección de indicadores permanentes debe ser reversible. Anclar muestra temporalmente el indicador en primaria, también cuando está contraída, sin modificar su ubicación ni orden guardados. Desanclar lo retira de la fila contraída y restaura su ubicación habitual (si pertenece a primaria, permanece allí cuando está expandida). Mover mediante arrastre conserva su semántica independiente. El menú de anclajes muestra el icono real de cada proveedor y distingue el acceso independiente al volumen de Plasma del indicador SNI habitual. Esta precisión reemplaza la promoción persistente de ubicación por anclaje de la decisión anterior.


**Bandeja — nuevos valores y anclajes ratificados:** al abrir la secundaria, conservar clics en Soledad y dentro de la secundaria; cerrarla al hacer clic fuera sin contraer la fila ni SO. Por defecto, fila expandida: audio, redes/Wi-Fi, batería cuando disponible y micrófono mientras su indicador de captura está activo; restantes en secundaria. Conservar ubicaciones explícitas, incluso anteriores. Fila contraída: ningún indicador por defecto; selección individual de anclajes persistentes mediante el menú del agarre. Anclar promueve a primaria, desanclar conserva ubicación, mover a secundaria quita el anclaje. No simular estados ni sustituir la acción propia de cada proveedor. La implementación de cierre externo por pérdida de foco en Wayland no equivale todavía a detectar todo clic global.


**Precisión de bandeja secundaria — 02/12/2026:** clic derecho sobre la flecha abre/cierra el panel flotante hacia abajo en posición superior, izquierdo mantiene la expansión horizontal. El panel secundario hereda en vivo degradados, colores, transparencia, respiración y contorno de Soledad. No confundir estos gestos sobre la flecha con la activación individual del indicador. Arrastre bidireccional y persistencia requieren validación nativa.

**Bandeja de dos niveles — decisión 02/12/2026:** fila horizontal de indicadores seleccionados, panel flotante secundario bajo flecha mediante clic derecho, arrastre bidireccional sin activar servicios ni cambiar grosor; clic izquierdo breve sobre un indicador abre su acción habitual en ambas zonas, clic derecho conserva menú contextual. Guardar ubicación sin duplicar indicadores ni confundir arrastre con activación. Mantener las reglas de autocontracción y seguridad existentes; nuevos defaults y tratamiento especial de privacidad pendientes de ratificación.

**Ratificación de Malvina — 02/12/2026:** durante el desarrollo experimental los tres buscadores Web y los tres permisos de consulta IA se inicializan activados cuando no existe una preferencia guardada; en el paquete de distribución los seis valores iniciales son desactivados. Respetar preferencias explícitas, restricciones técnicas y autorización por proveedor; Gemini continúa sin envío de consulta. No se habilita transmisión a proveedores personalizados.

**Ratificación de bandeja SNI — 02/12/2026:** los menús contextuales muestran iconos temáticos junto a las opciones, preferentemente los nombres provistos por la aplicación, con respaldo semántico cuando sea inequívoco; nunca ejecutar acciones por el icono de presentación. Abrir manualmente la bandeja conserva su expansión al elegir opciones, salvo autocontracción explícitamente habilitada o falta real de espacio. El menú contextual puede cerrarse tras la selección sin cerrar la bandeja.

**Ratificación del 02/12/2026 — bandeja real:** la bandeja permanece expandida al utilizar una opción de un indicador salvo autocontracción habilitada expresamente o limitación de espacio ya aprobada. Abrir/cerrar el menú no contrae la bandeja. Los menús contextuales SNI heredan por defecto los colores, degradado, respiración y opacidad de Soledad; el usuario puede elegir fondo sólido propio configurable, sin alterar la isla, otros paneles ni preferencias de autocontracción. No repetir validaciones funcionales aprobadas sin cambio relevante.

**Prioridad histórica del 02/12/2026:** [antecedente en Estado](ESTADO_PROYECTO.md); no aplicar como orden vigente.

> Revisión de encabezados: 01/12/2026; no acredita una versión ni prueba nueva. Véase [Estado](ESTADO_PROYECTO.md).

> Licencias: MIT para originales no gráficos, CC0 1.0 para imágenes propias autorizadas; respetar terceros. [Política íntegra](CONSTITUCION_TECNICA.md).
>
> Entorno: CachyOS, Plasma 6/KWin/Wayland y Fish (`and`, scripts Bash mediante `bash`). [Regla íntegra](CONSTITUCION_TECNICA.md).
>
> Prevalencia y pruebas: decisiones ratificadas posteriores, evidencia diferenciada, protección del panel y logs; [regla íntegra](CONSTITUCION_TECNICA.md).
## Proyecto: Plasma SmartBar Islands

**Versión histórica de referencia:** 0.41 — Contorno SO configurable con y sin ventanas  
**Fecha de esa versión de referencia:** 16 de noviembre de 2026  
**Plataforma de referencia:** Linux con KDE Plasma 6, KWin y Wayland; CachyOS es la plataforma inicial de desarrollo y pruebas  
**Estado:** especificación funcional de un proyecto con prototipo experimental en `prototype/v0.1-islas-so`, parcialmente validado en CachyOS; no hay versión estable instalable. Repositorio oficial: https://github.com/nicoarg87/plasma-smartbar. Consultar Estado para evidencia actual.  
**Propósito adicional:** Este documento debe poder entregarse a otra conversación o a un desarrollador para continuar sin empezar de cero.

> **Para otro chat o desarrollador:** Este manual es la referencia de verdad. Respetar las decisiones CONFIRMADAS y separar los detalles POR DEFINIR, los complementos FUTUROS y las SUGERENCIAS TÉCNICAS. No inventar diseños ni crear renders sin que el autor lo pida. La última infografía sobrecargada y las láminas contradictorias se descartaron. El objetivo inicial no incluye reproductor multimedia ni efectos sofisticados. La meta de distribución es **Linux con KDE Plasma**, independiente de la distribución; GNOME, Cinnamon, Windows y macOS quedan fuera de alcance.

---

**Evaluación y resolución de problemas (ratificación 02/12/2026):** el [protocolo consolidado de ocho reglas y control contra bucles](https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/PLANTILLA_INSTRUCCIONES_CHATGPT.md#criterios-obligatorios-de-evaluación-resolución-y-cierre--ratificados-02122026) rigen los trabajos documentales y de ingeniería, sin modificar el diseño funcional. Evaluar contra el alcance y criterios de aceptación, ejecutar y verificar la corrección, registrar evidencia, cerrar formalmente y continuar sin confirmaciones redundantes. Aplicar también el informe obligatorio de resolución incompleta o fallo de la misma plantilla: etapa pendiente, ejecución/evidencia, errores propios o impedimentos concretos, alternativas y corrección/reanudación, e intervención humana mínima si procede. No sustituir ejecución por informe; sincronizar todos los registros antes de comunicar cierre.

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

**Licencia vigente:** MIT para código y documentación propios, según [LICENSE](../LICENSE). Permite uso, estudio, copia, modificación, redistribución, comercialización y forks, respetando los avisos MIT y los derechos de terceros. Reemplaza referencias anteriores de licencia del software propio.

**Dirección del proyecto:** el titular y mantenedor del repositorio oficial establece los objetivos funcionales y los criterios de diseño. Los colaboradores pueden abrir issues, proponer cambios mediante pull requests y crear forks, pero sus propuestas no se incorporan automáticamente. Nadie recibe permiso de escritura por contribuir. Una versión alternativa no representa por sí misma el proyecto oficial.

**Colaboración deseada:** revisión de bugs, pruebas entre distribuciones Plasma, corrección de fallos, rendimiento, accesibilidad y mejoras que respeten las reglas de geometría constante, foco, superposición y pantalla completa. Las grandes modificaciones de diseño requieren discusión y aprobación explícita antes de implementarse.

**Prioridad:** estabilidad y compatibilidad por encima de efectos decorativos. La primera versión funcional se construye sin animaciones complejas ni MPRIS. Cualquier reutilización de código de terceros debe ser compatible con MIT y las obligaciones de terceros y mantener avisos de autoría y licencias correspondientes.

**Protección de la rama main:** configurar las reglas de ramas y permisos desde la interfaz de GitHub; la existencia de esta cláusula por sí sola no activa las protecciones de GitHub. Ninguna regla puede impedir que otra persona haga un fork conforme a la licencia MIT y los derechos de terceros.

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
- **Licencia vigente MIT:** los antecedentes de licenciamiento no cambian esta política. La ausencia de licencia en material ajeno no implica autorización de reutilización.
- **Registro histórico v0.7 (exclusividad sustituida en v0.22):** altura constante, ventanas y pestañas no desplazadas, SO agrupado por aplicación por defecto, fullscreen oculta todo, multimedia y animaciones quedan para fases posteriores. La antigua exclusividad de SO/bandeja **ya no rige**: véase sección 34.

### Apéndice histórico de continuidad

Sustituido por la sección 16 y las reglas operativas consolidadas. No copiar resúmenes de etapas anteriores como instrucciones nuevas.

## 20. Constitución técnica y jerarquía de decisiones — NUEVO EN v0.8

La especificación funcional vigente es la de este Manual Maestro, bajo la dirección funcional del mantenedor oficial. Se distinguen: **(a)** invariantes obligatorias del diseño, **(b)** preferencias configurables, **(c)** ideas de futuras fases y **(d)** hipótesis técnicas a validar. Una sugerencia o pull request externo no cambia automáticamente un requisito confirmado.

**Orden de autoridad dentro del repositorio oficial:** requisitos confirmados de la constitución técnica y este manual > especificaciones aprobadas para una etapa concreta > propuestas e issues abiertos > bocetos o ilustraciones conceptuales. Ante una contradicción, documentar y pedir decisión al mantenedor antes de cambiar el comportamiento.

**Principios operativos:** no romper programas ni sus pestañas; respetar el fullscreen real; mantener grosor constante; conservar control de foco; no introducir efectos que cambien la geometría; preferir código existente compatible, rendimiento y pruebas; no anunciar compatibilidad universal sin haberla probado.

**Derechos de terceros:** los forks son libres conforme a MIT para código propio y a las licencias de otros materiales. Las decisiones de incorporación y publicación de la versión oficial permanecen en manos de los mantenedores autorizados. La marca o nombre del proyecto podrá regirse separadamente de la licencia del código, cuando se documente de forma adecuada.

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

**CONFIRMADO POR EL MANTENEDOR:** ratificar el software y la documentación propios bajo **MIT**, sustituyendo el marco anterior, sin imponer esa licencia a las imágenes. Imagen tropical con palmera, barra rústica y atardecer producida en ChatGPT autorizada bajo **CC0 1.0** para permitir su uso comercial, reproducción e impresión en productos por terceros, conforme a los derechos disponibles. El archivo original exacto se recibió después y se entrega solo en un **ZIP de prueba local; aún no está incorporado a GitHub**. Ver [Licencias de recursos gráficos](LICENCIAS_RECURSOS_GRAFICOS.md).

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
