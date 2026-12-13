import type { NextFunction, Request, Response } from 'express';
import * as presupuestoService from '../services/presupuestoService';

export const obtener = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await presupuestoService.obtener(req.params.id)); } catch (e) { next(e); }
};
