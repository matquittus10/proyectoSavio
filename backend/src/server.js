import 'dotenv/config';
import { crearApp } from './app.js';
import { ejecutarSemilla } from './db/seed.js';

const PUERTO_DEFECTO = 3000;
const puerto = Number(process.env.PORT) || PUERTO_DEFECTO;

ejecutarSemilla();

const app = crearApp();
app.listen(puerto, () => {
  console.log(`Savio Virtual API escuchando en http://localhost:${puerto}`);
});
