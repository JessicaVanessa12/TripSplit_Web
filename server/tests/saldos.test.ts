process.env.NODE_ENV = 'test';
import { app, db, auth, resetDb, request } from './helpers';

// HU-11: saldos y transferencias sugeridas
const A = { nombre: 'Ana', correo: 'ana@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami@test.com', contrasena: 'clave1234' };
const D = { nombre: 'Dani', correo: 'dani@test.com', contrasena: 'clave1234' };
const viaje = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.00' };

let tA: string, tB: string, tC: string, tD: string;
let idA: number, idB: number, idC: number;
let viajeId: number;
const saldosUrl = (id = viajeId) => `/api/viajes/${id}/saldos`;
const gasto = (token: string, extra: object) => request(app).post(`/api/viajes/${viajeId}/gastos`).set(auth(token)).send({
  descripcion: 'Gasto', monto: 100, categoria: 'otros', fecha: '2026-10-13', pagado_por: idA, participantes: [idA, idB, idC], ...extra,
});
const neto = (cuerpo: { saldos: { usuario_id: number; neto: number }[] }, id: number) => cuerpo.saldos.find((s) => s.usuario_id === id)!.neto;
const sumaCentavos = (cuerpo: { saldos: { neto: number }[] }) => cuerpo.saldos.reduce((s, x) => s + Math.round(x.neto * 100), 0);

beforeAll(async () => {
  await resetDb();
  const reg = async (u: typeof A) => (await request(app).post('/api/auth/registro').send(u)).body;
  const [a, b, c, d] = [await reg(A), await reg(B), await reg(C), await reg(D)];
  [tA, tB, tC, tD] = [a.token, b.token, c.token, d.token];
  [idA, idB, idC] = [a.usuario.id, b.usuario.id, c.usuario.id];
});
afterAll(() => db.end());

beforeEach(async () => {
  // cada prueba empieza con un viaje nuevo: Ana es organizadora, Beto y Cami participan y Dani no está
  await db.query('DELETE FROM pagos');
  await db.query('DELETE FROM gastos');
  viajeId = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: C.correo });
});

describe('Ver saldos (HU-11)', () => {
  test('un viaje sin gastos muestra a todos en cero y sin transferencias', async () => {
    const r = await request(app).get(saldosUrl()).set(auth(tA));
    expect(r.status).toBe(200);
    expect(r.body.saldos).toHaveLength(3);
    r.body.saldos.forEach((s: { pagado: number; debe: number; neto: number }) => expect(s).toMatchObject({ pagado: 0, debe: 0, neto: 0 }));
    expect(r.body.transferencias).toEqual([]);
  });

  test('un gasto pagado por Ana y dividido entre los tres', async () => {
    await gasto(tA, { monto: 184 });
    const r = await request(app).get(saldosUrl()).set(auth(tB));
    expect(r.status).toBe(200);
    expect(r.body.saldos).toEqual([
      { usuario_id: idA, nombre: 'Ana', pagado: 184, debe: 61.34, neto: 122.66 },
      { usuario_id: idB, nombre: 'Beto', pagado: 0, debe: 61.33, neto: -61.33 },
      { usuario_id: idC, nombre: 'Cami', pagado: 0, debe: 61.33, neto: -61.33 },
    ]);
    expect(r.body.transferencias).toEqual([
      { de: { id: idB, nombre: 'Beto' }, a: { id: idA, nombre: 'Ana' }, monto: 61.33 },
      { de: { id: idC, nombre: 'Cami' }, a: { id: idA, nombre: 'Ana' }, monto: 61.33 },
    ]);
  });

  test('con varios gastos la suma de los saldos sigue siendo 0', async () => {
    await gasto(tA, { monto: 184 });
    await gasto(tB, { monto: 90, pagado_por: idB });
    await gasto(tC, { monto: 33.33, pagado_por: idC, participantes: [idA, idC] });
    const r = await request(app).get(saldosUrl()).set(auth(tA));
    expect(sumaCentavos(r.body)).toBe(0);
    expect(r.body.transferencias.length).toBeLessThanOrEqual(2);
  });

  test('un pago de liquidación se descuenta de los saldos', async () => {
    await gasto(tA, { monto: 184 });
    await db.query('INSERT INTO pagos (viaje_id, de_usuario_id, a_usuario_id, monto, fecha) VALUES (?, ?, ?, ?, CURDATE())', [viajeId, idB, idA, 61.33]);
    const r = await request(app).get(saldosUrl()).set(auth(tA));
    expect(neto(r.body, idB)).toBe(0);
    expect(neto(r.body, idA)).toBe(61.33);
    expect(r.body.transferencias).toEqual([
      { de: { id: idC, nombre: 'Cami' }, a: { id: idA, nombre: 'Ana' }, monto: 61.33 },
    ]);
  });

  test('si todos pagan lo que deben, ya no hay transferencias pendientes', async () => {
    await gasto(tA, { monto: 184 });
    await db.query('INSERT INTO pagos (viaje_id, de_usuario_id, a_usuario_id, monto, fecha) VALUES (?, ?, ?, ?, CURDATE()), (?, ?, ?, ?, CURDATE())',
      [viajeId, idB, idA, 61.33, viajeId, idC, idA, 61.33]);
    const r = await request(app).get(saldosUrl()).set(auth(tA));
    r.body.saldos.forEach((s: { neto: number }) => expect(s.neto).toBe(0));
    expect(r.body.transferencias).toEqual([]);
  });

  test('al eliminar un gasto los saldos se recalculan', async () => {
    const id = (await gasto(tA, { monto: 184 })).body.id;
    await request(app).delete(`/api/viajes/${viajeId}/gastos/${id}`).set(auth(tA));
    const r = await request(app).get(saldosUrl()).set(auth(tA));
    r.body.saldos.forEach((s: { neto: number }) => expect(s.neto).toBe(0));
  });

  test('no se mezclan los gastos de distintos viajes', async () => {
    await gasto(tA, { monto: 184 });
    const otro = (await request(app).post('/api/viajes').set(auth(tB)).send(viaje)).body.id;
    const r = await request(app).get(saldosUrl(otro)).set(auth(tB));
    expect(r.body.saldos).toHaveLength(1);
    expect(r.body.saldos[0].neto).toBe(0);
  });

  test('restricciones de acceso: sin sesión 401, ajeno 403, inexistente 404, id inválido 400', async () => {
    expect((await request(app).get(saldosUrl())).status).toBe(401);
    expect((await request(app).get(saldosUrl()).set(auth(tD))).status).toBe(403);
    expect((await request(app).get(saldosUrl(99999)).set(auth(tA))).status).toBe(404);
    expect((await request(app).get('/api/viajes/abc/saldos').set(auth(tA))).status).toBe(400);
  });

  test('cualquier participante puede ver los saldos, no solo el organizador', async () => {
    await gasto(tA, { monto: 60 });
    expect((await request(app).get(saldosUrl()).set(auth(tC))).status).toBe(200);
  });
});
