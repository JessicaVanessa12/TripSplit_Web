process.env.JWT_SECRET = 'secreto_unitario';
process.env.NODE_ENV = 'test';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth, requireOrganizer } from '../../src/middlewares/auth';
import { errorHandler, notFound } from '../../src/middlewares/errorHandler';

// respuesta falsa que guarda el código y el cuerpo para poder revisarlos
const mkRes = () => ({ statusCode: null as number | null, body: null as unknown, status(c: number) { this.statusCode = c; return this; }, json(b: unknown) { this.body = b; return this; } });
// las peticiones de prueba solo traen los campos que usa cada middleware
const comoReq = (o: object) => o as unknown as Request;
const comoRes = (o: object) => o as unknown as Response;

describe('requireAuth', () => {
  test('sin cabecera -> 401', () => {
    const res = mkRes(); const next = jest.fn();
    requireAuth(comoReq({ headers: {} }), comoRes(res), next);
    expect(res.statusCode).toBe(401); expect(next).not.toHaveBeenCalled();
  });
  test('esquema distinto de Bearer -> 401', () => {
    const res = mkRes();
    requireAuth(comoReq({ headers: { authorization: 'Basic abc' } }), comoRes(res), jest.fn());
    expect(res.statusCode).toBe(401);
  });
  test('token firmado con otro secreto -> 401', () => {
    const t = jwt.sign({ id: 1 }, 'otro');
    const res = mkRes();
    requireAuth(comoReq({ headers: { authorization: `Bearer ${t}` } }), comoRes(res), jest.fn());
    expect(res.statusCode).toBe(401);
  });
  test('token expirado -> 401', () => {
    const t = jwt.sign({ id: 1 }, process.env.JWT_SECRET as string, { expiresIn: -10 });
    const res = mkRes();
    requireAuth(comoReq({ headers: { authorization: `Bearer ${t}` } }), comoRes(res), jest.fn());
    expect(res.statusCode).toBe(401);
  });
  test('token válido -> next y req.usuario', () => {
    const t = jwt.sign({ id: 7, nombre: 'Ana' }, process.env.JWT_SECRET as string);
    const req: Record<string, unknown> = { headers: { authorization: `Bearer ${t}` } }; const next = jest.fn();
    requireAuth(comoReq(req), comoRes(mkRes()), next);
    expect(next).toHaveBeenCalled();
    expect(req.usuario).toEqual({ id: 7, nombre: 'Ana' });
  });
});

describe('requireOrganizer', () => {
  test('participante -> 403', () => {
    const res = mkRes(); requireOrganizer(comoReq({ rol: 'participante' }), comoRes(res), jest.fn());
    expect(res.statusCode).toBe(403);
  });
  test('organizador -> next', () => {
    const next = jest.fn(); requireOrganizer(comoReq({ rol: 'organizador' }), comoRes(mkRes()), next);
    expect(next).toHaveBeenCalled();
  });
});

describe('errorHandler / notFound', () => {
  test('error desconocido -> 500 genérico, sin detalles', () => {
    const res = mkRes();
    errorHandler(new Error('SELECT * FROM secret'), comoReq({}), comoRes(res), jest.fn());
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toMatch(/SELECT/);
  });
  test('JSON malformado -> 400', () => {
    const res = mkRes(); errorHandler(Object.assign(new Error('x'), { type: 'entity.parse.failed' }), comoReq({}), comoRes(res), jest.fn());
    expect(res.statusCode).toBe(400);
    expect(JSON.stringify(res.body)).not.toMatch(/JSON/);
  });
  test('cuerpo demasiado grande -> 413', () => {
    const res = mkRes(); errorHandler(Object.assign(new Error('x'), { status: 413 }), comoReq({}), comoRes(res), jest.fn());
    expect(res.statusCode).toBe(413);
  });
  test('notFound -> 404', () => {
    const res = mkRes(); notFound(comoReq({}), comoRes(res));
    expect(res.statusCode).toBe(404);
  });
});
