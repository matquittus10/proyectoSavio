# Dominio del Proyecto: Savio Virtual

> **Lema:** *"Todo claro, a tiempo y en un solo lugar. Seguimiento escolar sin confusiones."*

## 1. Visión y Alcance

**Savio Virtual** es una plataforma web centralizada de seguimiento de tareas, entregas y calificaciones escolares. Su objetivo es servir como fuente única de verdad entre coordinación académica, docentes, estudiantes y padres/tutores, evitando la dispersión de avisos verbales o grupos informales.

### En alcance (MVP - Parte 1)
- Gestión de cursos, materias, asignación de docentes, inscripción de estudiantes y vinculación de tutores con estudiantes.
- Publicación y cierre de tareas con título, descripción, rúbrica/criterios básicos, puntaje máximo y fecha/hora límite.
- Registro y seguimiento del estado de entregas (`pendiente`, `entregado`, `entregado_tarde`, `no_entregado`, `calificado`) mediante enlace/archivo o confirmación de entrega.
- Registro y consulta de calificaciones y retroalimentación del docente.
- Alertas/recordatorios de próximas entregas y resumen de calificaciones y rezago académico por estudiante y por curso.

### Fuera de alcance
- Pagos de pensiones, matrículas financieras o contabilidad escolar.
- Red social abierta o mensajería masiva sin moderación.
- Funcionalidad LMS compleja (SCORM, foros avanzados, exámenes cronometrados complejos).

---

## 2. Actores y Roles

| Rol en sistema | Persona de referencia | Responsabilidades y permisos principales |
|---|---|---|
| `coordinacion` | Lic. Mendoza (Coordinación Académica) | Crear/gestionar cursos y materias, asignar docentes, inscribir estudiantes, vincular tutores y consultar el tablero general de cumplimiento y rezago académico por curso. |
| `docente` | Prof. Carlos (Docente de Matemáticas) | Consultar sus materias asignadas, publicar/editar/cerrar tareas, revisar entregas del curso, confirmar entregas o marcar `no_entregado`, y calificar con retroalimentación. |
| `estudiante` | Sofía (Estudiante 2.º de Secundaria) | Consultar sus materias, ver cronograma y alertas de tareas próximas, enviar o actualizar su entrega mientras la tarea esté abierta y sin calificar, y consultar sus notas y promedio. |
| `tutor` | Patricia (Madre/Tutora) | Consultar únicamente a sus estudiantes vinculados: próximas tareas, estado de entregas y resumen de calificaciones/retroalimentación (solo lectura). |

---

## 3. Entidades Principales

- **Usuario (`usuarios`)**: `id`, `nombre`, `email`, `password_hash`, `rol`, `creado_en`.
- **Curso (`cursos`)**: `id`, `nombre`, `gestion`, `creado_en`.
- **Materia (`materias`)**: `id`, `nombre`, `curso_id`, `docente_id`, `creado_en`.
- **Inscripción (`inscripciones`)**: relación `curso_id` ↔ `estudiante_id` (única por par).
- **Vínculo Tutor-Estudiante (`tutor_estudiante`)**: relación `tutor_id` ↔ `estudiante_id` (única por par).
- **Tarea (`tareas`)**: `id`, `materia_id`, `titulo`, `descripcion`, `rubrica`, `fecha_limite` (ISO-8601 UTC), `puntaje_maximo`, `estado` (`abierta` | `cerrada`), `creado_en`.
- **Entrega (`entregas`)**: `id`, `tarea_id`, `estudiante_id`, `estado`, `contenido_url`, `comentario_estudiante`, `entregado_en`, `nota`, `retroalimentacion`, `calificado_en`, `actualizado_en`.

---

## 4. Diagrama de Estados

### 4.1 Estados de una Entrega

```mermaid
stateDiagram-v2
    [*] --> pendiente : Se crea la tarea para cada estudiante del curso
    pendiente --> entregado : Estudiante envía antes o en fecha_limite
    pendiente --> entregado_tarde : Estudiante envía después de fecha_limite (tarea abierta)
    pendiente --> no_entregado : Docente marca no entregado o cierra tarea vencida
    entregado --> entregado : Estudiante actualiza envío antes de fecha_limite
    entregado_tarde --> entregado_tarde : Estudiante actualiza envío (tarea abierta)
    entregado --> calificado : Docente registra nota y retroalimentación
    entregado_tarde --> calificado : Docente registra nota y retroalimentación
    no_entregado --> calificado : Docente asigna nota (ej. 0) y retroalimentación
    calificado --> calificado : Docente actualiza nota o retroalimentación
```

### 4.2 Estados de una Tarea

```mermaid
stateDiagram-v2
    [*] --> abierta : Docente crea la tarea
    abierta --> cerrada : Docente cierra la tarea (pendientes pasan a no_entregado)
```

---

## 5. Reglas de Negocio

1. **RN-01 (Generación automática de entregas):** Al publicar una tarea en una materia, el sistema genera automáticamente un registro de entrega en estado `pendiente` para cada estudiante inscrito en el curso de dicha materia. Si un estudiante se inscribe después en el curso, también se le crean entregas `pendiente` para las tareas `abierta` existentes.
2. **RN-02 (Cálculo de entrega a tiempo vs. tardía):** Al registrar una entrega de un estudiante, el servidor compara la hora actual UTC con `tarea.fecha_limite`. Si `ahora <= fecha_limite`, el estado pasa a `entregado`; si `ahora > fecha_limite` y la tarea sigue `abierta`, el estado pasa a `entregado_tarde`.
3. **RN-03 (Bloqueo por cierre o calificación):** Un estudiante **no puede** enviar ni editar una entrega si `tarea.estado === 'cerrada'` o si `entrega.estado` es `calificado` o `no_entregado`.
4. **RN-04 (Transiciones de estado prohibidas):**
   - No se puede pasar de `calificado` a `pendiente`, `entregado`, `entregado_tarde` o `no_entregado`.
   - No se puede marcar `no_entregado` una entrega que ya fue `entregado`, `entregado_tarde` o `calificado`.
   - No se puede calificar una entrega que sigue en estado `pendiente` sin marcarla primero como entregada o `no_entregado`.
5. **RN-05 (Rango de calificación):** La `nota` debe ser un número finito en el rango `[0, tarea.puntaje_maximo]`. El `puntaje_maximo` de una tarea debe ser mayor a `0` y menor o igual a `100` (por defecto `100`).
6. **RN-06 (Propiedad y alcance por rol):**
   - Un `docente` solo puede crear/editar/cerrar tareas y calificar entregas de materias donde él es el `docente_id` asignado.
   - Un `estudiante` solo puede ver tareas de cursos en los que está inscrito y solo puede enviar/ver sus propias entregas.
   - Un `tutor` solo puede consultar resúmenes, tareas y calificaciones de estudiantes vinculados en `tutor_estudiante`, sin permisos de escritura.
   - `coordinacion` tiene permisos de administración académica y lectura de reportes globales, pero no usurpa entregas como estudiante.
7. **RN-07 (Cierre de tarea):** Cuando un docente cierra una tarea (`estado = 'cerrada'`), todas las entregas asociadas en estado `pendiente` transicionan automáticamente a `no_entregado` dentro de una transacción atómica.
8. **RN-08 (Recordatorios de próximas entregas):** Las tareas abiertas con entrega `pendiente` se clasifican según la distancia a `fecha_limite`:
   - `vencida`: `fecha_limite < ahora`
   - `proxima`: `ahora <= fecha_limite <= ahora + 48 horas`
   - `en_plazo`: `fecha_limite > ahora + 48 horas`
9. **RN-09 (Indicador de rezago para Coordinación):** Se considera en **rezago** a un estudiante o materia cuando tiene un porcentaje de entregas `pendiente` vencidas + `no_entregado` mayor o igual al `30%`, o un promedio de calificaciones inferior al `60%` del puntaje máximo.

---

## 6. Casos de Uso Principales

### CU-01: Autenticación de Usuario
- **Actor:** Todos los roles.
- **Flujo normal:** El usuario envía `email` y `password`. El sistema valida credenciales con `bcryptjs`, genera un JWT firmado con `id`, `email`, `rol` y `nombre`, y retorna el token junto al perfil.
- **Flujos alternativos:** Credenciales inválidas o formato incorrecto → `401 Unauthorized` o `400 Bad Request`.

### CU-02: Gestión Académica (Cursos, Materias, Inscripciones y Tutores)
- **Actor:** `coordinacion`.
- **Flujo normal:** Crea cursos, crea materias asignando un usuario con rol `docente`, inscribe usuarios con rol `estudiante` a cursos, y vincula usuarios con rol `tutor` con estudiantes.
- **Flujos alternativos:**
  - Intentar asignar un usuario que no tiene el rol esperado → `400 Bad Request`.
  - Duplicar inscripción o vínculo tutor-estudiante → `409 Conflict`.

### CU-03: Publicar y Cerrar Tarea
- **Actor:** `docente`.
- **Flujo normal:** El docente selecciona una de sus materias, ingresa título, descripción, rúbrica, puntaje máximo y fecha límite válida (ISO-8601). El sistema crea la tarea en estado `abierta` y genera las entregas `pendiente` para los estudiantes inscritos. Más adelante, el docente puede cerrar la tarea, convirtiendo las `pendiente` en `no_entregado`.
- **Flujos alternativos:**
  - Materia inexistente → `404 Not Found`.
  - Docente no titular de la materia → `403 Forbidden`.
  - Datos inválidos (título vacío, puntaje fuera de rango, fecha inválida) → `400 Bad Request`.

### CU-04: Registrar Entrega de Tarea
- **Actor:** `estudiante`.
- **Flujo normal:** El estudiante consulta sus tareas, selecciona una tarea abierta y envía un enlace (`contenido_url`) y/o comentario de confirmación (`comentario_estudiante`). El sistema valida inscripción y estado, calcula si es `entregado` o `entregado_tarde` y guarda la entrega.
- **Flujos alternativos:**
  - Estudiante no inscrito en el curso de la tarea → `403 Forbidden`.
  - Tarea cerrada o entrega ya `calificado` / `no_entregado` → `409 Conflict`.
  - Ni `contenido_url` ni `comentario_estudiante` provistos → `400 Bad Request`.

### CU-05: Calificar Entrega o Marcar No Entregado
- **Actor:** `docente`.
- **Flujo normal:** El docente revisa las entregas de una tarea de su materia. Puede marcar una entrega `pendiente` como `no_entregado`, o asignar una `nota` y `retroalimentacion` a una entrega en estado `entregado`, `entregado_tarde`, `no_entregado` o `calificado`.
- **Flujos alternativos:**
  - Docente no titular de la materia → `403 Forbidden`.
  - Nota negativa o superior a `puntaje_maximo` → `400 Bad Request`.
  - Transición de estado inválida (ej. calificar una entrega aún `pendiente`, o marcar `no_entregado` una ya `entregado`) → `409 Conflict`.

### CU-06: Consultar Recordatorios, Resumen de Notas y Reporte de Rezago
- **Actores:** `estudiante`, `tutor`, `coordinacion`.
- **Flujo normal:**
  - `estudiante` consulta su resumen propio de materias, promedio, entregas y alertas próximas.
  - `tutor` consulta el listado de sus hijos vinculados y el resumen detallado de cada hijo.
  - `coordinacion` consulta el reporte de cumplimiento y rezago agrupado por curso y estudiante.
- **Flujos alternativos:**
  - `tutor` intenta consultar un estudiante no vinculado → `403 Forbidden`.
