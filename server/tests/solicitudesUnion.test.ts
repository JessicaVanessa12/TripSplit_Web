process.env.NODE_ENV = 'test';
import { app, auth, db, registrar, request, resetDb } from './helpers';

const anfitrion = { nombre: 'Ana', correo: 'ana-union@test.com', contrasena: 'clave1234' };
const invitada = { nombre: 'Beto', correo: 'beto-union@test.com', contrasena: 'clave1234' };
const otraPersona = { nombre: 'Cami', correo: 'cami-union@test.com', contrasena: 'clave1234' };
const viaje = {
  nombre: 'Viaje compartido',
  destino: 'Oaxaca',
  fecha_inicio: '2026-10-12',
  fecha_fin: '2026-10-24',
  presupuesto_total: '3200.00',
};

let tokenAnfitrion: string;
let tokenInvitada: string;
let tokenOtraPersona: string;
let viajeId: number;
let codigo: string;

const url = () => `/api/viajes/${viajeId}/solicitudes-union`;

beforeAll(async () => {
  await resetDb();
  tokenAnfitrion = await registrar(anfitrion);
  tokenInvitada = await registrar(invitada);
  tokenOtraPersona = await registrar(otraPersona);
});

afterAll(() => db.end());

beforeEach(async () => {
  const creado = await request(app).post('/api/viajes').set(auth(tokenAnfitrion)).send(viaje);
  viajeId = creado.body.id;
  codigo = creado.body.codigo_invitacion;
});

describe('Solicitudes para unirse con código de invitación', () => {
  test('requiere sesión y valida el formato del código', async () => {
    expect((await request(app).post('/api/viajes/unirse').send({ codigo_invitacion: codigo })).status).toBe(401);
    const r = await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: 'no-valido' });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Revisa los datos que escribiste.');
    const campoAlternativo = await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo });
    expect(campoAlternativo.status).toBe(400);
  });

  test('la persona pide acceso y el anfitrión puede aprobarla', async () => {
    const enviada = await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: codigo.toLowerCase() });
    expect(enviada.status).toBe(201);
    expect(enviada.body).toMatchObject({ viaje_id: viajeId, estado: 'pendiente' });
    expect((await request(app).get('/api/viajes').set(auth(tokenInvitada))).body).toEqual([]);
    expect((await request(app).get(`/api/viajes/${viajeId}`).set(auth(tokenInvitada))).status).toBe(403);

    const lista = await request(app).get(url()).set(auth(tokenAnfitrion));
    expect(lista.status).toBe(200);
    expect(lista.body).toEqual([{
      id: enviada.body.id,
      usuario_id: expect.any(Number),
      nombre: invitada.nombre,
      correo: invitada.correo,
    }]);

    const aprobada = await request(app).post(`${url()}/${enviada.body.id}/aceptar`).set(auth(tokenAnfitrion));
    expect(aprobada.status).toBe(200);
    expect(aprobada.body).toMatchObject({ nombre: invitada.nombre, correo: invitada.correo, rol: 'participante' });
    expect((await request(app).get(`/api/viajes/${viajeId}`).set(auth(tokenInvitada))).status).toBe(200);
    expect((await request(app).get(url()).set(auth(tokenAnfitrion))).body).toEqual([]);
  });

  test('rechazar elimina la solicitud y permite volver a solicitar acceso', async () => {
    const enviada = await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: codigo });
    expect(enviada.status).toBe(201);
    expect((await request(app).delete(`${url()}/${enviada.body.id}`).set(auth(tokenAnfitrion))).status).toBe(204);
    expect((await request(app).get(url()).set(auth(tokenAnfitrion))).body).toEqual([]);
    expect((await request(app).delete(`${url()}/${enviada.body.id}`).set(auth(tokenAnfitrion))).status).toBe(404);
    expect((await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: codigo })).status).toBe(201);
  });

  test('no permite solicitudes repetidas, y el anfitrión que agrega por correo limpia la pendiente', async () => {
    const enviada = await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: codigo });
    expect(enviada.status).toBe(201);
    expect((await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: codigo })).status).toBe(409);

    const agregada = await request(app).post(`/api/viajes/${viajeId}/participantes`)
      .set(auth(tokenAnfitrion)).send({ correo: invitada.correo });
    expect(agregada.status).toBe(201);
    expect((await request(app).get(url()).set(auth(tokenAnfitrion))).body).toEqual([]);
    expect((await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: codigo })).status).toBe(409);
  });

  test('solo el organizador rota el código y el código anterior deja de aceptar solicitudes', async () => {
    const anterior = codigo;
    const rotado = await request(app).post(`/api/viajes/${viajeId}/codigo-invitacion/rotar`)
      .set(auth(tokenAnfitrion));
    expect(rotado.status).toBe(200);
    expect(rotado.body.codigo_invitacion).toMatch(/^[A-F0-9]{8}$/);
    expect(rotado.body.codigo_invitacion).not.toBe(anterior);

    expect((await request(app).post('/api/viajes/unirse').set(auth(tokenInvitada))
      .send({ codigo_invitacion: anterior })).status).toBe(404);
    const solicitudNueva = await request(app).post('/api/viajes/unirse').set(auth(tokenInvitada))
      .send({ codigo_invitacion: rotado.body.codigo_invitacion });
    expect(solicitudNueva.status).toBe(201);
    expect(solicitudNueva.body).toMatchObject({ estado: 'pendiente', viaje_id: viajeId });

    expect((await request(app).post(`/api/viajes/${viajeId}/codigo-invitacion/rotar`)
      .set(auth(tokenInvitada))).status).toBe(403);
  });

  test('solo el anfitrión puede ver y resolver solicitudes', async () => {
    const enviada = await request(app).post('/api/viajes/unirse')
      .set(auth(tokenInvitada)).send({ codigo_invitacion: codigo });
    expect((await request(app).get(url()).set(auth(tokenInvitada))).status).toBe(403);
    expect((await request(app).post(`${url()}/${enviada.body.id}/aceptar`).set(auth(tokenInvitada))).status).toBe(403);
    expect((await request(app).delete(`${url()}/${enviada.body.id}`).set(auth(tokenOtraPersona))).status).toBe(403);
  });
});
