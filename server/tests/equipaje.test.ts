process.env.NODE_ENV = 'test';
import request from 'supertest';
import app from '../src/app';
import db from '../src/config/db';

const A = { nombre: 'Ana', correo: 'ana.eq@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto.eq@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami.eq@test.com', contrasena: 'clave1234' };
const viajeBase = {
  nombre: 'Kioto',
  destino: 'Japón',
  fecha_inicio: '2026-10-12',
  fecha_fin: '2026-10-24',
  presupuesto_total: '3200.00',
};

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const registrar = async (u: object): Promise<string> =>
  (await request(app).post('/api/auth/registro').send(u)).body.token;

let tA = '';
let tB = '';
let tC = '';
let viajeId = 0;
let idB = 0;
let idC = 0;

beforeAll(async () => {
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  for (const t of ['items_equipaje', 'participantes_viaje', 'viajes', 'usuarios']) {
    await db.query(`TRUNCATE TABLE ${t}`);
  }
  await db.query('SET FOREIGN_KEY_CHECKS=1');
  [tA, tB, tC] = [await registrar(A), await registrar(B), await registrar(C)];
  const r = await request(app).post('/api/viajes').set(auth(tA)).send(viajeBase);
  viajeId = r.body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
  const detalle = await request(app).get(`/api/viajes/${viajeId}`).set(auth(tA));
  idB = detalle.body.participantes.find((p: { correo: string }) => p.correo === B.correo).id;
  const usuariosRows = await db.query('SELECT id FROM usuarios WHERE correo = ?', [C.correo]) as unknown as Array<Array<{ id: number }>>;
  idC = usuariosRows[0][0]?.id ?? 0;
});

afterAll(async () => {
  await db.end();
});

describe('Equipaje del viaje (HU-13)', () => {
  const baseUrl = () => `/api/viajes/${viajeId}/equipaje`;

  test('sin sesión devuelve 401', async () => {
    expect((await request(app).get(baseUrl())).status).toBe(401);
    expect((await request(app).post(baseUrl()).send({ nombre: 'Adaptador' })).status).toBe(401);
  });

  test('usuario que no participa devuelve 403 y viaje inexistente devuelve 404', async () => {
    expect((await request(app).get(baseUrl()).set(auth(tC))).status).toBe(403);
    expect((await request(app).get('/api/viajes/99999/equipaje').set(auth(tA))).status).toBe(404);
    expect((await request(app).get('/api/viajes/abc/equipaje').set(auth(tA))).status).toBe(400);
  });

  test('crea ítem, cambia estado listo con PATCH, lista y elimina con DELETE', async () => {
    const creado = await request(app).post(baseUrl()).set(auth(tA)).send({
      nombre: 'Bloqueador solar',
      asignado_a: idB,
    });
    expect(creado.status).toBe(201);
    expect(creado.body.listo).toBe(false);
    expect(creado.body.asignado_a).toEqual({ id: idB, nombre: 'Beto' });

    const itemId = creado.body.id;
    const marcado = await request(app).patch(`${baseUrl()}/${itemId}`).set(auth(tB)).send({ listo: true });
    expect(marcado.status).toBe(200);
    expect(marcado.body.listo).toBe(true);

    const desmarcado = await request(app).patch(`${baseUrl()}/${itemId}`).set(auth(tB)).send({ listo: false });
    expect(desmarcado.status).toBe(200);
    expect(desmarcado.body.listo).toBe(false);

    const lista = await request(app).get(baseUrl()).set(auth(tA));
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);

    const borrado = await request(app).delete(`${baseUrl()}/${itemId}`).set(auth(tA));
    expect(borrado.status).toBe(204);
    expect((await request(app).patch(`${baseUrl()}/${itemId}`).set(auth(tA)).send({ listo: true })).status).toBe(404);
  });

  test('rechaza nombre vacío, listo no booleano o asignado fuera del viaje', async () => {
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({ nombre: '' })).status).toBe(400);
    if (idC) {
      expect((await request(app).post(baseUrl()).set(auth(tA)).send({ nombre: 'Paraguas', asignado_a: idC })).status).toBe(400);
    }
    const creado = await request(app).post(baseUrl()).set(auth(tA)).send({ nombre: 'Mochila' });
    expect((await request(app).patch(`${baseUrl()}/${creado.body.id}`).set(auth(tA)).send({ listo: 'si' })).status).toBe(400);
  });
});
