import { obtenerDb } from '../db/connection.js';
import { ESTADOS_ENTREGA } from '../utils/constants.js';

const SELECT_ENTREGA_DETALLE = `
  SELECT
    e.id,
    e.tarea_id,
    e.estudiante_id,
    u.nombre AS estudiante_nombre,
    u.email AS estudiante_email,
    e.estado,
    e.contenido_url,
    e.comentario_estudiante,
    e.entregado_en,
    e.nota,
    e.retroalimentacion,
    e.calificado_en,
    e.actualizado_en,
    t.titulo AS tarea_titulo,
    t.puntaje_maximo,
    t.estado AS tarea_estado,
    t.fecha_limite,
    m.docente_id,
    m.curso_id
  FROM entregas e
  INNER JOIN usuarios u ON u.id = e.estudiante_id
  INNER JOIN tareas t ON t.id = e.tarea_id
  INNER JOIN materias m ON m.id = t.materia_id
`;

export function buscarEntregaPorId(entregaId, db = obtenerDb()) {
  return db.prepare(`${SELECT_ENTREGA_DETALLE} WHERE e.id = ?`).get(entregaId);
}

export function buscarEntregaPorTareaYEstudiante(tareaId, estudianteId, db = obtenerDb()) {
  return db
    .prepare(`${SELECT_ENTREGA_DETALLE} WHERE e.tarea_id = ? AND e.estudiante_id = ?`)
    .get(tareaId, estudianteId);
}

export function listarEntregasPorTarea(tareaId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT
        e.id,
        e.tarea_id,
        e.estudiante_id,
        u.nombre AS estudiante_nombre,
        u.email AS estudiante_email,
        e.estado,
        e.contenido_url,
        e.comentario_estudiante,
        e.entregado_en,
        e.nota,
        e.retroalimentacion,
        e.calificado_en,
        e.actualizado_en
      FROM entregas e
      INNER JOIN usuarios u ON u.id = e.estudiante_id
      WHERE e.tarea_id = ?
      ORDER BY u.nombre ASC
    `)
    .all(tareaId);
}

export function crearEntregasPendientesParaEstudiantes(tareaId, estudiantes, db = obtenerDb()) {
  const insertar = db.prepare(`
    INSERT OR IGNORE INTO entregas (tarea_id, estudiante_id, estado)
    VALUES (?, ?, ?)
  `);

  let totalCreadas = 0;
  for (const estudiante of estudiantes) {
    const info = insertar.run(tareaId, estudiante.id, ESTADOS_ENTREGA.PENDIENTE);
    totalCreadas += info.changes;
  }
  return totalCreadas;
}

export function registrarEnvioEntrega(
  { entregaId, estado, contenido_url, comentario_estudiante, entregado_en },
  db = obtenerDb()
) {
  db.prepare(`
    UPDATE entregas
    SET
      estado = ?,
      contenido_url = ?,
      comentario_estudiante = ?,
      entregado_en = ?,
      actualizado_en = ?
    WHERE id = ?
  `).run(estado, contenido_url, comentario_estudiante, entregado_en, entregado_en, entregaId);

  return buscarEntregaPorId(entregaId, db);
}

export function calificarEntregaEnDb(
  { entregaId, nota, retroalimentacion, calificado_en },
  db = obtenerDb()
) {
  db.prepare(`
    UPDATE entregas
    SET
      estado = ?,
      nota = ?,
      retroalimentacion = ?,
      calificado_en = ?,
      actualizado_en = ?
    WHERE id = ?
  `).run(ESTADOS_ENTREGA.CALIFICADO, nota, retroalimentacion, calificado_en, calificado_en, entregaId);

  return buscarEntregaPorId(entregaId, db);
}

export function marcarEntregaNoEntregadaEnDb(entregaId, actualizadoEn, db = obtenerDb()) {
  db.prepare(`
    UPDATE entregas
    SET estado = ?, actualizado_en = ?
    WHERE id = ?
  `).run(ESTADOS_ENTREGA.NO_ENTREGADO, actualizadoEn, entregaId);

  return buscarEntregaPorId(entregaId, db);
}

export function marcarPendientesComoNoEntregadasPorTarea(tareaId, actualizadoEn, db = obtenerDb()) {
  const info = db
    .prepare(`
      UPDATE entregas
      SET estado = ?, actualizado_en = ?
      WHERE tarea_id = ? AND estado = ?
    `)
    .run(ESTADOS_ENTREGA.NO_ENTREGADO, actualizadoEn, tareaId, ESTADOS_ENTREGA.PENDIENTE);

  return info.changes;
}
