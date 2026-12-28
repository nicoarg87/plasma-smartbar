# T56 — Propuesta de integración nativa en KWin (borrador interno)

**Estado:** consulta técnica enviada el 27/12/2026 a KDE Discuss Development, recibida y pendiente de aprobación de moderador; no visible públicamente ni con URL de tema verificada. No se autoriza un cambio de KWin oficial. No es un paquete instalable. Rector main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

## Objetivo

Mantener el botón izquierdo sobre la parte arrastrable del título de una ventana nativa, girar la rueda vertical para activar ventanas individuales en ambas direcciones y liberar para finalizar. No cambiar la decoración, el arrastre sin rueda, la rueda sola, los botones, el fullscreen ni los atajos ajenos. El origen es una decoración del compositor (SSD), nunca el nombre de una aplicación. La futura compatibilidad CSD queda en un módulo separado, sin permisos nuevos ni captura global.

## Evidencia reproducible

- [Prueba KWin 6.8.3](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52193223124), job 161397603561, SHA SmartBar `2c33cd2c569837e5c81534860c21cfd64a53ba74`, fuente KWin `3e528155d822d41285a509d09751a88fa956267f`: 31 aprobadas, 9 de regresión, cero fallos; cuatro XFAIL upstream esperados. `SMARTBAR_T56_REAL_MODEL_OWNER=pass same_private_session initial3_to2 forward_reverse_wrap disconnect_restart release_no_move`.
- [Código de ensayo](https://github.com/nicoarg87/plasma-smartbar/tree/2c33cd2c569837e5c81534860c21cfd64a53ba74/prototype/v0.1/tests/t56-ssd-target), modificación temporal de fuentes KWin en CI, no instalable ni enviado a upstream.
- [KWin virtual de control](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52194639656), mismo PID con tres ventanas reales en dos grupos, desconexión segura y SO 4/4.
- No atribuir al KWin oficial el comportamiento del compositor modificado ni afirmar equivalencia binaria con CachyOS 6.8.3-1.1.

## Problema de integración y propuesta para revisión de KWin

La entrega local de eventos de decoración no basta: `MoveResizeFilter` consume axis durante movimiento antes de `DecorationEventFilter`; el press de título puede iniciar movimiento mediante temporizador incluso sin desplazamiento. `cancelInteractiveMoveResize()` sí cancela el temporizador y movimiento, pero llamarlo desde un evento local que ya no llega no resuelve la propiedad del gesto. La fuente exacta y sus ocho comprobaciones estáticas están registradas en Arquitectura.

Explorar con KWin una capacidad **local, cooperativa y opcional**, gestionada por el propio compositor: delimitar el dueño original del press semántico de título y dispositivo, reclamar sólo ante rueda vertical elegible, cancelar atómicamente el movimiento pendiente/estacionario, mantener propiedad hasta release o invalidación aunque cambie foco; conservar ruta normal en ausencia de capacidad, preservar movimiento ya real y controles. La selección debe resolver UUID nativos elegibles y rechazar datos caducados; para SmartBar el proveedor de orden es sólo lectura, acotado y por eventos, nunca fuente de entrada ni activación arbitraria. Si faltara proveedor o capacidad, no alterar conducta normal ni arrastrar otra ventana; no introducir un protocolo público de control sin revisión de KWin. La elección de una operación nativa genérica o interfaz pública concreta corresponde a revisión upstream. El prototipo de ensayo no es un API definitivo.

### Primer borrador interno (histórico, no enviado en esta forma)

**27/12/2026 — T56/#50: consulta técnica enviada a KDE Discuss, pendiente de moderación.** El mantenedor aprobó el texto castellano (incluida la presentación personal como aficionado al vibe coding y apertura a críticas) y se envió su traducción inglesa, con asistencia de IA explícita, en [Development](https://discuss.kde.org/c/development/10), título «Plasma SmartBar Islands — Project introduction and a question about KWin». El foro mostró «Post Needs Approval», «We've received your new post but it needs to be approved by a moderator before it will appear» y un post pendiente. Se acredita recepción para moderación, no publicación pública, respuesta ni aceptación técnica; aún no hay URL del tema. Se incluyó enlace al repositorio y al ensayo 52193223124 (31+9 sin fallos en compositor modificado). No se envió código ni MR, no se cambió KWin instalado. No duplicar el mensaje. Rector `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**Título:** KWin development question: optional titlebar hold + wheel window cycling (Plasma SmartBar Islands)

> Hello KWin developers, and thank you for your work on Plasma.
>
> I'm contacting you as an AI-assisted technical representative, with the authorization of the maintainer of Plasma SmartBar Islands (https://github.com/nicoarg87/plasma-smartbar). It's an independent, experimental desktop companion with MIT-licensed code for KDE Plasma 6 and Wayland, built with Qt/QML. It consists of two compact, modular islands: Soledad helps manage open windows, launch applications and access system-tray controls; Malvina offers quick web, AI and mail access. Our goal is to complement Plasma without replacing its panel or compromising the stability of KWin.
>
> We're exploring an optional interaction: hold the left mouse button on a draggable server-side titlebar and turn the mouse wheel to cycle individual windows, then release to end the gesture. Normal dragging, wheel-only actions and window controls should stay intact. Client-side decorations are a separate compatibility task.
>
> In an isolated, temporarily modified KWin 6.8.3 test compositor, we verified the gesture with real window groups and provider disconnect/restart: 31 integration tests and 9 upstream regression tests passed, with no failures. This is not a production patch or a claim of support in stock KWin. Test: https://github.com/nicoarg87/plasma-smartbar/actions/runs/52193223124
>
> We observed that MoveResizeFilter consumes wheel events before DecorationEventFilter once a delayed interactive move starts. Is there a supported compositor-local mechanism we should use, or would you consider discussing an optional native gesture or extension point that avoids external/global input capture?
>
> We'd appreciate your guidance before taking this further. Thanks for your time.

## Decisión pendiente

La consulta técnica ya fue autorizada; no remitir parche, MR ni solicitud adicional sin autorización expresa. El primer contacto fue recibido para moderación; registrar su URL pública y respuesta sólo cuando se observen; no hacer envíos duplicados. No instalar un compositor experimental, enganchar entrada global, modificar el KWin del equipo, panel, permisos o decoraciones. La contribución oficial no garantiza aceptación, plazo ni versión de distribución. T56-CSD se conserva independiente y no se habilita por este prototipo.
