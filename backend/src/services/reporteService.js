import { existeVinculoTutor } from '../models/academicoModel.js';
import {
  contarTareasPorCurso,
  listarCursosConEstudiantes,
  listarEntregasConTareaDeEstudiante
} from '../models/reporteModel.js';
import { buscarPorId as buscarUsuarioPorId } from '../models/usuarioModel.js';
import { calcularUrgenciaTarea } from './tareaService.js';
import { AppError } from '../utils/AppError.js';
import {
  ESTADOS_ENTREGA,
  ESTADOS_TAREA,
  REGLAS_ACADEMICAS,
  ROLES,
  URGENCIAS_TAREA
} from '../utils/constants.js';
import { esEnteroPositivo, redondearDecimal } from '../utils/validators.js';

function calcularMetricasEntregas(registros, ahora = new Date()) {
  let pendientes = 0;
  let pendientesVencidas = 0;
  let entregadas = 0;
  let entregadasTarde = 0;
  let noEntregadas = 0;
  let calificadas = 0;
  let sumaPorcentajes = 0;

  for (const reg of registros) {
    switch (reg.entrega_estado) {
      case ESTADOS_ENTREGA.PENDIENTE:
        pendientes += 1;
        if (Date.parse(reg.fecha_limite) < ahora.getTime()) {
          pendientesVencidas += 1;
        }
        break;
      case ESTADOS_ENTREGA.ENTREGADO:
        entregadas += 1;
        break;
      case ESTADOS_ENTREGA.ENTREGADO_TARDE:
        entregadasTarde += 1;
        break;
      case ESTADOS_ENTREGA.NO_ENTREGADO:
        noEntregadas += 1;
        break;
      case ESTADOS_ENTREGA.CALIFICADO:
        calificadas += 1;
        if (reg.nota !== null && reg.puntaje_maximo > 0) {
          sumaPorcentajes += (reg.nota / reg.puntaje_maximo) * 100;
        }
        break;
      default:
        break;
    }
  }

  const totalTareas = registros.length;
  const promedioPorcentual =
    calificadas > 0 ? redondearDecimal(sumaPorcentajes / calificadas) : null;

  const incumplidas = noEntregadas + pendientesVencidas;
  const porcentajeIncumplimiento =
    totalTareas > 0 ? redondearDecimal((incumplidas / totalTareas) * 100) : 0;

  const motivosRezago = [];
  const tieneAltoIncumplimiento =
    porcentajeIncumplimiento >= REGLAS_ACADEMICAS.UMBRAL_REZAGO_INCUMPLIMIENTO_PCT;
  const tieneBajoPromedio =
    promedioPorcentual !== null &&
    promedioPorcentual < REGLAS_ACADEMICAS.UMBRAL_REZAGO_PROMEDIO_PCT;

  if (tieneBajoPromedio) {
    motivosRezago.push(
      `Promedio inferior al ${REGLAS_ACADEMICAS.UMBRAL_REZAGO_PROMEDIO_PCT}%`
    );
  }
  if (tieneAltoIncumplimiento) {
    motivosRezago.push(
      `Incumplimiento mayor o igual al ${REGLAS_ACADEMICAS.UMBRAL_REZAGO_INCUMPLIMIENTO_PCT}%`
    );
  }

  return {
    total_tareas: totalTareas,
    pendientes,
    entregadas,
    entregadas_tarde: entregadasTarde,
    no_entregadas: noEntregadas,
    calificadas,
    promedio_porcentual: promedioPorcentual,
    porcentaje_incumplimiento: porcentajeIncumplimiento,
    en_rezago: motivosRezago.length > 0,
    motivos_rezago: motivosRezago
  };
}

function construirResumenPorMateria(registros) {
  const mapa = new Map();

  for (const reg of registros) {
    if (!mapa.has(reg.materia_id)) {
      mapa.set(reg.materia_id, {
        materia_id: reg.materia_id,
        materia_nombre: reg.materia_nombre,
        curso_nombre: reg.curso_nombre,
        total_tareas: 0,
        calificadas: 0,
        suma_porcentajes: 0
      });
    }

    const item = mapa.get(reg.materia_id);
    item.total_tareas += 1;

    if (reg.entrega_estado === ESTADOS_ENTREGA.CALIFICADO && reg.nota !== null) {
      item.calificadas += 1;
      item.suma_porcentajes += (reg.nota / reg.puntaje_maximo) * 100;
    }
  }

  return Array.from(mapa.values()).map((item) => ({
    materia_id: item.materia_id,
    materia_nombre: item.materia_nombre,
    curso_nombre: item.curso_nombre,
    total_tareas: item.total_tareas,
    calificadas: item.calificadas,
    promedio_porcentual:
      item.calificadas > 0 ? redondearDecimal(item.suma_porcentajes / item.calificadas) : null
  }));
}

function construirRecordatorios(registros, ahora = new Date()) {
  return registros
    .filter(
      (reg) =>
        reg.tarea_estado === ESTADOS_TAREA.ABIERTA &&
        reg.entrega_estado === ESTADOS_ENTREGA.PENDIENTE
    )
    .map((reg) => ({
      tarea_id: reg.tarea_id,
      titulo: reg.titulo,
      materia_nombre: reg.materia_nombre,
      fecha_limite: reg.fecha_limite,
      urgencia: calcularUrgenciaTarea(
        { estado: reg.tarea_estado, fecha_limite: reg.fecha_limite },
        reg.entrega_estado,
        ahora
      )
    }))
    .filter((rec) => rec.urgencia !== URGENCIAS_TAREA.COMPLETADA);
}

function verificarAccesoReporteEstudiante(usuario, estudianteId) {
  if (usuario.rol === ROLES.COORDINACION) {
    return;
  }
  if (usuario.rol === ROLES.ESTUDIANTE) {
    const esPropio = usuario.id === estudianteId;
    if (!esPropio) {
      throw AppError.prohibido('Solo puede consultar su propio reporte académico');
    }
    return;
  }
  if (usuario.rol === ROLES.TUTOR) {
    const estaVinculado = existeVinculoTutor(usuario.id, estudianteId);
    if (!estaVinculado) {
      throw AppError.prohibido('No tiene permiso para consultar el reporte de este estudiante');
    }
    return;
  }
  throw AppError.prohibido('Su rol no tiene permiso para consultar este reporte');
}

export function obtenerReporteEstudiante(estudianteIdRaw, usuario, ahora = new Date()) {
  if (!esEnteroPositivo(estudianteIdRaw)) {
    throw AppError.validacion('El identificador de estudiante es inválido');
  }

  const estudianteId = Number(estudianteIdRaw);
  verificarAccesoReporteEstudiante(usuario, estudianteId);

  const estudiante = buscarUsuarioPorId(estudianteId);
  if (!estudiante || estudiante.rol !== ROLES.ESTUDIANTE) {
    throw AppError.noEncontrado('El estudiante solicitado no existe');
  }

  const registros = listarEntregasConTareaDeEstudiante(estudianteId);
  const metricas = calcularMetricasEntregas(registros, ahora);
  const recordatorios = construirRecordatorios(registros, ahora);
  const porMateria = construirResumenPorMateria(registros);
  const historialCalificaciones = registros
    .filter((reg) => reg.entrega_estado === ESTADOS_ENTREGA.CALIFICADO)
    .map((reg) => ({
      tarea_id: reg.tarea_id,
      titulo: reg.titulo,
      materia_nombre: reg.materia_nombre,
      nota: reg.nota,
      puntaje_maximo: reg.puntaje_maximo,
      retroalimentacion: reg.retroalimentacion,
      calificado_en: reg.calificado_en
    }));

  return {
    estudiante: {
      id: estudiante.id,
      nombre: estudiante.nombre,
      email: estudiante.email
    },
    resumen: {
      total_tareas: metricas.total_tareas,
      pendientes: metricas.pendientes,
      entregadas: metricas.entregadas,
      entregadas_tarde: metricas.entregadas_tarde,
      no_entregadas: metricas.no_entregadas,
      calificadas: metricas.calificadas,
      promedio_porcentual: metricas.promedio_porcentual,
      en_rezago: metricas.en_rezago
    },
    recordatorios,
    por_materia: porMateria,
    historial_calificaciones: historialCalificaciones
  };
}

export function obtenerReporteCoordinacion(ahora = new Date()) {
  const filas = listarCursosConEstudiantes();
  const cursosMapa = new Map();
  const alertasRezago = [];

  for (const fila of filas) {
    if (!cursosMapa.has(fila.curso_id)) {
      cursosMapa.set(fila.curso_id, {
        curso_id: fila.curso_id,
        curso_nombre: fila.curso_nombre,
        gestion: fila.gestion,
        estudiantes: []
      });
    }
    if (fila.estudiante_id) {
      cursosMapa.get(fila.curso_id).estudiantes.push({
        id: fila.estudiante_id,
        nombre: fila.estudiante_nombre
      });
    }
  }

  const cursosResumen = [];

  for (const curso of cursosMapa.values()) {
    const totalTareasCurso = contarTareasPorCurso(curso.curso_id);
    let sumaCumplidas = 0;
    let totalEsperadas = 0;
    let sumaPromedios = 0;
    let estudiantesConNota = 0;
    let estudiantesEnRezago = 0;

    for (const est of curso.estudiantes) {
      const registrosEstudiante = listarEntregasConTareaDeEstudiante(est.id).filter(
        (r) => r.curso_id === curso.curso_id
      );
      const metricas = calcularMetricasEntregas(registrosEstudiante, ahora);

      totalEsperadas += metricas.total_tareas;
      sumaCumplidas += metricas.entregadas + metricas.entregadas_tarde + metricas.calificadas;

      if (metricas.promedio_porcentual !== null) {
        sumaPromedios += metricas.promedio_porcentual;
        estudiantesConNota += 1;
      }

      if (metricas.en_rezago) {
        estudiantesEnRezago += 1;
        alertasRezago.push({
          estudiante_id: est.id,
          estudiante_nombre: est.nombre,
          curso_nombre: curso.curso_nombre,
          promedio_porcentual: metricas.promedio_porcentual,
          porcentaje_incumplimiento: metricas.porcentaje_incumplimiento,
          motivos: metricas.motivos_rezago
        });
      }
    }

    cursosResumen.push({
      curso_id: curso.curso_id,
      curso_nombre: curso.curso_nombre,
      gestion: curso.gestion,
      total_estudiantes: curso.estudiantes.length,
      total_tareas: totalTareasCurso,
      tasa_cumplimiento:
        totalEsperadas > 0 ? redondearDecimal((sumaCumplidas / totalEsperadas) * 100) : 100,
      promedio_porcentual:
        estudiantesConNota > 0 ? redondearDecimal(sumaPromedios / estudiantesConNota) : null,
      estudiantes_en_rezago: estudiantesEnRezago
    });
  }

  return {
    cursos: cursosResumen,
    alertas_rezago: alertasRezago
  };
}
