import { iniciarSesion, obtenerPerfil, verificarSaludSistema } from '../services/authService.js';
import { HTTP_STATUS } from '../utils/constants.js';

export function obtenerSalud(_req, res, next) {
  try {
    const salud = verificarSaludSistema();
    return res.status(HTTP_STATUS.OK).json(salud);
  } catch (error) {
    return next(error);
  }
}

export function login(req, res, next) {
  try {
    const resultado = iniciarSesion(req.body || {});
    return res.status(HTTP_STATUS.OK).json(resultado);
  } catch (error) {
    return next(error);
  }
}

export function me(req, res, next) {
  try {
    const usuario = obtenerPerfil(req.usuario.id);
    return res.status(HTTP_STATUS.OK).json({ usuario });
  } catch (error) {
    return next(error);
  }
}
