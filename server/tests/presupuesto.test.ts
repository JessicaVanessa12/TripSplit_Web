process.env.NODE_ENV = 'test';
import { app, db, auth, resetDb, request } from './helpers';

// HU-14: presupuesto del viaje
const A = { nombre: 'Ana', correo: 'ana@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto@test.com', contrasena: 'clave1234' };
const D = { nombre: 'Dani', correo: 'dani@test.com', contrasena: 'clave1234' };
const viaje = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.00' };

let tA: string, tB: string, tD: string;
let idA: number, idB: number;
let viajeId: number;
const url = (id = viajeId) => `/api/viajes/${id}/presupuesto`;
const presupuesto = async (token = tA) => (await request(app).get(url()).set(auth(token))).body;
const gasto = (monto: number, categoria: string) => request(app).post(`/api/viajes/${viajeId}/gastos`).set(auth(tA)).send({
  descripcion: `Gasto de ${categoria}`, monto, categoria, fecha: '2026-10-13', pagado_por: idA, participantes: [idA, idB],
});
const total = (cuerpo: { por_categoria: { categoria: string; total: number }[] }, categoria: string) => cuerpo.por_categoria.find((c) => c.categoria === categoria)!.total;

beforeAll(async () => {
  await resetDb();
  const reg = async (u: typeof A) => (await request(app).post('/api/auth/registro').send(u)).body;
  const [a, b, d] = [await reg(A), await reg(B), await reg(D)];
  [tA, tB, tD] = [a.token, b.token, d.token];
  [idA, idB] = [a.usuario.id, b.usuario.id];
});
afterAll(() => db.end());

beforeEach(async () => {
  // cada prueba empieza con un viaje nuevo de 3200 donde participan Ana y Beto (Dani no está)
  viajeId = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
});

describe('Presupuesto del viaje (HU-14)', () => {
  test('un viaje sin gastos tiene todo el presupuesto disponible', async () => {
    const r = await request(app).get(url()).set(auth(tA));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({
      total: 3200, gastado: 0, restante: 3200, porcentaje: 0, excedido: false,
      cantidad_participantes: 2, cuota_por_persona: 1600, gastado_por_persona: 0, estado: 'normal',
      por_categoria: [
        { categoria: 'hospedaje', total: 0 }, { categoria: 'transporte', total: 0 },
        { categoria: 'comida', total: 0 }, { categoria: 'otros', total: 0 },
      ],
    });
  });

  test('suma lo gastado por categoría y calcula lo que queda y el porcentaje', async () => {
    await gasto(950, 'hospedaje');
    await gasto(820, 'transporte');
    await gasto(440.5, 'comida');
    await gasto(200, 'otros');
    const r = await presupuesto(tB);
    expect(r).toEqual({
      total: 3200, gastado: 2410.5, restante: 789.5, porcentaje: 75.3, excedido: false,
      cantidad_participantes: 2, cuota_por_persona: 1600, gastado_por_persona: 1205.25, estado: 'normal',
      por_categoria: [
        { categoria: 'hospedaje', total: 950 }, { categoria: 'transporte', total: 820 },
        { categoria: 'comida', total: 440.5 }, { categoria: 'otros', total: 200 },
      ],
    });
  });

  test('calcula cuota y gasto promedio por participante y alerta desde 80%', async () => {
    await gasto(2560, 'comida');
    expect(await presupuesto()).toMatchObject({
      cantidad_participantes: 2,
      cuota_por_persona: 1600,
      gastado_por_persona: 1280,
      porcentaje: 80,
      excedido: false,
      estado: 'alerta',
    });
  });

  test('varios gastos de la misma categoría se suman', async () => {
    await gasto(10.1, 'comida');
    await gasto(20.2, 'comida');
    expect(total(await presupuesto(), 'comida')).toBe(30.3);
  });

  test('si se pasa del presupuesto sale excedido, con restante negativo', async () => {
    await gasto(3410.5, 'hospedaje');
    const r = await presupuesto();
    expect(r).toMatchObject({
      gastado: 3410.5, restante: -210.5, porcentaje: 106.6, excedido: true,
      cantidad_participantes: 2, cuota_por_persona: 1600, gastado_por_persona: 1705.25, estado: 'excedido',
    });
  });

  test('al eliminar un gasto el presupuesto se recalcula', async () => {
    const id = (await gasto(500, 'comida')).body.id;
    await request(app).delete(`/api/viajes/${viajeId}/gastos/${id}`).set(auth(tA));
    expect(await presupuesto()).toMatchObject({ gastado: 0, restante: 3200, porcentaje: 0 });
  });

  test('si el organizador edita el presupuesto del viaje, el resumen lo refleja', async () => {
    await gasto(1000, 'otros');
    await request(app).put(`/api/viajes/${viajeId}`).set(auth(tA)).send({ ...viaje, presupuesto_total: '800' });
    expect(await presupuesto()).toMatchObject({ total: 800, gastado: 1000, restante: -200, porcentaje: 125, excedido: true });
  });

  test('un viaje con presupuesto 0 no truena: 0% sin gastos y 100% con gastos', async () => {
    const cero = (await request(app).post('/api/viajes').set(auth(tA)).send({ ...viaje, presupuesto_total: '0' })).body.id;
    expect((await request(app).get(url(cero)).set(auth(tA))).body).toMatchObject({
      total: 0, porcentaje: 0, excedido: false, cantidad_participantes: 1,
      cuota_por_persona: 0, gastado_por_persona: 0, estado: 'normal',
    });
    await request(app).post(`/api/viajes/${cero}/gastos`).set(auth(tA)).send({
      descripcion: 'Café', monto: 5, categoria: 'comida', fecha: '2026-10-13', pagado_por: idA, participantes: [idA],
    });
    expect((await request(app).get(url(cero)).set(auth(tA))).body).toMatchObject({
      gastado: 5, porcentaje: 100, excedido: true, gastado_por_persona: 5, estado: 'excedido',
    });
  });

  test('no se mezclan los gastos de distintos viajes', async () => {
    await gasto(300, 'comida');
    const otro = (await request(app).post('/api/viajes').set(auth(tB)).send(viaje)).body.id;
    expect((await request(app).get(url(otro)).set(auth(tB))).body).toMatchObject({ gastado: 0, restante: 3200 });
  });

  test('cualquier participante lo puede ver, no solo el organizador', async () => {
    expect((await request(app).get(url()).set(auth(tB))).status).toBe(200);
  });

  test('restricciones de acceso: sin sesión 401, ajeno 403, inexistente 404, id inválido 400', async () => {
    expect((await request(app).get(url())).status).toBe(401);
    expect((await request(app).get(url()).set(auth(tD))).status).toBe(403);
    expect((await request(app).get(url(99999)).set(auth(tA))).status).toBe(404);
    expect((await request(app).get('/api/viajes/abc/presupuesto').set(auth(tA))).status).toBe(400);
  });
});
