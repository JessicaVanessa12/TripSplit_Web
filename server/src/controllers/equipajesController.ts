// Controlador de equipaje: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as equipajeService from '../services/equipajeService';
import type { DatosCrearEquipaje, DatosPatchEquipaje } from '../types/datos';

export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await equipajeService.listar(req.params.id));
  } catch (e) {
    next(e);
  }
};

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const creado = await equipajeService.crear(req.params.id, req.datos as DatosCrearEquipaje, req.usuario!.id);
    res.status(201).json(creado);
  } catch (e) {
    next(e);
  }
};

export const actualizarListo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const actualizado = await equipajeService.actualizarListo(
      req.params.id,
      req.params.itemId,
      (req.datos as DatosPatchEquipaje).listo
    );
    res.json(actualizado);
  } catch (e) {
    next(e);
  }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await equipajeService.eliminar(req.params.id, req.params.itemId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
