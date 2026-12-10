import {
  cerrarTarea,
  editarTarea,
  listarTareasParaUsuario,
  obtenerTareaDetalle,
  publicarTarea
} from '../services/tareaService.js';
import {
  enviarEntregaEstudiante,
  obtenerEntregasDeTarea
} from '../services/entregaService.js';
import { HTTP_STATUS } from '../utils/constants.js';

export function listarTareasHandler(req, res, next) {
  try {
    const tareas = listarTareasParaUsuario(req.usuario, req.query || {});
    return res.status(HTTP_STATUS.OK).json({ tareas });
  } catch (error) {
    return next(error);
  }
}

export function obtenerTareaHandler(req, res, next) {
  try {
    const tarea = obtenerTareaDetalle(req.params.id, req.usuario);
    return res.status(HTTP_STATUS.OK).json({ tarea });
  } catch (error) {
    return next(error);
  }
}

export function crearTareaHandler(req, res, next) {
  try {
    const resultado = publicarTarea(req.body || {}, req.usuario);
    return res.status(HTTP_STATUS.CREATED).json(resultado);
  } catch (error) {
    return next(error);
  }
}

export function editarTareaHandler(req, res, next) {
  try {
    const tarea = editarTarea(req.params.id, req.body || {}, req.usuario);
    return res.status(HTTP_STATUS.OK).json({ tarea });
  } catch (error) {
    return next(error);
  }
}

export function cerrarTareaHandler(req, res, next) {
  try {
    const resultado = cerrarTarea(req.params.id, req.usuario);
    return res.status(HTTP_STATUS.OK).json(resultado);
  } catch (error) {
    return next(error);
  }
}

export function listarEntregasDeTareaHandler(req, res, next) {
  try {
    const resultado = obtenerEntregasDeTarea(req.params.tareaId, req.usuario);
    return res.status(HTTP_STATUS.OK).json(resultado);
  } catch (error) {
    return next(error);
  }
}

export function enviarEntregaHandler(req, res, next) {
  try {
    const entrega = enviarEntregaEstudiante(req.params.tareaId, req.body || {}, req.usuario);
    return res.status(HTTP_STATUS.OK).json({ entrega });
  } catch (error) {
    return next(error);
  }
}
