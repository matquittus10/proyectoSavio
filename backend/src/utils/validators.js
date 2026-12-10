import { LISTA_ROLES, REGLAS_ACADEMICAS } from './constants.js';

const PATRON_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PATRON_GESTION = /^\d{4}$/;

export function esTextoNoVacio(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

export function esEmailValido(email) {
  return esTextoNoVacio(email) && PATRON_EMAIL.test(email.trim());
}

export function esEnteroPositivo(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0;
}

export function esRolValido(rol) {
  return typeof rol === 'string' && LISTA_ROLES.includes(rol);
}

export function esGestionValida(gestion) {
  return typeof gestion === 'string' && PATRON_GESTION.test(gestion.trim());
}

export function esFechaIsoValida(fecha) {
  if (!esTextoNoVacio(fecha)) {
    return false;
  }
  const timestamp = Date.parse(fecha);
  return !Number.isNaN(timestamp);
}

export function normalizarFechaIso(fecha) {
  return new Date(Date.parse(fecha)).toISOString();
}

export function esUrlValida(url) {
  if (!esTextoNoVacio(url)) {
    return false;
  }
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function esPuntajeMaximoValido(puntaje) {
  const numero = Number(puntaje);
  const esNumeroFinito = Number.isFinite(numero);
  return (
    esNumeroFinito &&
    numero > REGLAS_ACADEMICAS.PUNTAJE_MINIMO &&
    numero <= REGLAS_ACADEMICAS.PUNTAJE_MAXIMO_LIMITE
  );
}

export function esNotaValida(nota, puntajeMaximo) {
  if (nota === null || nota === undefined || nota === '') {
    return false;
  }
  const numero = Number(nota);
  const esNumeroFinito = Number.isFinite(numero);
  return esNumeroFinito && numero >= REGLAS_ACADEMICAS.PUNTAJE_MINIMO && numero <= puntajeMaximo;
}

export function redondearDecimal(valor) {
  return Math.round(valor * 10) / 10;
}
