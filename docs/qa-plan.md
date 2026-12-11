# Plan de Pruebas de Calidad — Savio Virtual

Proyecto: **Savio Virtual — Plataforma Centralizada de Seguimiento de Tareas y Calificaciones Escolares**
Versión del plan: **1.0**
Última actualización: **2026-12-11**

Stack: Vue 3 + Vite + Pinia + Axios (frontend) · Node.js + Express + SQLite `better-sqlite3` (backend) · Vitest / Supertest / `happy-dom` / `@vue/test-utils` (testing).

---

## 1. Objetivo

Definir la estrategia de aseguramiento de calidad para **Savio Virtual**, describiendo los componentes bajo prueba, los niveles y herramientas de verificación y la matriz de casos de prueba a cubrir. El plan sirve como guía de ejecución para validar que el flujo central del dominio —publicación de tareas (`abierta` → `cerrada`), gestión de entregas (`pendiente` → `entregado` / `entregado_tarde` / `no_entregado` → `calificado`), emisión de recordatorios y detección de rezago académico— funciona de extremo a extremo respetando la separación de capas (`AGENTS.md`), el contrato de la API (`docs/api.md`) y el control de acceso y propiedad para los 4 roles (`coordinacion`, `docente`, `estudiante` y `tutor`).

---

## 2. Alcance

### Dentro del alcance

- **Salud y autenticación**: verificación de conectividad SQLite (`GET /api/health`), inicio de sesión con credenciales institucionales (`bcryptjs` + JWT), consulta de perfil (`/api/auth/me`) y control de acceso por rol y propiedad/vínculo.
- **Módulo académico**: listado de usuarios por rol, creación y consulta de cursos y materias según el alcance del rol, asignación de docentes titulares, inscripción de estudiantes con generación automática de entregas pendientes para tareas abiertas (`RN-01`) y vinculación tutor–estudiante.
- **Módulo de tareas**: publicación con generación transaccional de entregas (`RN-01`), consulta filtrada y cálculo de urgencia (`vencida`, `proxima`, `en_plazo`, `completada` según `RN-08`), edición de tareas abiertas y cierre atómico con transición de entregas pendientes a `no_entregado` (`RN-07`).
- **Módulo de entregas y calificaciones**: envío y actualización por estudiantes con cálculo UTC de entrega a tiempo o tardía (`RN-02`), bloqueo ante tarea cerrada o entrega calificada/no entregada (`RN-03`), máquina de estados estricta (`RN-04`), validación de rango de nota `[0, puntaje_maximo]` (`RN-05`) y registro de retroalimentación.
- **Módulo de reportes y seguimiento**: resumen académico por estudiante con recordatorios, promedios por materia e historial de calificaciones (acceso propio para estudiante, por vínculo para tutor y global para coordinación según `RN-06`) y tablero de coordinación con detección de rezago (`RN-09`).
- **Frontend**: vista de inicio de sesión con accesos demo de las personas del Inception Deck (`LoginView`), vistas por rol (`EstudianteView`, `DocenteView`, `TutorView`, `CoordinacionView`), stores Pinia (`authStore`, `savioStore`), router con guardas de autenticación/rol, interceptor Axios y componentes reutilizables (`NavbarBar`, `EstadoBadge`).
- **Comportamiento de la API**: códigos HTTP, validadores puros, persistencia SQLite en memoria y formato uniforme de error `{ error: { codigo, mensaje, detalles } }`.

### Fuera del alcance

- Pruebas de rendimiento, carga o estrés a gran escala (aplicación académica con SQLite embebido).
- Funcionalidades excluidas en el Inception Deck: pagos de pensiones/mensualidades, contabilidad escolar, red social abierta, mensajería masiva sin moderación o capacidades LMS avanzadas (SCORM, foros complejos, exámenes cronometrados).
- Compatibilidad con navegadores heredados (validado en navegadores modernos de escritorio y móvil).
- Pentesting externo o auditoría de infraestructura productiva (el hardening básico de seguridad de la API corresponde al plan de seguridad de la Parte 2).

---

## 3. Componentes bajo prueba

| Componente | Módulo | Rutas / Vistas |
|---|---|---|
| Backend API — Salud y Auth | `backend/src` | `GET /api/health` · `POST /api/auth/login` · `GET /api/auth/me` |
| Backend API — Académico | `backend/src` | `GET /api/academico/usuarios` · `GET /api/academico/cursos` · `POST /api/academico/cursos` · `GET /api/academico/materias` · `POST /api/academico/materias` · `POST /api/academico/inscripciones` · `POST /api/academico/tutores` · `GET /api/academico/mis-estudiantes` |
| Backend API — Tareas | `backend/src` | `GET /api/tareas` · `GET /api/tareas/:id` · `POST /api/tareas` · `PATCH /api/tareas/:id` · `PATCH /api/tareas/:id/cerrar` |
| Backend API — Entregas | `backend/src` | `GET /api/tareas/:tareaId/entregas` · `POST /api/tareas/:tareaId/entregas` · `PATCH /api/entregas/:id/calificar` · `PATCH /api/entregas/:id/no-entregado` |
| Backend API — Reportes | `backend/src` | `GET /api/reportes/estudiante/:estudianteId` · `GET /api/reportes/coordinacion` |
| Capa DB y Utilidades | `backend/src/db` · `backend/src/utils` · `backend/src/middleware` | `connection.js` · `migrate.js` · `seed.js` · `validators.js` · `constants.js` · `AppError.js` · `auth.js` · `errorHandler.js` |
| Frontend — Vistas | `frontend/src/views` | `/login` (`LoginView.vue`) · `/estudiante` (`EstudianteView.vue`) · `/docente` (`DocenteView.vue`) · `/tutor` (`TutorView.vue`) · `/coordinacion` (`CoordinacionView.vue`) |
| Frontend — Stores y Router | `frontend/src/stores` · `frontend/src/router` | `authStore.js` · `savioStore.js` · `router/index.js` |
| Frontend — Componentes y Servicios | `frontend/src/components` · `frontend/src/services` · `frontend/src/utils` | `NavbarBar.vue` · `EstadoBadge.vue` · `services/api.js` · `utils/constants.js` |

---

## 4. Estrategia de pruebas

Se aplican los siguientes niveles, de menor a mayor alcance:

### 4.1 Pruebas unitarias

- **Backend**:
  - Validadores puros (`backend/src/utils/validators.js`): correos, enteros positivos, roles, gestiones, fechas ISO-8601, URLs HTTP(S), puntajes máximos y rangos de nota.
  - Lógica de negocio en `services/` con reloj inyectable (`ahora`) y SQLite `:memory:` (p. ej. cálculo de `entregado_tarde` y urgencias de recordatorio).
  - Migraciones y semilla idempotente (`backend/src/db/seed.js`).
- **Frontend**:
  - Store Pinia `authStore.js` con cliente `api` mockeado y `localStorage` determinista provisto por `frontend/tests/setup.js`.
  - Componentes y vistas aislados (`EstadoBadge.vue`, `LoginView.vue`) mediante `@vue/test-utils` y `happy-dom`.

### 4.2 Pruebas de integración (API)

- **Backend**: usando **Supertest** sobre la instancia Express creada con `crearApp()`, conectada a una base de datos SQLite en memoria (`:memory:`) reiniciada en cada prueba con `ejecutarSemilla(db)`. Validan la cadena completa `route → middleware (JWT/roles) → controller → service → model → SQLite` y las transacciones atómicas (`ejecutarEnTransaccion`).
- **Frontend**: integración de stores Pinia (`authStore`, `savioStore`), interceptor Axios (`services/api.js`) y guardas de navegación por rol (`router/index.js`) bajo `happy-dom`.

### 4.3 Pruebas E2E (propuestas)

- **Playwright** (pendiente de implementar): recorrido completo en navegador real con los 4 perfiles del Inception Deck — Lic. Mendoza crea curso/materia → Prof. Carlos publica tarea → Sofía entrega → Prof. Carlos califica con retroalimentación → Patricia consulta el historial y promedio de Sofía.

### 4.4 Pruebas manuales

- **Humo (smoke)**: arranque local de backend (`localhost:3000`) y frontend (`localhost:5173`), verificación de `GET /api/health` e inicio de sesión con las 4 cuentas demo.
- **Exploratorias**: validación de casos borde en formularios (fechas límite, URLs inválidas, cierre de tareas, actualización de entregas, redirecciones por rol).

### 4.5 Pruebas de seguridad y aceptación (siguiente etapa)

- Validación automatizada de controles de seguridad (`backend/tests/security.test.js`: tokens manipulados/expirados, intentos IDOR/RBAC entre docentes/estudiantes/tutores, cargas SQLi y XSS) y verificación de `npm test` + `npm run build` en verde antes de cada merge o entrega.

---

## 5. Stack y herramientas

| Nivel | Herramienta | Comando |
|---|---|---|
| Unitarias / Integración (backend) | Vitest + Supertest + SQLite `:memory:` | `cd backend && npm test` |
| Unitarias / Componentes (frontend) | Vitest + `happy-dom` (`setup.js`) + `@vue/test-utils` | `cd frontend && npm test` |
| Build de producción (frontend) | Vite | `cd frontend && npm run build` |
| E2E (propuesto) | Playwright | `npx playwright test` |
| CI (propuesto — Parte 3) | GitHub Actions (`.github/workflows/ci.yml`) | Push / PR hacia `main` |

---

## 6. Matriz de casos de prueba

> Estado: **A** = cubierto por tests automatizados actuales (`backend/tests/` y `frontend/tests/`) · **P** = propuesto para ampliar cobertura.
> Códigos HTTP esperados: `200`/`201` éxito, `400` validación, `401` no autenticado, `403` rol o recurso fuera de alcance, `404` no encontrado, `409` conflicto o transición de estado inválida.

### 6.1 Base de datos, Validadores y Salud

| ID | Caso | Entradas esperadas | Resultado esperado | Estado |
|---|---|---|---|---|
| SYS-01 | Verificación de salud del sistema | `GET /api/health` (público) | `200`, `{ status: "ok", database: "connected" }` | A |
| SYS-02 | Migraciones y semilla idempotente en `:memory:` | Dos ejecuciones seguidas de `ejecutarSemilla(db)` | Primera siembra 6 usuarios, 3 tareas y 6 entregas; segunda retorna `sembrado: false` sin duplicar | A |
| VAL-01 | Validación de emails | `sofia@savio.edu`, `correo-invalido`, `""` | `true` solo para email válido | A |
| VAL-02 | Validación de enteros positivos y roles | `1`, `0`, `-3`, `1.5`, `docente`, `superadmin` | Acepta solo enteros `> 0` y los 4 roles del dominio | A |
| VAL-03 | Validación de gestión, fechas ISO y URLs HTTP(S) | `2026`, fecha ISO válida, `https://...`, `javascript:alert(1)` | Rechaza gestiones no numéricas de 4 dígitos, fechas inválidas y protocolos no HTTP(S) | A |
| VAL-04 | Validación de puntaje máximo y rango de notas | `puntaje_maximo` en `(0, 100]` y `nota` en `[0, puntaje_maximo]` | Rechaza `0`, negativos, `null` o valores superiores al máximo | A |

### 6.2 Autenticación y Autorización

| ID | Caso | Entradas esperadas | Resultado esperado | Estado |
|---|---|---|---|---|
| AUTH-01 | Login con credenciales válidas | `sofia@savio.edu` + `savio123` | `200`, devuelve JWT y perfil sin `password_hash` | A |
| AUTH-02 | Login con contraseña incorrecta | `sofia@savio.edu` + contraseña errónea | `401` (`UNAUTHORIZED`) | A |
| AUTH-03 | Login con payload inválido | email malformado o contraseña vacía | `400` (`VALIDATION_ERROR`) | A |
| AUTH-04 | `GET /api/auth/me` con token válido | `Authorization: Bearer <token>` | `200`, retorna perfil del usuario autenticado | A |
| AUTH-05 | `GET /api/auth/me` sin token | Sin cabecera `Authorization` | `401` (`UNAUTHORIZED`) | A |
| AUTH-06 | `GET /api/auth/me` con token manipulado | `Bearer token.manipulado.invalido` | `401` (`UNAUTHORIZED`) | A |
| AUTH-07 | Acceso con token JWT expirado | Token con `exp` vencido | `401` (`UNAUTHORIZED`) | P |
| AUTH-08 | Acceso sin token a rutas protegidas de negocio | `GET /api/tareas`, `GET /api/reportes/coordinacion` sin header | `401` (`UNAUTHORIZED`) | P |

### 6.3 Módulo Académico (Cursos, Materias, Inscripciones y Tutores)

| ID | Caso | Entradas esperadas | Resultado esperado | Estado |
|---|---|---|---|---|
| ACA-01 | Coordinación crea curso válido | Token `coordinacion`, `nombre`, `gestion: "2026"` | `201`, curso creado | A |
| ACA-02 | Rechazo de curso duplicado (mismo nombre y gestión) | Mismo `nombre` y `gestion` ya existentes | `409` (`CONFLICT`) | A |
| ACA-03 | Coordinación crea materia asignando docente válido | `nombre`, `curso_id`, `docente_id` con rol `docente` | `201`, materia creada | A |
| ACA-04 | Rol no autorizado intenta crear curso | Token `docente` en `POST /api/academico/cursos` | `403` (`FORBIDDEN`) | A |
| ACA-05 | Asignar usuario sin rol `docente` a una materia | `docente_id` perteneciente a un `estudiante` | `400` (`VALIDATION_ERROR`) | A |
| ACA-06 | Inscripción tardía genera entregas `pendiente` (RN-01) | `POST /api/academico/inscripciones` con nuevo estudiante en curso con 2 tareas abiertas y 1 cerrada | `201`; se crean exactamente 2 entregas `pendiente` (solo tareas `abierta`) | A |
| ACA-07 | Listado de materias acotado por rol | Token `docente` (Prof. Carlos) en `GET /api/academico/materias` | `200`, devuelve solo sus materias asignadas (`Matemáticas`) | A |
| ACA-08 | Tutor lista sus estudiantes vinculados | Token `tutor` (Patricia) en `GET /api/academico/mis-estudiantes` | `200`, devuelve solo a Sofía Vargas | A |
| ACA-09 | Duplicar inscripción o vínculo tutor–estudiante | Par ya existente en `inscripciones` o `tutor_estudiante` | `409` (`CONFLICT`) | P |
| ACA-10 | Vincular tutor con roles incorrectos | `POST /api/academico/tutores` con `tutor_id` de docente | `400` (`VALIDATION_ERROR`) | P |

### 6.4 Tareas, Entregas y Calificaciones (Máquina de Estados)

| ID | Caso | Entradas esperadas | Resultado esperado | Estado |
|---|---|---|---|---|
| TAR-01 | Docente titular publica tarea y genera entregas (RN-01) | Token Prof. Carlos + materia propia + datos válidos | `201`, `entregas_generadas: 2`, todas en estado `pendiente` | A |
| TAR-02 | Docente ajeno intenta publicar tarea en materia de otro (RN-06) | Token Prof. Elena sobre `Matemáticas` | `403` (`FORBIDDEN`) | A |
| TAR-03 | Estudiante consulta tareas con cálculo de urgencia (RN-08) | Token Sofía en `GET /api/tareas?estado=abierta` | `200`, tarea con límite en 24h marcada como `urgencia: "proxima"` | A |
| TAR-04 | Estudiante entrega a tiempo (RN-02) | `POST /api/tareas/:id/entregas` antes de `fecha_limite` con URL/comentario | `200`, estado pasa a `entregado` | A |
| TAR-05 | Estudiante entrega después de `fecha_limite` con tarea abierta (RN-02) | Envío con fecha posterior a `fecha_limite` y tarea `abierta` | Estado pasa a `entregado_tarde` | A |
| TAR-06 | Prohibido calificar entrega en estado `pendiente` (RN-04) | `PATCH /api/entregas/:id/calificar` sobre entrega `pendiente` | `409` (`CONFLICT`) | A |
| TAR-07 | Prohibido marcar `no_entregado` una entrega ya enviada (RN-04) | `PATCH /api/entregas/:id/no-entregado` sobre estado `entregado` | `409` (`CONFLICT`) | A |
| TAR-08 | Rechazo de nota fuera de rango (RN-05) | `nota: 120` sobre `puntaje_maximo: 100` | `400` (`VALIDATION_ERROR`) | A |
| TAR-09 | Docente califica entrega con retroalimentación | `nota: 95` + `retroalimentacion` sobre entrega `entregado` | `200`, estado `calificado`, nota y comentario persistidos | A |
| TAR-10 | Estudiante bloqueado para reenviar tras calificación (RN-03) | `POST /api/tareas/:id/entregas` sobre entrega `calificado` | `409` (`CONFLICT`) | A |
| TAR-11 | Cierre atómico de tarea convierte `pendiente` en `no_entregado` (RN-07) | `PATCH /api/tareas/:id/cerrar` por docente titular | `200`, `estado: "cerrada"`, `entregas_marcadas_no_entregado: 2` | A |
| TAR-12 | Doble cierre de tarea y envío en tarea cerrada (RN-03 / RN-07) | Segundo `PATCH :id/cerrar` y `POST :id/entregas` de estudiante | Ambos retornan `409` (`CONFLICT`) | A |
| TAR-13 | Editar tarea abierta y bloquear edición de tarea cerrada | `PATCH /api/tareas/:id` por docente titular | `200` si `abierta`; `409` si `cerrada` | P |
| TAR-14 | Marcar explícitamente entrega `pendiente` como `no_entregado` y calificarla con 0 | `PATCH /api/entregas/:id/no-entregado` → `PATCH /api/entregas/:id/calificar` | `200` (`no_entregado`) → `200` (`calificado`, `nota: 0`) | P |
| TAR-15 | Estudiante no inscrito intenta enviar entrega (RN-06) | Token de estudiante fuera del curso de la tarea | `403` (`FORBIDDEN`) | P |
| TAR-16 | Envío de entrega vacío o con URL no HTTP(S) | Sin `contenido_url` ni `comentario_estudiante`, o `javascript:` | `400` (`VALIDATION_ERROR`) | P |

### 6.5 Reportes, Recordatorios y Control de Rezago

| ID | Caso | Entradas esperadas | Resultado esperado | Estado |
|---|---|---|---|---|
| REP-01 | Estudiante consulta su propio resumen y recordatorios | Token Sofía en `GET /api/reportes/estudiante/:sofiaId` | `200`, `promedio_porcentual: 92`, `en_rezago: false`, 1 recordatorio `proxima` | A |
| REP-02 | Estudiante intenta consultar reporte de otro compañero (RN-06) | Token Sofía sobre ID de Mateo | `403` (`FORBIDDEN`) | A |
| REP-03 | Tutor consulta reporte de hija vinculada | Token Patricia sobre ID de Sofía | `200`, resumen, promedios e `historial_calificaciones` | A |
| REP-04 | Tutor intenta consultar estudiante no vinculado (RN-06) | Token Patricia sobre ID de Mateo | `403` (`FORBIDDEN`) | A |
| REP-05 | Coordinación consulta tablero general y detecta rezago (RN-09) | Token Lic. Mendoza en `GET /api/reportes/coordinacion` | `200`, resume curso y alerta de rezago para Mateo Paredes | A |
| REP-06 | Rol distinto a `coordinacion` intenta abrir reporte global | Token `docente`, `estudiante` o `tutor` en `GET /api/reportes/coordinacion` | `403` (`FORBIDDEN`) | P |

### 6.6 Frontend (Pinia, Componentes, Router y E2E)

| ID | Caso | Entradas esperadas | Resultado esperado | Estado |
|---|---|---|---|---|
| FE-01 | Login exitoso guarda sesión y calcula ruta por rol | Respuesta API mockeada de estudiante en `authStore` | `estaAutenticado: true`, `rol: "estudiante"`, `rutaInicio: "/estudiante"` | A |
| FE-02 | Logout limpia estado y `localStorage` | `authStore.cerrarSesion()` tras login | `estaAutenticado: false`, `usuario: null`, token borrado | A |
| FE-03 | Login fallido expone mensaje de error | Respuesta `401` mockeada en `authStore` | `errorMensaje` muestra `"Credenciales incorrectas"` | A |
| FE-04 | `EstadoBadge` renderiza etiqueta y clase según estado | Props `entregado`, `entregado_tarde`, `calificado` | Texto y clases CSS (`badge-entregado`, `badge-tarde`, `badge-calificado`) correctos | A |
| FE-05 | `LoginView` muestra las 4 cuentas demo y autocompleta | Click en botón demo de Sofía | Renderiza 4 botones y rellena `#email` con `sofia@savio.edu` | A |
| FE-06 | Guardas del router bloquean rutas sin sesión o de otro rol | Navegar sin token a `/docente` o como `estudiante` a `/coordinacion` | Redirige a `/login` o a la ruta propia del rol | P |
| FE-07 | Acciones de `savioStore` actualizan tareas, entregas y reportes | Mocks Axios en `savioStore.js` | Estado reactivo sincronizado tras crear, entregar y calificar | P |
| FE-08 | Flujo E2E completo multi-rol en navegador real | Docente publica → Estudiante entrega → Docente califica → Tutor verifica | Estados, notas y retroalimentación visibles de extremo a extremo | P |
