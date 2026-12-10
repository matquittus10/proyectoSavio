import { describe, expect, it } from 'vitest';
import { crearConexion } from '../src/db/connection.js';
import { ejecutarSemilla } from '../src/db/seed.js';

describe('Base de datos SQLite y semilla', () => {
  it('ejecuta migraciones y semilla idempotente en memoria', () => {
    const db = crearConexion(':memory:');
    try {
      const primeraEjecucion = ejecutarSemilla(db);
      expect(primeraEjecucion.sembrado).toBe(true);

      const segundaEjecucion = ejecutarSemilla(db);
      expect(segundaEjecucion.sembrado).toBe(false);

      const usuarios = db.prepare('SELECT rol FROM usuarios').all();
      expect(usuarios.length).toBe(6);

      const tareas = db.prepare('SELECT id, estado FROM tareas').all();
      expect(tareas.length).toBe(3);

      const entregas = db.prepare('SELECT id, estado FROM entregas').all();
      expect(entregas.length).toBe(6);
    } finally {
      db.close();
    }
  });
});
