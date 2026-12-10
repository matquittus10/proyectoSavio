import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { crearApp } from '../src/app.js';
import { cerrarDb, crearConexion, establecerDb } from '../src/db/connection.js';
import { ejecutarSemilla } from '../src/db/seed.js';

describe('Módulo de Autenticación y Salud', () => {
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

  it('GET /api/health responde 200 con estado conectado', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('POST /api/auth/login retorna token y perfil con credenciales válidas', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sofia@savio.edu', password: 'savio123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.usuario).toMatchObject({
      email: 'sofia@savio.edu',
      rol: 'estudiante',
      nombre: 'Sofía Vargas'
    });
    expect(res.body.usuario.password_hash).toBeUndefined();
  });

  it('POST /api/auth/login rechaza credenciales inválidas con 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sofia@savio.edu', password: 'incorrecta' });

    expect(res.status).toBe(401);
    expect(res.body.error.codigo).toBe('UNAUTHORIZED');
  });

  it('POST /api/auth/login rechaza payload inválido con 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'no-valido', password: '' });

    expect(res.status).toBe(400);
    expect(res.body.error.codigo).toBe('VALIDATION_ERROR');
  });

  it('GET /api/auth/me retorna perfil cuando el token es válido y 401 si falta o es inválido', async () => {
    const sinToken = await request(app).get('/api/auth/me');
    expect(sinToken.status).toBe(401);

    const tokenInvalido = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer token.manipulado.invalido');
    expect(tokenInvalido.status).toBe(401);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'carlos@savio.edu', password: 'savio123' });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.usuario.rol).toBe('docente');
  });
});
