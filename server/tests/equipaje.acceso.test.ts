process.env.NODE_ENV = 'test';
import { app, auth, db, request, resetDb } from './helpers';

// Equipaje (HU-13): acceso, viajes ajenos y validación de entradas.
// Complementa tests/equipaje.test.ts, que cubre el flujo exitoso.
const A = { nombre: 'Ana', correo: 'ana.eqa@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto.eqa@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami.eqa@test.com', contrasena: 'clave1234' };
const viaje = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.00' };

let tA = '';
let tB = '';
let tC = '';
let idB = 0;
let idC = 0;
let viajeId = 0;

const url = (id: number = viajeId) => `/api/viajes/${id}/equipaje`;
const registrar = async (u: object): Promise<{ token: string; id: number }> => {
  const r = await request(app).post('/api/auth/registro').send(u);
  return { token: r.body.token, id: r.body.usuario.id };
};
const crearItem = async (token: string, cuerpo: object = { nombre: 'Pasaporte' }, id: number = viajeId) =>
  (await request(app).post(url(id)).set(auth(token)).send(cuerpo)).body;

beforeAll(async () => {
  await resetDb();
  const [a, b, c] = [await registrar(A), await registrar(B), await registrar(C)];
  [tA, tB, tC] = [a.token, b.token, c.token];
  [idB, idC] = [b.id, c.id];
});
afterAll(() => db.end());

beforeEach(async () => {
  // cada prueba empieza con un viaje nuevo y sin ítems: Ana organiza, Beto participa y Cami no está
  await db.query('DELETE FROM items_equipaje');
  viajeId = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
});

describe('Equipaje: acceso', () => {
  test('sin sesión, las rutas de lista, resumen, creación, edición, estado y borrado devuelven 401', async () => {
    const item = await crearItem(tA);
    expect((await request(app).get(url())).status).toBe(401);
    expect((await request(app).get(`${url()}/resumen`)).status).toBe(401);
    expect((await request(app).post(url()).send({ nombre: 'Mochila' })).status).toBe(401);
    expect((await request(app).put(`${url()}/${item.id}`).send({ nombre: 'Mochila' })).status).toBe(401);
    expect((await request(app).patch(`${url()}/${item.id}`).send({ listo: true })).status).toBe(401);
    expect((await request(app).delete(`${url()}/${item.id}`)).status).toBe(401);
  });

  test('quien no participa recibe 403 en las rutas y no cambia nada', async () => {
    const item = await crearItem(tA);
    expect((await request(app).get(url()).set(auth(tC))).status).toBe(403);
    expect((await request(app).get(`${url()}/resumen`).set(auth(tC))).status).toBe(403);
    expect((await request(app).post(url()).set(auth(tC)).send({ nombre: 'Intruso' })).status).toBe(403);
    expect((await request(app).put(`${url()}/${item.id}`).set(auth(tC)).send({ nombre: 'Intruso' })).status).toBe(403);
    expect((await request(app).patch(`${url()}/${item.id}`).set(auth(tC)).send({ listo: true })).status).toBe(403);
    expect((await request(app).delete(`${url()}/${item.id}`).set(auth(tC))).status).toBe(403);

    const lista = await request(app).get(url()).set(auth(tA));
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].listo).toBe(false);
  });

  test('un viaje inexistente devuelve 404 en las rutas', async () => {
    expect((await request(app).get(url(99999)).set(auth(tA))).status).toBe(404);
    expect((await request(app).get(`${url(99999)}/resumen`).set(auth(tA))).status).toBe(404);
    expect((await request(app).post(url(99999)).set(auth(tA)).send({ nombre: 'Mochila' })).status).toBe(404);
    expect((await request(app).put(`${url(99999)}/1`).set(auth(tA)).send({ nombre: 'Mochila' })).status).toBe(404);
    expect((await request(app).patch(`${url(99999)}/1`).set(auth(tA)).send({ listo: true })).status).toBe(404);
    expect((await request(app).delete(`${url(99999)}/1`).set(auth(tA))).status).toBe(404);
  });

  test('un id de ítem mal escrito devuelve 400', async () => {
    expect((await request(app).put(`${url()}/abc`).set(auth(tA)).send({ nombre: 'Mochila' })).status).toBe(400);
    expect((await request(app).patch(`${url()}/abc`).set(auth(tA)).send({ listo: true })).status).toBe(400);
    expect((await request(app).delete(`${url()}/0`).set(auth(tA))).status).toBe(400);
    expect((await request(app).delete(`${url()}/1;DROP`).set(auth(tA))).status).toBe(400);
  });

  test('un ítem que no existe devuelve 404 al marcar y al borrar', async () => {
    expect((await request(app).put(`${url()}/99999`).set(auth(tA)).send({ nombre: 'Mochila' })).status).toBe(404);
    expect((await request(app).patch(`${url()}/99999`).set(auth(tA)).send({ listo: true })).status).toBe(404);
    expect((await request(app).delete(`${url()}/99999`).set(auth(tA))).status).toBe(404);
  });

  test('no se puede marcar ni borrar un ítem de otro viaje usando este viaje', async () => {
    const otroViaje = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
    const ajeno = await crearItem(tA, { nombre: 'Solo del otro viaje' }, otroViaje);

    expect((await request(app).put(`${url()}/${ajeno.id}`).set(auth(tA)).send({ nombre: 'Intento editar' })).status).toBe(404);
    expect((await request(app).patch(`${url()}/${ajeno.id}`).set(auth(tA)).send({ listo: true })).status).toBe(404);
    expect((await request(app).delete(`${url()}/${ajeno.id}`).set(auth(tA))).status).toBe(404);

    const lista = await request(app).get(url(otroViaje)).set(auth(tA));
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].listo).toBe(false);
  });

  test('cualquier participante puede marcar y borrar los ítems del viaje', async () => {
    const item = await crearItem(tA);
    const marcado = await request(app).patch(`${url()}/${item.id}`).set(auth(tB)).send({ listo: true });
    expect(marcado.status).toBe(200);
    expect(marcado.body.listo).toBe(true);
    expect((await request(app).delete(`${url()}/${item.id}`).set(auth(tB))).status).toBe(204);
  });
});

describe('Equipaje: validación de entradas', () => {
  const nombresInvalidos: [string, object][] = [
    ['nombre vacío', { nombre: '' }],
    ['nombre solo con espacios', { nombre: '   ' }],
    ['nombre de más de 120 caracteres', { nombre: 'a'.repeat(121) }],
    ['nombre ausente', {}],
  ];

  test.each(nombresInvalidos)('rechaza %s con 400 y la lista de errores', async (_nombre, cuerpo) => {
    const r = await request(app).post(url()).set(auth(tA)).send(cuerpo);
    expect(r.status).toBe(400);
    expect(r.body.detalles.length).toBeGreaterThan(0);
  });

  test.each([['abc'], [0], [-3], [1.5]])('rechaza asignado_a = %p con 400', async (asignado) => {
    const r = await request(app).post(url()).set(auth(tA)).send({ nombre: 'Mochila', asignado_a: asignado });
    expect(r.status).toBe(400);
  });

  test('asignar a alguien que no participa en el viaje devuelve 400', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send({ nombre: 'Paraguas', asignado_a: idC });
    expect(r.status).toBe(400);
    expect((await request(app).get(url()).set(auth(tA))).body).toHaveLength(0);
  });

  test('asignar a un participante devuelve su id y nombre', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send({ nombre: 'Botiquín', asignado_a: idB });
    expect(r.status).toBe(201);
    expect(r.body.asignado_a).toEqual({ id: idB, nombre: 'Beto' });
    expect(r.body.listo).toBe(false);
  });

  test('sin asignado_a, con null o con texto vacío el ítem queda sin asignar', async () => {
    for (const cuerpo of [{ nombre: 'Uno' }, { nombre: 'Dos', asignado_a: null }, { nombre: 'Tres', asignado_a: '' }]) {
      const r = await request(app).post(url()).set(auth(tA)).send(cuerpo);
      expect(r.status).toBe(201);
      expect(r.body.asignado_a).toBeNull();
    }
  });

  test.each([['si'], [1], ['true'], [null]])('PATCH con listo = %p devuelve 400', async (valor) => {
    const item = await crearItem(tA);
    const r = await request(app).patch(`${url()}/${item.id}`).set(auth(tA)).send({ listo: valor });
    expect(r.status).toBe(400);
  });

  test('PATCH sin el campo listo devuelve 400', async () => {
    const item = await crearItem(tA);
    expect((await request(app).patch(`${url()}/${item.id}`).set(auth(tA)).send({})).status).toBe(400);
  });

  test('quita las etiquetas HTML del nombre', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send({ nombre: '<b>Cargador</b>' });
    expect(r.status).toBe(201);
    expect(r.body.nombre).toBe('Cargador');
  });

  test('un viaje sin ítems devuelve una lista vacía y los ítems salen en orden de creación', async () => {
    expect((await request(app).get(url()).set(auth(tA))).body).toEqual([]);
    const uno = await crearItem(tA, { nombre: 'Uno' });
    const dos = await crearItem(tA, { nombre: 'Dos' });
    const lista = await request(app).get(url()).set(auth(tA));
    expect(lista.body.map((i: { id: number }) => i.id)).toEqual([uno.id, dos.id]);
  });
});
