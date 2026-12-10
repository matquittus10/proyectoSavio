import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/authStore.js';
import { ROLES, RUTAS_POR_ROL } from '../utils/constants.js';
import LoginView from '../views/LoginView.vue';
import EstudianteView from '../views/EstudianteView.vue';
import DocenteView from '../views/DocenteView.vue';
import TutorView from '../views/TutorView.vue';
import CoordinacionView from '../views/CoordinacionView.vue';

const routes = [
  { path: '/login', name: 'login', component: LoginView, meta: { publica: true } },
  {
    path: '/estudiante',
    name: 'estudiante',
    component: EstudianteView,
    meta: { roles: [ROLES.ESTUDIANTE] }
  },
  {
    path: '/docente',
    name: 'docente',
    component: DocenteView,
    meta: { roles: [ROLES.DOCENTE] }
  },
  {
    path: '/tutor',
    name: 'tutor',
    component: TutorView,
    meta: { roles: [ROLES.TUTOR] }
  },
  {
    path: '/coordinacion',
    name: 'coordinacion',
    component: CoordinacionView,
    meta: { roles: [ROLES.COORDINACION] }
  },
  { path: '/:pathMatch(.*)*', redirect: '/login' }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to) => {
  const auth = useAuthStore();

  if (to.meta.publica) {
    if (auth.estaAutenticado) {
      return RUTAS_POR_ROL[auth.rol] || '/login';
    }
    return true;
  }

  if (!auth.estaAutenticado) {
    return '/login';
  }

  const rolesPermitidos = to.meta.roles || [];
  const tienePermiso = rolesPermitidos.length === 0 || rolesPermitidos.includes(auth.rol);
  if (!tienePermiso) {
    return RUTAS_POR_ROL[auth.rol] || '/login';
  }

  return true;
});

export default router;
