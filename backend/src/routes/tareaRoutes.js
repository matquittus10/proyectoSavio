import { Router } from 'express';
import {
  cerrarTareaHandler,
  crearTareaHandler,
  editarTareaHandler,
  enviarEntregaHandler,
  listarEntregasDeTareaHandler,
  listarTareasHandler,
  obtenerTareaHandler
} from '../controllers/tareaController.js';
import { autenticar, requerirRoles } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(autenticar);

router.get('/', listarTareasHandler);
router.post('/', requerirRoles(ROLES.DOCENTE), crearTareaHandler);
router.get('/:id', obtenerTareaHandler);
router.patch('/:id', requerirRoles(ROLES.DOCENTE), editarTareaHandler);
router.patch('/:id/cerrar', requerirRoles(ROLES.DOCENTE), cerrarTareaHandler);
router.get(
  '/:tareaId/entregas',
  requerirRoles(ROLES.DOCENTE, ROLES.COORDINACION),
  listarEntregasDeTareaHandler
);
router.post('/:tareaId/entregas', requerirRoles(ROLES.ESTUDIANTE), enviarEntregaHandler);

export default router;
