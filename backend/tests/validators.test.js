import { describe, expect, it } from 'vitest';
import {
  esEmailValido,
  esEnteroPositivo,
  esFechaIsoValida,
  esGestionValida,
  esNotaValida,
  esPuntajeMaximoValido,
  esRolValido,
  esUrlValida
} from '../src/utils/validators.js';

describe('Validadores puros del dominio', () => {
  it('valida correos electrónicos correctamente', () => {
    expect(esEmailValido('sofia@savio.edu')).toBe(true);
    expect(esEmailValido('correo-invalido')).toBe(false);
    expect(esEmailValido('')).toBe(false);
  });

  it('valida enteros positivos y roles permitidos', () => {
    expect(esEnteroPositivo(1)).toBe(true);
    expect(esEnteroPositivo(0)).toBe(false);
    expect(esEnteroPositivo(-3)).toBe(false);
    expect(esEnteroPositivo(1.5)).toBe(false);

    expect(esRolValido('docente')).toBe(true);
    expect(esRolValido('coordinacion')).toBe(true);
    expect(esRolValido('superadmin')).toBe(false);
  });

  it('valida gestiones, fechas ISO y URLs HTTP(S)', () => {
    expect(esGestionValida('2026')).toBe(true);
    expect(esGestionValida('26')).toBe(false);

    expect(esFechaIsoValida('2026-12-15T23:59:00.000Z')).toBe(true);
    expect(esFechaIsoValida('no-es-fecha')).toBe(false);

    expect(esUrlValida('https://drive.example.com/archivo')).toBe(true);
    expect(esUrlValida('javascript:alert(1)')).toBe(false);
  });

  it('valida puntaje máximo y rango de notas', () => {
    expect(esPuntajeMaximoValido(100)).toBe(true);
    expect(esPuntajeMaximoValido(0)).toBe(false);
    expect(esPuntajeMaximoValido(120)).toBe(false);

    expect(esNotaValida(0, 100)).toBe(true);
    expect(esNotaValida(85.5, 100)).toBe(true);
    expect(esNotaValida(-1, 100)).toBe(false);
    expect(esNotaValida(101, 100)).toBe(false);
    expect(esNotaValida(null, 100)).toBe(false);
  });
});
