// Controlador de autenticación: recibe la petición HTTP, llama al servicio y envía la respuesta.
import type { NextFunction, Request, Response } from 'express';
import * as authService from '../services/authService';
import type { DatosLogin, DatosRegistro } from '../types/datos';

export const registro = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const datos = req.datos as DatosRegistro;
    const sesion = await authService.registrar(datos);
    res.status(201).json(sesion);
  } catch (e) {
    next(e);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const datos = req.datos as DatosLogin;
    const sesion = await authService.iniciarSesion(datos);
    res.json(sesion);
  } catch (e) {
    next(e);
  }
};
