<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/authStore.js';
import { CUENTAS_DEMO, RUTAS_POR_ROL } from '../utils/constants.js';

const auth = useAuthStore();
const router = useRouter();

const email = ref('');
const password = ref('');

async function enviarLogin() {
  try {
    const usuario = await auth.iniciarSesion(email.value, password.value);
    await router.push(RUTAS_POR_ROL[usuario.rol] || '/login');
  } catch {
    // El error queda expuesto en auth.errorMensaje
  }
}

function seleccionarDemo(cuenta) {
  email.value = cuenta.email;
  password.value = cuenta.password;
}
</script>

<template>
  <section class="login-wrapper">
    <div class="card">
      <h1 style="margin: 0 0 0.25rem; color: var(--primary-dark)">Savio Virtual</h1>
      <p class="muted" style="margin-top: 0">
        Todo claro, a tiempo y en un solo lugar. Seguimiento escolar sin confusiones.
      </p>

      <div v-if="auth.errorMensaje" class="alert alert-error" role="alert">
        {{ auth.errorMensaje }}
      </div>

      <form class="form-grid" @submit.prevent="enviarLogin">
        <div class="field">
          <label for="email">Correo institucional</label>
          <input
            id="email"
            v-model="email"
            type="email"
            required
            placeholder="usuario@savio.edu"
            autocomplete="username"
          />
        </div>

        <div class="field">
          <label for="password">Contraseña</label>
          <input
            id="password"
            v-model="password"
            type="password"
            required
            placeholder="••••••••"
            autocomplete="current-password"
          />
        </div>

        <button type="submit" class="btn btn-primary" :disabled="auth.cargando">
          {{ auth.cargando ? 'Ingresando...' : 'Iniciar sesión' }}
        </button>
      </form>

      <div style="margin-top: 1.5rem">
        <p class="muted" style="margin-bottom: 0.4rem">
          <strong>Accesos de demostración (Personas del Inception Deck):</strong>
        </p>
        <div class="demo-grid">
          <button
            v-for="cuenta in CUENTAS_DEMO"
            :key="cuenta.email"
            type="button"
            class="demo-btn"
            @click="seleccionarDemo(cuenta)"
          >
            <strong>{{ cuenta.rol }}</strong>
            <span>{{ cuenta.nombre }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
