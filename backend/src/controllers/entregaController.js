import {
  calificarEntrega,
  marcarEntregaNoEntregada
} from '../services/entregaService.js';
import { HTTP_STATUS } from '../utils/constants.js';

export function calificarEntregaHandler(req, res, next) {
  try {
    const entrega = calificarEntrega(req.params.id, req.body || {}, req.usuario);
    return res.status(HTTP_STATUS.OK).json({ entrega });
  } catch (error) {
    return next(error);
  }
}

export function marcarNoEntregadoHandler(req, res, next) {
  try {
    const entrega = marcarEntregaNoEntregada(req.params.id, req.usuario);
    return res.status(HTTP_STATUS.OK).json({ entrega });
  } catch (error) {
    return next(error);
  }
}
