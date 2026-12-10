import { obtenerDb } from '../db/connection.js';

export function buscarPorEmail(email, db = obtenerDb()) {
  return db
    .prepare('SELECT id, nombre, email, password_hash, rol, creado_en FROM usuarios WHERE lower(email) = lower(?)')
    .get(email);
}

export function buscarPorId(id, db = obtenerDb()) {
  return db
    .prepare('SELECT id, nombre, email, rol, creado_en FROM usuarios WHERE id = ?')
    .get(id);
}

export function listarUsuarios(rol = null, db = obtenerDb()) {
  if (rol) {
    return db
      .prepare('SELECT id, nombre, email, rol, creado_en FROM usuarios WHERE rol = ? ORDER BY nombre ASC')
      .all(rol);
  }
  return db
    .prepare('SELECT id, nombre, email, rol, creado_en FROM usuarios ORDER BY rol ASC, nombre ASC')
    .all();
}

export function verificarConexionDb(db = obtenerDb()) {
  const resultado = db.prepare('SELECT 1 AS ok').get();
  return Boolean(resultado && resultado.ok === 1);
}
