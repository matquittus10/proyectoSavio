# Savio Virtual (`proyectoSavio`)

> *"Todo claro, a tiempo y en un solo lugar. Seguimiento escolar sin confusiones."*

Plataforma web centralizada de seguimiento de tareas, entregas y calificaciones escolares, desarrollada por capas siguiendo la guía del **Taller de Desarrollo de Software Asistido por IA** (Parte 1) y el documento [Inception Deck - SavioVirtual.pdf](./Inception%20Deck%20-%20SavioVirtual.pdf).

## Kit de Contexto (Parte 1)
- [AGENTS.md](./AGENTS.md) — Reglas de arquitectura, separación de capas, código limpio y comandos de verificación.
- [docs/dominio.md](./docs/dominio.md) — Actores, roles, diagrama de estados, reglas de negocio (`RN-01` a `RN-09`) y casos de uso.
- [docs/api.md](./docs/api.md) — Contrato exacto de la API REST (`/api/...`), payloads y formato uniforme de errores.
- [docs/prompts-log.md](./docs/prompts-log.md) — Bitácora de 5 iteraciones reales y mantenimiento del contexto.

## Stack Tecnológico
- **Backend:** Node.js + Express + SQLite (`better-sqlite3`) + JWT + `bcryptjs` (`backend/src/`)
- **Frontend:** Vue 3 + Vite + Pinia + Vue Router + Axios (`frontend/src/`)
- **Tests:** Vitest + Supertest (`backend/tests/`, `frontend/tests/`)

## Arranque en Local

### 1. Backend
```bash
cd backend
npm install
npm run dev
```
La API inicia en `http://localhost:3000` y ejecuta automáticamente las migraciones y la semilla inicial si la base de datos SQLite está vacía.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
La aplicación web inicia en `http://localhost:5173` (con proxy configurado hacia `/api` en `localhost:3000`).

## Cuentas de Demostración (Semilla)
Contraseña común para todas las cuentas de prueba: `savio123`

| Rol | Persona | Correo |
|---|---|---|
| Coordinación Académica | Lic. Mendoza | `mendoza@savio.edu` |
| Docente | Prof. Carlos Rojas | `carlos@savio.edu` |
| Docente | Prof. Elena Quispe | `elena@savio.edu` |
| Estudiante | Sofía Vargas | `sofia@savio.edu` |
| Estudiante | Mateo Paredes | `mateo@savio.edu` |
| Padre / Tutor | Patricia Vargas (madre de Sofía) | `patricia@savio.edu` |

## Comandos de Verificación
```bash
# Pruebas backend (unitarias + integración Supertest con SQLite en memoria)
cd backend && npm test

# Pruebas frontend (Pinia store + componentes Vue)
cd frontend && npm test

# Build de producción frontend
cd frontend && npm run build
```
