# Bitácora de Prompts y Mantenimiento del Contexto (`docs/prompts-log.md`)

Registro de iteraciones reales durante el desarrollo modular de **Savio Virtual** (Parte 1), documentando fallos detectados, correcciones aplicadas mediante la fórmula de 5 bloques y actualizaciones permanentes en `AGENTS.md` y `docs/api.md`.

---

## Iteración 1 — Fuga de SQL en la capa `services/` al cerrar tareas

### 1. Prompt inicial enviado
> Implementa `backend/src/services/tareaService.js` para crear, editar y cerrar tareas. Al cerrar una tarea, marca las entregas pendientes como `no_entregado` dentro de una transacción.

### 2. Qué falló en la respuesta de la IA
- La IA importó `obtenerDb()` directamente en `tareaService.js` y ejecutó sentencias `db.prepare('UPDATE entregas ...')` dentro del servicio para envolver el cierre en una transacción SQLite.
- Esto violó la regla de arquitectura de `AGENTS.md` que prohíbe mezclar consultas SQL fuera de `backend/src/models/`.

### 3. Corrección del prompt y regla agregada
Se reescribió el prompt en modo **Plan** con la fórmula de 5 bloques:
```text
[ROL] Actúa como ingeniero backend senior en Node.js + Express + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md (RN-07), @docs/api.md y @AGENTS.md.
[TAREA ATÓMICA] Diseña cerrarTarea en backend/src/services/tareaService.js delegando SQL y transacciones a models/.
[RESTRICCIONES]
- No modifiques archivos todavía (modo Plan).
- Prohibido importar obtenerDb() o escribir SQL en services/.
- Usa ejecutarEnTransaccion(fn) exportada desde models/academicoModel.js y funciones de tareaModel.js y entregaModel.js.
[VERIFICACIÓN] Lista los archivos a crear/editar y el test de atomicidad en tareasEntregas.test.js.
```
- **Regla agregada a `AGENTS.md`:** *"Prohibido importar `obtenerDb()` dentro de `services/`. Para operaciones compuestas atómicas (ej. cierre de tarea o inscripción con generación de entregas), usar `ejecutarEnTransaccion(fn)` exportada desde `models/`."*

---

## Iteración 2 — Inscripción tardía de estudiantes sin entregas generadas (`RN-01`)

### 1. Prompt inicial enviado
> Crea el endpoint `POST /api/academico/inscripciones` para inscribir un estudiante en un curso y rechazar duplicados con 409.

### 2. Qué falló en la respuesta de la IA
- El servicio solo insertaba la fila en `inscripciones`.
- Si un estudiante se inscribía a un curso que ya tenía tareas en estado `abierta`, sus entregas no se generaban en la tabla `entregas`, provocando que no apareciera en el panel de revisión del docente (`GET /api/tareas/:tareaId/entregas`).

### 3. Corrección del prompt y regla agregada
Se aplicó un prompt atómico especificando explícitamente `RN-01`:
```text
[ROL] Actúa como ingeniero backend senior en Node.js + Express + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md (RN-01) y @docs/api.md (POST /api/academico/inscripciones).
[TAREA ATÓMICA] Ajusta inscribirEstudiante en backend/src/services/academicoService.js para que genere entregas pendientes de las tareas abiertas del curso.
[RESTRICCIONES]
- Ejecutar inscripción + generación de entregas en una sola transacción (ejecutarEnTransaccion).
- Usar INSERT OR IGNORE en models/ para evitar conflictos si existiera un registro previo.
- No afectar tareas que ya están en estado cerrada.
[VERIFICACIÓN] Agrega una prueba de integración en backend/tests/academico.test.js validando que un estudiante inscrito tarde reciba solo las entregas de tareas abiertas.
```
- **Regla agregada a `AGENTS.md`:** *"Al inscribir un estudiante en un curso, se deben generar automáticamente entregas `pendiente` (`INSERT OR IGNORE`) para las tareas `abierta` existentes del curso dentro de la misma transacción."*

---

## Iteración 3 — Transiciones inválidas permitidas en calificación de entregas (`RN-04`)

### 1. Prompt inicial enviado
> Implementa `PATCH /api/entregas/:id/calificar` y `PATCH /api/entregas/:id/no-entregado` en `entregaService.js`.

### 2. Qué falló en la respuesta de la IA
- La IA validó el rango de `nota`, pero permitió calificar entregas que seguían en estado `pendiente` y permitió marcar `no_entregado` una entrega que ya estaba `entregado`, rompiendo el diagrama de estados de `docs/dominio.md`.
- Además, utilizó listas de strings hardcodeadas directamente dentro de condicionales (`if (estado !== 'entregado' && ...)`).

### 3. Corrección del prompt y regla agregada
```text
[ROL] Actúa como ingeniero backend senior en Node.js + Express + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md (sección 4 y RN-04/RN-05) y @AGENTS.md.
[TAREA ATÓMICA] Endurece la máquina de estados en backend/src/services/entregaService.js.
[RESTRICCIONES]
- Centralizar ESTADOS_CALIFICABLES y ESTADOS_BLOQUEADOS_ESTUDIANTE en backend/src/utils/constants.js.
- Devolver 409 Conflict si se intenta calificar una entrega pendiente o marcar no_entregado una entrega ya enviada/calificada.
- Usar variables booleanas con prefijo claro (esEstadoCalificable, estaPendiente).
[VERIFICACIÓN] Verificar en backend/tests/tareasEntregas.test.js las transiciones válidas y los rechazos 409/400.
```
- **Regla agregada a `AGENTS.md`:** *"El flujo de estados de `entregas` es estricto (`pendiente`, `entregado`, `entregado_tarde`, `no_entregado`, `calificado`) y toda transición debe validarse en `services/` usando las constantes `ESTADOS_CALIFICABLES` y `ESTADOS_BLOQUEADOS_ESTUDIANTE` de `utils/constants.js` (retornando `409 Conflict` ante transiciones inválidas)."*

---

## Iteración 4 — Contrato incompleto en reportes de estudiante y control de vínculo para tutores (`RN-06`)

### 1. Prompt inicial enviado
> Implementa `GET /api/reportes/estudiante/:estudianteId` para que Sofía y Patricia consulten el resumen académico.

### 2. Qué falló en la respuesta de la IA
- Primero, el payload omitía el listado de entregas calificadas con su retroalimentación docente (`historial_calificaciones`), obligando al frontend de Patricia (tutora) a hacer cruces adicionales para mostrar comentarios del profesor.
- Segundo, la protección inicial delegaba únicamente en `requerirRoles('estudiante', 'tutor', 'coordinacion')` en la ruta, asumiendo sin verificar que un `tutor` solo pediría el ID de su propio hijo (brecha de acceso horizontal).

### 3. Corrección del prompt y regla agregada
```text
[ROL] Actúa como ingeniero backend senior con enfoque en diseño de contratos API y control de acceso.
[CONTEXTO] Revisa @docs/dominio.md (RN-06, CU-06) y @docs/api.md (GET /api/reportes/estudiante/:estudianteId).
[TAREA ATÓMICA] Implementa verificarAccesoReporteEstudiante y agrega historial_calificaciones en backend/src/services/reporteService.js.
[RESTRICCIONES]
- Un estudiante solo puede consultar su propio ID (403 si pide otro).
- Un tutor solo puede consultar IDs presentes en tutor_estudiante (403 si no existe vínculo).
- Mantener la validación de vínculo en services/ usando existeVinculoTutor de academicoModel.js.
[VERIFICACIÓN] Cubrir acceso permitido y denegado (403) para estudiante y tutor en backend/tests/reportes.test.js.
```
- **Regla agregada a `docs/api.md`:** Se incorporó el campo `historial_calificaciones` en el contrato exacto de `GET /api/reportes/estudiante/:estudianteId`.
- **Regla reforzada en `AGENTS.md`:** Doble barrera obligatoria: autorización de rol en `middleware/auth.js` + verificación explícita de propiedad/vínculo en `services/`.

---

## Iteración 5 — Fallo real de `localStorage` en pruebas de frontend Vitest bajo Node.js v26

### 1. Prompt inicial enviado
> Crea pruebas unitarias en Vitest con `happy-dom` para `frontend/src/stores/authStore.js` y `frontend/src/views/LoginView.vue`, limpiando `localStorage.clear()` en `beforeEach`.

### 2. Qué falló en la respuesta de la IA (verificado al ejecutar `npm test`)
- Al ejecutar `cd frontend && npm test` en Node.js `v26.15.0`, 4 de 5 pruebas fallaron con:
  `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided.`
  `TypeError: Cannot read properties of undefined (reading 'clear')`.
- La IA asumió que `environment: 'happy-dom'` siempre reemplaza `globalThis.localStorage`, pero Node.js v26 expone un getter global que oculta el almacenamiento de `happy-dom` si no se inicializa explícitamente en el setup de Vitest.

### 3. Corrección aplicada y regla agregada
- Se creó `frontend/tests/setup.js` definiendo un `Storage` en memoria determinista sobre `globalThis.localStorage` con `Object.defineProperty`, y se registró `setupFiles: ['./tests/setup.js']` en `frontend/vite.config.js`.
- Tras el cambio, las 5 pruebas de frontend pasaron en 2.7s y `npm run build` compiló sin errores.
- **Regla agregada a `AGENTS.md`:** *"En pruebas de frontend con Vitest + `happy-dom` bajo Node.js 22+, mantener `frontend/tests/setup.js` como `setupFiles` en `vite.config.js` para proveer un `localStorage` en memoria determinista y verificar siempre `npm test` + `npm run build` antes de cada commit."*
