import {
  asegurarEntregaPendiente,
  existeInscripcion
} from '../models/academicoModel.js';
import {
  buscarEntregaPorId,
  buscarEntregaPorTareaYEstudiante,
  calificarEntregaEnDb,
  listarEntregasPorTarea,
  marcarEntregaNoEntregadaEnDb,
  registrarEnvioEntrega
} from '../models/entregaModel.js';
import { buscarTareaPorId } from '../models/tareaModel.js';
import { AppError } from '../utils/AppError.js';
import {
  ESTADOS_BLOQUEADOS_ESTUDIANTE,
  ESTADOS_CALIFICABLES,
  ESTADOS_ENTREGA,
  ESTADOS_TAREA,
  REGLAS_ACADEMICAS,
  ROLES
} from '../utils/constants.js';
import {
  esEnteroPositivo,
  esNotaValida,
  esTextoNoVacio,
  esUrlValida
} from '../utils/validators.js';

export function obtenerEntregasDeTarea(tareaIdRaw, usuario) {
  if (!esEnteroPositivo(tareaIdRaw)) {
    throw AppError.validacion('El identificador de tarea es inválido');
  }

  const tarea = buscarTareaPorId(Number(tareaIdRaw));
  if (!tarea) {
    throw AppError.noEncontrado('La tarea especificada no existe');
  }

  const esDocenteAutorizado = usuario.rol === ROLES.DOCENTE && tarea.docente_id === usuario.id;
  const esCoordinacion = usuario.rol === ROLES.COORDINACION;
  if (!esDocenteAutorizado && !esCoordinacion) {
    throw AppError.prohibido('No tiene permiso para ver las entregas de esta tarea');
  }

  const entregas = listarEntregasPorTarea(tarea.id);
  return {
    tarea: {
      id: tarea.id,
      titulo: tarea.titulo,
      materia_nombre: tarea.materia_nombre,
      curso_nombre: tarea.curso_nombre,
      puntaje_maximo: tarea.puntaje_maximo,
      fecha_limite: tarea.fecha_limite,
      estado: tarea.estado
    },
    entregas
  };
}

export function enviarEntregaEstudiante(tareaIdRaw, datos, usuario, ahora = new Date()) {
  if (!esEnteroPositivo(tareaIdRaw)) {
    throw AppError.validacion('El identificador de tarea es inválido');
  }

  const tarea = buscarTareaPorId(Number(tareaIdRaw));
  if (!tarea) {
    throw AppError.noEncontrado('La tarea especificada no existe');
  }

  const estaInscrito = existeInscripcion(tarea.curso_id, usuario.id);
  if (!estaInscrito) {
    throw AppError.prohibido('No está inscrito en el curso de esta tarea');
  }

  const estaCerrada = tarea.estado === ESTADOS_TAREA.CERRADA;
  if (estaCerrada) {
    throw AppError.conflicto('La tarea está cerrada y no acepta más entregas');
  }

  const contenidoUrl = datos.contenido_url ? String(datos.contenido_url).trim() : null;
  const comentario = datos.comentario_estudiante
    ? String(datos.comentario_estudiante).trim()
    : null;

  const tieneContenido = esTextoNoVacio(contenidoUrl) || esTextoNoVacio(comentario);
  if (!tieneContenido) {
    throw AppError.validacion('Debe proporcionar un enlace de archivo o un comentario de entrega');
  }

  if (contenidoUrl && !esUrlValida(contenidoUrl)) {
    throw AppError.validacion('contenido_url debe ser una URL válida con protocolo http o https');
  }

  if (comentario && comentario.length > REGLAS_ACADEMICAS.LONGITUD_MAXIMA_COMENTARIO) {
    throw AppError.validacion('El comentario excede la longitud máxima permitida');
  }

  asegurarEntregaPendiente(tarea.id, usuario.id);
  const entregaActual = buscarEntregaPorTareaYEstudiante(tarea.id, usuario.id);

  const estaBloqueada = ESTADOS_BLOQUEADOS_ESTUDIANTE.includes(entregaActual.estado);
  if (estaBloqueada) {
    throw AppError.conflicto(
      `No puede modificar una entrega en estado "${entregaActual.estado}"`
    );
  }

  const limiteMs = Date.parse(tarea.fecha_limite);
  const esEntregaATiempo = ahora.getTime() <= limiteMs;
  const nuevoEstado = esEntregaATiempo
    ? ESTADOS_ENTREGA.ENTREGADO
    : ESTADOS_ENTREGA.ENTREGADO_TARDE;

  return registrarEnvioEntrega({
    entregaId: entregaActual.id,
    estado: nuevoEstado,
    contenido_url: contenidoUrl,
    comentario_estudiante: comentario,
    entregado_en: ahora.toISOString()
  });
}

export function calificarEntrega(entregaIdRaw, datos, usuario, ahora = new Date()) {
  if (!esEnteroPositivo(entregaIdRaw)) {
    throw AppError.validacion('El identificador de entrega es inválido');
  }

  const entrega = buscarEntregaPorId(Number(entregaIdRaw));
  if (!entrega) {
    throw AppError.noEncontrado('La entrega especificada no existe');
  }

  const esDocenteTitular = entrega.docente_id === usuario.id;
  if (!esDocenteTitular) {
    throw AppError.prohibido('Solo el docente titular puede calificar esta entrega');
  }

  const esEstadoCalificable = ESTADOS_CALIFICABLES.includes(entrega.estado);
  if (!esEstadoCalificable) {
    throw AppError.conflicto(
      'No se puede calificar una entrega pendiente; debe ser entregada o marcada como no_entregado primero'
    );
  }

  if (!esNotaValida(datos.nota, entrega.puntaje_maximo)) {
    throw AppError.validacion(
      `La nota debe ser un número entre 0 y ${entrega.puntaje_maximo}`
    );
  }

  let retroalimentacion = null;
  if (datos.retroalimentacion !== undefined && datos.retroalimentacion !== null) {
    if (typeof datos.retroalimentacion !== 'string') {
      throw AppError.validacion('La retroalimentación debe ser texto');
    }
    const limpia = datos.retroalimentacion.trim();
    if (limpia.length > REGLAS_ACADEMICAS.LONGITUD_MAXIMA_COMENTARIO) {
      throw AppError.validacion('La retroalimentación excede la longitud máxima permitida');
    }
    retroalimentacion = limpia || null;
  }

  return calificarEntregaEnDb({
    entregaId: entrega.id,
    nota: Number(datos.nota),
    retroalimentacion,
    calificado_en: ahora.toISOString()
  });
}

export function marcarEntregaNoEntregada(entregaIdRaw, usuario, ahora = new Date()) {
  if (!esEnteroPositivo(entregaIdRaw)) {
    throw AppError.validacion('El identificador de entrega es inválido');
  }

  const entrega = buscarEntregaPorId(Number(entregaIdRaw));
  if (!entrega) {
    throw AppError.noEncontrado('La entrega especificada no existe');
  }

  const esDocenteTitular = entrega.docente_id === usuario.id;
  if (!esDocenteTitular) {
    throw AppError.prohibido('Solo el docente titular puede cambiar el estado de esta entrega');
  }

  const estaPendiente = entrega.estado === ESTADOS_ENTREGA.PENDIENTE;
  if (!estaPendiente) {
    throw AppError.conflicto(
      `Solo las entregas en estado "pendiente" pueden marcarse como no_entregado (estado actual: "${entrega.estado}")`
    );
  }

  return marcarEntregaNoEntregadaEnDb(entrega.id, ahora.toISOString());
}
