# Contrato de API — Savio Virtual

- **Base URL:** `/api`
- **Formato de intercambio:** `application/json; charset=utf-8`
- **Autenticación:** `Authorization: Bearer <JWT>` (excepto `POST /api/auth/login` y `GET /api/health`).
- **Fechas:** Formato ISO-8601 en UTC (ej. `2026-12-15T23:59:00.000Z`).

## Convención de Respuestas y Errores

Todas las respuestas de error siguen el formato uniforme:

```json
{
  "error": {
    "codigo": "VALIDATION_ERROR",
    "mensaje": "Descripción clara del error",
    "detalles": []
  }
}
```

| Código HTTP | Significado | `codigo` habitual |
|---|---|---|
| `200 OK` | Operación exitosa de lectura o actualización | — |
| `201 Created` | Recurso creado correctamente | — |
| `400 Bad Request` | Payload inválido o regla de formato incumplida | `VALIDATION_ERROR` |
| `401 Unauthorized` | Token ausente, expirado o credenciales incorrectas | `UNAUTHORIZED` |
| `403 Forbidden` | Rol sin permiso o recurso fuera del alcance del usuario | `FORBIDDEN` |
| `404 Not Found` | Recurso no encontrado | `NOT_FOUND` |
| `409 Conflict` | Conflicto de unicidad o transición de estado inválida | `CONFLICT` |
| `500 Internal Server Error` | Error inesperado del servidor | `INTERNAL_ERROR` |

---

## 1. Salud y Autenticación

### `GET /api/health`
Público. Verifica disponibilidad del servidor y conexión SQLite.
- **200 OK:**
```json
{ "status": "ok", "database": "connected" }
```

### `POST /api/auth/login`
Público. Inicia sesión y retorna JWT.
- **Request:**
```json
{
  "email": "sofia@savio.edu",
  "password": "password123"
}
```
- **200 OK:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "usuario": {
    "id": 3,
    "nombre": "Sofía Vargas",
    "email": "sofia@savio.edu",
    "rol": "estudiante"
  }
}
```
- **Errores:** `400` (campos faltantes/email inválido), `401` (credenciales incorrectas).

### `GET /api/auth/me`
Autenticado (cualquier rol). Retorna el perfil del usuario autenticado.
- **200 OK:**
```json
{
  "usuario": {
    "id": 3,
    "nombre": "Sofía Vargas",
    "email": "sofia@savio.edu",
    "rol": "estudiante"
  }
}
```

---

## 2. Módulo Académico (Cursos, Materias, Inscripciones y Tutores)

### `GET /api/academico/usuarios`
Roles: `coordinacion`. Lista usuarios (filtro opcional `?rol=docente|estudiante|tutor|coordinacion`).
- **200 OK:** `{ "usuarios": [ { "id", "nombre", "email", "rol" } ] }`

### `GET /api/academico/cursos`
Roles: `coordinacion`, `docente`, `estudiante`, `tutor`.
- `coordinacion`: todos los cursos.
- `docente`: cursos donde dicta al menos una materia.
- `estudiante`: cursos en los que está inscrito.
- `tutor`: cursos de sus estudiantes vinculados.
- **200 OK:**
```json
{
  "cursos": [
    { "id": 1, "nombre": "2.º de Secundaria A", "gestion": "2026", "total_estudiantes": 2, "total_materias": 2 }
  ]
}
```

### `POST /api/academico/cursos`
Roles: `coordinacion`. Crea un curso.
- **Request:** `{ "nombre": "3.º de Secundaria A", "gestion": "2026" }`
- **201 Created:** `{ "curso": { "id", "nombre", "gestion", "creado_en" } }`
- **Errores:** `400`, `409` (nombre + gestión duplicados).

### `GET /api/academico/materias`
Roles: `coordinacion`, `docente`, `estudiante`, `tutor`. Filtro opcional `?curso_id=1`.
Retorna las materias dentro del alcance del usuario autenticado.
- **200 OK:**
```json
{
  "materias": [
    {
      "id": 1,
      "nombre": "Matemáticas",
      "curso_id": 1,
      "curso_nombre": "2.º de Secundaria A",
      "docente_id": 2,
      "docente_nombre": "Prof. Carlos Rojas"
    }
  ]
}
```

### `POST /api/academico/materias`
Roles: `coordinacion`. Crea una materia asignada a un curso y a un usuario con rol `docente`.
- **Request:** `{ "nombre": "Física", "curso_id": 1, "docente_id": 2 }`
- **201 Created:** `{ "materia": { "id", "nombre", "curso_id", "docente_id", "creado_en" } }`
- **Errores:** `400` (docente sin rol `docente` o campos inválidos), `404` (curso o docente no existe), `409` (materia duplicada en el curso).

### `POST /api/academico/inscripciones`
Roles: `coordinacion`. Inscribe a un `estudiante` en un curso y genera entregas `pendiente` para sus tareas `abierta`.
- **Request:** `{ "curso_id": 1, "estudiante_id": 3 }`
- **201 Created:** `{ "inscripcion": { "id", "curso_id", "estudiante_id", "creado_en" } }`
- **Errores:** `400` (usuario no es estudiante), `404`, `409` (ya inscrito).

### `POST /api/academico/tutores`
Roles: `coordinacion`. Vincula un `tutor` con un `estudiante`.
- **Request:** `{ "tutor_id": 4, "estudiante_id": 3 }`
- **201 Created:** `{ "vinculo": { "id", "tutor_id", "estudiante_id" } }`
- **Errores:** `400` (roles incorrectos), `404`, `409` (vínculo duplicado).

### `GET /api/academico/mis-estudiantes`
Roles: `tutor`. Lista los estudiantes vinculados al tutor autenticado.
- **200 OK:** `{ "estudiantes": [ { "id", "nombre", "email", "cursos": [...] } ] }`

---

## 3. Módulo de Tareas

### `GET /api/tareas`
Roles: `coordinacion`, `docente`, `estudiante`, `tutor`.
Filtros opcionales: `?materia_id=1&estado=abierta|cerrada&estudiante_id=3`.
- Para `estudiante`, incluye su propia entrega (`mi_entrega`) y `urgencia` (`vencida` | `proxima` | `en_plazo` | `completada`).
- Para `docente` y `coordinacion`, incluye contadores de entregas (`total_entregas`, `pendientes`, `entregadas`, `calificadas`).
- Para `tutor`, requiere `?estudiante_id=` perteneciente a sus vinculados (si no se envía, lista tareas de todos sus estudiantes vinculados).
- **200 OK:**
```json
{
  "tareas": [
    {
      "id": 1,
      "materia_id": 1,
      "materia_nombre": "Matemáticas",
      "curso_nombre": "2.º de Secundaria A",
      "titulo": "Guía de Ecuaciones Lineales",
      "descripcion": "Resolver ejercicios 1 al 15 de la página 42.",
      "rubrica": "Procedimiento 60%, resultado 40%",
      "fecha_limite": "2026-12-12T23:59:00.000Z",
      "puntaje_maximo": 100,
      "estado": "abierta",
      "creado_en": "2026-12-08T12:00:00.000Z"
    }
  ]
}
```

### `GET /api/tareas/:id`
Roles: todos (respetando alcance de propiedad/inscripción/vínculo).
- **200 OK:** `{ "tarea": { ... } }`
- **Errores:** `403`, `404`.

### `POST /api/tareas`
Roles: `docente`. Publica una tarea en una de sus materias asignadas y crea las entregas `pendiente` de los estudiantes inscritos.
- **Request:**
```json
{
  "materia_id": 1,
  "titulo": "Práctica de Fracciones",
  "descripcion": "Completar hoja de ejercicios adjunta en clase.",
  "rubrica": "Orden 20%, resolución 80%",
  "fecha_limite": "2026-12-18T23:59:00.000Z",
  "puntaje_maximo": 100
}
```
- **201 Created:** `{ "tarea": { ... }, "entregas_generadas": 2 }`
- **Errores:** `400`, `403` (no es docente de la materia), `404` (materia no existe).

### `PATCH /api/tareas/:id`
Roles: `docente` (titular de la materia). Actualiza título, descripción, rúbrica, fecha límite o puntaje máximo mientras la tarea esté `abierta`.
- **Request:** Campos opcionales a modificar (`titulo`, `descripcion`, `rubrica`, `fecha_limite`, `puntaje_maximo`).
- **200 OK:** `{ "tarea": { ... } }`
- **Errores:** `400`, `403`, `404`, `409` (tarea ya cerrada).

### `PATCH /api/tareas/:id/cerrar`
Roles: `docente` (titular de la materia). Cierra la tarea (`estado = 'cerrada'`) y transiciona todas las entregas en estado `pendiente` a `no_entregado`.
- **200 OK:**
```json
{
  "tarea": { "id": 1, "estado": "cerrada" },
  "entregas_marcadas_no_entregado": 1
}
```
- **Errores:** `403`, `404`, `409` (ya estaba cerrada).

---

## 4. Módulo de Entregas y Calificaciones

### `GET /api/tareas/:tareaId/entregas`
Roles: `docente` (titular de la materia) y `coordinacion`.
Lista todas las entregas de los estudiantes para la tarea indicada.
- **200 OK:**
```json
{
  "tarea": { "id": 1, "titulo": "...", "puntaje_maximo": 100, "estado": "abierta" },
  "entregas": [
    {
      "id": 1,
      "tarea_id": 1,
      "estudiante_id": 3,
      "estudiante_nombre": "Sofía Vargas",
      "estado": "entregado",
      "contenido_url": "https://drive.example.com/sofia-ec",
      "comentario_estudiante": "Ejercicios completos en PDF",
      "entregado_en": "2026-12-10T15:00:00.000Z",
      "nota": null,
      "retroalimentacion": null,
      "calificado_en": null
    }
  ]
}
```
- **Errores:** `403`, `404`.

### `POST /api/tareas/:tareaId/entregas`
Roles: `estudiante` (inscrito en el curso de la tarea).
Registra o actualiza la entrega propia mientras la tarea siga `abierta` y la entrega no esté `calificado` ni `no_entregado`.
- **Request:**
```json
{
  "contenido_url": "https://drive.example.com/tarea-1",
  "comentario_estudiante": "Entregado en cuaderno y respaldo digital"
}
```
*(Al menos uno de `contenido_url` o `comentario_estudiante` es obligatorio.)*
- **200 OK:** `{ "entrega": { ... } }`
- **Errores:** `400`, `403` (no inscrito), `404`, `409` (tarea cerrada o entrega bloqueada).

### `PATCH /api/entregas/:id/calificar`
Roles: `docente` (titular de la materia).
Califica una entrega en estado `entregado`, `entregado_tarde`, `no_entregado` o `calificado`.
- **Request:**
```json
{
  "nota": 92,
  "retroalimentacion": "Excelente desarrollo, revisar signo en el ejercicio 12."
}
```
- **200 OK:** `{ "entrega": { ... } }`
- **Errores:** `400` (nota inválida o fuera de `[0, puntaje_maximo]`), `403`, `404`, `409` (entrega sigue `pendiente`).

### `PATCH /api/entregas/:id/no-entregado`
Roles: `docente` (titular de la materia).
Marca explícitamente una entrega en estado `pendiente` como `no_entregado`.
- **200 OK:** `{ "entrega": { ... } }`
- **Errores:** `403`, `404`, `409` (la entrega no estaba en estado `pendiente`).

---

## 5. Módulo de Reportes y Seguimiento

### `GET /api/reportes/estudiante/:estudianteId`
Roles:
- `estudiante`: solo su propio `estudianteId`.
- `tutor`: solo `estudianteId` vinculados en `tutor_estudiante`.
- `coordinacion`: cualquier estudiante.
- **200 OK:**
```json
{
  "estudiante": { "id": 3, "nombre": "Sofía Vargas", "email": "sofia@savio.edu" },
  "resumen": {
    "total_tareas": 4,
    "pendientes": 1,
    "entregadas": 1,
    "entregadas_tarde": 0,
    "no_entregadas": 0,
    "calificadas": 2,
    "promedio_porcentual": 87.5,
    "en_rezago": false
  },
  "recordatorios": [
    {
      "tarea_id": 2,
      "titulo": "Laboratorio de Álgebra",
      "materia_nombre": "Matemáticas",
      "fecha_limite": "2026-12-11T23:59:00.000Z",
      "urgencia": "proxima"
    }
  ],
  "por_materia": [
    {
      "materia_id": 1,
      "materia_nombre": "Matemáticas",
      "curso_nombre": "2.º de Secundaria A",
      "total_tareas": 2,
      "calificadas": 1,
      "promedio_porcentual": 90
    }
  ],
  "historial_calificaciones": [
    {
      "tarea_id": 1,
      "titulo": "Guía de Ecuaciones Lineales",
      "materia_nombre": "Matemáticas",
      "nota": 92,
      "puntaje_maximo": 100,
      "retroalimentacion": "Muy buen procedimiento. Revisar signo en el ejercicio 12.",
      "calificado_en": "2026-12-09T14:00:00.000Z"
    }
  ]
}
```
- **Errores:** `403`, `404`.

### `GET /api/reportes/coordinacion`
Roles: `coordinacion`.
Tablero general de cumplimiento académico por curso y detección de estudiantes con rezago (`RN-09`).
- **200 OK:**
```json
{
  "cursos": [
    {
      "curso_id": 1,
      "curso_nombre": "2.º de Secundaria A",
      "gestion": "2026",
      "total_estudiantes": 2,
      "total_tareas": 3,
      "tasa_cumplimiento": 83.3,
      "promedio_porcentual": 84.0,
      "estudiantes_en_rezago": 0
    }
  ],
  "alertas_rezago": [
    {
      "estudiante_id": 5,
      "estudiante_nombre": "Mateo Paredes",
      "curso_nombre": "2.º de Secundaria A",
      "promedio_porcentual": 48.0,
      "porcentaje_incumplimiento": 50.0,
      "motivos": ["Promedio inferior al 60%", "Incumplimiento mayor o igual al 30%"]
    }
  ]
}
```
