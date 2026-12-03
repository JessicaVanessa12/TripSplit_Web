import type { NextFunction, Request, Response } from 'express';
import * as gastoService from '../services/gastoService';
import type { Rol } from '../models/viaje';
import type { DatosGasto } from '../types/datos';

export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await gastoService.listar(req.params.id)); } catch (e) { next(e); }
};
export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.status(201).json(await gastoService.crear(req.params.id, req.datos as DatosGasto)); } catch (e) { next(e); }
};
export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await gastoService.eliminar(req.params.id, req.params.gastoId, { id: req.usuario!.id, rol: req.rol as Rol });
    res.status(204).end();
  } catch (e) { next(e); }
};
