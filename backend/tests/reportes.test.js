import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { crearApp } from '../src/app.js';
import { cerrarDb, crearConexion, establecerDb } from '../src/db/connection.js';
import { ejecutarSemilla } from '../src/db/seed.js';

async function autenticarComo(app, email) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'savio123' });
  return res.body;
}

describe('Módulo de Reportes, Recordatorios y Detección de Rezago', () => {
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

  it('estudiante consulta su propio resumen y recordatorios, pero recibe 403 al consultar otro estudiante', async () => {
    const { token: tokenSofia, usuario: sofia } = await autenticarComo(app, 'sofia@savio.edu');
    const { usuario: mateo } = await autenticarComo(app, 'mateo@savio.edu');

    const propioRes = await request(app)
      .get(`/api/reportes/estudiante/${sofia.id}`)
      .set('Authorization', `Bearer ${tokenSofia}`);

    expect(propioRes.status).toBe(200);
    expect(propioRes.body.resumen.promedio_porcentual).toBe(92);
    expect(propioRes.body.resumen.en_rezago).toBe(false);
    expect(propioRes.body.recordatorios.length).toBe(1);
    expect(propioRes.body.recordatorios[0].urgencia).toBe('proxima');

    const ajenoRes = await request(app)
      .get(`/api/reportes/estudiante/${mateo.id}`)
      .set('Authorization', `Bearer ${tokenSofia}`);
    expect(ajenoRes.status).toBe(403);
  });

  it('tutor consulta reporte de su hija vinculada (Sofía) y recibe 403 para estudiante no vinculado (Mateo)', async () => {
    const { token: tokenPatricia } = await autenticarComo(app, 'patricia@savio.edu');
    const { usuario: sofia } = await autenticarComo(app, 'sofia@savio.edu');
    const { usuario: mateo } = await autenticarComo(app, 'mateo@savio.edu');

    const okRes = await request(app)
      .get(`/api/reportes/estudiante/${sofia.id}`)
      .set('Authorization', `Bearer ${tokenPatricia}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.estudiante.nombre).toBe('Sofía Vargas');

    const prohibidoRes = await request(app)
      .get(`/api/reportes/estudiante/${mateo.id}`)
      .set('Authorization', `Bearer ${tokenPatricia}`);
    expect(prohibidoRes.status).toBe(403);
  });

  it('coordinación obtiene tablero general y detecta a Mateo en alerta de rezago (RN-09)', async () => {
    const { token: tokenCoord } = await autenticarComo(app, 'mendoza@savio.edu');

    const res = await request(app)
      .get('/api/reportes/coordinacion')
      .set('Authorization', `Bearer ${tokenCoord}`);

    expect(res.status).toBe(200);
    expect(res.body.cursos.length).toBe(1);
    expect(res.body.cursos[0].estudiantes_en_rezago).toBe(1);
    expect(res.body.alertas_rezago.length).toBe(1);
    expect(res.body.alertas_rezago[0].estudiante_nombre).toBe('Mateo Paredes');
  });
});
