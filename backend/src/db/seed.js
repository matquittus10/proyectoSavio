import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { obtenerDb, cerrarDb } from './connection.js';
import { ejecutarMigraciones } from './migrate.js';
import { ESTADOS_ENTREGA, ESTADOS_TAREA, REGLAS_ACADEMICAS, ROLES } from '../utils/constants.js';

const PASSWORD_DEMO = 'savio123';

function sumarHorasIso(horas) {
  return new Date(Date.now() + horas * REGLAS_ACADEMICAS.MS_POR_HORA).toISOString();
}

export function ejecutarSemilla(db = obtenerDb()) {
  ejecutarMigraciones(db);

  const conteoUsuarios = db.prepare('SELECT COUNT(*) AS total FROM usuarios').get().total;
  if (conteoUsuarios > 0) {
    return { sembrado: false, mensaje: 'La base de datos ya contiene datos.' };
  }

  const passwordHash = bcrypt.hashSync(PASSWORD_DEMO, REGLAS_ACADEMICAS.BCRYPT_ROUNDS);

  const transaccion = db.transaction(() => {
    const insertarUsuario = db.prepare(
      'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)'
    );

    const coordId = insertarUsuario.run(
      'Lic. Mendoza',
      'mendoza@savio.edu',
      passwordHash,
      ROLES.COORDINACION
    ).lastInsertRowid;

    const carlosId = insertarUsuario.run(
      'Prof. Carlos Rojas',
      'carlos@savio.edu',
      passwordHash,
      ROLES.DOCENTE
    ).lastInsertRowid;

    const elenaId = insertarUsuario.run(
      'Prof. Elena Quispe',
      'elena@savio.edu',
      passwordHash,
      ROLES.DOCENTE
    ).lastInsertRowid;

    const sofiaId = insertarUsuario.run(
      'Sofía Vargas',
      'sofia@savio.edu',
      passwordHash,
      ROLES.ESTUDIANTE
    ).lastInsertRowid;

    const mateoId = insertarUsuario.run(
      'Mateo Paredes',
      'mateo@savio.edu',
      passwordHash,
      ROLES.ESTUDIANTE
    ).lastInsertRowid;

    const patriciaId = insertarUsuario.run(
      'Patricia Vargas',
      'patricia@savio.edu',
      passwordHash,
      ROLES.TUTOR
    ).lastInsertRowid;

    const cursoId = db
      .prepare('INSERT INTO cursos (nombre, gestion) VALUES (?, ?)')
      .run('2.º de Secundaria A', '2026').lastInsertRowid;

    const insertarMateria = db.prepare(
      'INSERT INTO materias (nombre, curso_id, docente_id) VALUES (?, ?, ?)'
    );
    const matematicasId = insertarMateria.run('Matemáticas', cursoId, carlosId).lastInsertRowid;
    const lenguajeId = insertarMateria.run('Lenguaje y Literatura', cursoId, elenaId).lastInsertRowid;

    const insertarInscripcion = db.prepare(
      'INSERT INTO inscripciones (curso_id, estudiante_id) VALUES (?, ?)'
    );
    insertarInscripcion.run(cursoId, sofiaId);
    insertarInscripcion.run(cursoId, mateoId);

    db.prepare('INSERT INTO tutor_estudiante (tutor_id, estudiante_id) VALUES (?, ?)').run(
      patriciaId,
      sofiaId
    );

    const insertarTarea = db.prepare(`
      INSERT INTO tareas (materia_id, titulo, descripcion, rubrica, fecha_limite, puntaje_maximo, estado)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const tarea1Id = insertarTarea.run(
      matematicasId,
      'Guía de Ecuaciones Lineales',
      'Resolver los ejercicios 1 al 15 de la página 42 mostrando todos los pasos.',
      'Procedimiento 60%, resultado correcto 30%, orden 10%',
      sumarHorasIso(-48),
      100,
      ESTADOS_TAREA.CERRADA
    ).lastInsertRowid;

    const tarea2Id = insertarTarea.run(
      matematicasId,
      'Práctica de Sistemas 2x2',
      'Aplicar método de sustitución e igualación en 8 problemas aplicados.',
      'Planteamiento 50%, resolución 50%',
      sumarHorasIso(24),
      100,
      ESTADOS_TAREA.ABIERTA
    ).lastInsertRowid;

    const tarea3Id = insertarTarea.run(
      lenguajeId,
      'Ensayo Breve: Comprensión Lectora',
      'Redactar un comentario crítico de 400 palabras sobre el cuento asignado.',
      'Argumentación 50%, ortografía 30%, estructura 20%',
      sumarHorasIso(96),
      100,
      ESTADOS_TAREA.ABIERTA
    ).lastInsertRowid;

    const insertarEntrega = db.prepare(`
      INSERT INTO entregas (
        tarea_id, estudiante_id, estado, contenido_url, comentario_estudiante,
        entregado_en, nota, retroalimentacion, calificado_en
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const ahoraIso = new Date().toISOString();

    // Tarea 1 (cerrada): Sofía calificada con 92, Mateo no entregado y calificado con 0 (en rezago)
    insertarEntrega.run(
      tarea1Id,
      sofiaId,
      ESTADOS_ENTREGA.CALIFICADO,
      'https://drive.example.com/sofia-ecuaciones',
      'Adjunto fotos del cuaderno en PDF.',
      sumarHorasIso(-60),
      92,
      'Muy buen procedimiento. Revisar signo en el ejercicio 12.',
      sumarHorasIso(-30)
    );
    insertarEntrega.run(
      tarea1Id,
      mateoId,
      ESTADOS_ENTREGA.CALIFICADO,
      null,
      null,
      null,
      0,
      'No presentó la guía en la fecha límite.',
      sumarHorasIso(-30)
    );

    // Tarea 2 (próxima - vence en 24h): Sofía pendiente (alerta próxima), Mateo pendiente
    insertarEntrega.run(tarea2Id, sofiaId, ESTADOS_ENTREGA.PENDIENTE, null, null, null, null, null, null);
    insertarEntrega.run(tarea2Id, mateoId, ESTADOS_ENTREGA.PENDIENTE, null, null, null, null, null, null);

    // Tarea 3 (en plazo - vence en 96h): Sofía ya entregó a tiempo, Mateo pendiente
    insertarEntrega.run(
      tarea3Id,
      sofiaId,
      ESTADOS_ENTREGA.ENTREGADO,
      'https://docs.example.com/sofia-ensayo',
      'Entrega final revisada.',
      ahoraIso,
      null,
      null,
      null
    );
    insertarEntrega.run(tarea3Id, mateoId, ESTADOS_ENTREGA.PENDIENTE, null, null, null, null, null, null);

    return { coordId, carlosId, elenaId, sofiaId, mateoId, patriciaId, cursoId };
  });

  const ids = transaccion();
  return { sembrado: true, ids };
}

const esEjecucionDirecta = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (esEjecucionDirecta) {
  const resultado = ejecutarSemilla();
  console.log('Semilla Savio Virtual:', resultado);
  cerrarDb();
}
