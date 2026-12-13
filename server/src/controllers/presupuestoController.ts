// Controlador de presupuesto: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as presupuestoService from '../services/presupuestoService';

export const obtener = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const presupuesto = await presupuestoService.obtener(viajeId);
    res.json(presupuesto);
  } catch (e) {
    next(e);
  }
};
