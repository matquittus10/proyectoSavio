<script setup>
import { useAuthStore } from './stores/authStore.js';
import NavbarBar from './components/NavbarBar.vue';

const auth = useAuthStore();
</script>

<template>
  <div class="app-shell">
    <NavbarBar v-if="auth.estaAutenticado" />
    <main class="main-container">
      <RouterView />
    </main>
  </div>
</template>
