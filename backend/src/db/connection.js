import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

let instanciaActual = null;

function asegurarDirectorio(dbPath) {
  if (dbPath === ':memory:') {
    return;
  }
  const directorio = path.dirname(path.resolve(dbPath));
  if (!fs.existsSync(directorio)) {
    fs.mkdirSync(directorio, { recursive: true });
  }
}

export function crearConexion(dbPath = process.env.DB_PATH || './data/savio.db') {
  asegurarDirectorio(dbPath);
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  return db;
}

export function obtenerDb() {
  if (!instanciaActual) {
    instanciaActual = crearConexion();
  }
  return instanciaActual;
}

export function establecerDb(nuevaInstancia) {
  instanciaActual = nuevaInstancia;
}

export function cerrarDb() {
  if (instanciaActual) {
    instanciaActual.close();
    instanciaActual = null;
  }
}
