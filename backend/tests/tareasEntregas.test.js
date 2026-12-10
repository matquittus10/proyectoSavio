import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { crearApp } from '../src/app.js';
import { cerrarDb, crearConexion, establecerDb } from '../src/db/connection.js';
import { ejecutarSemilla } from '../src/db/seed.js';
import { enviarEntregaEstudiante } from '../src/services/entregaService.js';

async function autenticarComo(app, email) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'savio123' });
  return res.body;
}

describe('Módulo de Tareas, Entregas y Calificaciones (Máquina de Estados)', () => {
  let app;

  beforeEach(() => {
    const db = crearConexion(':memory:');
    establecerDb(db);
    ejecutarSemilla(db);
    app = crearApp();
  });

  afterEach(() => {
    cerrarDb();
  });

  it('docente titular publica tarea y se generan entregas pendientes automáticamente (RN-01)', async () => {
    const { token: tokenCarlos } = await autenticarComo(app, 'carlos@savio.edu');
    const { token: tokenElena } = await autenticarComo(app, 'elena@savio.edu');

    const materiasCarlos = await request(app)
      .get('/api/academico/materias')
      .set('Authorization', `Bearer ${tokenCarlos}`);
    const materiaMatematicasId = materiasCarlos.body.materias[0].id;

    // Elena no dicta Matemáticas -> 403
    const intentoAjeno = await request(app)
      .post('/api/tareas')
      .set('Authorization', `Bearer ${tokenElena}`)
      .send({
        materia_id: materiaMatematicasId,
        titulo: 'Tarea no autorizada',
        descripcion: 'No debería poder publicarla otro docente',
        fecha_limite: new Date(Date.now() + 72 * 3600 * 1000).toISOString()
      });
    expect(intentoAjeno.status).toBe(403);

    const crearRes = await request(app)
      .post('/api/tareas')
      .set('Authorization', `Bearer ${tokenCarlos}`)
      .send({
        materia_id: materiaMatematicasId,
        titulo: 'Práctica de Polinomios',
        descripcion: 'Resolver ejercicios propuestos en el aula.',
        rubrica: 'Procedimiento 70%, resultado 30%',
        fecha_limite: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        puntaje_maximo: 100
      });

    expect(crearRes.status).toBe(201);
    expect(crearRes.body.entregas_generadas).toBe(2);

    const entregasRes = await request(app)
      .get(`/api/tareas/${crearRes.body.tarea.id}/entregas`)
      .set('Authorization', `Bearer ${tokenCarlos}`);
    expect(entregasRes.status).toBe(200);
    expect(entregasRes.body.entregas.length).toBe(2);
    expect(entregasRes.body.entregas.every((e) => e.estado === 'pendiente')).toBe(true);
  });

  it('flujo completo: estudiante entrega a tiempo -> docente califica -> estudiante ya no puede modificar', async () => {
    const { token: tokenCarlos } = await autenticarComo(app, 'carlos@savio.edu');
    const { token: tokenSofia } = await autenticarComo(app, 'sofia@savio.edu');

    // Buscar la tarea abierta pendiente de Sofía (Práctica de Sistemas 2x2)
    const tareasSofia = await request(app)
      .get('/api/tareas?estado=abierta')
      .set('Authorization', `Bearer ${tokenSofia}`);
    const tareaPendiente = tareasSofia.body.tareas.find(
      (t) => t.mi_entrega?.estado === 'pendiente'
    );
    expect(tareaPendiente).toBeDefined();
    expect(tareaPendiente.urgencia).toBe('proxima');

    // No se puede calificar mientras siga pendiente (RN-04)
    const calificarPendiente = await request(app)
      .patch(`/api/entregas/${tareaPendiente.mi_entrega.id}/calificar`)
      .set('Authorization', `Bearer ${tokenCarlos}`)
      .send({ nota: 80, retroalimentacion: 'No debería permitirlo' });
    expect(calificarPendiente.status).toBe(409);

    // Sofía entrega a tiempo (RN-02)
    const entregaRes = await request(app)
      .post(`/api/tareas/${tareaPendiente.id}/entregas`)
      .set('Authorization', `Bearer ${tokenSofia}`)
      .send({
        contenido_url: 'https://drive.example.com/sofia-sistemas',
        comentario_estudiante: 'Resuelto por sustitución e igualación'
      });
    expect(entregaRes.status).toBe(200);
    expect(entregaRes.body.entrega.estado).toBe('entregado');

    // No se puede marcar no_entregado una entrega ya entregada (RN-04)
    const marcarNoEntregadoInvalido = await request(app)
      .patch(`/api/entregas/${entregaRes.body.entrega.id}/no-entregado`)
      .set('Authorization', `Bearer ${tokenCarlos}`);
    expect(marcarNoEntregadoInvalido.status).toBe(409);

    // Nota fuera de rango -> 400 (RN-05)
    const notaInvalida = await request(app)
      .patch(`/api/entregas/${entregaRes.body.entrega.id}/calificar`)
      .set('Authorization', `Bearer ${tokenCarlos}`)
      .send({ nota: 120 });
    expect(notaInvalida.status).toBe(400);

    // Calificación válida -> estado calificado
    const calificarRes = await request(app)
      .patch(`/api/entregas/${entregaRes.body.entrega.id}/calificar`)
      .set('Authorization', `Bearer ${tokenCarlos}`)
      .send({ nota: 95, retroalimentacion: 'Excelente claridad en el desarrollo.' });
    expect(calificarRes.status).toBe(200);
    expect(calificarRes.body.entrega.estado).toBe('calificado');
    expect(calificarRes.body.entrega.nota).toBe(95);

    // Sofía intenta modificar una entrega ya calificada -> 409 (RN-03)
    const reenvioBloqueado = await request(app)
      .post(`/api/tareas/${tareaPendiente.id}/entregas`)
      .set('Authorization', `Bearer ${tokenSofia}`)
      .send({ comentario_estudiante: 'Intento editar luego de calificado' });
    expect(reenvioBloqueado.status).toBe(409);
  });

  it('marca entregado_tarde si el estudiante envía después de fecha_limite con tarea abierta (RN-02)', async () => {
    const { token: tokenCarlos } = await autenticarComo(app, 'carlos@savio.edu');
    const { usuario: sofia } = await autenticarComo(app, 'sofia@savio.edu');

    const materiasCarlos = await request(app)
      .get('/api/academico/materias')
      .set('Authorization', `Bearer ${tokenCarlos}`);

    const fechaLimite = '2026-01-10T12:00:00.000Z';
    const crearRes = await request(app)
      .post('/api/tareas')
      .set('Authorization', `Bearer ${tokenCarlos}`)
      .send({
        materia_id: materiasCarlos.body.materias[0].id,
        titulo: 'Tarea con fecha pasada',
        descripcion: 'Evaluación de entrega tardía',
        fecha_limite: fechaLimite
      });

    const entregaTardia = enviarEntregaEstudiante(
      crearRes.body.tarea.id,
      { comentario_estudiante: 'Entregado con retraso' },
      sofia,
      new Date('2026-01-11T12:00:00.000Z')
    );

    expect(entregaTardia.estado).toBe('entregado_tarde');
  });

  it('cerrar tarea transiciona atómicamente pendientes a no_entregado y bloquea nuevos envíos (RN-07)', async () => {
    const { token: tokenCarlos } = await autenticarComo(app, 'carlos@savio.edu');
    const { token: tokenSofia } = await autenticarComo(app, 'sofia@savio.edu');

    const tareasCarlos = await request(app)
      .get('/api/tareas?estado=abierta')
      .set('Authorization', `Bearer ${tokenCarlos}`);
    const tareaAbierta = tareasCarlos.body.tareas[0];

    const cerrarRes = await request(app)
      .patch(`/api/tareas/${tareaAbierta.id}/cerrar`)
      .set('Authorization', `Bearer ${tokenCarlos}`);

    expect(cerrarRes.status).toBe(200);
    expect(cerrarRes.body.tarea.estado).toBe('cerrada');
    expect(cerrarRes.body.entregas_marcadas_no_entregado).toBe(2);

    // Intentar cerrar de nuevo -> 409
    const segundoCierre = await request(app)
      .patch(`/api/tareas/${tareaAbierta.id}/cerrar`)
      .set('Authorization', `Bearer ${tokenCarlos}`);
    expect(segundoCierre.status).toBe(409);

    // Sofía intenta entregar en tarea cerrada -> 409
    const entregaCerrada = await request(app)
      .post(`/api/tareas/${tareaAbierta.id}/entregas`)
      .set('Authorization', `Bearer ${tokenSofia}`)
      .send({ comentario_estudiante: 'Tarde y cerrada' });
    expect(entregaCerrada.status).toBe(409);
  });
});
