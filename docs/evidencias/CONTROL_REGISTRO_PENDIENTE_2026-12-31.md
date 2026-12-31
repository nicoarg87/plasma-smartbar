# Control de coherencia del registro — 31/12/2026

Al verificar T47-EB29 con `tools/validate_operational_state.cjs`, el control de evidencia P08 individual aprobó 21 casos y el validador de Estado aprobó 19 casos sintéticos, pero la comprobación del registro real rechazó 15 entradas históricas: `kind: progress` con `evidence.status: pending`. Error propio de clasificación documental, no una regresión del producto ni una prueba fallida de las islas.

Se conserva cada entrada, su ID, etapa, tarea y evidencia íntegra, sin modificar estados P08 ni acreditar cierres retroactivos. Sólo se corrige el valor `kind` a `pending` para esos 15 eventos. El validador sigue exigiendo P08 verificado para `progress`, admite `pending` únicamente con P08 pendiente y tarea coincidente, rechaza repetición idéntica de evidencia en la misma etapa y conserva el tratamiento de `no-progress`. 24 casos del validador y el registro completo aprobados localmente, además del registro P08 T47-EB29.

IDs reclasificados:
- `2026-12-26-t56-ssd-integracion-pendiente`
- `2026-12-26-t56-ssd-n1-ci-pendiente`
- `2026-12-27-t56-ssd-n2-pendiente`
- `2026-12-27-t56-ssd-n2-r1-reintento`
- `2026-12-27-t56-ssd-n3-pendiente`
- `2026-12-27-t56-ssd-n3-sync-pendiente`
- `2026-12-27-t56-ssd-n4-pendiente`
- `2026-12-27-t56-ssd-n4-compilando`
- `2026-12-27-t56-ssd-n5-pendiente`
- `2026-12-27-t56-ssd-n5-r1-pendiente`
- `2026-12-27-t56-ssd-n5-r1-compilando`
- `2026-12-28-t61-r1-malvina-wheel`
- `2026-12-28-t61-r1-mask`
- `2026-12-28-t61-r1-geometria-estable`
- `2026-12-28-t61-r2-central-dos-gestos`

El estado operativo único se restauró en el commit main `1e351781ec0be3e7a35748b182015fecdf2d197e`. Rector `71070525519803c0f92c50eb62d683ad3e84daec`.
