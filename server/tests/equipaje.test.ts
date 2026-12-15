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

  test('crea y edita el detalle con POST/PUT; PATCH conserva el estado y DELETE elimina', async () => {
    const creado = await request(app).post(baseUrl()).set(auth(tA)).send({
      nombre: 'Bloqueador solar',
      tipo: 'compartido',
      categoria: 'cuidado personal',
      prioridad: 'alta',
      asignado_a: idB,
    });
    expect(creado.status).toBe(201);
    expect(creado.body.listo).toBe(false);
    expect(creado.body).toMatchObject({
      tipo: 'compartido',
      categoria: 'cuidado personal',
      prioridad: 'alta',
    });
    expect(creado.body.asignado_a).toEqual({ id: idB, nombre: 'Beto' });

    const itemId = creado.body.id;
    const detalleActualizado = await request(app).put(`${baseUrl()}/${itemId}`).set(auth(tB)).send({
      nombre: 'Bloqueador solar SPF 50',
      tipo: 'personal',
      categoria: 'cuidado personal',
      prioridad: 'media',
    });
    expect(detalleActualizado.status).toBe(200);
    expect(detalleActualizado.body).toMatchObject({
      nombre: 'Bloqueador solar SPF 50',
      tipo: 'personal',
      categoria: 'cuidado personal',
      prioridad: 'media',
      asignado_a: { id: creado.body.creado_por, nombre: 'Ana' },
      listo: false,
    });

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

  test('asigna automáticamente los artículos personales a quien los crea', async () => {
    const personal = await request(app).post(baseUrl()).set(auth(tB)).send({
      nombre: 'Pasaporte',
      tipo: 'personal',
      categoria: 'documentos',
      prioridad: 'alta',
    });
    expect(personal.status).toBe(201);
    expect(personal.body.asignado_a).toEqual({ id: personal.body.creado_por, nombre: 'Beto' });

    const compartido = await request(app).post(baseUrl()).set(auth(tA)).send({
      nombre: 'Botiquín',
      tipo: 'compartido',
    });
    expect(compartido.status).toBe(201);
    expect(compartido.body.asignado_a).toBeNull();
  });

  test('el resumen cuenta artículos listos y pendientes y recalcula el porcentaje', async () => {
    await db.query('DELETE FROM items_equipaje');
    expect((await request(app).get(`${baseUrl()}/resumen`).set(auth(tA))).body)
      .toEqual({ total: 0, listos: 0, pendientes: 0, porcentaje: 0 });
    const personal = await request(app).post(baseUrl()).set(auth(tA)).send({
      nombre: 'Pasaporte',
      tipo: 'personal',
    });
    const compartido = await request(app).post(baseUrl()).set(auth(tA)).send({
      nombre: 'Botiquín',
      tipo: 'compartido',
    });
    await request(app).patch(`${baseUrl()}/${personal.body.id}`).set(auth(tA)).send({ listo: true });

    const resumen = await request(app).get(`${baseUrl()}/resumen`).set(auth(tB));
    expect(resumen.status).toBe(200);
    expect(resumen.body).toEqual({ total: 2, listos: 1, pendientes: 1, porcentaje: 50 });
    expect(compartido.status).toBe(201);
  });

  test('rechaza nombre vacío, listo no booleano o asignado fuera del viaje', async () => {
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({ nombre: '' })).status).toBe(400);
    if (idC) {
      expect((await request(app).post(baseUrl()).set(auth(tA)).send({ nombre: 'Paraguas', asignado_a: idC })).status).toBe(400);
    }
    const creado = await request(app).post(baseUrl()).set(auth(tA)).send({ nombre: 'Mochila' });
    expect((await request(app).patch(`${baseUrl()}/${creado.body.id}`).set(auth(tA)).send({ listo: 'si' })).status).toBe(400);
    expect((await request(app).put(`${baseUrl()}/${creado.body.id}`).set(auth(tA)).send({
      nombre: 'Mochila', tipo: 'grupal',
    })).status).toBe(400);
    expect((await request(app).put(`${baseUrl()}/${creado.body.id}`).set(auth(tA)).send({
      nombre: 'Mochila', tipo: 'compartido', categoria: 'general', prioridad: 'urgente',
    })).status).toBe(400);
    expect((await request(app).put(`${baseUrl()}/${creado.body.id}`).set(auth(tA)).send({
      nombre: 'Mochila',
      tipo: 'compartido',
      categoria: 'general',
      prioridad: 'media',
      asignado_a: idC,
    })).status).toBe(400);
  });
});
