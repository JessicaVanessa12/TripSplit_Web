import type { NextFunction, Request, Response } from 'express';
import * as viajeService from '../services/viajeService';
import type { Rol } from '../models/viaje';
import type { DatosParticipante, DatosViaje } from '../types/datos';

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.status(201).json(await viajeService.crear(req.datos as DatosViaje, req.usuario!.id)); } catch (e) { next(e); }
};
export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await viajeService.listarDeUsuario(req.usuario!.id)); } catch (e) { next(e); }
};
export const detalle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await viajeService.detalle(req.params.id, req.rol as Rol)); } catch (e) { next(e); }
};
export const editar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await viajeService.editar(req.params.id, req.datos as DatosViaje)); } catch (e) { next(e); }
};
export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { await viajeService.eliminar(req.params.id); res.status(204).end(); } catch (e) { next(e); }
};
export const agregarParticipante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const participante = await viajeService.agregarParticipante(req.params.id, (req.datos as DatosParticipante).correo);
    res.status(201).json(participante);
  } catch (e) { next(e); }
};
export const retirarParticipante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { await viajeService.retirarParticipante(req.params.id, req.params.usuarioId); res.status(204).end(); } catch (e) { next(e); }
};
