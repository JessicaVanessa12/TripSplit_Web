import type { NextFunction, Request, Response } from 'express';
import { validate } from '../../src/middlewares/validate';

// ejecuta la validación de pagos con una petición falsa y devuelve lo que respondió
const correr = (body: unknown) => {
  const req = { body } as unknown as Request & { datos?: Record<string, unknown> };
  const res = { statusCode: 0, body: null as { detalles?: string[] } | null, status(c: number) { this.statusCode = c; return this; }, json(b: { detalles?: string[] }) { this.body = b; return this; } };
  const next = jest.fn() as unknown as NextFunction;
  validate('pago')(req, res as unknown as Response, next);
  return { req, res, next };
};

describe('validate(pago)', () => {
  test('acepta un pago correcto y convierte los números', () => {
    const { req, next } = correr({ a_usuario_id: '3', monto: '61.33' });
    expect(next).toHaveBeenCalled();
    expect(req.datos).toEqual({ a_usuario_id: 3, monto: 61.33 });
  });

  test('ignora campos extra, como un de_usuario_id que alguien intente mandar', () => {
    const { req } = correr({ a_usuario_id: 3, monto: 10, de_usuario_id: 99, viaje_id: 5 });
    expect(req.datos).toEqual({ a_usuario_id: 3, monto: 10 });
  });

  test.each([
    ['sin a quién pagarle', { monto: 10 }],
    ['a quién pagarle inválido', { a_usuario_id: 'x', monto: 10 }],
    ['id negativo', { a_usuario_id: -1, monto: 10 }],
    ['sin monto', { a_usuario_id: 3 }],
    ['monto cero', { a_usuario_id: 3, monto: 0 }],
    ['monto negativo', { a_usuario_id: 3, monto: -5 }],
    ['monto con 3 decimales', { a_usuario_id: 3, monto: 1.234 }],
    ['monto en texto', { a_usuario_id: 3, monto: 'diez' }],
    ['monto enorme', { a_usuario_id: 3, monto: 1e9 }],
  ])('rechaza %s con 400 y un mensaje claro', (_nombre, cuerpo) => {
    const { res, next } = correr(cuerpo);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(400);
    expect(res.body?.detalles?.length).toBeGreaterThan(0);
  });

  test('un cuerpo vacío también se rechaza', () => {
    expect(correr(undefined).res.statusCode).toBe(400);
  });
});
