# T56 — Propuesta de integración nativa en KWin (borrador interno)

**Estado:** propuesta no enviada ni autorizada como cambio de KWin oficial. No es un paquete instalable. Rector main `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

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

### Consulta propuesta a mantenedores de KWin (no enviar aún)

> We have a private integration test on KWin 6.8.3 for cycling individual windows using left-button hold on a draggable server-side titlebar plus vertical wheel. The test preserves ordinary titlebar drag, wheel-only handling and release, including stationary delayed moves, changing focus, window removal and provider disconnect. A decoration-local QObject filter alone cannot receive wheel once InteractiveMoveResize consumes it earlier in the input chain. Is there an existing supported local ownership mechanism we have missed, or would KWin maintainers be open to reviewing an optional compositor-owned gesture/extension point with no external input capture? We can share the exact virtual test and discuss a narrowly scoped implementation; the test patch is not intended as a production package.

## Decisión pendiente

No remitir la consulta, parche ni solicitud externa sin autorización expresa del mantenedor SmartBar. No instalar un compositor experimental, enganchar entrada global, modificar el KWin del equipo, panel, permisos o decoraciones. La contribución oficial no garantiza aceptación, plazo ni versión de distribución. T56-CSD se conserva independiente y no se habilita por este prototipo.
