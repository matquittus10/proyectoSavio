import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { buscarPorEmail, buscarPorId, verificarConexionDb } from '../models/usuarioModel.js';
import { AppError } from '../utils/AppError.js';
import { esEmailValido, esTextoNoVacio } from '../utils/validators.js';

const JWT_SECRET_DEFECTO = 'savio_virtual_dev_secret_key';
const JWT_EXPIRACION_DEFECTO = '8h';

function obtenerSecretoJwt() {
  return process.env.JWT_SECRET || JWT_SECRET_DEFECTO;
}

function obtenerExpiracionJwt() {
  return process.env.JWT_EXPIRES_IN || JWT_EXPIRACION_DEFECTO;
}

function limpiarUsuarioPublico(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol
  };
}

export function generarToken(usuario) {
  return jwt.sign(
    {
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      nombre: usuario.nombre
    },
    obtenerSecretoJwt(),
    { expiresIn: obtenerExpiracionJwt() }
  );
}

export function verificarToken(token) {
  try {
    return jwt.verify(token, obtenerSecretoJwt());
  } catch {
    throw AppError.noAutorizado('Token inválido o expirado');
  }
}

export function iniciarSesion({ email, password }) {
  const esEmailCorrecto = esEmailValido(email);
  const tienePassword = esTextoNoVacio(password);

  if (!esEmailCorrecto || !tienePassword) {
    throw AppError.validacion('Debe proporcionar un email válido y contraseña');
  }

  const usuario = buscarPorEmail(email.trim());
  if (!usuario) {
    throw AppError.noAutorizado('Credenciales incorrectas');
  }

  const esPasswordCorrecto = bcrypt.compareSync(password, usuario.password_hash);
  if (!esPasswordCorrecto) {
    throw AppError.noAutorizado('Credenciales incorrectas');
  }

  const usuarioPublico = limpiarUsuarioPublico(usuario);
  const token = generarToken(usuarioPublico);

  return { token, usuario: usuarioPublico };
}

export function obtenerPerfil(usuarioId) {
  const usuario = buscarPorId(usuarioId);
  if (!usuario) {
    throw AppError.noAutorizado('Usuario no encontrado');
  }
  return limpiarUsuarioPublico(usuario);
}

export function verificarSaludSistema() {
  const estaConectada = verificarConexionDb();
  return {
    status: estaConectada ? 'ok' : 'error',
    database: estaConectada ? 'connected' : 'disconnected'
  };
}
