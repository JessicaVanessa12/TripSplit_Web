// Controlador de saldos: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as saldoService from '../services/saldoService';

export const obtener = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const saldos = await saldoService.obtenerSaldos(viajeId);
    res.json(saldos);
  } catch (e) {
    next(e);
  }
};
