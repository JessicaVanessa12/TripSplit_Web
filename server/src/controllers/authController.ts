import type { NextFunction, Request, Response } from 'express';
import * as authService from '../services/authService';
import type { DatosLogin, DatosRegistro } from '../types/datos';

export const registro = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.status(201).json(await authService.registrar(req.datos as DatosRegistro)); } catch (e) { next(e); }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try { res.json(await authService.iniciarSesion(req.datos as DatosLogin)); } catch (e) { next(e); }
};
