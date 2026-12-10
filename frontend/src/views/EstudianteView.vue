<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useAuthStore } from '../stores/authStore.js';
import { useSavioStore } from '../stores/savioStore.js';
import { extraerMensajeError } from '../services/api.js';
import { formatearFecha } from '../utils/constants.js';
import EstadoBadge from '../components/EstadoBadge.vue';

const auth = useAuthStore();
const savio = useSavioStore();

const cargando = ref(false);
const mensajeError = ref('');
const mensajeExito = ref('');
const tareaActivaId = ref(null);
const formularioEntrega = reactive({
  contenido_url: '',
  comentario_estudiante: ''
});

async function cargarDatos() {
  cargando.value = true;
  mensajeError.value = '';
  try {
    await Promise.all([
      savio.cargarTareas(),
      savio.cargarReporteEstudiante(auth.usuario.id)
    ]);
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  } finally {
    cargando.value = false;
  }
}

function abrirFormularioEntrega(tarea) {
  tareaActivaId.value = tarea.id;
  formularioEntrega.contenido_url = tarea.mi_entrega?.contenido_url || '';
  formularioEntrega.comentario_estudiante = tarea.mi_entrega?.comentario_estudiante || '';
  mensajeError.value = '';
  mensajeExito.value = '';
}

function puedeEntregar(tarea) {
  const estaAbierta = tarea.estado === 'abierta';
  const estadoEntrega = tarea.mi_entrega?.estado || 'pendiente';
  const estaBloqueada = estadoEntrega === 'calificado' || estadoEntrega === 'no_entregado';
  return estaAbierta && !estaBloqueada;
}

async function registrarEntrega(tareaId) {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    await savio.enviarEntrega(tareaId, {
      contenido_url: formularioEntrega.contenido_url || undefined,
      comentario_estudiante: formularioEntrega.comentario_estudiante || undefined
    });
    await savio.cargarReporteEstudiante(auth.usuario.id);
    tareaActivaId.value = null;
    mensajeExito.value = 'Entrega registrada correctamente.';
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

onMounted(cargarDatos);
</script>

<template>
  <section>
    <div class="page-header">
      <div>
        <h1>Mi Seguimiento Escolar</h1>
        <p>Consulta tus tareas pendientes, realiza entregas y revisa tus calificaciones.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" @click="cargarDatos">Actualizar</button>
    </div>

    <div v-if="mensajeError" class="alert alert-error">{{ mensajeError }}</div>
    <div v-if="mensajeExito" class="alert alert-success">{{ mensajeExito }}</div>

    <div v-if="savio.reporteEstudiante" class="grid-kpi">
      <div class="kpi-card">
        <div class="kpi-label">Pendientes</div>
        <div class="kpi-value">{{ savio.reporteEstudiante.resumen.pendientes }}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Entregadas</div>
        <div class="kpi-value">
          {{
            savio.reporteEstudiante.resumen.entregadas +
            savio.reporteEstudiante.resumen.entregadas_tarde
          }}
        </div>
      </div>
      <div class="kpi-card kpi-success">
        <div class="kpi-label">Promedio General</div>
        <div class="kpi-value">
          {{
            savio.reporteEstudiante.resumen.promedio_porcentual !== null
              ? `${savio.reporteEstudiante.resumen.promedio_porcentual}%`
              : '—'
          }}
        </div>
      </div>
      <div class="kpi-card" :class="{ 'kpi-danger': savio.reporteEstudiante.resumen.en_rezago }">
        <div class="kpi-label">Estado Académico</div>
        <div class="kpi-value" style="font-size: 1.25rem">
          {{ savio.reporteEstudiante.resumen.en_rezago ? 'Requiere atención' : 'Al día' }}
        </div>
      </div>
    </div>

    <div
      v-if="savio.reporteEstudiante?.recordatorios?.length"
      class="card"
      style="border-left: 4px solid var(--warning)"
    >
      <h2>Recordatorios de Próximas Entregas</h2>
      <div v-for="rec in savio.reporteEstudiante.recordatorios" :key="rec.tarea_id" class="task-meta">
        <EstadoBadge :estado="rec.urgencia" />
        <strong>{{ rec.titulo }}</strong>
        <span>({{ rec.materia_nombre }}) — Límite: {{ formatearFecha(rec.fecha_limite) }}</span>
      </div>
    </div>

    <div class="card">
      <h2>Mis Tareas</h2>
      <p v-if="cargando" class="muted">Cargando tareas...</p>
      <p v-else-if="savio.tareas.length === 0" class="muted">No hay tareas asignadas aún.</p>

      <div v-for="tarea in savio.tareas" :key="tarea.id" class="task-item">
        <div class="task-head">
          <div>
            <strong>{{ tarea.titulo }}</strong>
            <div class="task-meta">
              <span>{{ tarea.materia_nombre }} · {{ tarea.curso_nombre }}</span>
              <span>Límite: {{ formatearFecha(tarea.fecha_limite) }}</span>
              <span>Máx: {{ tarea.puntaje_maximo }} pts</span>
            </div>
          </div>
          <div class="inline-actions">
            <EstadoBadge :estado="tarea.mi_entrega?.estado || 'pendiente'" />
            <EstadoBadge v-if="tarea.urgencia !== 'completada'" :estado="tarea.urgencia" />
          </div>
        </div>

        <p style="margin: 0.65rem 0 0.35rem">{{ tarea.descripcion }}</p>
        <p v-if="tarea.rubrica" class="muted" style="margin: 0 0 0.6rem">
          <strong>Rúbrica:</strong> {{ tarea.rubrica }}
        </p>

        <div v-if="tarea.mi_entrega?.estado === 'calificado'" class="alert alert-success">
          <strong>Nota: {{ tarea.mi_entrega.nota }} / {{ tarea.puntaje_maximo }}</strong>
          <div v-if="tarea.mi_entrega.retroalimentacion">
            Retroalimentación: {{ tarea.mi_entrega.retroalimentacion }}
          </div>
        </div>

        <div v-if="puedeEntregar(tarea)">
          <button
            v-if="tareaActivaId !== tarea.id"
            type="button"
            class="btn btn-primary btn-sm"
            @click="abrirFormularioEntrega(tarea)"
          >
            {{ tarea.mi_entrega?.estado === 'pendiente' ? 'Registrar entrega' : 'Actualizar entrega' }}
          </button>

          <form
            v-else
            class="form-grid"
            style="margin-top: 0.75rem"
            @submit.prevent="registrarEntrega(tarea.id)"
          >
            <div class="field">
              <label>Enlace del archivo o documento (opcional)</label>
              <input
                v-model="formularioEntrega.contenido_url"
                type="url"
                placeholder="https://drive.google.com/..."
              />
            </div>
            <div class="field">
              <label>Comentario o confirmación de entrega</label>
              <textarea
                v-model="formularioEntrega.comentario_estudiante"
                placeholder="Ej. Ejercicios resueltos y adjuntados en PDF"
              />
            </div>
            <div class="inline-actions">
              <button type="submit" class="btn btn-primary btn-sm">Confirmar envío</button>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                @click="tareaActivaId = null"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>
