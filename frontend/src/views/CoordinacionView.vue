<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useSavioStore } from '../stores/savioStore.js';
import { extraerMensajeError } from '../services/api.js';
import { ROLES } from '../utils/constants.js';

const savio = useSavioStore();

const mensajeError = ref('');
const mensajeExito = ref('');

const formCurso = reactive({ nombre: '', gestion: '2026' });
const formMateria = reactive({ nombre: '', curso_id: '', docente_id: '' });
const formInscripcion = reactive({ curso_id: '', estudiante_id: '' });
const formTutor = reactive({ tutor_id: '', estudiante_id: '' });

const docentes = computed(() => savio.usuarios.filter((u) => u.rol === ROLES.DOCENTE));
const estudiantes = computed(() => savio.usuarios.filter((u) => u.rol === ROLES.ESTUDIANTE));
const tutores = computed(() => savio.usuarios.filter((u) => u.rol === ROLES.TUTOR));

async function cargarDatos() {
  mensajeError.value = '';
  try {
    await Promise.all([
      savio.cargarCursos(),
      savio.cargarMaterias(),
      savio.cargarUsuarios(),
      savio.cargarReporteCoordinacion()
    ]);
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function guardarCurso() {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    await savio.crearCurso({ nombre: formCurso.nombre, gestion: formCurso.gestion });
    formCurso.nombre = '';
    await savio.cargarReporteCoordinacion();
    mensajeExito.value = 'Curso creado correctamente.';
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function guardarMateria() {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    await savio.crearMateria({
      nombre: formMateria.nombre,
      curso_id: Number(formMateria.curso_id),
      docente_id: Number(formMateria.docente_id)
    });
    formMateria.nombre = '';
    mensajeExito.value = 'Materia creada y docente asignado.';
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function guardarInscripcion() {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    await savio.inscribirEstudiante({
      curso_id: Number(formInscripcion.curso_id),
      estudiante_id: Number(formInscripcion.estudiante_id)
    });
    await savio.cargarReporteCoordinacion();
    mensajeExito.value = 'Estudiante inscrito correctamente.';
  } catch (error) {
    mensajeError.value = extraerMensajeError(error);
  }
}

async function guardarVinculoTutor() {
  mensajeError.value = '';
  mensajeExito.value = '';
  try {
    await savio.vincularTutor({
      tutor_id: Number(formTutor.tutor_id),
      estudiante_id: Number(formTutor.estudiante_id)
    });
    mensajeExito.value = 'Tutor vinculado al estudiante.';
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
        <h1>Coordinación Académica</h1>
        <p>Visión general de cumplimiento, alertas de rezago y administración de cursos.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" @click="cargarDatos">Actualizar</button>
    </div>

    <div v-if="mensajeError" class="alert alert-error">{{ mensajeError }}</div>
    <div v-if="mensajeExito" class="alert alert-success">{{ mensajeExito }}</div>

    <div v-if="savio.reporteCoordinacion" class="card">
      <h2>Cumplimiento por Curso</h2>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Curso</th>
              <th>Gestión</th>
              <th>Estudiantes</th>
              <th>Tareas</th>
              <th>Cumplimiento</th>
              <th>Promedio</th>
              <th>En Rezago</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="curso in savio.reporteCoordinacion.cursos" :key="curso.curso_id">
              <td><strong>{{ curso.curso_nombre }}</strong></td>
              <td>{{ curso.gestion }}</td>
              <td>{{ curso.total_estudiantes }}</td>
              <td>{{ curso.total_tareas }}</td>
              <td>{{ curso.tasa_cumplimiento }}%</td>
              <td>{{ curso.promedio_porcentual !== null ? `${curso.promedio_porcentual}%` : '—' }}</td>
              <td>{{ curso.estudiantes_en_rezago }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="savio.reporteCoordinacion?.alertas_rezago?.length" class="card">
      <h2>Alertas de Rezago Académico</h2>
      <div
        v-for="alerta in savio.reporteCoordinacion.alertas_rezago"
        :key="`${alerta.estudiante_id}-${alerta.curso_nombre}`"
        class="alert alert-warning"
      >
        <strong>{{ alerta.estudiante_nombre }}</strong> ({{ alerta.curso_nombre }}) —
        Promedio: {{ alerta.promedio_porcentual ?? '—' }}% · Incumplimiento:
        {{ alerta.porcentaje_incumplimiento }}%
        <div class="muted">Motivos: {{ alerta.motivos.join(' | ') }}</div>
      </div>
    </div>

    <div class="grid-two">
      <div class="card">
        <h3>Crear Curso</h3>
        <form class="form-grid" @submit.prevent="guardarCurso">
          <div class="field">
            <label>Nombre del curso</label>
            <input v-model="formCurso.nombre" required placeholder="Ej. 3.º de Secundaria A" />
          </div>
          <div class="field">
            <label>Gestión</label>
            <input v-model="formCurso.gestion" required pattern="\d{4}" />
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Crear curso</button>
        </form>
      </div>

      <div class="card">
        <h3>Crear Materia y Asignar Docente</h3>
        <form class="form-grid" @submit.prevent="guardarMateria">
          <div class="field">
            <label>Nombre de materia</label>
            <input v-model="formMateria.nombre" required placeholder="Ej. Ciencias Naturales" />
          </div>
          <div class="field">
            <label>Curso</label>
            <select v-model="formMateria.curso_id" required>
              <option disabled value="">Seleccione un curso</option>
              <option v-for="c in savio.cursos" :key="c.id" :value="c.id">
                {{ c.nombre }} ({{ c.gestion }})
              </option>
            </select>
          </div>
          <div class="field">
            <label>Docente</label>
            <select v-model="formMateria.docente_id" required>
              <option disabled value="">Seleccione un docente</option>
              <option v-for="d in docentes" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Crear materia</button>
        </form>
      </div>

      <div class="card">
        <h3>Inscribir Estudiante a Curso</h3>
        <form class="form-grid" @submit.prevent="guardarInscripcion">
          <div class="field">
            <label>Curso</label>
            <select v-model="formInscripcion.curso_id" required>
              <option disabled value="">Seleccione un curso</option>
              <option v-for="c in savio.cursos" :key="c.id" :value="c.id">{{ c.nombre }}</option>
            </select>
          </div>
          <div class="field">
            <label>Estudiante</label>
            <select v-model="formInscripcion.estudiante_id" required>
              <option disabled value="">Seleccione un estudiante</option>
              <option v-for="e in estudiantes" :key="e.id" :value="e.id">{{ e.nombre }}</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Inscribir</button>
        </form>
      </div>

      <div class="card">
        <h3>Vincular Tutor con Estudiante</h3>
        <form class="form-grid" @submit.prevent="guardarVinculoTutor">
          <div class="field">
            <label>Tutor</label>
            <select v-model="formTutor.tutor_id" required>
              <option disabled value="">Seleccione un tutor</option>
              <option v-for="t in tutores" :key="t.id" :value="t.id">{{ t.nombre }}</option>
            </select>
          </div>
          <div class="field">
            <label>Estudiante</label>
            <select v-model="formTutor.estudiante_id" required>
              <option disabled value="">Seleccione un estudiante</option>
              <option v-for="e in estudiantes" :key="e.id" :value="e.id">{{ e.nombre }}</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Vincular tutor</button>
        </form>
      </div>
    </div>
  </section>
</template>
