<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useSavioStore } from '../stores/savioStore.js';
import { extraerMensajeError } from '../services/api.js';
import { formatearFecha } from '../utils/constants.js';
import EstadoBadge from '../components/EstadoBadge.vue';

const savio = useSavioStore();

const mensajeError = ref('');
const mensajeExito = ref('');
const tareaExpandidaId = ref(null);

const nuevaTarea = reactive({
  materia_id: '',
  titulo: '',
  descripcion: '',
  rubrica: '',
  fecha_limite: '',
  puntaje_maximo: 100
});

const notasEdicion = reactive({});

async function cargarDatos() {
  mensajeError.value = '';
  try {
    await Promise.all([savio.cargarMaterias(), savio.cargarTareas()]);
    if (!nuevaTarea.materia_id && savio.materias.length > 0) {
      nuevaTarea.materia_id = savio.materias[0].id;
    }
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function crearTarea() {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    const fechaIso = new Date(nuevaTarea.fecha_limite).toISOString();
    const res = await savio.publicarTarea({
      materia_id: Number(nuevaTarea.materia_id),
      titulo: nuevaTarea.titulo,
      descripcion: nuevaTarea.descripcion,
      rubrica: nuevaTarea.rubrica,
      fecha_limite: fechaIso,
      puntaje_maximo: Number(nuevaTarea.puntaje_maximo)
    });
    nuevaTarea.titulo = '';
    nuevaTarea.descripcion = '';
    nuevaTarea.rubrica = '';
    nuevaTarea.fecha_limite = '';
    mensajeExito.value = `Tarea publicada (${res.entregas_generadas} entregas pendientes creadas).`;
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function alternarEntregas(tareaId) {
  if (tareaExpandidaId.value === tareaId) {
    tareaExpandidaId.value = null;
    return;
  }
  mensajeError.value = '';
  try {
    const data = await savio.cargarEntregasDeTarea(tareaId);
    for (const entrega of data.entregas) {
      notasEdicion[entrega.id] = {
        nota: entrega.nota ?? '',
        retroalimentacion: entrega.retroalimentacion ?? ''
      };
    }
    tareaExpandidaId.value = tareaId;
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function cerrar(tareaId) {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    const res = await savio.cerrarTarea(tareaId);
    if (tareaExpandidaId.value === tareaId) {
      await savio.cargarEntregasDeTarea(tareaId);
    }
    mensajeExito.value = `Tarea cerrada. Entregas marcadas como no entregadas: ${res.entregas_marcadas_no_entregado}.`;
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function guardarCalificacion(entrega, tareaId) {
  mensajeError.value = '';
  mensajeExito.value = '';
  const form = notasEdicion[entrega.id] || { nota: '', retroalimentacion: '' };
  try {
    await savio.calificarEntrega(entrega.id, tareaId, {
      nota: Number(form.nota),
      retroalimentacion: form.retroalimentacion
    });
    mensajeExito.value = `Calificación guardada para ${entrega.estudiante_nombre}.`;
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function marcarNoEntregada(entrega, tareaId) {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    await savio.marcarNoEntregado(entrega.id, tareaId);
    mensajeExito.value = `${entrega.estudiante_nombre} marcado como no entregado.`;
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
        <h1>Panel Docente</h1>
        <p>Publica tareas para tus materias, revisa entregas y registra calificaciones.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" @click="cargarDatos">Actualizar</button>
    </div>

    <div v-if="mensajeError" class="alert alert-error">{{ mensajeError }}</div>
    <div v-if="mensajeExito" class="alert alert-success">{{ mensajeExito }}</div>

    <div class="card">
      <h2>Publicar Nueva Tarea</h2>
      <form class="form-grid" @submit.prevent="crearTarea">
        <div class="form-row">
          <div class="field">
            <label>Materia</label>
            <select v-model="nuevaTarea.materia_id" required>
              <option v-for="m in savio.materias" :key="m.id" :value="m.id">
                {{ m.nombre }} ({{ m.curso_nombre }})
              </option>
            </select>
          </div>
          <div class="field">
            <label>Fecha y hora límite</label>
            <input v-model="nuevaTarea.fecha_limite" type="datetime-local" required />
          </div>
          <div class="field">
            <label>Puntaje máximo</label>
            <input v-model="nuevaTarea.puntaje_maximo" type="number" min="1" max="100" required />
          </div>
        </div>

        <div class="field">
          <label>Título</label>
          <input v-model="nuevaTarea.titulo" type="text" required minlength="3" />
        </div>

        <div class="field">
          <label>Descripción / Instrucciones</label>
          <textarea v-model="nuevaTarea.descripcion" required />
        </div>

        <div class="field">
          <label>Rúbrica / Criterios básicos (opcional)</label>
          <input v-model="nuevaTarea.rubrica" type="text" placeholder="Ej. Procedimiento 60%, resultado 40%" />
        </div>

        <div>
          <button type="submit" class="btn btn-primary">Publicar tarea</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h2>Tareas Publicadas</h2>
      <p v-if="savio.tareas.length === 0" class="muted">Aún no has publicado tareas.</p>

      <div v-for="tarea in savio.tareas" :key="tarea.id" class="task-item">
        <div class="task-head">
          <div>
            <strong>{{ tarea.titulo }}</strong>
            <div class="task-meta">
              <span>{{ tarea.materia_nombre }} · {{ tarea.curso_nombre }}</span>
              <span>Límite: {{ formatearFecha(tarea.fecha_limite) }}</span>
              <span>
                Pendientes: {{ tarea.pendientes }} · Entregadas: {{ tarea.entregadas }} ·
                Calificadas: {{ tarea.calificadas }}
              </span>
            </div>
          </div>
          <div class="inline-actions">
            <EstadoBadge :estado="tarea.estado" />
            <button type="button" class="btn btn-secondary btn-sm" @click="alternarEntregas(tarea.id)">
              {{ tareaExpandidaId === tarea.id ? 'Ocultar entregas' : 'Ver entregas' }}
            </button>
            <button
              v-if="tarea.estado === 'abierta'"
              type="button"
              class="btn btn-danger btn-sm"
              @click="cerrar(tarea.id)"
            >
              Cerrar tarea
            </button>
          </div>
        </div>

        <div v-if="tareaExpandidaId === tarea.id" class="table-wrapper" style="margin-top: 1rem">
          <table>
            <thead>
              <tr>
                <th>Estudiante</th>
                <th>Estado</th>
                <th>Envío</th>
                <th>Calificación (0 - {{ tarea.puntaje_maximo }})</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="entrega in savio.entregasPorTarea[tarea.id] || []" :key="entrega.id">
                <td>{{ entrega.estudiante_nombre }}</td>
                <td><EstadoBadge :estado="entrega.estado" /></td>
                <td>
                  <div v-if="entrega.contenido_url">
                    <a :href="entrega.contenido_url" target="_blank" rel="noopener noreferrer">
                      Ver enlace
                    </a>
                  </div>
                  <div v-if="entrega.comentario_estudiante" class="muted">
                    {{ entrega.comentario_estudiante }}
                  </div>
                  <span v-if="!entrega.contenido_url && !entrega.comentario_estudiante" class="muted">
                    Sin envío
                  </span>
                </td>
                <td>
                  <div v-if="entrega.estado !== 'pendiente'" class="form-grid" style="gap: 0.4rem">
                    <input
                      v-model="notasEdicion[entrega.id].nota"
                      type="number"
                      min="0"
                      :max="tarea.puntaje_maximo"
                      placeholder="Nota"
                    />
                    <input
                      v-model="notasEdicion[entrega.id].retroalimentacion"
                      type="text"
                      placeholder="Retroalimentación"
                    />
                  </div>
                  <span v-else class="muted">Esperando entrega o cierre</span>
                </td>
                <td>
                  <div class="inline-actions">
                    <button
                      v-if="entrega.estado !== 'pendiente'"
                      type="button"
                      class="btn btn-primary btn-sm"
                      @click="guardarCalificacion(entrega, tarea.id)"
                    >
                      Guardar nota
                    </button>
                    <button
                      v-if="entrega.estado === 'pendiente'"
                      type="button"
                      class="btn btn-danger btn-sm"
                      @click="marcarNoEntregada(entrega, tarea.id)"
                    >
                      No entregado
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>
