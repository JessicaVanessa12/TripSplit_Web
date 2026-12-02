process.env.NODE_ENV = 'test';
import { app, db, auth, resetDb, registrar, request } from './helpers';

// HU-06: editar y eliminar viaje (solo el organizador)
const A = { nombre: 'Ana', correo: 'ana@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami@test.com', contrasena: 'clave1234' };
const viaje = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.00' };
const cambios = { nombre: 'Kioto y Tokio', destino: 'Japón', fecha_inicio: '2026-10-10', fecha_fin: '2026-10-30', presupuesto_total: '4100.50' };

let tA: string, tB: string, tC: string, viajeId: number;
const url = () => `/api/viajes/${viajeId}`;

beforeAll(async () => {
  await resetDb();
  [tA, tB, tC] = [await registrar(A), await registrar(B), await registrar(C)];
});
afterAll(() => db.end());

beforeEach(async () => {
  // cada prueba empieza con un viaje nuevo de Ana en el que participa Beto
  viajeId = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
  await request(app).post(`${url()}/participantes`).set(auth(tA)).send({ correo: B.correo });
});

describe('Editar viaje (HU-06)', () => {
  test('el organizador edita y el cambio se guarda -> 200', async () => {
    const r = await request(app).put(url()).set(auth(tA)).send(cambios);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ id: viajeId, nombre: 'Kioto y Tokio', fecha_inicio: '2026-10-10', fecha_fin: '2026-10-30', presupuesto_total: 4100.5 });
    const otra = await request(app).get(url()).set(auth(tA));
    expect(otra.body.nombre).toBe('Kioto y Tokio');
  });

  test('editar no cambia al organizador ni el código de invitación', async () => {
    const antes = (await request(app).get(url()).set(auth(tA))).body;
    const r = await request(app).put(url()).set(auth(tA)).send(cambios);
    expect(r.body.organizador_id).toBe(antes.organizador_id);
    expect(r.body.codigo_invitacion).toBe(antes.codigo_invitacion);
  });

  test('un participante que no es organizador -> 403 y no cambia nada', async () => {
    expect((await request(app).put(url()).set(auth(tB)).send(cambios)).status).toBe(403);
    expect((await request(app).get(url()).set(auth(tA))).body.nombre).toBe('Kioto');
  });

  test('alguien que no participa -> 403; viaje inexistente -> 404; id inválido -> 400', async () => {
    expect((await request(app).put(url()).set(auth(tC)).send(cambios)).status).toBe(403);
    expect((await request(app).put('/api/viajes/99999').set(auth(tA)).send(cambios)).status).toBe(404);
    expect((await request(app).put('/api/viajes/abc').set(auth(tA)).send(cambios)).status).toBe(400);
  });

  test('sin sesión -> 401', async () => {
    expect((await request(app).put(url()).send(cambios)).status).toBe(401);
  });

  test('datos inválidos -> 400 con mensaje claro', async () => {
    const r = await request(app).put(url()).set(auth(tA)).send({ ...cambios, fecha_fin: '2026-10-01' });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Revisa los datos que escribiste.');
    expect(r.body.detalles[0]).toMatch(/fecha de fin/);
    expect((await request(app).put(url()).set(auth(tA)).send({ ...cambios, presupuesto_total: '-5' })).status).toBe(400);
    expect((await request(app).put(url()).set(auth(tA)).send({})).status).toBe(400);
  });

  test('el texto con etiquetas HTML se limpia al guardar', async () => {
    const r = await request(app).put(url()).set(auth(tA)).send({ ...cambios, nombre: '<b>Viaje</b> <script>x</script>' });
    expect(r.status).toBe(200);
    expect(r.body.nombre).not.toMatch(/[<>]/);
  });
});

describe('Eliminar viaje (HU-06)', () => {
  test('el organizador elimina -> 204 y el viaje ya no existe', async () => {
    expect((await request(app).delete(url()).set(auth(tA))).status).toBe(204);
    expect((await request(app).get(url()).set(auth(tA))).status).toBe(404);
    expect((await request(app).get('/api/viajes').set(auth(tA))).body.find((v: { id: number }) => v.id === viajeId)).toBeUndefined();
  });

  test('al eliminar también se borran sus participantes', async () => {
    await request(app).delete(url()).set(auth(tA));
    const [filas] = await db.query('SELECT COUNT(*) AS n FROM participantes_viaje WHERE viaje_id = ?', [viajeId]);
    expect((filas as { n: number }[])[0].n).toBe(0);
  });

  test('un participante que no es organizador -> 403 y el viaje sigue', async () => {
    expect((await request(app).delete(url()).set(auth(tB))).status).toBe(403);
    expect((await request(app).get(url()).set(auth(tA))).status).toBe(200);
  });

  test('alguien que no participa -> 403; inexistente -> 404; sin sesión -> 401', async () => {
    expect((await request(app).delete(url()).set(auth(tC))).status).toBe(403);
    expect((await request(app).delete('/api/viajes/99999').set(auth(tA))).status).toBe(404);
    expect((await request(app).delete(url())).status).toBe(401);
  });

  test('eliminar dos veces: la segunda da 404', async () => {
    expect((await request(app).delete(url()).set(auth(tA))).status).toBe(204);
    expect((await request(app).delete(url()).set(auth(tA))).status).toBe(404);
  });
});
