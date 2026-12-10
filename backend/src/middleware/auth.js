import { verificarToken } from '../services/authService.js';
import { AppError } from '../utils/AppError.js';

const PREFIJO_BEARER = 'Bearer ';

export function autenticar(req, _res, next) {
  const cabeceraAuth = req.headers.authorization;
  const tieneCabeceraValida =
    typeof cabeceraAuth === 'string' && cabeceraAuth.startsWith(PREFIJO_BEARER);

  if (!tieneCabeceraValida) {
    return next(AppError.noAutorizado('Token de autenticación requerido'));
  }

  const token = cabeceraAuth.slice(PREFIJO_BEARER.length).trim();
  if (!token) {
    return next(AppError.noAutorizado('Token de autenticación requerido'));
  }

  try {
    const payload = verificarToken(token);
    req.usuario = {
      id: payload.id,
      email: payload.email,
      rol: payload.rol,
      nombre: payload.nombre
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requerirRoles(...rolesPermitidos) {
  return (req, _res, next) => {
    const tieneUsuario = Boolean(req.usuario);
    if (!tieneUsuario) {
      return next(AppError.noAutorizado('Sesión requerida'));
    }

    const tienePermiso = rolesPermitidos.includes(req.usuario.rol);
    if (!tienePermiso) {
      return next(AppError.prohibido('Su rol no tiene permiso para acceder a este recurso'));
    }

    return next();
  };
}
