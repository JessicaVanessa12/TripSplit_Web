import type { NextFunction, Request, Response } from 'express';
import * as Viaje from '../models/viaje';
import * as usuarioService from '../services/usuarioService';
import type { DatosParticipante, DatosViaje } from '../types/datos';

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.status(201).json(await Viaje.crear(req.datos as DatosViaje, req.usuario!.id)); } catch (e) { next(e); }
};
export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await Viaje.listarDeUsuario(req.usuario!.id)); } catch (e) { next(e); }
};
export const detalle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // requireTripMember ya comprobó que el viaje existe
    const v = (await Viaje.buscarPorId(req.params.id))!;
    res.json({ ...v, rol: req.rol, participantes: await Viaje.participantes(v.id) });
  } catch (e) { next(e); }
};
export const agregarParticipante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const u = await usuarioService.buscarPorCorreo((req.datos as DatosParticipante).correo);
    if (!u) { res.status(404).json({ error: 'No hay un usuario registrado con ese correo' }); return; }
    if (await Viaje.membresia(req.params.id, u.id)) { res.status(409).json({ error: 'La persona ya participa en el viaje' }); return; }
    await Viaje.agregarParticipante(req.params.id, u.id);
    res.status(201).json({ ...u, rol: 'participante' });
  } catch (e) { next(e); }
};
export const retirarParticipante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!(await Viaje.retirarParticipante(req.params.id, req.params.usuarioId))) {
      res.status(404).json({ error: 'Participante no encontrado (el organizador no se puede retirar)' });
      return;
    }
    res.status(204).end();
  } catch (e) { next(e); }
};
