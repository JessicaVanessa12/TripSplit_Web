import type { NextFunction, Request, Response } from 'express';
import ErrorServicio from '../services/errorServicio';

// errores que pueden traer otras librerías (body-parser, por ejemplo)
interface ErrorHttp extends Error { type?: string; status?: number }

export const notFound = (req: Request, res: Response): void => {
  res.status(404).json({ error: 'No encontramos lo que buscabas.' });
};

// Aquí llegan todos los errores. Los mensajes están escritos para que cualquier persona los entienda
// y nunca se manda el error técnico (por ejemplo una consulta SQL), solo un mensaje general.
// Express necesita los 4 parámetros para saber que esta función maneja errores, aunque no se use next.
export function errorHandler(err: ErrorHttp, req: Request, res: Response, next: NextFunction): void {
  if (err instanceof ErrorServicio) { res.status(err.status).json({ error: err.message }); return; }
  if (err.type === 'entity.parse.failed') { res.status(400).json({ error: 'No pudimos leer los datos enviados. Revisa lo que escribiste e inténtalo de nuevo.' }); return; }
  if (err.status === 413 || err.type === 'entity.too.large') { res.status(413).json({ error: 'Lo que enviaste es demasiado grande. Intenta con menos información.' }); return; }
  if (process.env.NODE_ENV !== 'test') console.error(err.message);
  res.status(500).json({ error: 'Algo salió mal de nuestro lado. Inténtalo de nuevo en unos minutos.' });
}
