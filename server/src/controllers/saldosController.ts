import type { NextFunction, Request, Response } from 'express';
import * as saldoService from '../services/saldoService';

export const obtener = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await saldoService.obtenerSaldos(req.params.id)); } catch (e) { next(e); }
};
