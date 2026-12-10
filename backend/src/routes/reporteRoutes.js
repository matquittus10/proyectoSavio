import { Router } from 'express';
import {
  reporteCoordinacionHandler,
  reporteEstudianteHandler
} from '../controllers/reporteController.js';
import { autenticar, requerirRoles } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(autenticar);

router.get(
  '/estudiante/:estudianteId',
  requerirRoles(ROLES.ESTUDIANTE, ROLES.TUTOR, ROLES.COORDINACION),
  reporteEstudianteHandler
);
router.get('/coordinacion', requerirRoles(ROLES.COORDINACION), reporteCoordinacionHandler);

export default router;
