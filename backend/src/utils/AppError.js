import { CODIGOS_ERROR, HTTP_STATUS } from './constants.js';

export class AppError extends Error {
  constructor(
    mensaje,
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    codigo = CODIGOS_ERROR.INTERNAL_ERROR,
    detalles = []
  ) {
    super(mensaje);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.detalles = detalles;
  }

  static validacion(mensaje, detalles = []) {
    return new AppError(mensaje, HTTP_STATUS.BAD_REQUEST, CODIGOS_ERROR.VALIDATION_ERROR, detalles);
  }

  static noAutorizado(mensaje = 'No autenticado') {
    return new AppError(mensaje, HTTP_STATUS.UNAUTHORIZED, CODIGOS_ERROR.UNAUTHORIZED);
  }

  static prohibido(mensaje = 'No tiene permisos para realizar esta acción') {
    return new AppError(mensaje, HTTP_STATUS.FORBIDDEN, CODIGOS_ERROR.FORBIDDEN);
  }

  static noEncontrado(mensaje = 'Recurso no encontrado') {
    return new AppError(mensaje, HTTP_STATUS.NOT_FOUND, CODIGOS_ERROR.NOT_FOUND);
  }

  static conflicto(mensaje, detalles = []) {
    return new AppError(mensaje, HTTP_STATUS.CONFLICT, CODIGOS_ERROR.CONFLICT, detalles);
  }
}
