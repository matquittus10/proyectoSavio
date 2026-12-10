export const ROLES = Object.freeze({
  COORDINACION: 'coordinacion',
  DOCENTE: 'docente',
  ESTUDIANTE: 'estudiante',
  TUTOR: 'tutor'
});

export const RUTAS_POR_ROL = Object.freeze({
  [ROLES.COORDINACION]: '/coordinacion',
  [ROLES.DOCENTE]: '/docente',
  [ROLES.ESTUDIANTE]: '/estudiante',
  [ROLES.TUTOR]: '/tutor'
});

export const ETIQUETAS_ROL = Object.freeze({
  [ROLES.COORDINACION]: 'Coordinación Académica',
  [ROLES.DOCENTE]: 'Docente',
  [ROLES.ESTUDIANTE]: 'Estudiante',
  [ROLES.TUTOR]: 'Padre / Tutor'
});

export const ETIQUETAS_ESTADO = Object.freeze({
  pendiente: { texto: 'Pendiente', clase: 'badge-pendiente' },
  entregado: { texto: 'Entregado', clase: 'badge-entregado' },
  entregado_tarde: { texto: 'Entregado tarde', clase: 'badge-tarde' },
  no_entregado: { texto: 'No entregado', clase: 'badge-no-entregado' },
  calificado: { texto: 'Calificado', clase: 'badge-calificado' },
  abierta: { texto: 'Abierta', clase: 'badge-entregado' },
  cerrada: { texto: 'Cerrada', clase: 'badge-cerrada' },
  vencida: { texto: 'Vencida', clase: 'badge-no-entregado' },
  proxima: { texto: 'Próxima (<48h)', clase: 'badge-tarde' },
  en_plazo: { texto: 'En plazo', clase: 'badge-pendiente' },
  completada: { texto: 'Completada', clase: 'badge-calificado' }
});

export const CUENTAS_DEMO = Object.freeze([
  { rol: 'Estudiante', nombre: 'Sofía Vargas', email: 'sofia@savio.edu', password: 'savio123' },
  { rol: 'Docente', nombre: 'Prof. Carlos Rojas', email: 'carlos@savio.edu', password: 'savio123' },
  { rol: 'Tutora', nombre: 'Patricia Vargas', email: 'patricia@savio.edu', password: 'savio123' },
  { rol: 'Coordinación', nombre: 'Lic. Mendoza', email: 'mendoza@savio.edu', password: 'savio123' }
]);

export const CLAVE_TOKEN_STORAGE = 'savio_virtual_token';
export const CLAVE_USUARIO_STORAGE = 'savio_virtual_usuario';

export function formatearFecha(isoString) {
  if (!isoString) return '—';
  const fecha = new Date(isoString);
  if (Number.isNaN(fecha.getTime())) return isoString;
  return fecha.toLocaleString('es-BO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}
