import type { NextFunction, Request, Response } from 'express';
import { validate, validateIds } from '../../src/middlewares/validate';

type Middleware = (req: Request, res: Response, next: NextFunction) => void;
// ejecuta el middleware con una petición falsa y devuelve lo que respondió
const run = (mw: Middleware, req: Record<string, unknown>) => {
  const res = { statusCode: null as number | null, body: null as unknown, status(c: number) { this.statusCode = c; return this; }, json(b: unknown) { this.body = b; return this; } };
  const next = jest.fn();
  mw(req as unknown as Request, res as unknown as Response, next);
  return { res, next };
};
const viajeOk = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.50' };

describe('validate("registro")', () => {
  test('acepta datos válidos y normaliza el correo', () => {
    const req: Record<string, any> = { body: { nombre: ' Ana ', correo: 'ANA@Test.com', contrasena: 'clave1234' } };
    const { next } = run(validate('registro'), req);
    expect(next).toHaveBeenCalled();
    expect(req.datos).toEqual({ nombre: 'Ana', correo: 'ana@test.com', contrasena: 'clave1234' });
  });
  test.each([
    ['sin nombre', { nombre: '', correo: 'a@b.com', contrasena: 'clave1234' }],
    ['correo inválido', { nombre: 'A', correo: 'xx', contrasena: 'clave1234' }],
    ['contraseña corta', { nombre: 'A', correo: 'a@b.com', contrasena: 'a1' }],
    ['contraseña sin números', { nombre: 'A', correo: 'a@b.com', contrasena: 'sololetras' }],
    ['contraseña sin letras', { nombre: 'A', correo: 'a@b.com', contrasena: '12345678' }],
    ['contraseña no string', { nombre: 'A', correo: 'a@b.com', contrasena: 12345678 }],
    ['nombre muy largo', { nombre: 'x'.repeat(101), correo: 'a@b.com', contrasena: 'clave1234' }],
  ])('rechaza %s con 400', (_: string, body: Record<string, unknown>) => {
    const { res, next } = run(validate('registro'), { body });
    expect(res.statusCode).toBe(400);
    expect(next).not.toHaveBeenCalled();
  });
  test('elimina etiquetas HTML del nombre', () => {
    const req: Record<string, any> = { body: { nombre: '<b>Ana</b><script>x</script>', correo: 'a@b.com', contrasena: 'clave1234' } };
    run(validate('registro'), req);
    expect(req.datos.nombre).not.toMatch(/</);
  });
  test('tolera body ausente', () => {
    expect(run(validate('registro'), {}).res.statusCode).toBe(400);
  });
});

describe('validate("login") y validate("participante")', () => {
  test('login válido / inválido', () => {
    expect(run(validate('login'), { body: { correo: 'a@b.com', contrasena: 'x' } }).next).toHaveBeenCalled();
    expect(run(validate('login'), { body: { correo: 'a@b.com' } }).res.statusCode).toBe(400);
  });
  test('participante válido / inválido', () => {
    expect(run(validate('participante'), { body: { correo: 'a@b.com' } }).next).toHaveBeenCalled();
    expect(run(validate('participante'), { body: { correo: 'no' } }).res.statusCode).toBe(400);
  });
});

describe('validate("viaje")', () => {
  test('acepta un viaje válido', () => {
    const req: Record<string, any> = { body: viajeOk };
    expect(run(validate('viaje'), req).next).toHaveBeenCalled();
    expect(req.datos.presupuesto_total).toBe(3200.5);
  });
  test('acepta presupuesto 0', () => {
    expect(run(validate('viaje'), { body: { ...viajeOk, presupuesto_total: 0 } }).next).toHaveBeenCalled();
  });
  test.each([
    ['fin antes de inicio', { fecha_fin: '2026-10-01' }],
    ['fecha con formato inválido', { fecha_inicio: '12/10/2026' }],
    ['fecha imposible', { fecha_inicio: '2026-13-45' }],
    ['presupuesto negativo', { presupuesto_total: '-1' }],
    ['presupuesto con 3 decimales', { presupuesto_total: '10.123' }],
    ['presupuesto texto', { presupuesto_total: 'abc' }],
    ['presupuesto enorme', { presupuesto_total: '999999999' }],
    ['sin destino', { destino: ' ' }],
    ['nombre muy largo', { nombre: 'x'.repeat(121) }],
  ])('rechaza %s', (_: string, cambio: Record<string, unknown>) => {
    expect(run(validate('viaje'), { body: { ...viajeOk, ...cambio } }).res.statusCode).toBe(400);
  });
});

describe('validate("actividad")', () => {
  const actividad = { titulo: 'Paseo', fecha: '2026-10-14', hora: '09:00' };

  test('conserva compatibilidad con los campos básicos y añade valores por defecto', () => {
    const req: Record<string, any> = { body: actividad };
    expect(run(validate('actividad'), req).next).toHaveBeenCalled();
    expect(req.datos).toEqual({
      titulo: 'Paseo',
      descripcion: null,
      lugar: null,
      categoria: 'general',
      fecha: '2026-10-14',
      hora: '09:00',
      hora_fin: null,
      costo_estimado: null,
      responsable_id: null,
    });
  });

  test('normaliza los campos detallados', () => {
    const req: Record<string, any> = {
      body: {
        ...actividad,
        categoria: '  excursión ',
        hora_fin: '11:30',
        costo_estimado: '125.50',
        responsable_id: '2',
      },
    };
    expect(run(validate('actividad'), req).next).toHaveBeenCalled();
    expect(req.datos).toMatchObject({
      categoria: 'excursión',
      hora_fin: '11:30',
      costo_estimado: 125.5,
      responsable_id: 2,
    });
  });

  test.each([
    ['fecha imposible', { fecha: '2026-02-30' }],
    ['categoría vacía', { categoria: ' ' }],
    ['categoría demasiado larga', { categoria: 'x'.repeat(41) }],
    ['fin igual al inicio', { hora_fin: '09:00' }],
    ['fin anterior al inicio', { hora_fin: '08:59' }],
    ['hora de fin mal formada', { hora_fin: '25:00' }],
    ['costo negativo', { costo_estimado: -1 }],
    ['costo con más de dos decimales', { costo_estimado: '10.123' }],
    ['costo no numérico', { costo_estimado: 'gratis' }],
    ['responsable inválido', { responsable_id: true }],
    ['responsable fuera del límite de id', { responsable_id: 2147483648 }],
  ])('rechaza %s', (_nombre, cambio) => {
    expect(run(validate('actividad'), { body: { ...actividad, ...cambio } }).res.statusCode).toBe(400);
  });
});

describe('validate("equipajeCrear" y "equipajeActualizar")', () => {
  test('aplica valores por defecto al crear o editar artículos antiguos', () => {
    const req: Record<string, any> = { body: { nombre: 'Mochila' } };
    expect(run(validate('equipajeCrear'), req).next).toHaveBeenCalled();
    expect(req.datos).toEqual({
      nombre: 'Mochila',
      tipo: 'compartido',
      categoria: 'general',
      prioridad: 'media',
      asignado_a: null,
    });
  });

  test('valida los campos detallados y admite asignación numérica como texto', () => {
    const req: Record<string, any> = {
      body: { nombre: 'Pasaporte', tipo: 'personal', categoria: 'documentos', prioridad: 'alta', asignado_a: '2' },
    };
    expect(run(validate('equipajeActualizar'), req).next).toHaveBeenCalled();
    expect(req.datos).toEqual({
      nombre: 'Pasaporte',
      tipo: 'personal',
      categoria: 'documentos',
      prioridad: 'alta',
      asignado_a: 2,
    });
  });

  test.each([
    ['tipo inválido', { tipo: 'grupal' }],
    ['categoría vacía', { categoria: ' ' }],
    ['categoría demasiado larga', { categoria: 'x'.repeat(41) }],
    ['prioridad inválida', { prioridad: 'urgente' }],
    ['asignado booleano', { asignado_a: true }],
    ['asignado fuera del límite de id', { asignado_a: 2147483648 }],
  ])('rechaza %s', (_nombre, cambio) => {
    expect(run(validate('equipajeCrear'), { body: { nombre: 'Mochila', ...cambio } }).res.statusCode).toBe(400);
  });
});

describe('validateIds', () => {
  test.each(['1', '42', '2147483647'])('acepta %s', (id: string) => {
    expect(run(validateIds, { params: { id } }).next).toHaveBeenCalled();
  });
  test.each(['0', '-1', 'abc', '1.5', '1; DROP TABLE', '12345678901'])('rechaza %s', (id: string) => {
    expect(run(validateIds, { params: { id } }).res.statusCode).toBe(400);
  });
});
