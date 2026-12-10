import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useAuthStore } from '../src/stores/authStore.js';
import { api } from '../src/services/api.js';

vi.mock('../src/services/api.js', () => ({
  api: {
    post: vi.fn(),
    get: vi.fn()
  },
  extraerMensajeError: (err, def) => err?.response?.data?.error?.mensaje || def
}));

describe('authStore (Pinia)', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('guarda token, perfil y calcula rutaInicio por rol al iniciar sesión', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        token: 'jwt-demo',
        usuario: { id: 3, nombre: 'Sofía Vargas', email: 'sofia@savio.edu', rol: 'estudiante' }
      }
    });

    const auth = useAuthStore();
    await auth.iniciarSesion('sofia@savio.edu', 'savio123');

    expect(auth.estaAutenticado).toBe(true);
    expect(auth.rol).toBe('estudiante');
    expect(auth.rutaInicio).toBe('/estudiante');
  });

  it('limpia sesión y localStorage al cerrar sesión', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        token: 'jwt-demo',
        usuario: { id: 2, nombre: 'Prof. Carlos', email: 'carlos@savio.edu', rol: 'docente' }
      }
    });

    const auth = useAuthStore();
    await auth.iniciarSesion('carlos@savio.edu', 'savio123');
    auth.cerrarSesion();

    expect(auth.estaAutenticado).toBe(false);
    expect(auth.usuario).toBeNull();
    expect(localStorage.getItem('savio_virtual_token')).toBeNull();
  });

  it('expone mensaje de error cuando fallan las credenciales', async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { error: { mensaje: 'Credenciales incorrectas' } } }
    });

    const auth = useAuthStore();
    await expect(auth.iniciarSesion('sofia@savio.edu', 'mala')).rejects.toBeTruthy();
    expect(auth.errorMensaje).toBe('Credenciales incorrectas');
  });
});
