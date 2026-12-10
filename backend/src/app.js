import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import academicoRoutes from './routes/academicoRoutes.js';
import { obtenerSalud } from './controllers/authController.js';
import { manejadorErrores, rutaNoEncontrada } from './middleware/errorHandler.js';

export function crearApp() {
  const app = express();

  const origenPermitido = process.env.CORS_ORIGIN || 'http://localhost:5173';
  app.use(cors({ origin: origenPermitido }));
  app.use(express.json());

  app.get('/api/health', obtenerSalud);
  app.use('/api/auth', authRoutes);
  app.use('/api/academico', academicoRoutes);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}
