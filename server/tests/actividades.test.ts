process.env.NODE_ENV = 'test';
import { app, auth, db, registrar, request, resetDb } from './helpers';

const A = { nombre: 'Ana', correo: 'ana.act@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto.act@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami.act@test.com', contrasena: 'clave1234' };
const viajeBase = {
  nombre: 'Kioto',
  destino: 'Japón',
  fecha_inicio: '2026-10-12',
  fecha_fin: '2026-10-24',
  presupuesto_total: '3200.00',
};

let tA = '';
let tB = '';
let tC = '';
let viajeId = 0;
let idB = 0;
let idC = 0;

beforeAll(async () => {
  await resetDb();
  [tA, tB, tC] = [await registrar(A), await registrar(B), await registrar(C)];
  const r = await request(app).post('/api/viajes').set(auth(tA)).send(viajeBase);
  viajeId = r.body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
  const [usuarios] = await db.query('SELECT id, correo FROM usuarios WHERE correo IN (?, ?)', [B.correo, C.correo]);
  const filas = usuarios as { id: number; correo: string }[];
  idB = filas.find((u) => u.correo === B.correo)!.id;
  idC = filas.find((u) => u.correo === C.correo)!.id;
});

afterAll(async () => {
  await db.end();
});

describe('Actividades del itinerario (HU-07, HU-09)', () => {
  const baseUrl = () => `/api/viajes/${viajeId}/actividades`;

  test('sin sesión devuelve 401', async () => {
    expect((await request(app).get(baseUrl())).status).toBe(401);
    expect((await request(app).post(baseUrl()).send({ titulo: 'Templo', fecha: '2026-10-14', hora: '10:00' })).status).toBe(401);
  });

  test('usuario que no participa devuelve 403 y viaje inexistente devuelve 404', async () => {
    expect((await request(app).get(baseUrl()).set(auth(tC))).status).toBe(403);
    expect((await request(app).get('/api/viajes/99999/actividades').set(auth(tA))).status).toBe(404);
    expect((await request(app).get('/api/viajes/abc/actividades').set(auth(tA))).status).toBe(400);
  });

  test('crea, lista ordenado por fecha y hora, edita y borra actividad', async () => {
    const rTarde = await request(app).post(baseUrl()).set(auth(tA)).send({
      titulo: 'Cena en Gion',
      descripcion: 'Ramen',
      lugar: 'Gion',
      categoria: 'cena',
      fecha: '2026-10-14',
      hora: '20:00',
      hora_fin: '21:30',
      costo_estimado: '45.50',
      responsable_id: idB,
    });
    expect(rTarde.status).toBe(201);
    expect(rTarde.body).toMatchObject({
      categoria: 'cena',
      hora_fin: '21:30',
      costo_estimado: 45.5,
      responsable: { id: idB, nombre: 'Beto' },
    });

    const rManana = await request(app).post(baseUrl()).set(auth(tB)).send({
      titulo: 'Mercado Nishiki',
      fecha: '2026-10-14',
      hora: '09:00',
    });
    expect(rManana.status).toBe(201);
    expect(rManana.body).toMatchObject({
      categoria: 'general',
      hora_fin: null,
      costo_estimado: null,
      responsable: null,
    });

    const lista = await request(app).get(baseUrl()).set(auth(tB));
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(2);
    expect(lista.body[0].titulo).toBe('Mercado Nishiki');
    expect(lista.body[1].titulo).toBe('Cena en Gion');

    const actId = rManana.body.id;
    const editada = await request(app).put(`${baseUrl()}/${actId}`).set(auth(tB)).send({
      titulo: 'Mercado Nishiki temprano',
      lugar: 'Nakagyo',
      categoria: 'mercado',
      fecha: '2026-10-15',
      hora: '08:30',
      hora_fin: '09:45',
      costo_estimado: 25,
      responsable_id: idB,
    });
    expect(editada.status).toBe(200);
    expect(editada.body).toMatchObject({
      titulo: 'Mercado Nishiki temprano',
      categoria: 'mercado',
      hora_fin: '09:45',
      costo_estimado: 25,
      responsable: { id: idB, nombre: 'Beto' },
    });

    const borrada = await request(app).delete(`${baseUrl()}/${actId}`).set(auth(tA));
    expect(borrada.status).toBe(204);
    expect((await request(app).get(`${baseUrl()}/${actId}`).set(auth(tA))).status).toBe(404);
  });

  test('rechaza entradas inválidas o fecha fuera del rango del viaje', async () => {
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({ titulo: '', fecha: '2026-10-14', hora: '10:00' })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({ titulo: 'Paseo', fecha: '2026-10-14', hora: '25:99' })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({ titulo: 'Paseo', fecha: '2026-02-30', hora: '10:00' })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({
      titulo: 'Paseo', fecha: '2026-10-14', hora: '10:00', categoria: 'x'.repeat(41),
    })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({
      titulo: 'Paseo', fecha: '2026-10-14', hora: '10:00', hora_fin: '10:00',
    })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({
      titulo: 'Paseo', fecha: '2026-10-14', hora: '10:00', costo_estimado: '3.456',
    })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({
      titulo: 'Paseo', fecha: '2026-10-14', hora: '10:00', responsable_id: idC,
    })).status).toBe(400);
    const existente = await request(app).post(baseUrl()).set(auth(tA)).send({
      titulo: 'Paseo', fecha: '2026-10-14', hora: '10:00',
    });
    expect((await request(app).put(`${baseUrl()}/${existente.body.id}`).set(auth(tA)).send({
      titulo: 'Paseo', fecha: '2026-10-14', hora: '10:00', responsable_id: idC,
    })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({ titulo: 'Fuera de fecha', fecha: '2026-10-01', hora: '10:00' })).status).toBe(400);
    expect((await request(app).post(baseUrl()).set(auth(tA)).send({ titulo: 'Después del viaje', fecha: '2026-10-30', hora: '10:00' })).status).toBe(400);
  });
});
