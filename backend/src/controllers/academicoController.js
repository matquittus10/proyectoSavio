import {
  inscribirEstudiante,
  obtenerCursosParaUsuario,
  obtenerEstudiantesDeTutor,
  obtenerMateriasParaUsuario,
  obtenerUsuariosPorRol,
  registrarCurso,
  registrarMateria,
  vincularTutorConEstudiante
} from '../services/academicoService.js';
import { HTTP_STATUS } from '../utils/constants.js';

export function listarUsuarios(req, res, next) {
  try {
    const usuarios = obtenerUsuariosPorRol(req.query.rol || null);
    return res.status(HTTP_STATUS.OK).json({ usuarios });
  } catch (error) {
    return next(error);
  }
}

export function listarCursos(req, res, next) {
  try {
    const cursos = obtenerCursosParaUsuario(req.usuario);
    return res.status(HTTP_STATUS.OK).json({ cursos });
  } catch (error) {
    return next(error);
  }
}

export function crearCursoHandler(req, res, next) {
  try {
    const curso = registrarCurso(req.body || {});
    return res.status(HTTP_STATUS.CREATED).json({ curso });
  } catch (error) {
    return next(error);
  }
}

export function listarMaterias(req, res, next) {
  try {
    const materias = obtenerMateriasParaUsuario(req.usuario, req.query.curso_id);
    return res.status(HTTP_STATUS.OK).json({ materias });
  } catch (error) {
    return next(error);
  }
}

export function crearMateriaHandler(req, res, next) {
  try {
    const materia = registrarMateria(req.body || {});
    return res.status(HTTP_STATUS.CREATED).json({ materia });
  } catch (error) {
    return next(error);
  }
}

export function crearInscripcionHandler(req, res, next) {
  try {
    const inscripcion = inscribirEstudiante(req.body || {});
    return res.status(HTTP_STATUS.CREATED).json({ inscripcion });
  } catch (error) {
    return next(error);
  }
}

export function crearVinculoTutorHandler(req, res, next) {
  try {
    const vinculo = vincularTutorConEstudiante(req.body || {});
    return res.status(HTTP_STATUS.CREATED).json({ vinculo });
  } catch (error) {
    return next(error);
  }
}

export function listarMisEstudiantes(req, res, next) {
  try {
    const estudiantes = obtenerEstudiantesDeTutor(req.usuario.id);
    return res.status(HTTP_STATUS.OK).json({ estudiantes });
  } catch (error) {
    return next(error);
  }
}
