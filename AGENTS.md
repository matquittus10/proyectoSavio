# AGENTS.md - Reglas del Proyecto Savio Virtual

## Stack y Arquitectura
- Backend: Node.js + Express + better-sqlite3 (`backend/src/`).
- Frontend: Vue 3 + Vite + Pinia + Axios (`frontend/src/`).
- Tests: Vitest + Supertest (`backend/tests/`, `frontend/tests/`).

## Estructura Obligatoria (Separación de Capas)
- `backend/src/db/`: conexión SQLite, migraciones y semilla.
- `backend/src/models/`: únicamente consultas SQL parametrizadas.
- `backend/src/services/`: lógica de negocio pura (sin `req` ni `res` de Express).
- `backend/src/controllers/` y `backend/src/routes/`: manejo HTTP y enrutamiento.
- `backend/src/middleware/`: JWT, autorización por rol y manejo centralizado de errores.
- `backend/src/utils/`: validadores puros, constantes de dominio y clase `AppError`.

## Reglas de Código Limpio (Obligatorias)
- Funciones pequeñas con responsabilidad única (SRP).
- Prohibido usar números mágicos: usar constantes con nombres descriptivos en `backend/src/utils/constants.js` (y equivalentes en frontend).
- Evitar condicionales negativas complejas; usar variables booleanas con prefijo claro (`esValido`, `tienePermiso`, `estaCerrada`).
- Prohibido mezclar SQL dentro de `controllers/`, `routes/` o `services/`. Todo acceso a SQLite vive exclusivamente en `models/` y `db/`.
- Prohibido pasar `req` o `res` a `services/` o `models/`. Los servicios reciben objetos planos y retornan datos o lanzan `AppError`.
- Todas las consultas SQL deben usar parámetros preparados (`?`), nunca interpolación de strings.

## Reglas de Dominio y Contratos
- El flujo de estados de `entregas` es estricto (`pendiente`, `entregado`, `entregado_tarde`, `no_entregado`, `calificado`) y toda transición debe validarse en `services/`.
- El cierre de una tarea y la transición de sus entregas `pendiente` a `no_entregado` deben ejecutarse en una transacción SQLite atómica.
- Todas las fechas límite se almacenan y comparan en formato ISO-8601 UTC.
- Cada rol (`coordinacion`, `docente`, `estudiante`, `tutor`) debe pasar tanto por autorización de rol (`middleware/auth.js`) como por verificación de propiedad/vínculo en `services/`.
- Formato de error HTTP obligatorio: `{ error: { codigo, mensaje, detalles } }`.

## Documentación de Referencia
- Antes de implementar o modificar endpoints, leer `docs/dominio.md` y `docs/api.md`.
- Ante ambigüedad en los requisitos, preguntar antes de asumir.
- Al corregir un error recurrente de la IA, registrar el aprendizaje en `docs/prompts-log.md` y actualizar estas reglas si aplica.

## Comandos de Verificación
- Backend tests: `cd backend && npm test`
- Frontend tests: `cd frontend && npm test`
- Frontend build: `cd frontend && npm run build`
