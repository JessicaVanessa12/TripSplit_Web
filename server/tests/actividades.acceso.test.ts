process.env.NODE_ENV = 'test';
import { app, auth, db, request, resetDb } from './helpers';

// Actividades (HU-07 y HU-09): acceso, viajes ajenos y validación de entradas.
// Complementa tests/actividades.test.ts, que cubre el flujo exitoso.
const A = { nombre: 'Ana', correo: 'ana.acc@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto.acc@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami.acc@test.com', contrasena: 'clave1234' };
const viaje = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.00' };

let tA = '';
let tB = '';
let tC = '';
let viajeId = 0;

const url = (id: number = viajeId) => `/api/viajes/${id}/actividades`;
const valida = (extra: object = {}) => ({ titulo: 'Templo Fushimi', fecha: '2026-10-14', hora: '10:00', ...extra });
const registrar = async (u: object): Promise<string> => (await request(app).post('/api/auth/registro').send(u)).body.token;
const crearActividad = async (token: string, extra: object = {}, id: number = viajeId) =>
  (await request(app).post(url(id)).set(auth(token)).send(valida(extra))).body;

beforeAll(async () => {
  await resetDb();
  [tA, tB, tC] = [await registrar(A), await registrar(B), await registrar(C)];
});
afterAll(() => db.end());

beforeEach(async () => {
  // cada prueba empieza con un viaje nuevo y sin actividades: Ana organiza, Beto participa y Cami no está
  await db.query('DELETE FROM actividades');
  viajeId = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
});

describe('Actividades: acceso', () => {
  test('sin sesión, editar y borrar devuelven 401', async () => {
    const act = await crearActividad(tA);
    expect((await request(app).put(`${url()}/${act.id}`).send(valida())).status).toBe(401);
    expect((await request(app).delete(`${url()}/${act.id}`)).status).toBe(401);
  });

  test('quien no participa recibe 403 al crear, editar y borrar, y no cambia nada', async () => {
    const act = await crearActividad(tA);
    expect((await request(app).post(url()).set(auth(tC)).send(valida())).status).toBe(403);
    expect((await request(app).put(`${url()}/${act.id}`).set(auth(tC)).send(valida({ titulo: 'Intruso' }))).status).toBe(403);
    expect((await request(app).delete(`${url()}/${act.id}`).set(auth(tC))).status).toBe(403);

    const lista = await request(app).get(url()).set(auth(tA));
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].titulo).toBe('Templo Fushimi');
  });

  test('un viaje inexistente devuelve 404 al crear, editar y borrar', async () => {
    expect((await request(app).post(url(99999)).set(auth(tA)).send(valida())).status).toBe(404);
    expect((await request(app).put(`${url(99999)}/1`).set(auth(tA)).send(valida())).status).toBe(404);
    expect((await request(app).delete(`${url(99999)}/1`).set(auth(tA))).status).toBe(404);
  });

  test('un id de actividad mal escrito devuelve 400', async () => {
    expect((await request(app).put(`${url()}/abc`).set(auth(tA)).send(valida())).status).toBe(400);
    expect((await request(app).delete(`${url()}/0`).set(auth(tA))).status).toBe(400);
    expect((await request(app).delete(`${url()}/1;DROP`).set(auth(tA))).status).toBe(400);
  });

  test('una actividad que no existe devuelve 404 al editar y borrar', async () => {
    expect((await request(app).put(`${url()}/99999`).set(auth(tA)).send(valida())).status).toBe(404);
    expect((await request(app).delete(`${url()}/99999`).set(auth(tA))).status).toBe(404);
  });

  test('no se puede editar ni borrar una actividad de otro viaje usando este viaje', async () => {
    const otroViaje = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
    const ajena = await crearActividad(tA, { titulo: 'Solo del otro viaje' }, otroViaje);

    expect((await request(app).put(`${url()}/${ajena.id}`).set(auth(tA)).send(valida({ titulo: 'Cambiada' }))).status).toBe(404);
    expect((await request(app).delete(`${url()}/${ajena.id}`).set(auth(tA))).status).toBe(404);

    const lista = await request(app).get(url(otroViaje)).set(auth(tA));
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].titulo).toBe('Solo del otro viaje');
  });

  test('cualquier participante puede editar y borrar las actividades del viaje', async () => {
    const act = await crearActividad(tA);
    const editada = await request(app).put(`${url()}/${act.id}`).set(auth(tB)).send(valida({ titulo: 'Editada por Beto' }));
    expect(editada.status).toBe(200);
    expect(editada.body.titulo).toBe('Editada por Beto');
    expect((await request(app).delete(`${url()}/${act.id}`).set(auth(tB))).status).toBe(204);
  });
});

describe('Actividades: validación de entradas', () => {
  const invalidas: [string, object][] = [
    ['título vacío', { titulo: '' }],
    ['título solo con espacios', { titulo: '   ' }],
    ['título de más de 150 caracteres', { titulo: 'a'.repeat(151) }],
    ['descripción de más de 300 caracteres', { descripcion: 'a'.repeat(301) }],
    ['lugar de más de 150 caracteres', { lugar: 'a'.repeat(151) }],
    ['fecha con formato incorrecto', { fecha: '14/10/2026' }],
    ['fecha ausente', { fecha: undefined }],
    ['hora sin cero inicial', { hora: '9:00' }],
    ['hora 24:00', { hora: '24:00' }],
    ['minutos mayores a 59', { hora: '10:60' }],
  ];

  test.each(invalidas)('rechaza %s con 400 y la lista de errores', async (_nombre, extra) => {
    const r = await request(app).post(url()).set(auth(tA)).send(valida(extra));
    expect(r.status).toBe(400);
    expect(Array.isArray(r.body.detalles)).toBe(true);
    expect(r.body.detalles.length).toBeGreaterThan(0);
  });

  test('un cuerpo vacío devuelve 400', async () => {
    expect((await request(app).post(url()).set(auth(tA)).send({})).status).toBe(400);
  });

  test('acepta el primer y el último día del viaje', async () => {
    expect((await request(app).post(url()).set(auth(tA)).send(valida({ fecha: '2026-10-12' }))).status).toBe(201);
    expect((await request(app).post(url()).set(auth(tA)).send(valida({ fecha: '2026-10-24' }))).status).toBe(201);
  });

  test('rechaza editar con una fecha fuera del viaje y deja la actividad igual', async () => {
    const act = await crearActividad(tA);
    const r = await request(app).put(`${url()}/${act.id}`).set(auth(tA)).send(valida({ fecha: '2026-11-01' }));
    expect(r.status).toBe(400);
    const lista = await request(app).get(url()).set(auth(tA));
    expect(lista.body[0].fecha).toBe('2026-10-14');
  });

  test('quita las etiquetas HTML del texto', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(valida({ titulo: '<b>Museo</b>', lugar: '<script>x</script>Centro' }));
    expect(r.status).toBe(201);
    expect(r.body.titulo).toBe('Museo');
    expect(r.body.lugar).not.toContain('<');
  });

  test('descripción y lugar vacíos se guardan como null', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(valida({ descripcion: '', lugar: '' }));
    expect(r.status).toBe(201);
    expect(r.body.descripcion).toBeNull();
    expect(r.body.lugar).toBeNull();
  });

  test('guarda quién creó la actividad', async () => {
    const r = await request(app).post(url()).set(auth(tB)).send(valida());
    const detalle = await request(app).get(`/api/viajes/${viajeId}`).set(auth(tB));
    const idB = detalle.body.participantes.find((p: { correo: string }) => p.correo === B.correo).id;
    expect(r.body.creado_por).toBe(idB);
  });

  test('las actividades con la misma fecha y hora salen en el orden en que se crearon', async () => {
    const primera = await crearActividad(tA, { titulo: 'Primera' });
    const segunda = await crearActividad(tA, { titulo: 'Segunda' });
    const lista = await request(app).get(url()).set(auth(tA));
    expect(lista.body.map((a: { id: number }) => a.id)).toEqual([primera.id, segunda.id]);
  });
});
