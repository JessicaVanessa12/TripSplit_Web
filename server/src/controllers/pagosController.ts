// Controlador de pagos de liquidación: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as pagoService from '../services/pagoService';
import type { DatosNuevoPago } from '../types/datos';

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const pagadorId = req.usuario!.id; // quien paga es siempre quien tiene la sesión
    const datos = req.datos as DatosNuevoPago;
    const pago = await pagoService.registrar(viajeId, pagadorId, datos);
    res.status(201).json(pago);
  } catch (e) {
    next(e);
  }
};
