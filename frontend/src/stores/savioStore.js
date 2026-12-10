import { ref } from 'vue';
import { defineStore } from 'pinia';
import { api } from '../services/api.js';

export const useSavioStore = defineStore('savio', () => {
  const cursos = ref([]);
  const materias = ref([]);
  const tareas = ref([]);
  const usuarios = ref([]);
  const misEstudiantes = ref([]);
  const entregasPorTarea = ref({});
  const reporteEstudiante = ref(null);
  const reporteCoordinacion = ref(null);

  async function cargarCursos() {
    const { data } = await api.get('/academico/cursos');
    cursos.value = data.cursos;
    return data.cursos;
  }

  async function cargarMaterias(cursoId = null) {
    const params = cursoId ? { curso_id: cursoId } : {};
    const { data } = await api.get('/academico/materias', { params });
    materias.value = data.materias;
    return data.materias;
  }

  async function cargarUsuarios(rol = null) {
    const params = rol ? { rol } : {};
    const { data } = await api.get('/academico/usuarios', { params });
    usuarios.value = data.usuarios;
    return data.usuarios;
  }

  async function cargarTareas(filtros = {}) {
    const { data } = await api.get('/tareas', { params: filtros });
    tareas.value = data.tareas;
    return data.tareas;
  }

  async function crearCurso(payload) {
    const { data } = await api.post('/academico/cursos', payload);
    await cargarCursos();
    return data.curso;
  }

  async function crearMateria(payload) {
    const { data } = await api.post('/academico/materias', payload);
    await cargarMaterias();
    return data.materia;
  }

  async function inscribirEstudiante(payload) {
    const { data } = await api.post('/academico/inscripciones', payload);
    await cargarCursos();
    return data.inscripcion;
  }

  async function vincularTutor(payload) {
    const { data } = await api.post('/academico/tutores', payload);
    return data.vinculo;
  }

  async function cargarMisEstudiantes() {
    const { data } = await api.get('/academico/mis-estudiantes');
    misEstudiantes.value = data.estudiantes;
    return data.estudiantes;
  }

  async function publicarTarea(payload) {
    const { data } = await api.post('/tareas', payload);
    await cargarTareas();
    return data;
  }

  async function cerrarTarea(tareaId) {
    const { data } = await api.patch(`/tareas/${tareaId}/cerrar`);
    await cargarTareas();
    return data;
  }

  async function cargarEntregasDeTarea(tareaId) {
    const { data } = await api.get(`/tareas/${tareaId}/entregas`);
    entregasPorTarea.value = {
      ...entregasPorTarea.value,
      [tareaId]: data.entregas
    };
    return data;
  }

  async function enviarEntrega(tareaId, payload) {
    const { data } = await api.post(`/tareas/${tareaId}/entregas`, payload);
    await cargarTareas();
    return data.entrega;
  }

  async function calificarEntrega(entregaId, tareaId, payload) {
    const { data } = await api.patch(`/entregas/${entregaId}/calificar`, payload);
    await cargarEntregasDeTarea(tareaId);
    await cargarTareas();
    return data.entrega;
  }

  async function marcarNoEntregado(entregaId, tareaId) {
    const { data } = await api.patch(`/entregas/${entregaId}/no-entregado`);
    await cargarEntregasDeTarea(tareaId);
    await cargarTareas();
    return data.entrega;
  }

  async function cargarReporteEstudiante(estudianteId) {
    const { data } = await api.get(`/reportes/estudiante/${estudianteId}`);
    reporteEstudiante.value = data;
    return data;
  }

  async function cargarReporteCoordinacion() {
    const { data } = await api.get('/reportes/coordinacion');
    reporteCoordinacion.value = data;
    return data;
  }

  return {
    cursos,
    materias,
    tareas,
    usuarios,
    misEstudiantes,
    entregasPorTarea,
    reporteEstudiante,
    reporteCoordinacion,
    cargarCursos,
    cargarMaterias,
    cargarUsuarios,
    cargarTareas,
    crearCurso,
    crearMateria,
    inscribirEstudiante,
    vincularTutor,
    cargarMisEstudiantes,
    publicarTarea,
    cerrarTarea,
    cargarEntregasDeTarea,
    enviarEntrega,
    calificarEntrega,
    marcarNoEntregado,
    cargarReporteEstudiante,
    cargarReporteCoordinacion
  };
});
