// Controlador de viajes y participantes: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as viajeService from '../services/viajeService';
import type { Rol } from '../models/viaje';
import type { DatosParticipante, DatosViaje } from '../types/datos';

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const datos = req.datos as DatosViaje;
    const organizadorId = req.usuario!.id;
    const viaje = await viajeService.crear(datos, organizadorId);
    res.status(201).json(viaje);
  } catch (e) {
    next(e);
  }
};

export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const usuarioId = req.usuario!.id;
    const viajes = await viajeService.listarDeUsuario(usuarioId);
    res.json(viajes);
  } catch (e) {
    next(e);
  }
};

export const detalle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const rol = req.rol as Rol;
    const viaje = await viajeService.detalle(viajeId, rol);
    res.json(viaje);
  } catch (e) {
    next(e);
  }
};

export const editar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const datos = req.datos as DatosViaje;
    const viaje = await viajeService.editar(viajeId, datos);
    res.json(viaje);
  } catch (e) {
    next(e);
  }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    await viajeService.eliminar(viajeId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};

export const agregarParticipante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const { correo } = req.datos as DatosParticipante;
    const participante = await viajeService.agregarParticipante(viajeId, correo);
    res.status(201).json(participante);
  } catch (e) {
    next(e);
  }
};

export const retirarParticipante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const participanteId = req.params.usuarioId;
    await viajeService.retirarParticipante(viajeId, participanteId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
