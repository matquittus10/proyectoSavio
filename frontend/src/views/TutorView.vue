<script setup>
import { onMounted, ref } from 'vue';
import { useSavioStore } from '../stores/savioStore.js';
import { extraerMensajeError } from '../services/api.js';
import { formatearFecha } from '../utils/constants.js';
import EstadoBadge from '../components/EstadoBadge.vue';

const savio = useSavioStore();
const estudianteSeleccionadoId = ref(null);
const mensajeError = ref('');

async function seleccionarEstudiante(id) {
  estudianteSeleccionadoId.value = id;
  mensajeError.value = '';
  try {
    await Promise.all([
      savio.cargarReporteEstudiante(id),
      savio.cargarTareas({ estudiante_id: id })
    ]);
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function cargarDatos() {
  mensajeError.value = '';
  try {
    const estudiantes = await savio.cargarMisEstudiantes();
    if (estudiantes.length > 0) {
      await seleccionarEstudiante(estudiantes[0].id);
    }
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
        <h1>Seguimiento Familiar (Tutor)</h1>
        <p>Consulta en tiempo real las tareas próximas, entregas y notas de tus estudiantes.</p>
      </div>
    </div>

    <div v-if="mensajeError" class="alert alert-error">{{ mensajeError }}</div>

    <div v-if="savio.misEstudiantes.length > 1" class="card">
      <div class="inline-actions">
        <strong>Estudiante:</strong>
        <button
          v-for="est in savio.misEstudiantes"
          :key="est.id"
          type="button"
          class="btn btn-sm"
          :class="estudianteSeleccionadoId === est.id ? 'btn-primary' : 'btn-secondary'"
          @click="seleccionarEstudiante(est.id)"
        >
          {{ est.nombre }}
        </button>
      </div>
    </div>

    <div v-if="savio.reporteEstudiante">
      <div class="grid-kpi">
        <div class="kpi-card">
          <div class="kpi-label">Estudiante</div>
          <div class="kpi-value" style="font-size: 1.2rem">
            {{ savio.reporteEstudiante.estudiante.nombre }}
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tareas Pendientes</div>
          <div class="kpi-value">{{ savio.reporteEstudiante.resumen.pendientes }}</div>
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
          <div class="kpi-label">Seguimiento</div>
          <div class="kpi-value" style="font-size: 1.2rem">
            {{ savio.reporteEstudiante.resumen.en_rezago ? 'Con alerta de rezago' : 'Buen ritmo' }}
          </div>
        </div>
      </div>

      <div class="grid-two">
        <div class="card">
          <h2>Próximas Entregas</h2>
          <p v-if="savio.reporteEstudiante.recordatorios.length === 0" class="muted">
            No hay entregas pendientes próximas.
          </p>
          <div
            v-for="rec in savio.reporteEstudiante.recordatorios"
            :key="rec.tarea_id"
            class="task-item"
          >
            <div class="task-head">
              <strong>{{ rec.titulo }}</strong>
              <EstadoBadge :estado="rec.urgencia" />
            </div>
            <div class="task-meta">
              <span>{{ rec.materia_nombre }}</span>
              <span>Límite: {{ formatearFecha(rec.fecha_limite) }}</span>
            </div>
          </div>
        </div>

        <div class="card">
          <h2>Resumen por Materia</h2>
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Materia</th>
                  <th>Tareas</th>
                  <th>Promedio</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="mat in savio.reporteEstudiante.por_materia" :key="mat.materia_id">
                  <td>{{ mat.materia_nombre }}</td>
                  <td>{{ mat.calificadas }} / {{ mat.total_tareas }}</td>
                  <td>
                    {{ mat.promedio_porcentual !== null ? `${mat.promedio_porcentual}%` : '—' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <h2>Historial de Calificaciones y Retroalimentación</h2>
        <p v-if="savio.reporteEstudiante.historial_calificaciones.length === 0" class="muted">
          Aún no existen tareas calificadas.
        </p>
        <div v-else class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Materia</th>
                <th>Tarea</th>
                <th>Nota</th>
                <th>Retroalimentación docente</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in savio.reporteEstudiante.historial_calificaciones"
                :key="item.tarea_id"
              >
                <td>{{ item.materia_nombre }}</td>
                <td>{{ item.titulo }}</td>
                <td>
                  <strong>{{ item.nota }} / {{ item.puntaje_maximo }}</strong>
                </td>
                <td>{{ item.retroalimentacion || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>
