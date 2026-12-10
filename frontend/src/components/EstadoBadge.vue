<script setup>
import { computed } from 'vue';
import { ETIQUETAS_ESTADO } from '../utils/constants.js';

const props = defineProps({
  estado: {
    type: String,
    required: true
  }
});

const meta = computed(
  () => ETIQUETAS_ESTADO[props.estado] || { texto: props.estado, clase: 'badge-cerrada' }
);
</script>

<template>
  <span class="badge" :class="meta.clase">{{ meta.texto }}</span>
</template>
