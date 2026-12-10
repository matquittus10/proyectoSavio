import {
  asegurarEntregaPendiente,
  buscarCursoPorId,
  buscarCursoPorNombreYGestion,
  buscarMateriaPorNombreYCurso,
  crearCurso,
  crearInscripcion,
  crearMateria,
  crearVinculoTutor,
  ejecutarEnTransaccion,
  existeInscripcion,
  existeVinculoTutor,
  listarCursosPorDocente,
  listarCursosPorEstudiante,
  listarCursosPorTutor,
  listarEstudiantesPorTutor,
  listarMateriasPorDocente,
  listarMateriasPorEstudiante,
  listarMateriasPorTutor,
  listarTareasAbiertasPorCurso,
  listarTodasLasMaterias,
  listarTodosLosCursos
} from '../models/academicoModel.js';
import { buscarPorId as buscarUsuarioPorId, listarUsuarios } from '../models/usuarioModel.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../utils/constants.js';
import {
  esEnteroPositivo,
  esGestionValida,
  esRolValido,
  esTextoNoVacio
} from '../utils/validators.js';

export function obtenerUsuariosPorRol(rolFiltro = null) {
  if (rolFiltro && !esRolValido(rolFiltro)) {
    throw AppError.validacion('El rol de filtro no es válido');
  }
  return listarUsuarios(rolFiltro || null);
}

export function obtenerCursosParaUsuario(usuario) {
  switch (usuario.rol) {
    case ROLES.COORDINACION:
      return listarTodosLosCursos();
    case ROLES.DOCENTE:
      return listarCursosPorDocente(usuario.id);
    case ROLES.ESTUDIANTE:
      return listarCursosPorEstudiante(usuario.id);
    case ROLES.TUTOR:
      return listarCursosPorTutor(usuario.id);
    default:
      return [];
  }
}

export function registrarCurso({ nombre, gestion }) {
  if (!esTextoNoVacio(nombre)) {
    throw AppError.validacion('El nombre del curso es obligatorio');
  }
  if (!esGestionValida(gestion)) {
    throw AppError.validacion('La gestión debe tener formato de 4 dígitos (ej. 2026)');
  }

  const nombreLimpio = nombre.trim();
  const gestionLimpia = gestion.trim();

  const cursoExistente = buscarCursoPorNombreYGestion(nombreLimpio, gestionLimpia);
  if (cursoExistente) {
    throw AppError.conflicto('Ya existe un curso con ese nombre en la misma gestión');
  }

  return crearCurso({ nombre: nombreLimpio, gestion: gestionLimpia });
}

export function obtenerMateriasParaUsuario(usuario, cursoIdRaw = null) {
  let cursoId = null;
  if (cursoIdRaw !== null && cursoIdRaw !== undefined && cursoIdRaw !== '') {
    if (!esEnteroPositivo(cursoIdRaw)) {
      throw AppError.validacion('curso_id debe ser un entero positivo');
    }
    cursoId = Number(cursoIdRaw);
  }

  switch (usuario.rol) {
    case ROLES.COORDINACION:
      return listarTodasLasMaterias(cursoId);
    case ROLES.DOCENTE:
      return listarMateriasPorDocente(usuario.id, cursoId);
    case ROLES.ESTUDIANTE:
      return listarMateriasPorEstudiante(usuario.id, cursoId);
    case ROLES.TUTOR:
      return listarMateriasPorTutor(usuario.id, cursoId);
    default:
      return [];
  }
}

export function registrarMateria({ nombre, curso_id, docente_id }) {
  if (!esTextoNoVacio(nombre)) {
    throw AppError.validacion('El nombre de la materia es obligatorio');
  }
  if (!esEnteroPositivo(curso_id) || !esEnteroPositivo(docente_id)) {
    throw AppError.validacion('curso_id y docente_id deben ser enteros positivos');
  }

  const cursoId = Number(curso_id);
  const docenteId = Number(docente_id);
  const nombreLimpio = nombre.trim();

  const curso = buscarCursoPorId(cursoId);
  if (!curso) {
    throw AppError.noEncontrado('El curso especificado no existe');
  }

  const docente = buscarUsuarioPorId(docenteId);
  if (!docente) {
    throw AppError.noEncontrado('El docente especificado no existe');
  }
  const esDocente = docente.rol === ROLES.DOCENTE;
  if (!esDocente) {
    throw AppError.validacion('El usuario asignado debe tener rol docente');
  }

  const materiaDuplicada = buscarMateriaPorNombreYCurso(nombreLimpio, cursoId);
  if (materiaDuplicada) {
    throw AppError.conflicto('Ya existe una materia con ese nombre en el curso');
  }

  return crearMateria({ nombre: nombreLimpio, curso_id: cursoId, docente_id: docenteId });
}

export function inscribirEstudiante({ curso_id, estudiante_id }) {
  if (!esEnteroPositivo(curso_id) || !esEnteroPositivo(estudiante_id)) {
    throw AppError.validacion('curso_id y estudiante_id deben ser enteros positivos');
  }

  const cursoId = Number(curso_id);
  const estudianteId = Number(estudiante_id);

  const curso = buscarCursoPorId(cursoId);
  if (!curso) {
    throw AppError.noEncontrado('El curso especificado no existe');
  }

  const estudiante = buscarUsuarioPorId(estudianteId);
  if (!estudiante) {
    throw AppError.noEncontrado('El estudiante especificado no existe');
  }
  const esEstudiante = estudiante.rol === ROLES.ESTUDIANTE;
  if (!esEstudiante) {
    throw AppError.validacion('El usuario a inscribir debe tener rol estudiante');
  }

  const yaInscrito = existeInscripcion(cursoId, estudianteId);
  if (yaInscrito) {
    throw AppError.conflicto('El estudiante ya está inscrito en este curso');
  }

  return ejecutarEnTransaccion(() => {
    const inscripcion = crearInscripcion({ curso_id: cursoId, estudiante_id: estudianteId });
    const tareasAbiertas = listarTareasAbiertasPorCurso(cursoId);
    for (const tarea of tareasAbiertas) {
      asegurarEntregaPendiente(tarea.id, estudianteId);
    }
    return inscripcion;
  });
}

export function vincularTutorConEstudiante({ tutor_id, estudiante_id }) {
  if (!esEnteroPositivo(tutor_id) || !esEnteroPositivo(estudiante_id)) {
    throw AppError.validacion('tutor_id y estudiante_id deben ser enteros positivos');
  }

  const tutorId = Number(tutor_id);
  const estudianteId = Number(estudiante_id);

  const tutor = buscarUsuarioPorId(tutorId);
  if (!tutor) {
    throw AppError.noEncontrado('El tutor especificado no existe');
  }
  const esTutor = tutor.rol === ROLES.TUTOR;
  if (!esTutor) {
    throw AppError.validacion('El usuario tutor debe tener rol tutor');
  }

  const estudiante = buscarUsuarioPorId(estudianteId);
  if (!estudiante) {
    throw AppError.noEncontrado('El estudiante especificado no existe');
  }
  const esEstudiante = estudiante.rol === ROLES.ESTUDIANTE;
  if (!esEstudiante) {
    throw AppError.validacion('El usuario vinculado debe tener rol estudiante');
  }

  const yaVinculado = existeVinculoTutor(tutorId, estudianteId);
  if (yaVinculado) {
    throw AppError.conflicto('El tutor ya está vinculado con este estudiante');
  }

  return crearVinculoTutor({ tutor_id: tutorId, estudiante_id: estudianteId });
}

export function obtenerEstudiantesDeTutor(tutorId) {
  const estudiantes = listarEstudiantesPorTutor(tutorId);
  return estudiantes.map((estudiante) => ({
    ...estudiante,
    cursos: listarCursosPorEstudiante(estudiante.id)
  }));
}
