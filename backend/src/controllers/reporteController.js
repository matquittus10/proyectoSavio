import {
  obtenerReporteCoordinacion,
  obtenerReporteEstudiante
} from '../services/reporteService.js';
import { HTTP_STATUS } from '../utils/constants.js';

export function reporteEstudianteHandler(req, res, next) {
  try {
    const reporte = obtenerReporteEstudiante(req.params.estudianteId, req.usuario);
    return res.status(HTTP_STATUS.OK).json(reporte);
  } catch (error) {
    return next(error);
  }
}

export function reporteCoordinacionHandler(_req, res, next) {
  try {
    const reporte = obtenerReporteCoordinacion();
    return res.status(HTTP_STATUS.OK).json(reporte);
  } catch (error) {
    return next(error);
  }
}
