import { obtenerDb } from '../db/connection.js';
import { ESTADOS_ENTREGA, ESTADOS_TAREA } from '../utils/constants.js';

export function ejecutarEnTransaccion(fn, db = obtenerDb()) {
  const transaccion = db.transaction(fn);
  return transaccion();
}

export function buscarCursoPorId(cursoId, db = obtenerDb()) {
  return db.prepare('SELECT id, nombre, gestion, creado_en FROM cursos WHERE id = ?').get(cursoId);
}

export function buscarCursoPorNombreYGestion(nombre, gestion, db = obtenerDb()) {
  return db
    .prepare('SELECT id, nombre, gestion FROM cursos WHERE lower(nombre) = lower(?) AND gestion = ?')
    .get(nombre, gestion);
}

export function crearCurso({ nombre, gestion }, db = obtenerDb()) {
  const info = db
    .prepare('INSERT INTO cursos (nombre, gestion) VALUES (?, ?)')
    .run(nombre, gestion);
  return buscarCursoPorId(info.lastInsertRowid, db);
}

export function listarTodosLosCursos(db = obtenerDb()) {
  return db
    .prepare(`
      SELECT
        c.id,
        c.nombre,
        c.gestion,
        c.creado_en,
        (SELECT COUNT(*) FROM inscripciones i WHERE i.curso_id = c.id) AS total_estudiantes,
        (SELECT COUNT(*) FROM materias m WHERE m.curso_id = c.id) AS total_materias
      FROM cursos c
      ORDER BY c.gestion DESC, c.nombre ASC
    `)
    .all();
}

export function listarCursosPorDocente(docenteId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT DISTINCT
        c.id,
        c.nombre,
        c.gestion,
        c.creado_en,
        (SELECT COUNT(*) FROM inscripciones i WHERE i.curso_id = c.id) AS total_estudiantes,
        (SELECT COUNT(*) FROM materias m2 WHERE m2.curso_id = c.id) AS total_materias
      FROM cursos c
      INNER JOIN materias m ON m.curso_id = c.id
      WHERE m.docente_id = ?
      ORDER BY c.gestion DESC, c.nombre ASC
    `)
    .all(docenteId);
}

export function listarCursosPorEstudiante(estudianteId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT
        c.id,
        c.nombre,
        c.gestion,
        c.creado_en,
        (SELECT COUNT(*) FROM inscripciones i2 WHERE i2.curso_id = c.id) AS total_estudiantes,
        (SELECT COUNT(*) FROM materias m WHERE m.curso_id = c.id) AS total_materias
      FROM cursos c
      INNER JOIN inscripciones i ON i.curso_id = c.id
      WHERE i.estudiante_id = ?
      ORDER BY c.gestion DESC, c.nombre ASC
    `)
    .all(estudianteId);
}

export function listarCursosPorTutor(tutorId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT DISTINCT
        c.id,
        c.nombre,
        c.gestion,
        c.creado_en,
        (SELECT COUNT(*) FROM inscripciones i2 WHERE i2.curso_id = c.id) AS total_estudiantes,
        (SELECT COUNT(*) FROM materias m WHERE m.curso_id = c.id) AS total_materias
      FROM cursos c
      INNER JOIN inscripciones i ON i.curso_id = c.id
      INNER JOIN tutor_estudiante te ON te.estudiante_id = i.estudiante_id
      WHERE te.tutor_id = ?
      ORDER BY c.gestion DESC, c.nombre ASC
    `)
    .all(tutorId);
}

export function buscarMateriaPorId(materiaId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT
        m.id,
        m.nombre,
        m.curso_id,
        c.nombre AS curso_nombre,
        m.docente_id,
        u.nombre AS docente_nombre,
        m.creado_en
      FROM materias m
      INNER JOIN cursos c ON c.id = m.curso_id
      INNER JOIN usuarios u ON u.id = m.docente_id
      WHERE m.id = ?
    `)
    .get(materiaId);
}

export function buscarMateriaPorNombreYCurso(nombre, cursoId, db = obtenerDb()) {
  return db
    .prepare('SELECT id FROM materias WHERE lower(nombre) = lower(?) AND curso_id = ?')
    .get(nombre, cursoId);
}

export function crearMateria({ nombre, curso_id, docente_id }, db = obtenerDb()) {
  const info = db
    .prepare('INSERT INTO materias (nombre, curso_id, docente_id) VALUES (?, ?, ?)')
    .run(nombre, curso_id, docente_id);
  return buscarMateriaPorId(info.lastInsertRowid, db);
}

export function listarTodasLasMaterias(cursoId = null, db = obtenerDb()) {
  if (cursoId) {
    return db
      .prepare(`
        SELECT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
        FROM materias m
        INNER JOIN cursos c ON c.id = m.curso_id
        INNER JOIN usuarios u ON u.id = m.docente_id
        WHERE m.curso_id = ?
        ORDER BY m.nombre ASC
      `)
      .all(cursoId);
  }
  return db
    .prepare(`
      SELECT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
      FROM materias m
      INNER JOIN cursos c ON c.id = m.curso_id
      INNER JOIN usuarios u ON u.id = m.docente_id
      ORDER BY c.nombre ASC, m.nombre ASC
    `)
    .all();
}

export function listarMateriasPorDocente(docenteId, cursoId = null, db = obtenerDb()) {
  if (cursoId) {
    return db
      .prepare(`
        SELECT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
        FROM materias m
        INNER JOIN cursos c ON c.id = m.curso_id
        INNER JOIN usuarios u ON u.id = m.docente_id
        WHERE m.docente_id = ? AND m.curso_id = ?
        ORDER BY m.nombre ASC
      `)
      .all(docenteId, cursoId);
  }
  return db
    .prepare(`
      SELECT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
      FROM materias m
      INNER JOIN cursos c ON c.id = m.curso_id
      INNER JOIN usuarios u ON u.id = m.docente_id
      WHERE m.docente_id = ?
      ORDER BY c.nombre ASC, m.nombre ASC
    `)
    .all(docenteId);
}

export function listarMateriasPorEstudiante(estudianteId, cursoId = null, db = obtenerDb()) {
  if (cursoId) {
    return db
      .prepare(`
        SELECT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
        FROM materias m
        INNER JOIN cursos c ON c.id = m.curso_id
        INNER JOIN usuarios u ON u.id = m.docente_id
        INNER JOIN inscripciones i ON i.curso_id = m.curso_id
        WHERE i.estudiante_id = ? AND m.curso_id = ?
        ORDER BY m.nombre ASC
      `)
      .all(estudianteId, cursoId);
  }
  return db
    .prepare(`
      SELECT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
      FROM materias m
      INNER JOIN cursos c ON c.id = m.curso_id
      INNER JOIN usuarios u ON u.id = m.docente_id
      INNER JOIN inscripciones i ON i.curso_id = m.curso_id
      WHERE i.estudiante_id = ?
      ORDER BY c.nombre ASC, m.nombre ASC
    `)
    .all(estudianteId);
}

export function listarMateriasPorTutor(tutorId, cursoId = null, db = obtenerDb()) {
  if (cursoId) {
    return db
      .prepare(`
        SELECT DISTINCT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
        FROM materias m
        INNER JOIN cursos c ON c.id = m.curso_id
        INNER JOIN usuarios u ON u.id = m.docente_id
        INNER JOIN inscripciones i ON i.curso_id = m.curso_id
        INNER JOIN tutor_estudiante te ON te.estudiante_id = i.estudiante_id
        WHERE te.tutor_id = ? AND m.curso_id = ?
        ORDER BY m.nombre ASC
      `)
      .all(tutorId, cursoId);
  }
  return db
    .prepare(`
      SELECT DISTINCT m.id, m.nombre, m.curso_id, c.nombre AS curso_nombre, m.docente_id, u.nombre AS docente_nombre
      FROM materias m
      INNER JOIN cursos c ON c.id = m.curso_id
      INNER JOIN usuarios u ON u.id = m.docente_id
      INNER JOIN inscripciones i ON i.curso_id = m.curso_id
      INNER JOIN tutor_estudiante te ON te.estudiante_id = i.estudiante_id
      WHERE te.tutor_id = ?
      ORDER BY c.nombre ASC, m.nombre ASC
    `)
    .all(tutorId);
}

export function existeInscripcion(cursoId, estudianteId, db = obtenerDb()) {
  const fila = db
    .prepare('SELECT id FROM inscripciones WHERE curso_id = ? AND estudiante_id = ?')
    .get(cursoId, estudianteId);
  return Boolean(fila);
}

export function crearInscripcion({ curso_id, estudiante_id }, db = obtenerDb()) {
  const info = db
    .prepare('INSERT INTO inscripciones (curso_id, estudiante_id) VALUES (?, ?)')
    .run(curso_id, estudiante_id);
  return db
    .prepare('SELECT id, curso_id, estudiante_id, creado_en FROM inscripciones WHERE id = ?')
    .get(info.lastInsertRowid);
}

export function listarEstudiantesInscritosPorCurso(cursoId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT u.id, u.nombre, u.email
      FROM usuarios u
      INNER JOIN inscripciones i ON i.estudiante_id = u.id
      WHERE i.curso_id = ?
      ORDER BY u.nombre ASC
    `)
    .all(cursoId);
}

export function listarTareasAbiertasPorCurso(cursoId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT t.id
      FROM tareas t
      INNER JOIN materias m ON m.id = t.materia_id
      WHERE m.curso_id = ? AND t.estado = ?
    `)
    .all(cursoId, ESTADOS_TAREA.ABIERTA);
}

export function asegurarEntregaPendiente(tareaId, estudianteId, db = obtenerDb()) {
  db.prepare(`
    INSERT OR IGNORE INTO entregas (tarea_id, estudiante_id, estado)
    VALUES (?, ?, ?)
  `).run(tareaId, estudianteId, ESTADOS_ENTREGA.PENDIENTE);
}

export function existeVinculoTutor(tutorId, estudianteId, db = obtenerDb()) {
  const fila = db
    .prepare('SELECT id FROM tutor_estudiante WHERE tutor_id = ? AND estudiante_id = ?')
    .get(tutorId, estudianteId);
  return Boolean(fila);
}

export function crearVinculoTutor({ tutor_id, estudiante_id }, db = obtenerDb()) {
  const info = db
    .prepare('INSERT INTO tutor_estudiante (tutor_id, estudiante_id) VALUES (?, ?)')
    .run(tutor_id, estudiante_id);
  return db
    .prepare('SELECT id, tutor_id, estudiante_id FROM tutor_estudiante WHERE id = ?')
    .get(info.lastInsertRowid);
}

export function listarEstudiantesPorTutor(tutorId, db = obtenerDb()) {
  return db
    .prepare(`
      SELECT u.id, u.nombre, u.email
      FROM usuarios u
      INNER JOIN tutor_estudiante te ON te.estudiante_id = u.id
      WHERE te.tutor_id = ?
      ORDER BY u.nombre ASC
    `)
    .all(tutorId);
}
