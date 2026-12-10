import {
  buscarMateriaPorId,
  ejecutarEnTransaccion,
  existeInscripcion,
  existeVinculoTutor,
  listarEstudiantesInscritosPorCurso,
  listarEstudiantesPorTutor
} from '../models/academicoModel.js';
import {
  buscarEntregaPorTareaYEstudiante,
  crearEntregasPendientesParaEstudiantes,
  marcarPendientesComoNoEntregadasPorTarea
} from '../models/entregaModel.js';
import {
  actualizarTarea,
  buscarTareaPorId,
  cerrarTareaEnDb,
  crearTarea,
  listarTareasConResumen,
  listarTareasPorEstudiante
} from '../models/tareaModel.js';
import { AppError } from '../utils/AppError.js';
import {
  ESTADOS_ENTREGA,
  ESTADOS_TAREA,
  REGLAS_ACADEMICAS,
  ROLES,
  URGENCIAS_TAREA
} from '../utils/constants.js';
import {
  esEnteroPositivo,
  esFechaIsoValida,
  esPuntajeMaximoValido,
  esTextoNoVacio,
  normalizarFechaIso
} from '../utils/validators.js';

export function calcularUrgenciaTarea(tarea, estadoEntrega, ahora = new Date()) {
  const estaCompleta =
    estadoEntrega !== ESTADOS_ENTREGA.PENDIENTE || tarea.estado === ESTADOS_TAREA.CERRADA;
  if (estaCompleta) {
    return URGENCIAS_TAREA.COMPLETADA;
  }

  const limiteMs = Date.parse(tarea.fecha_limite);
  const ahoraMs = ahora.getTime();
  const diferenciaMs = limiteMs - ahoraMs;

  if (diferenciaMs < 0) {
    return URGENCIAS_TAREA.VENCIDA;
  }

  const umbralProximoMs = REGLAS_ACADEMICAS.HORAS_ALERTA_PROXIMA * REGLAS_ACADEMICAS.MS_POR_HORA;
  if (diferenciaMs <= umbralProximoMs) {
    return URGENCIAS_TAREA.PROXIMA;
  }

  return URGENCIAS_TAREA.EN_PLAZO;
}

function formatearTareaEstudiante(fila, ahora = new Date()) {
  const miEntrega = fila.entrega_id
    ? {
        id: fila.entrega_id,
        estado: fila.entrega_estado,
        contenido_url: fila.entrega_contenido_url,
        comentario_estudiante: fila.entrega_comentario_estudiante,
        entregado_en: fila.entrega_entregado_en,
        nota: fila.entrega_nota,
        retroalimentacion: fila.entrega_retroalimentacion,
        calificado_en: fila.entrega_calificado_en
      }
    : null;

  const estadoEntrega = miEntrega ? miEntrega.estado : ESTADOS_ENTREGA.PENDIENTE;

  return {
    id: fila.id,
    materia_id: fila.materia_id,
    materia_nombre: fila.materia_nombre,
    curso_id: fila.curso_id,
    curso_nombre: fila.curso_nombre,
    docente_id: fila.docente_id,
    docente_nombre: fila.docente_nombre,
    titulo: fila.titulo,
    descripcion: fila.descripcion,
    rubrica: fila.rubrica,
    fecha_limite: fila.fecha_limite,
    puntaje_maximo: fila.puntaje_maximo,
    estado: fila.estado,
    creado_en: fila.creado_en,
    mi_entrega: miEntrega,
    urgencia: calcularUrgenciaTarea(fila, estadoEntrega, ahora)
  };
}

function validarFiltrosTareas({ materia_id, estado }) {
  let materiaId = null;
  if (materia_id !== undefined && materia_id !== null && materia_id !== '') {
    if (!esEnteroPositivo(materia_id)) {
      throw AppError.validacion('materia_id debe ser un entero positivo');
    }
    materiaId = Number(materia_id);
  }

  let estadoLimpio = null;
  if (estado !== undefined && estado !== null && estado !== '') {
    const esEstadoValido =
      estado === ESTADOS_TAREA.ABIERTA || estado === ESTADOS_TAREA.CERRADA;
    if (!esEstadoValido) {
      throw AppError.validacion('estado debe ser "abierta" o "cerrada"');
    }
    estadoLimpio = estado;
  }

  return { materiaId, estado: estadoLimpio };
}

export function listarTareasParaUsuario(usuario, filtros = {}, ahora = new Date()) {
  const { materiaId, estado } = validarFiltrosTareas(filtros);

  if (usuario.rol === ROLES.COORDINACION) {
    return listarTareasConResumen({ materiaId, estado });
  }

  if (usuario.rol === ROLES.DOCENTE) {
    return listarTareasConResumen({ docenteId: usuario.id, materiaId, estado });
  }

  if (usuario.rol === ROLES.ESTUDIANTE) {
    const filas = listarTareasPorEstudiante({
      estudianteId: usuario.id,
      materiaId,
      estado
    });
    return filas.map((fila) => formatearTareaEstudiante(fila, ahora));
  }

  if (usuario.rol === ROLES.TUTOR) {
    const estudianteIdRaw = filtros.estudiante_id;
    let estudiantesObjetivo = [];

    if (estudianteIdRaw !== undefined && estudianteIdRaw !== null && estudianteIdRaw !== '') {
      if (!esEnteroPositivo(estudianteIdRaw)) {
        throw AppError.validacion('estudiante_id debe ser un entero positivo');
      }
      const estudianteId = Number(estudianteIdRaw);
      const estaVinculado = existeVinculoTutor(usuario.id, estudianteId);
      if (!estaVinculado) {
        throw AppError.prohibido('No tiene permiso para consultar tareas de este estudiante');
      }
      const vinculados = listarEstudiantesPorTutor(usuario.id);
      estudiantesObjetivo = vinculados.filter((e) => e.id === estudianteId);
    } else {
      estudiantesObjetivo = listarEstudiantesPorTutor(usuario.id);
    }

    const resultado = [];
    for (const est of estudiantesObjetivo) {
      const filas = listarTareasPorEstudiante({
        estudianteId: est.id,
        materiaId,
        estado
      });
      for (const fila of filas) {
        resultado.push({
          ...formatearTareaEstudiante(fila, ahora),
          estudiante_id: est.id,
          estudiante_nombre: est.nombre
        });
      }
    }
    return resultado;
  }

  return [];
}

export function obtenerTareaDetalle(tareaIdRaw, usuario, ahora = new Date()) {
  if (!esEnteroPositivo(tareaIdRaw)) {
    throw AppError.validacion('El identificador de tarea es inválido');
  }

  const tarea = buscarTareaPorId(Number(tareaIdRaw));
  if (!tarea) {
    throw AppError.noEncontrado('La tarea solicitada no existe');
  }

  if (usuario.rol === ROLES.DOCENTE && tarea.docente_id !== usuario.id) {
    throw AppError.prohibido('Solo puede consultar tareas de sus materias asignadas');
  }

  if (usuario.rol === ROLES.ESTUDIANTE) {
    const estaInscrito = existeInscripcion(tarea.curso_id, usuario.id);
    if (!estaInscrito) {
      throw AppError.prohibido('No está inscrito en el curso de esta tarea');
    }
    const entrega = buscarEntregaPorTareaYEstudiante(tarea.id, usuario.id);
    return {
      ...tarea,
      mi_entrega: entrega || null,
      urgencia: calcularUrgenciaTarea(
        tarea,
        entrega ? entrega.estado : ESTADOS_ENTREGA.PENDIENTE,
        ahora
      )
    };
  }

  if (usuario.rol === ROLES.TUTOR) {
    const vinculados = listarEstudiantesPorTutor(usuario.id);
    const tieneHijoEnCurso = vinculados.some((e) => existeInscripcion(tarea.curso_id, e.id));
    if (!tieneHijoEnCurso) {
      throw AppError.prohibido('No tiene estudiantes vinculados en el curso de esta tarea');
    }
  }

  return tarea;
}

function validarTituloYDescripcion(titulo, descripcion) {
  if (!esTextoNoVacio(titulo)) {
    throw AppError.validacion('El título de la tarea es obligatorio');
  }
  const tituloLimpio = titulo.trim();
  const longitudValida =
    tituloLimpio.length >= REGLAS_ACADEMICAS.LONGITUD_MINIMA_TITULO &&
    tituloLimpio.length <= REGLAS_ACADEMICAS.LONGITUD_MAXIMA_TITULO;
  if (!longitudValida) {
    throw AppError.validacion(
      `El título debe tener entre ${REGLAS_ACADEMICAS.LONGITUD_MINIMA_TITULO} y ${REGLAS_ACADEMICAS.LONGITUD_MAXIMA_TITULO} caracteres`
    );
  }

  if (!esTextoNoVacio(descripcion)) {
    throw AppError.validacion('La descripción de la tarea es obligatoria');
  }
  const descripcionLimpia = descripcion.trim();
  if (descripcionLimpia.length > REGLAS_ACADEMICAS.LONGITUD_MAXIMA_DESCRIPCION) {
    throw AppError.validacion('La descripción supera la longitud máxima permitida');
  }

  return { tituloLimpio, descripcionLimpia };
}

export function publicarTarea(datos, usuario) {
  const {
    materia_id,
    titulo,
    descripcion,
    rubrica = '',
    fecha_limite,
    puntaje_maximo = REGLAS_ACADEMICAS.PUNTAJE_MAXIMO_DEFECTO
  } = datos;

  if (!esEnteroPositivo(materia_id)) {
    throw AppError.validacion('materia_id debe ser un entero positivo');
  }

  const { tituloLimpio, descripcionLimpia } = validarTituloYDescripcion(titulo, descripcion);

  if (!esFechaIsoValida(fecha_limite)) {
    throw AppError.validacion('fecha_limite debe ser una fecha ISO-8601 válida');
  }

  if (!esPuntajeMaximoValido(puntaje_maximo)) {
    throw AppError.validacion(
      `puntaje_maximo debe ser mayor a 0 y menor o igual a ${REGLAS_ACADEMICAS.PUNTAJE_MAXIMO_LIMITE}`
    );
  }

  const materia = buscarMateriaPorId(Number(materia_id));
  if (!materia) {
    throw AppError.noEncontrado('La materia especificada no existe');
  }

  const esDocenteTitular = materia.docente_id === usuario.id;
  if (!esDocenteTitular) {
    throw AppError.prohibido('Solo el docente titular puede publicar tareas en esta materia');
  }

  const rubricaLimpia = typeof rubrica === 'string' ? rubrica.trim() : '';
  const fechaNormalizada = normalizarFechaIso(fecha_limite);
  const puntajeNumero = Number(puntaje_maximo);

  return ejecutarEnTransaccion(() => {
    const tarea = crearTarea({
      materia_id: materia.id,
      titulo: tituloLimpio,
      descripcion: descripcionLimpia,
      rubrica: rubricaLimpia,
      fecha_limite: fechaNormalizada,
      puntaje_maximo: puntajeNumero
    });

    const estudiantes = listarEstudiantesInscritosPorCurso(materia.curso_id);
    const entregasGeneradas = crearEntregasPendientesParaEstudiantes(tarea.id, estudiantes);

    return { tarea, entregas_generadas: entregasGeneradas };
  });
}

export function editarTarea(tareaIdRaw, cambios, usuario) {
  if (!esEnteroPositivo(tareaIdRaw)) {
    throw AppError.validacion('El identificador de tarea es inválido');
  }

  const tarea = buscarTareaPorId(Number(tareaIdRaw));
  if (!tarea) {
    throw AppError.noEncontrado('La tarea especificada no existe');
  }

  const esDocenteTitular = tarea.docente_id === usuario.id;
  if (!esDocenteTitular) {
    throw AppError.prohibido('Solo el docente titular puede editar esta tarea');
  }

  const estaCerrada = tarea.estado === ESTADOS_TAREA.CERRADA;
  if (estaCerrada) {
    throw AppError.conflicto('No se puede editar una tarea que ya está cerrada');
  }

  const camposActualizar = {};

  if (cambios.titulo !== undefined) {
    const { tituloLimpio } = validarTituloYDescripcion(cambios.titulo, tarea.descripcion);
    camposActualizar.titulo = tituloLimpio;
  }

  if (cambios.descripcion !== undefined) {
    const { descripcionLimpia } = validarTituloYDescripcion(tarea.titulo, cambios.descripcion);
    camposActualizar.descripcion = descripcionLimpia;
  }

  if (cambios.rubrica !== undefined) {
    if (typeof cambios.rubrica !== 'string') {
      throw AppError.validacion('La rúbrica debe ser texto');
    }
    camposActualizar.rubrica = cambios.rubrica.trim();
  }

  if (cambios.fecha_limite !== undefined) {
    if (!esFechaIsoValida(cambios.fecha_limite)) {
      throw AppError.validacion('fecha_limite debe ser una fecha ISO-8601 válida');
    }
    camposActualizar.fecha_limite = normalizarFechaIso(cambios.fecha_limite);
  }

  if (cambios.puntaje_maximo !== undefined) {
    if (!esPuntajeMaximoValido(cambios.puntaje_maximo)) {
      throw AppError.validacion('puntaje_maximo fuera de rango permitido');
    }
    camposActualizar.puntaje_maximo = Number(cambios.puntaje_maximo);
  }

  if (Object.keys(camposActualizar).length === 0) {
    throw AppError.validacion('Debe especificar al menos un campo válido para actualizar');
  }

  return actualizarTarea(tarea.id, camposActualizar);
}

export function cerrarTarea(tareaIdRaw, usuario, ahora = new Date()) {
  if (!esEnteroPositivo(tareaIdRaw)) {
    throw AppError.validacion('El identificador de tarea es inválido');
  }

  const tarea = buscarTareaPorId(Number(tareaIdRaw));
  if (!tarea) {
    throw AppError.noEncontrado('La tarea especificada no existe');
  }

  const esDocenteTitular = tarea.docente_id === usuario.id;
  if (!esDocenteTitular) {
    throw AppError.prohibido('Solo el docente titular puede cerrar esta tarea');
  }

  const yaEstabaCerrada = tarea.estado === ESTADOS_TAREA.CERRADA;
  if (yaEstabaCerrada) {
    throw AppError.conflicto('La tarea ya se encuentra cerrada');
  }

  const ahoraIso = ahora.toISOString();

  return ejecutarEnTransaccion(() => {
    const tareaCerrada = cerrarTareaEnDb(tarea.id);
    const marcadas = marcarPendientesComoNoEntregadasPorTarea(tarea.id, ahoraIso);
    return {
      tarea: tareaCerrada,
      entregas_marcadas_no_entregado: marcadas
    };
  });
}
