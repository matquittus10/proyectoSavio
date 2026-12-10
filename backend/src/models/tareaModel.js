import { obtenerDb } from '../db/connection.js';
import { ESTADOS_TAREA } from '../utils/constants.js';

const SELECT_TAREA_BASE = `
  SELECT
    t.id,
    t.materia_id,
    m.nombre AS materia_nombre,
    m.curso_id,
    c.nombre AS curso_nombre,
    m.docente_id,
    u.nombre AS docente_nombre,
    t.titulo,
    t.descripcion,
    t.rubrica,
    t.fecha_limite,
    t.puntaje_maximo,
    t.estado,
    t.creado_en
  FROM tareas t
  INNER JOIN materias m ON m.id = t.materia_id
  INNER JOIN cursos c ON c.id = m.curso_id
  INNER JOIN usuarios u ON u.id = m.docente_id
`;

export function buscarTareaPorId(tareaId, db = obtenerDb()) {
  return db.prepare(`${SELECT_TAREA_BASE} WHERE t.id = ?`).get(tareaId);
}

export function crearTarea(
  { materia_id, titulo, descripcion, rubrica, fecha_limite, puntaje_maximo },
  db = obtenerDb()
) {
  const info = db
    .prepare(`
      INSERT INTO tareas (materia_id, titulo, descripcion, rubrica, fecha_limite, puntaje_maximo, estado)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(materia_id, titulo, descripcion, rubrica, fecha_limite, puntaje_maximo, ESTADOS_TAREA.ABIERTA);

  return buscarTareaPorId(info.lastInsertRowid, db);
}

export function actualizarTarea(tareaId, campos, db = obtenerDb()) {
  const columnas = [];
  const valores = [];

  for (const [clave, valor] of Object.entries(campos)) {
    columnas.push(`${clave} = ?`);
    valores.push(valor);
  }

  valores.push(tareaId);
  db.prepare(`UPDATE tareas SET ${columnas.join(', ')} WHERE id = ?`).run(...valores);
  return buscarTareaPorId(tareaId, db);
}

export function cerrarTareaEnDb(tareaId, db = obtenerDb()) {
  db.prepare('UPDATE tareas SET estado = ? WHERE id = ?').run(ESTADOS_TAREA.CERRADA, tareaId);
  return buscarTareaPorId(tareaId, db);
}

export function listarTareasConResumen({ docenteId = null, materiaId = null, estado = null }, db = obtenerDb()) {
  const condiciones = [];
  const parametros = [];

  if (docenteId !== null) {
    condiciones.push('m.docente_id = ?');
    parametros.push(docenteId);
  }
  if (materiaId !== null) {
    condiciones.push('t.materia_id = ?');
    parametros.push(materiaId);
  }
  if (estado !== null) {
    condiciones.push('t.estado = ?');
    parametros.push(estado);
  }

  const clausulaWhere = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

  return db
    .prepare(`
      SELECT
        t.id,
        t.materia_id,
        m.nombre AS materia_nombre,
        m.curso_id,
        c.nombre AS curso_nombre,
        m.docente_id,
        u.nombre AS docente_nombre,
        t.titulo,
        t.descripcion,
        t.rubrica,
        t.fecha_limite,
        t.puntaje_maximo,
        t.estado,
        t.creado_en,
        (SELECT COUNT(*) FROM entregas e WHERE e.tarea_id = t.id) AS total_entregas,
        (SELECT COUNT(*) FROM entregas e WHERE e.tarea_id = t.id AND e.estado = 'pendiente') AS pendientes,
        (SELECT COUNT(*) FROM entregas e WHERE e.tarea_id = t.id AND e.estado IN ('entregado', 'entregado_tarde')) AS entregadas,
        (SELECT COUNT(*) FROM entregas e WHERE e.tarea_id = t.id AND e.estado = 'no_entregado') AS no_entregadas,
        (SELECT COUNT(*) FROM entregas e WHERE e.tarea_id = t.id AND e.estado = 'calificado') AS calificadas
      FROM tareas t
      INNER JOIN materias m ON m.id = t.materia_id
      INNER JOIN cursos c ON c.id = m.curso_id
      INNER JOIN usuarios u ON u.id = m.docente_id
      ${clausulaWhere}
      ORDER BY t.fecha_limite ASC, t.id DESC
    `)
    .all(...parametros);
}

export function listarTareasPorEstudiante(
  { estudianteId, materiaId = null, estado = null },
  db = obtenerDb()
) {
  const condiciones = ['i.estudiante_id = ?'];
  const parametros = [estudianteId, estudianteId];

  if (materiaId !== null) {
    condiciones.push('t.materia_id = ?');
    parametros.push(materiaId);
  }
  if (estado !== null) {
    condiciones.push('t.estado = ?');
    parametros.push(estado);
  }

  return db
    .prepare(`
      SELECT
        t.id,
        t.materia_id,
        m.nombre AS materia_nombre,
        m.curso_id,
        c.nombre AS curso_nombre,
        m.docente_id,
        u.nombre AS docente_nombre,
        t.titulo,
        t.descripcion,
        t.rubrica,
        t.fecha_limite,
        t.puntaje_maximo,
        t.estado,
        t.creado_en,
        e.id AS entrega_id,
        e.estado AS entrega_estado,
        e.contenido_url AS entrega_contenido_url,
        e.comentario_estudiante AS entrega_comentario_estudiante,
        e.entregado_en AS entrega_entregado_en,
        e.nota AS entrega_nota,
        e.retroalimentacion AS entrega_retroalimentacion,
        e.calificado_en AS entrega_calificado_en
      FROM tareas t
      INNER JOIN materias m ON m.id = t.materia_id
      INNER JOIN cursos c ON c.id = m.curso_id
      INNER JOIN usuarios u ON u.id = m.docente_id
      INNER JOIN inscripciones i ON i.curso_id = m.curso_id
      LEFT JOIN entregas e ON e.tarea_id = t.id AND e.estudiante_id = ?
      WHERE ${condiciones.join(' AND ')}
      ORDER BY t.fecha_limite ASC, t.id DESC
    `)
    .all(...parametros);
}
