import { Router } from 'express';
import {
  calificarEntregaHandler,
  marcarNoEntregadoHandler
} from '../controllers/entregaController.js';
import { autenticar, requerirRoles } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(autenticar);

router.patch('/:id/calificar', requerirRoles(ROLES.DOCENTE), calificarEntregaHandler);
router.patch('/:id/no-entregado', requerirRoles(ROLES.DOCENTE), marcarNoEntregadoHandler);

export default router;
