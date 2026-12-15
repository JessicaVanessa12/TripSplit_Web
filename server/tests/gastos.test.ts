process.env.NODE_ENV = 'test';
import { app, db, auth, resetDb, registrar, request } from './helpers';

// HU-10: registrar gastos compartidos
const A = { nombre: 'Ana', correo: 'ana@test.com', contrasena: 'clave1234' };
const B = { nombre: 'Beto', correo: 'beto@test.com', contrasena: 'clave1234' };
const C = { nombre: 'Cami', correo: 'cami@test.com', contrasena: 'clave1234' };
const D = { nombre: 'Dani', correo: 'dani@test.com', contrasena: 'clave1234' };
const viaje = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: '3200.00' };

let tA: string, tB: string, tC: string, tD: string;
let idA: number, idB: number, idC: number, idD: number;
let viajeId: number;
const url = () => `/api/viajes/${viajeId}/gastos`;
const gasto = (extra: object = {}) => ({
  descripcion: 'Cena en Pontocho', monto: 184, categoria: 'comida', fecha: '2026-10-13',
  pagado_por: idA, participantes: [idA, idB, idC], ...extra,
});
const suma = (partes: { monto: number }[]) => Math.round(partes.reduce((s, p) => s + p.monto * 100, 0));

beforeAll(async () => {
  await resetDb();
  const reg = async (u: typeof A) => (await request(app).post('/api/auth/registro').send(u)).body;
  const [a, b, c, d] = [await reg(A), await reg(B), await reg(C), await reg(D)];
  [tA, tB, tC, tD] = [a.token, b.token, c.token, d.token];
  [idA, idB, idC, idD] = [a.usuario.id, b.usuario.id, c.usuario.id, d.usuario.id];
});
afterAll(() => db.end());

beforeEach(async () => {
  // cada prueba empieza con un viaje nuevo: Ana es organizadora, Beto y Cami participan y Dani no está
  await db.query('DELETE FROM gastos');
  viajeId = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: B.correo });
  await request(app).post(`/api/viajes/${viajeId}/participantes`).set(auth(tA)).send({ correo: C.correo });
});

describe('Registrar gasto (HU-10)', () => {
  test('crea el gasto y devuelve quién pagó y lo que le toca a cada persona -> 201', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(gasto());
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ descripcion: 'Cena en Pontocho', monto: 184, categoria: 'comida', fecha: '2026-10-13', pagado_por: { id: idA, nombre: 'Ana' } });
    expect(r.body).toMatchObject({
      presupuesto: {
        excedido: false,
        estado: 'normal',
        cantidad_participantes: 3,
        cuota_por_persona: 1066.67,
        gastado_por_persona: 61.33,
      },
      alerta_presupuesto: null,
    });
    expect(r.body.partes).toEqual([
      { usuario_id: idA, nombre: 'Ana', monto: 61.34 },
      { usuario_id: idB, nombre: 'Beto', monto: 61.33 },
      { usuario_id: idC, nombre: 'Cami', monto: 61.33 },
    ]);
  });

  test('al exceder el presupuesto devuelve el resumen y una alerta sin rechazar el gasto', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(gasto({ monto: 3500 }));
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({
      descripcion: 'Cena en Pontocho',
      presupuesto: { gastado: 3500, restante: -300, excedido: true, estado: 'excedido' },
      alerta_presupuesto: 'El gasto registrado supera el presupuesto total del viaje.',
    });
  });

  test('al alcanzar el 80% devuelve alerta sin marcar el presupuesto como excedido', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(gasto({ monto: 2560 }));
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({
      presupuesto: { gastado: 2560, porcentaje: 80, excedido: false, estado: 'alerta' },
      alerta_presupuesto: 'El gasto registrado alcanzó el 80% del presupuesto total del viaje.',
    });
  });

  test('la suma de las partes es exactamente el monto', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(gasto({ monto: '100.01' }));
    expect(r.status).toBe(201);
    expect(suma(r.body.partes)).toBe(10001);
  });

  test('se puede dividir solo entre algunas personas', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(gasto({ monto: 50, participantes: [idB, idC] }));
    expect(r.status).toBe(201);
    expect(r.body.partes.map((p: { usuario_id: number }) => p.usuario_id)).toEqual([idB, idC]);
    expect(suma(r.body.partes)).toBe(5000);
  });

  test('cualquier participante puede registrar un gasto que pagó otra persona', async () => {
    const r = await request(app).post(url()).set(auth(tB)).send(gasto({ pagado_por: idC }));
    expect(r.status).toBe(201);
    expect(r.body.pagado_por.id).toBe(idC);
  });

  test('todas las categorías válidas funcionan', async () => {
    for (const categoria of ['hospedaje', 'transporte', 'comida', 'otros']) {
      expect((await request(app).post(url()).set(auth(tA)).send(gasto({ categoria }))).status).toBe(201);
    }
  });

  test.each([
    ['monto en cero', { monto: 0 }],
    ['monto negativo', { monto: -5 }],
    ['monto con 3 decimales', { monto: 10.555 }],
    ['categoría inválida', { categoria: 'diversión' }],
    ['fecha inválida', { fecha: 'ayer' }],
    ['sin descripción', { descripcion: '' }],
    ['sin personas', { participantes: [] }],
    ['sin quién pagó', { pagado_por: null }],
  ])('rechaza %s -> 400 con mensaje claro', async (_nombre, cambio) => {
    const r = await request(app).post(url()).set(auth(tA)).send(gasto(cambio));
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Revisa los datos que escribiste.');
    expect(r.body.detalles.length).toBeGreaterThan(0);
  });

  test('si falta el cuerpo completo -> 400', async () => {
    expect((await request(app).post(url()).set(auth(tA)).send({})).status).toBe(400);
  });

  test('no se guarda nada cuando el gasto se rechaza', async () => {
    await request(app).post(url()).set(auth(tA)).send(gasto({ monto: 0 }));
    const [filas] = await db.query('SELECT COUNT(*) AS n FROM gastos WHERE viaje_id = ?', [viajeId]);
    expect((filas as { n: number }[])[0].n).toBe(0);
  });

  test('una persona que no participa en el viaje no puede pagar ni compartir el gasto -> 400', async () => {
    const pagaAjena = await request(app).post(url()).set(auth(tA)).send(gasto({ pagado_por: idD }));
    expect(pagaAjena.status).toBe(400);
    const compartidoConAjena = await request(app).post(url()).set(auth(tA)).send(gasto({ participantes: [idA, idD] }));
    expect(compartidoConAjena.status).toBe(400);
    const [filas] = await db.query('SELECT COUNT(*) AS n FROM gastos WHERE viaje_id = ?', [viajeId]);
    expect((filas as { n: number }[])[0].n).toBe(0);
  });

  test('restricciones de acceso: sin sesión 401, ajeno 403, viaje inexistente 404, id inválido 400', async () => {
    expect((await request(app).post(url()).send(gasto())).status).toBe(401);
    expect((await request(app).post(url()).set(auth(tD)).send(gasto())).status).toBe(403);
    expect((await request(app).post('/api/viajes/99999/gastos').set(auth(tA)).send(gasto())).status).toBe(404);
    expect((await request(app).post('/api/viajes/abc/gastos').set(auth(tA)).send(gasto())).status).toBe(400);
  });

  test('seguridad: SQL y HTML en la descripción se guardan como texto, sin dañar la base', async () => {
    const r = await request(app).post(url()).set(auth(tA)).send(gasto({ descripcion: "x'); DROP TABLE gastos; -- <script>alert(1)</script>" }));
    expect(r.status).toBe(201);
    expect(r.body.descripcion).not.toMatch(/[<>]/);
    const [filas] = await db.query('SELECT COUNT(*) AS n FROM gastos');
    expect((filas as { n: number }[])[0].n).toBe(1);
  });
});

describe('Listar gastos', () => {
  test('devuelve los gastos del más reciente al más antiguo, con sus partes', async () => {
    await request(app).post(url()).set(auth(tA)).send(gasto({ descripcion: 'Primero', fecha: '2026-10-12' }));
    await request(app).post(url()).set(auth(tB)).send(gasto({ descripcion: 'Tercero', fecha: '2026-10-15', pagado_por: idB }));
    await request(app).post(url()).set(auth(tA)).send(gasto({ descripcion: 'Segundo', fecha: '2026-10-13' }));
    const r = await request(app).get(url()).set(auth(tC));
    expect(r.status).toBe(200);
    expect(r.body.map((g: { descripcion: string }) => g.descripcion)).toEqual(['Tercero', 'Segundo', 'Primero']);
    expect(r.body[0].partes).toHaveLength(3);
    expect(r.body[0].pagado_por.nombre).toBe('Beto');
  });

  test('un viaje sin gastos devuelve una lista vacía', async () => {
    const r = await request(app).get(url()).set(auth(tA));
    expect(r.status).toBe(200);
    expect(r.body).toEqual([]);
  });

  test('no se mezclan los gastos de distintos viajes', async () => {
    await request(app).post(url()).set(auth(tA)).send(gasto());
    const otro = (await request(app).post('/api/viajes').set(auth(tB)).send(viaje)).body.id;
    const r = await request(app).get(`/api/viajes/${otro}/gastos`).set(auth(tB));
    expect(r.body).toEqual([]);
  });

  test('restricciones de acceso: sin sesión 401, ajeno 403, inexistente 404', async () => {
    expect((await request(app).get(url())).status).toBe(401);
    expect((await request(app).get(url()).set(auth(tD))).status).toBe(403);
    expect((await request(app).get('/api/viajes/99999/gastos').set(auth(tA))).status).toBe(404);
  });
});

describe('Eliminar gasto', () => {
  const crearComo = async (token: string, extra: object = {}) => (await request(app).post(url()).set(auth(token)).send(gasto(extra))).body.id as number;

  test('quien lo pagó lo elimina -> 204 y desaparece de la lista', async () => {
    const id = await crearComo(tB, { pagado_por: idB });
    expect((await request(app).delete(`${url()}/${id}`).set(auth(tB))).status).toBe(204);
    expect((await request(app).get(url()).set(auth(tA))).body).toEqual([]);
  });

  test('el organizador puede eliminar un gasto que pagó otra persona', async () => {
    const id = await crearComo(tB, { pagado_por: idB });
    expect((await request(app).delete(`${url()}/${id}`).set(auth(tA))).status).toBe(204);
  });

  test('otro participante que no lo pagó -> 403 y el gasto sigue', async () => {
    const id = await crearComo(tA);
    expect((await request(app).delete(`${url()}/${id}`).set(auth(tB))).status).toBe(403);
    expect((await request(app).get(url()).set(auth(tA))).body).toHaveLength(1);
  });

  test('al eliminar el gasto también se borran sus partes', async () => {
    const id = await crearComo(tA);
    await request(app).delete(`${url()}/${id}`).set(auth(tA));
    const [filas] = await db.query('SELECT COUNT(*) AS n FROM gasto_participantes WHERE gasto_id = ?', [id]);
    expect((filas as { n: number }[])[0].n).toBe(0);
  });

  test('un gasto de otro viaje no se puede alcanzar desde este -> 404', async () => {
    const otro = (await request(app).post('/api/viajes').set(auth(tA)).send(viaje)).body.id;
    const ajeno = (await request(app).post(`/api/viajes/${otro}/gastos`).set(auth(tA)).send(gasto({ participantes: [idA], pagado_por: idA }))).body.id;
    expect((await request(app).delete(`${url()}/${ajeno}`).set(auth(tA))).status).toBe(404);
    expect((await request(app).get(`/api/viajes/${otro}/gastos`).set(auth(tA))).body).toHaveLength(1);
  });

  test('inexistente 404, id inválido 400, sin sesión 401, ajeno al viaje 403', async () => {
    const id = await crearComo(tA);
    expect((await request(app).delete(`${url()}/99999`).set(auth(tA))).status).toBe(404);
    expect((await request(app).delete(`${url()}/abc`).set(auth(tA))).status).toBe(400);
    expect((await request(app).delete(`${url()}/${id}`)).status).toBe(401);
    expect((await request(app).delete(`${url()}/${id}`).set(auth(tD))).status).toBe(403);
  });
});

describe('Al borrar el viaje se borran sus gastos', () => {
  test('el viaje, sus gastos y sus partes desaparecen juntos', async () => {
    const id = (await request(app).post(url()).set(auth(tA)).send(gasto())).body.id;
    expect((await request(app).delete(`/api/viajes/${viajeId}`).set(auth(tA))).status).toBe(204);
    const [g] = await db.query('SELECT COUNT(*) AS n FROM gastos WHERE viaje_id = ?', [viajeId]);
    const [p] = await db.query('SELECT COUNT(*) AS n FROM gasto_participantes WHERE gasto_id = ?', [id]);
    expect((g as { n: number }[])[0].n).toBe(0);
    expect((p as { n: number }[])[0].n).toBe(0);
  });
});
