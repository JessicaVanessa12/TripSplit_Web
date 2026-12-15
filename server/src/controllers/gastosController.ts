// Controlador de gastos: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as gastoService from '../services/gastoService';
import type { Rol } from '../models/viaje';
import type { DatosGasto } from '../types/datos';

export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const gastos = await gastoService.listar(viajeId);
    res.json(gastos);
  } catch (e) {
    next(e);
  }
};

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const datos = req.datos as DatosGasto;
    const resultado = await gastoService.crearConResumenPresupuesto(viajeId, datos);
    res.status(201).json({
      ...resultado.gasto,
      presupuesto: resultado.presupuesto,
      alerta_presupuesto: resultado.alerta_presupuesto,
    });
  } catch (e) {
    next(e);
  }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const gastoId = req.params.gastoId;
    const usuario = { id: req.usuario!.id, rol: req.rol as Rol };
    await gastoService.eliminar(viajeId, gastoId, usuario);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
