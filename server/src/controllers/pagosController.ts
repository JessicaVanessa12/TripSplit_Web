import type { NextFunction, Request, Response } from 'express';
import * as pagoService from '../services/pagoService';
import type { DatosNuevoPago } from '../types/datos';

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.status(201).json(await pagoService.registrar(req.params.id, req.usuario!.id, req.datos as DatosNuevoPago)); } catch (e) { next(e); }
};
