import type { NextFunction, Request, Response } from 'express';
import ErrorServicio from '../services/errorServicio';

// errores que pueden traer otras librerías (body-parser, por ejemplo)
interface ErrorHttp extends Error { type?: string; status?: number }

export const notFound = (req: Request, res: Response): void => {
  res.status(404).json({ error: 'Ruta no encontrada' });
};

// Mensaje genérico: no se filtran detalles técnicos (500)
export function errorHandler(err: ErrorHttp, req: Request, res: Response, next: NextFunction): void { // eslint-disable-line @typescript-eslint/no-unused-vars
  if (err instanceof ErrorServicio) { res.status(err.status).json({ error: err.message }); return; }
  if (err.type === 'entity.parse.failed') { res.status(400).json({ error: 'JSON inválido' }); return; }
  if (err.status === 413 || err.type === 'entity.too.large') { res.status(413).json({ error: 'La solicitud es demasiado grande' }); return; }
  if (process.env.NODE_ENV !== 'test') console.error(err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
}
