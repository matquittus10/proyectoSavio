import { obtenerDb } from '../db/connection.js';

export function listarEntregasConTareaDeEstudiante(estudianteId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT
        t.id AS tarea_id,
        t.titulo,
        t.fecha_limite,
        t.puntaje_maximo,
        t.estado AS tarea_estado,
        m.id AS materia_id,
        m.nombre AS materia_nombre,
        c.id AS curso_id,
        c.nombre AS curso_nombre,
        e.id AS entrega_id,
        COALESCE(e.estado, 'pendiente') AS entrega_estado,
        e.entregado_en,
        e.nota,
        e.retroalimentacion,
        e.calificado_en
      FROM inscripciones i
      INNER JOIN cursos c ON c.id = i.curso_id
      INNER JOIN materias m ON m.curso_id = c.id
      INNER JOIN tareas t ON t.materia_id = m.id
      LEFT JOIN entregas e ON e.tarea_id = t.id AND e.estudiante_id = i.estudiante_id
      WHERE i.estudiante_id = ?
      ORDER BY t.fecha_limite ASC
    `)
    .all(estudianteId);
}

export function listarCursosConEstudiantes(db = obtenerDb()) {
  return db
    .prepare(`
      SELECT
        c.id AS curso_id,
        c.nombre AS curso_nombre,
        c.gestion,
        u.id AS estudiante_id,
        u.nombre AS estudiante_nombre
      FROM cursos c
      LEFT JOIN inscripciones i ON i.curso_id = c.id
      LEFT JOIN usuarios u ON u.id = i.estudiante_id
      ORDER BY c.gestion DESC, c.nombre ASC, u.nombre ASC
    `)
    .all();
}

export function contarTareasPorCurso(cursoId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT COUNT(*) AS total
      FROM tareas t
      INNER JOIN materias m ON m.id = t.materia_id
      WHERE m.curso_id = ?
    `)
    .get(cursoId).total;
}
