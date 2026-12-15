process.env.NODE_ENV = 'test';
import { app, db, auth, resetDb, request } from './helpers';

// HU-12: registrar pagos de liquidación
const A = { nombre: 'Ana', correo: 'ana@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami@test.com', contrasena: 'clave1234' };
const D = { nombre: 'Dani', correo: 'dani@test.com', contrasena: 'clave1234' };
const viaje = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.00' };

let tA: string, tB: string, tC: string, tD: string;
let idA: number, idB: number, idC: number, idD: number;
let viajeId: number;
const url = (id = viajeId) => `/api/viajes/${id}/pagos`;
const pagar = (token: string, cuerpo: object, id = viajeId) => request(app).post(url(id)).set(auth(token)).send(cuerpo);
const saldos = async (token = tA) => (await request(app).get(`/api/viajes/${viajeId}/saldos`).set(auth(token))).body;
const neto = (cuerpo: { saldos: { usuario_id: number; neto: number }[] }, id: number) => cuerpo.saldos.find((s) => s.usuario_id === id)!.neto;

beforeAll(async () => {
  await resetDb();
  const reg = async (u: typeof A) => (await request(app).post('/api/auth/registro').send(u)).body;
  const [a, b, c, d] = [await reg(A), await reg(B), await reg(C), await reg(D)];
  [tA, tB, tC, tD] = [a.token, b.token, c.token, d.token];
  [idA, idB, idC, idD] = [a.usuario.id, b.usuario.id, c.usuario.id, d.usuario.id];
});
afterAll(() => db.end());

beforeEach(async () => {
  // cada prueba empieza con un viaje nuevo donde Ana pagó 184 entre los tres:
  // Beto y Cami deben 61.33 cada uno, y a Ana le deben 122.66. Dani no participa.
  await db.query('DELETE FROM gastos');
  viajeId = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: C.correo });
  await request(app).post(`/api/viajes/${viajeId}/gastos`).set(auth(tA)).send({
    descripcion: 'Cena', monto: 184, categoria: 'comida', fecha: '2026-10-13', pagado_por: idA, participantes: [idA, idB, idC],
  });
});

describe('Registrar pago (HU-12)', () => {
  test('Beto le paga a Ana lo que debe -> 201 con el formato del contrato', async () => {
    const r = await pagar(tB, { a_usuario_id: idA, monto: 61.33 });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ id: expect.any(Number), de_usuario_id: idB, a_usuario_id: idA, monto: 61.33 });
    expect(r.body.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('los saldos se recalculan solos después del pago', async () => {
    await pagar(tB, { a_usuario_id: idA, monto: 61.33 });
    const s = await saldos();
    expect(neto(s, idB)).toBe(0);
    expect(neto(s, idA)).toBe(61.33);
    expect(s.transferencias).toEqual([{ de: { id: idC, nombre: 'Cami' }, a: { id: idA, nombre: 'Ana' }, monto: 61.33 }]);
  });

  test('se puede pagar en partes hasta completar la deuda, y no más', async () => {
    expect((await pagar(tB, { a_usuario_id: idA, monto: 20 })).status).toBe(201);
    expect((await pagar(tB, { a_usuario_id: idA, monto: 41.33 })).status).toBe(201);
    const r = await pagar(tB, { a_usuario_id: idA, monto: 0.01 });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/No hay saldo pendiente/);
  });

  test('si todos pagan, todos quedan en cero y no hay transferencias', async () => {
    await pagar(tB, { a_usuario_id: idA, monto: 61.33 });
    await pagar(tC, { a_usuario_id: idA, monto: 61.33 });
    const s = await saldos();
    s.saldos.forEach((x: { neto: number }) => expect(x.neto).toBe(0));
    expect(s.transferencias).toEqual([]);
  });

  test('un pago mayor a lo que se debe -> 400 con el máximo en el mensaje y no se guarda', async () => {
    const r = await pagar(tB, { a_usuario_id: idA, monto: 61.34 });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('El pago no puede ser mayor a lo que se debe: máximo $61.33.');
    const [filas] = await db.query('SELECT COUNT(*) AS n FROM pagos WHERE viaje_id = ?', [viajeId]);
    expect((filas as { n: number }[])[0].n).toBe(0);
  });

  test('quien no debe nada no puede pagar (Ana es a quien le deben)', async () => {
    expect((await pagar(tA, { a_usuario_id: idB, monto: 10 })).status).toBe(400);
  });

  test('no se le puede pagar a alguien a quien no le deben (Beto a Cami)', async () => {
    expect((await pagar(tB, { a_usuario_id: idC, monto: 10 })).status).toBe(400);
  });

  test('no se puede pagar a uno mismo -> 400', async () => {
    const r = await pagar(tB, { a_usuario_id: idB, monto: 10 });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('No puedes registrar un pago a ti mismo.');
  });

  test('no se le puede pagar a alguien que no participa en el viaje ni a un usuario inexistente -> 400', async () => {
    expect((await pagar(tB, { a_usuario_id: idD, monto: 10 })).status).toBe(400);
    expect((await pagar(tB, { a_usuario_id: 999999, monto: 10 })).status).toBe(400);
  });

  test('quien paga es siempre quien tiene la sesión, aunque se mande otro de_usuario_id', async () => {
    const r = await pagar(tB, { a_usuario_id: idA, monto: 10, de_usuario_id: idC, viaje_id: 1 });
    expect(r.status).toBe(201);
    expect(r.body.de_usuario_id).toBe(idB);
    const [filas] = await db.query('SELECT viaje_id, de_usuario_id FROM pagos WHERE id = ?', [r.body.id]);
    expect((filas as { viaje_id: number; de_usuario_id: number }[])[0]).toEqual({ viaje_id: viajeId, de_usuario_id: idB });
  });

  test.each([
    ['monto en cero', { a_usuario_id: 1, monto: 0 }],
    ['monto negativo', { a_usuario_id: 1, monto: -5 }],
    ['monto con 3 decimales', { a_usuario_id: 1, monto: 1.005 }],
    ['sin monto', { a_usuario_id: 1 }],
    ['sin a quién pagarle', { monto: 10 }],
  ])('rechaza %s -> 400 con mensaje claro', async (_nombre, cuerpo) => {
    const r = await pagar(tB, { ...cuerpo, a_usuario_id: 'a_usuario_id' in cuerpo ? idA : undefined });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Revisa los datos que escribiste.');
  });

  test('dos pagos al mismo tiempo (doble clic): solo uno se registra y no se paga de más', async () => {
    const respuestas = await Promise.all(Array.from({ length: 6 }, () => pagar(tB, { a_usuario_id: idA, monto: 61.33 })));
    const codigos = respuestas.map((r) => r.status).sort();
    expect(codigos.filter((c) => c === 201)).toHaveLength(1);
    expect(codigos.filter((c) => c === 400)).toHaveLength(5);
    expect(neto(await saldos(), idB)).toBe(0);
    const [filas] = await db.query('SELECT COUNT(*) AS n FROM pagos WHERE viaje_id = ?', [viajeId]);
    expect((filas as { n: number }[])[0].n).toBe(1);
  });

  test('los pagos de un viaje no afectan los saldos de otro', async () => {
    await pagar(tB, { a_usuario_id: idA, monto: 61.33 });
    const otro = (await request(app).post('/api/viajes').set(auth(tB)).send(viaje)).body.id;
    const s = (await request(app).get(`/api/viajes/${otro}/saldos`).set(auth(tB))).body;
    expect(s.saldos).toHaveLength(1);
    expect(s.saldos[0].neto).toBe(0);
  });

  test('restricciones de acceso: sin sesión 401, ajeno 403, inexistente 404, id inválido 400', async () => {
    expect((await request(app).post(url()).send({ a_usuario_id: idA, monto: 10 })).status).toBe(401);
    expect((await pagar(tD, { a_usuario_id: idA, monto: 10 })).status).toBe(403);
    expect((await pagar(tB, { a_usuario_id: idA, monto: 10 }, 99999)).status).toBe(404);
    expect((await request(app).post('/api/viajes/abc/pagos').set(auth(tB)).send({ a_usuario_id: idA, monto: 10 })).status).toBe(400);
  });
});
