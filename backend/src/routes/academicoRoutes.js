import { Router } from 'express';
import {
  crearCursoHandler,
  crearInscripcionHandler,
  crearMateriaHandler,
  crearVinculoTutorHandler,
  listarCursos,
  listarMaterias,
  listarMisEstudiantes,
  listarUsuarios
} from '../controllers/academicoController.js';
import { autenticar, requerirRoles } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(autenticar);

router.get('/usuarios', requerirRoles(ROLES.COORDINACION), listarUsuarios);
router.get('/cursos', listarCursos);
router.post('/cursos', requerirRoles(ROLES.COORDINACION), crearCursoHandler);
router.get('/materias', listarMaterias);
router.post('/materias', requerirRoles(ROLES.COORDINACION), crearMateriaHandler);
router.post('/inscripciones', requerirRoles(ROLES.COORDINACION), crearInscripcionHandler);
router.post('/tutores', requerirRoles(ROLES.COORDINACION), crearVinculoTutorHandler);
router.get('/mis-estudiantes', requerirRoles(ROLES.TUTOR), listarMisEstudiantes);

export default router;
