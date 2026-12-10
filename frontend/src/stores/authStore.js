import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { api, extraerMensajeError } from '../services/api.js';
import {
  CLAVE_TOKEN_STORAGE,
  CLAVE_USUARIO_STORAGE,
  RUTAS_POR_ROL
} from '../utils/constants.js';

function leerUsuarioInicial() {
  try {
    const raw = localStorage.getItem(CLAVE_USUARIO_STORAGE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(CLAVE_TOKEN_STORAGE) || '');
  const usuario = ref(leerUsuarioInicial());
  const cargando = ref(false);
  const errorMensaje = ref('');

  const estaAutenticado = computed(() => Boolean(token.value && usuario.value));
  const rol = computed(() => usuario.value?.rol || '');
  const rutaInicio = computed(() => RUTAS_POR_ROL[rol.value] || '/login');

  async function iniciarSesion(email, password) {
    cargando.value = true;
    errorMensaje.value = '';
    try {
      const { data } = await api.post('/auth/login', { email, password });
      token.value = data.token;
      usuario.value = data.usuario;
      localStorage.setItem(CLAVE_TOKEN_STORAGE, data.token);
      localStorage.setItem(CLAVE_USUARIO_STORAGE, JSON.stringify(data.usuario));
      return data.usuario;
    } catch (error) {
      errorMensaje.value = extraerMensajeError(error, 'Credenciales inválidas');
      throw error;
    } finally {
      cargando.value = false;
    }
  }

  async function refrescarPerfil() {
    if (!token.value) return null;
    try {
      const { data } = await api.get('/auth/me');
      usuario.value = data.usuario;
      localStorage.setItem(CLAVE_USUARIO_STORAGE, JSON.stringify(data.usuario));
      return data.usuario;
    } catch {
      cerrarSesion();
      return null;
    }
  }

  function cerrarSesion() {
    token.value = '';
    usuario.value = null;
    errorMensaje.value = '';
    localStorage.removeItem(CLAVE_TOKEN_STORAGE);
    localStorage.removeItem(CLAVE_USUARIO_STORAGE);
  }

  return {
    token,
    usuario,
    cargando,
    errorMensaje,
    estaAutenticado,
    rol,
    rutaInicio,
    iniciarSesion,
    refrescarPerfil,
    cerrarSesion
  };
});
