import 'dotenv/config';
import path from 'path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { notFound, errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/auth';
import viajesRoutes from './routes/viajes';

const app = express();
// el orden importa: primero la seguridad y la lectura del JSON, después las rutas y al final los errores
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json({ limit: '10kb' })); // 10kb máximo para que no manden cuerpos enormes
// al compilar, este archivo queda en server/dist, por eso la ruta sigue siendo ../../client
app.use(express.static(path.join(__dirname, '../../client')));

app.use('/api/auth', authRoutes);
app.use('/api/viajes', viajesRoutes);
app.use('/api', notFound); // cualquier ruta /api que no exista
app.use(errorHandler);

export default app;

// Modulo actividades: registra la ruta anidada bajo /api/viajes/:id/actividades.
import actividadesRoutes from './routes/actividades';
app.use('/api/viajes/:id/actividades', actividadesRoutes);
