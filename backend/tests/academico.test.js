import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { crearApp } from '../src/app.js';
import { cerrarDb, crearConexion, establecerDb } from '../src/db/connection.js';
import { ejecutarSemilla } from '../src/db/seed.js';

async function autenticarComo(app, email) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'savio123' });
  return res.body.token;
}

describe('Módulo Académico (Cursos, Materias, Inscripciones y Tutores)', () => {
  let app;
  let db;

  beforeEach(() => {
    db = crearConexion(':memory:');
    establecerDb(db);
    ejecutarSemilla(db);
    app = crearApp();
  });

  afterEach(() => {
    cerrarDb();
  });

  it('permite a coordinación crear cursos y materias y rechaza duplicados con 409', async () => {
    const tokenCoord = await autenticarComo(app, 'mendoza@savio.edu');

    const cursoRes = await request(app)
      .post('/api/academico/cursos')
      .set('Authorization', `Bearer ${tokenCoord}`)
      .send({ nombre: '3.º de Secundaria A', gestion: '2026' });

    expect(cursoRes.status).toBe(201);
    expect(cursoRes.body.curso.nombre).toBe('3.º de Secundaria A');

    const duplicadoRes = await request(app)
      .post('/api/academico/cursos')
      .set('Authorization', `Bearer ${tokenCoord}`)
      .send({ nombre: '3.º de Secundaria A', gestion: '2026' });

    expect(duplicadoRes.status).toBe(409);

    const docentesRes = await request(app)
      .get('/api/academico/usuarios?rol=docente')
      .set('Authorization', `Bearer ${tokenCoord}`);
    const docenteId = docentesRes.body.usuarios[0].id;

    const materiaRes = await request(app)
      .post('/api/academico/materias')
      .set('Authorization', `Bearer ${tokenCoord}`)
      .send({ nombre: 'Física', curso_id: cursoRes.body.curso.id, docente_id: docenteId });

    expect(materiaRes.status).toBe(201);
    expect(materiaRes.body.materia.docente_id).toBe(docenteId);
  });

  it('impide a docente o estudiante crear cursos (403) y valida rol al asignar materia (400)', async () => {
    const tokenDocente = await autenticarComo(app, 'carlos@savio.edu');
    const tokenCoord = await autenticarComo(app, 'mendoza@savio.edu');

    const prohibidoRes = await request(app)
      .post('/api/academico/cursos')
      .set('Authorization', `Bearer ${tokenDocente}`)
      .send({ nombre: 'Curso No Autorizado', gestion: '2026' });
    expect(prohibidoRes.status).toBe(403);

    const estudiantesRes = await request(app)
      .get('/api/academico/usuarios?rol=estudiante')
      .set('Authorization', `Bearer ${tokenCoord}`);
    const estudianteId = estudiantesRes.body.usuarios[0].id;

    const rolInvalidoRes = await request(app)
      .post('/api/academico/materias')
      .set('Authorization', `Bearer ${tokenCoord}`)
      .send({ nombre: 'Química', curso_id: 1, docente_id: estudianteId });
    expect(rolInvalidoRes.status).toBe(400);
  });

  it('al inscribir un estudiante nuevo genera entregas pendientes para tareas abiertas del curso (RN-01)', async () => {
    const tokenCoord = await autenticarComo(app, 'mendoza@savio.edu');

    const nuevoEstudianteId = db
      .prepare('INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)')
      .run('Lucía Méndez', 'lucia@savio.edu', 'hash', 'estudiante').lastInsertRowid;

    const inscripcionRes = await request(app)
      .post('/api/academico/inscripciones')
      .set('Authorization', `Bearer ${tokenCoord}`)
      .send({ curso_id: 1, estudiante_id: Number(nuevoEstudianteId) });

    expect(inscripcionRes.status).toBe(201);

    const entregasLucia = db
      .prepare('SELECT tarea_id, estado FROM entregas WHERE estudiante_id = ?')
      .all(nuevoEstudianteId);

    // En la semilla hay 2 tareas abiertas y 1 cerrada en curso 1
    expect(entregasLucia.length).toBe(2);
    expect(entregasLucia.every((e) => e.estado === 'pendiente')).toBe(true);
  });

  it('lista materias según el alcance del rol y muestra estudiantes vinculados al tutor', async () => {
    const tokenDocente = await autenticarComo(app, 'carlos@savio.edu');
    const tokenTutor = await autenticarComo(app, 'patricia@savio.edu');

    const materiasCarlos = await request(app)
      .get('/api/academico/materias')
      .set('Authorization', `Bearer ${tokenDocente}`);
    expect(materiasCarlos.status).toBe(200);
    expect(materiasCarlos.body.materias.length).toBe(1);
    expect(materiasCarlos.body.materias[0].nombre).toBe('Matemáticas');

    const hijosPatricia = await request(app)
      .get('/api/academico/mis-estudiantes')
      .set('Authorization', `Bearer ${tokenTutor}`);
    expect(hijosPatricia.status).toBe(200);
    expect(hijosPatricia.body.estudiantes.length).toBe(1);
    expect(hijosPatricia.body.estudiantes[0].nombre).toBe('Sofía Vargas');
  });
});
