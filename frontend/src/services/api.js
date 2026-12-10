import axios from 'axios';
import { CLAVE_TOKEN_STORAGE } from '../utils/constants.js';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(CLAVE_TOKEN_STORAGE);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extraerMensajeError(error, defecto = 'Ocurrió un error al procesar la solicitud') {
  return error?.response?.data?.error?.mensaje || error?.message || defecto;
}
