// Controlador de actividades: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as actividadService from '../services/actividadService';
import type { DatosActividad } from '../types/datos';

export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const actividades = await actividadService.listar(viajeId);
    res.json(actividades);
  } catch (e) {
    next(e);
  }
};

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const datos = req.datos as DatosActividad;
    const usuarioId = req.usuario!.id;
    const creada = await actividadService.crear(viajeId, datos, usuarioId);
    res.status(201).json(creada);
  } catch (e) {
    next(e);
  }
};

export const editar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const actividadId = req.params.actividadId;
    const datos = req.datos as DatosActividad;
    const actualizada = await actividadService.editar(viajeId, actividadId, datos);
    res.json(actualizada);
  } catch (e) {
    next(e);
  }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const actividadId = req.params.actividadId;
    await actividadService.eliminar(viajeId, actividadId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
