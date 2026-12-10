<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/authStore.js';
import { ETIQUETAS_ROL } from '../utils/constants.js';

const auth = useAuthStore();
const router = useRouter();

const etiquetaRol = computed(() => ETIQUETAS_ROL[auth.rol] || auth.rol);

function salir() {
  auth.cerrarSesion();
  router.push('/login');
}
</script>

<template>
  <header class="navbar">
    <div class="navbar-brand">
      <strong>Savio Virtual</strong>
      <span>Seguimiento escolar sin confusiones</span>
    </div>
    <div class="navbar-user">
      <span class="role-pill">{{ etiquetaRol }}</span>
      <span>{{ auth.usuario?.nombre }}</span>
      <button type="button" class="btn btn-outline btn-sm" @click="salir">Cerrar sesión</button>
    </div>
  </header>
</template>
