import 'dotenv/config';
import path from 'path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { notFound, errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/auth';
import viajesRoutes from './routes/viajes';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json({ limit: '10kb' }));
// al compilar, este archivo queda en server/dist, por eso la ruta sigue siendo ../../client
app.use(express.static(path.join(__dirname, '../../client')));

app.use('/api/auth', authRoutes);
app.use('/api/viajes', viajesRoutes);
app.use('/api', notFound);
app.use(errorHandler);

export default app;
