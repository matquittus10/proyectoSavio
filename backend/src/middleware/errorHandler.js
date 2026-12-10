import { AppError } from '../utils/AppError.js';
import { CODIGOS_ERROR, HTTP_STATUS } from '../utils/constants.js';

export function rutaNoEncontrada(req, _res, next) {
  next(AppError.noEncontrado(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

export function manejadorErrores(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        codigo: err.codigo,
        mensaje: err.message,
        detalles: err.detalles
      }
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      error: {
        codigo: CODIGOS_ERROR.VALIDATION_ERROR,
        mensaje: 'JSON malformado en el cuerpo de la solicitud',
        detalles: []
      }
    });
  }

  if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(HTTP_STATUS.CONFLICT).json({
      error: {
        codigo: CODIGOS_ERROR.CONFLICT,
        mensaje: 'El registro ya existe',
        detalles: []
      }
    });
  }

  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    error: {
      codigo: CODIGOS_ERROR.INTERNAL_ERROR,
      mensaje: 'Error interno del servidor',
      detalles: []
    }
  });
}
