import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import * as viajeService from '../services/viajeService';

// Revisa que la petición traiga un token válido (Authorization: Bearer ...) y guarda quién es el usuario en req.usuario
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) { res.status(401).json({ error: 'Inicia sesión para continuar.' }); return; }
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    req.usuario = { id: p.id, nombre: p.nombre };
    next();
  } catch {
    res.status(401).json({ error: 'Tu sesión terminó. Vuelve a iniciar sesión.' });
  }
}

// Verifica que el viaje exista y que el usuario participe (403 / 404)
export async function requireTripMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rol = await viajeService.obtenerRol(req.params.id, req.usuario!.id);
    if (!rol) {
      const existe = await viajeService.existe(req.params.id);
      res.status(existe ? 403 : 404).json({ error: existe ? 'No participas en este viaje' : 'Viaje no encontrado' });
      return;
    }
    req.rol = rol;
    next();
  } catch (err) { next(err); }
}

// Deja pasar solo al organizador del viaje (el rol lo dejó requireTripMember en req.rol)
export function requireOrganizer(req: Request, res: Response, next: NextFunction): void {
  if (req.rol !== 'organizador') { res.status(403).json({ error: 'Solo el organizador puede hacer esto' }); return; }
  next();
}
