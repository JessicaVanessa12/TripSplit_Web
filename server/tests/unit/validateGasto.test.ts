import type { NextFunction, Request, Response } from 'express';
import { validate } from '../../src/middlewares/validate';

// ejecuta la validación de gastos con una petición falsa y devuelve lo que respondió
const correr = (body: unknown) => {
  const req = { body } as unknown as Request & { datos?: Record<string, unknown> };
  const res = { statusCode: 0, body: null as { detalles?: string[] } | null, status(c: number) { this.statusCode = c; return this; }, json(b: { detalles?: string[] }) { this.body = b; return this; } };
  const next = jest.fn() as unknown as NextFunction;
  validate('gasto')(req, res as unknown as Response, next);
  return { req, res, next };
};

const bueno = { descripcion: 'Cena en Pontocho', monto: 184, categoria: 'comida', fecha: '2026-10-13', pagado_por: 1, participantes: [1, 2, 3] };

describe('validate(gasto)', () => {
  test('acepta un gasto correcto y deja los datos limpios en req.datos', () => {
    const { req, next } = correr({ ...bueno, descripcion: '  <b>Cena</b>  ', monto: '184.50', pagado_por: '1', participantes: ['1', 2, 3] });
    expect(next).toHaveBeenCalled();
    expect(req.datos).toEqual({ descripcion: 'Cena', monto: 184.5, categoria: 'comida', fecha: '2026-10-13', pagado_por: 1, participantes: [1, 2, 3] });
  });

  test('quita personas repetidas y respeta el orden', () => {
    const { req } = correr({ ...bueno, participantes: [3, 1, 3, 2, 1] });
    expect(req.datos?.participantes).toEqual([3, 1, 2]);
  });

  test.each([
    ['sin descripción', { descripcion: '   ' }],
    ['descripción muy larga', { descripcion: 'x'.repeat(201) }],
    ['monto cero', { monto: 0 }],
    ['monto negativo', { monto: -10 }],
    ['monto con 3 decimales', { monto: 10.123 }],
    ['monto en texto', { monto: 'mucho' }],
    ['monto enorme', { monto: 1e9 }],
    ['categoría inventada', { categoria: 'diversión' }],
    ['fecha mal escrita', { fecha: '13/10/2026' }],
    ['sin quién pagó', { pagado_por: undefined }],
    ['pagó una persona inválida', { pagado_por: -2 }],
    ['sin personas', { participantes: [] }],
    ['personas que no es una lista', { participantes: '1,2' }],
    ['una persona inválida en la lista', { participantes: [1, 'abc'] }],
    ['demasiadas personas', { participantes: Array.from({ length: 51 }, (_, i) => i + 1) }],
  ])('rechaza %s con 400 y un mensaje claro', (_nombre, cambio) => {
    const { res, next } = correr({ ...bueno, ...cambio });
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(400);
    expect(res.body?.detalles?.length).toBeGreaterThan(0);
  });

  test('un cuerpo vacío también se rechaza', () => {
    expect(correr(undefined).res.statusCode).toBe(400);
  });
});
