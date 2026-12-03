// Controlador de actividades: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as actividadService from '../services/actividadService';
import type { DatosActividad } from '../types/datos';

export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await actividadService.listar(req.params.id));
  } catch (e) {
    next(e);
  }
};

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const creada = await actividadService.crear(req.params.id, req.datos as DatosActividad, req.usuario!.id);
    res.status(201).json(creada);
  } catch (e) {
    next(e);
  }
};

export const editar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const actualizada = await actividadService.editar(req.params.id, req.params.actividadId, req.datos as DatosActividad);
    res.json(actualizada);
  } catch (e) {
    next(e);
  }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await actividadService.eliminar(req.params.id, req.params.actividadId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
