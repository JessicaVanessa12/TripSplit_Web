import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import * as Viaje from '../models/viaje';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) { res.status(401).json({ error: 'Autenticación requerida' }); return; }
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    req.usuario = { id: p.id, nombre: p.nombre };
    next();
  } catch {
    res.status(401).json({ error: 'Sesión inválida o expirada' });
  }
}

// Verifica que el viaje exista y que el usuario participe (403 / 404)
export async function requireTripMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const m = await Viaje.membresia(req.params.id, req.usuario!.id);
    if (!m) {
      const existe = await Viaje.buscarPorId(req.params.id);
      res.status(existe ? 403 : 404).json({ error: existe ? 'No participas en este viaje' : 'Viaje no encontrado' });
      return;
    }
    req.rol = m.rol;
    next();
  } catch (err) { next(err); }
}

export function requireOrganizer(req: Request, res: Response, next: NextFunction): void {
  if (req.rol !== 'organizador') { res.status(403).json({ error: 'Solo el organizador puede hacer esto' }); return; }
  next();
}
