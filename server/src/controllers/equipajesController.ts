// Controlador de equipaje: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as equipajeService from '../services/equipajeService';
import type { DatosCrearEquipaje, DatosPatchEquipaje } from '../types/datos';

export const listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const items = await equipajeService.listar(viajeId);
    res.json(items);
  } catch (e) {
    next(e);
  }
};

export const resumen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const resumenEquipaje = await equipajeService.obtenerResumen(viajeId);
    res.json(resumenEquipaje);
  } catch (e) {
    next(e);
  }
};

export const crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const datos = req.datos as DatosCrearEquipaje;
    const usuarioId = req.usuario!.id;
    const creado = await equipajeService.crear(viajeId, datos, usuarioId);
    res.status(201).json(creado);
  } catch (e) {
    next(e);
  }
};

export const actualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const itemId = req.params.itemId;
    const datos = req.datos as DatosCrearEquipaje;
    const actualizado = await equipajeService.actualizar(viajeId, itemId, datos);
    res.json(actualizado);
  } catch (e) {
    next(e);
  }
};

export const actualizarListo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const itemId = req.params.itemId;
    const { listo } = req.datos as DatosPatchEquipaje;
    const actualizado = await equipajeService.actualizarListo(viajeId, itemId, listo);
    res.json(actualizado);
  } catch (e) {
    next(e);
  }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const viajeId = req.params.id;
    const itemId = req.params.itemId;
    await equipajeService.eliminar(viajeId, itemId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
