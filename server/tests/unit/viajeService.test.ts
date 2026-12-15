process.env.NODE_ENV = 'test';

import * as viajeDataSource from '../../src/dataSources/viajeDataSource';
import * as usuarioService from '../../src/services/usuarioService';
import * as viajeService from '../../src/services/viajeService';
import Viaje from '../../src/models/viaje';

jest.mock('../../src/dataSources/viajeDataSource');
jest.mock('../../src/services/usuarioService');
// versiones con tipos de jest para decirle a los datos falsos qué devolver en cada prueba
const ds = jest.mocked(viajeDataSource);
const usuarios = jest.mocked(usuarioService);

const datos = { nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24', presupuesto_total: 3200 };
const unViaje = () => new Viaje({ id: 1, ...datos, organizador_id: 9, codigo_invitacion: 'ABCD1234' });

beforeEach(() => jest.resetAllMocks());

describe('Viaje (modelo)', () => {
  test('contieneFecha acepta los extremos y rechaza lo de fuera', () => {
    const v = unViaje();
    expect(v.contieneFecha('2026-10-12')).toBe(true);
    expect(v.contieneFecha('2026-10-24')).toBe(true);
    expect(v.contieneFecha('2026-10-15')).toBe(true);
    expect(v.contieneFecha('2026-10-11')).toBe(false);
    expect(v.contieneFecha('2026-10-25')).toBe(false);
  });
});

describe('viajeService', () => {
  test('crear y listar pasan por el data source', async () => {
    ds.crear.mockResolvedValue(unViaje());
    ds.listarDeUsuario.mockResolvedValue([]);
    expect((await viajeService.crear(datos, 9)).id).toBe(1);
    expect(ds.crear).toHaveBeenCalledWith(datos, 9);
    expect(await viajeService.listarDeUsuario(9)).toEqual([]);
  });

  test('obtenerRol y existe', async () => {
    ds.rolDeUsuario.mockResolvedValue('organizador');
    expect(await viajeService.obtenerRol('1', 9)).toBe('organizador');
    ds.buscarPorId.mockResolvedValue(unViaje());
    expect(await viajeService.existe('1')).toBe(true);
    ds.buscarPorId.mockResolvedValue(null);
    expect(await viajeService.existe('2')).toBe(false);
  });

  test('detalle trae el viaje con rol y participantes', async () => {
    ds.buscarPorId.mockResolvedValue(unViaje());
    ds.participantes.mockResolvedValue([{ id: 9, nombre: 'Ana', correo: 'a@a.com', rol: 'organizador' }]);
    const d = await viajeService.detalle('1', 'organizador');
    expect(d).toMatchObject({ id: 1, rol: 'organizador', participantes: [{ nombre: 'Ana' }] });
  });

  test('detalle de un viaje que ya no existe -> 404', async () => {
    ds.buscarPorId.mockResolvedValue(null);
    await expect(viajeService.detalle('1', 'organizador')).rejects.toMatchObject({ status: 404 });
  });

  test('editar actualiza y devuelve el viaje nuevo', async () => {
    ds.buscarPorId.mockResolvedValue(unViaje());
    const v = await viajeService.editar('1', datos);
    expect(ds.actualizar).toHaveBeenCalledWith('1', datos);
    expect(v.id).toBe(1);
  });

  test('editar un viaje que no existe -> 404', async () => {
    ds.buscarPorId.mockResolvedValue(null);
    await expect(viajeService.editar('1', datos)).rejects.toMatchObject({ status: 404 });
  });

  test('eliminar: ok y 404 si no existía', async () => {
    ds.eliminar.mockResolvedValueOnce(true);
    await expect(viajeService.eliminar('1')).resolves.toBeUndefined();
    ds.eliminar.mockResolvedValueOnce(false);
    await expect(viajeService.eliminar('1')).rejects.toMatchObject({ status: 404 });
  });

  test('agregarParticipante: agrega, 404 si no está registrado y 409 si ya participa', async () => {
    usuarios.buscarPorCorreo.mockResolvedValueOnce({ id: 2, nombre: 'Beto', correo: 'b@b.com' });
    ds.rolDeUsuario.mockResolvedValueOnce(null);
    expect(await viajeService.agregarParticipante('1', 'b@b.com')).toEqual({ id: 2, nombre: 'Beto', correo: 'b@b.com', rol: 'participante' });
    expect(ds.agregarParticipante).toHaveBeenCalledWith('1', 2);

    usuarios.buscarPorCorreo.mockResolvedValueOnce(null);
    await expect(viajeService.agregarParticipante('1', 'x@x.com')).rejects.toMatchObject({ status: 404 });

    usuarios.buscarPorCorreo.mockResolvedValueOnce({ id: 2, nombre: 'Beto', correo: 'b@b.com' });
    ds.rolDeUsuario.mockResolvedValueOnce('participante');
    await expect(viajeService.agregarParticipante('1', 'b@b.com')).rejects.toMatchObject({ status: 409 });
  });

  test('retirarParticipante: ok y 404 si no se pudo', async () => {
    ds.retirarParticipante.mockResolvedValueOnce(true);
    await expect(viajeService.retirarParticipante('1', '2')).resolves.toBeUndefined();
    ds.retirarParticipante.mockResolvedValueOnce(false);
    await expect(viajeService.retirarParticipante('1', '2')).rejects.toMatchObject({ status: 404 });
  });

  test('solicitarUnion crea una solicitud pendiente y rechaza código inválido, miembros o duplicados', async () => {
    ds.buscarIdPorCodigo.mockResolvedValue(1);
    ds.rolDeUsuario.mockResolvedValue(null);
    ds.crearSolicitudUnion.mockResolvedValue(7);
    await expect(viajeService.solicitarUnion('ABCD1234', 2))
      .resolves.toEqual({ id: 7, viaje_id: 1, estado: 'pendiente' });

    ds.buscarIdPorCodigo.mockResolvedValue(null);
    await expect(viajeService.solicitarUnion('BADCODE1', 2)).rejects.toMatchObject({ status: 404 });

    ds.buscarIdPorCodigo.mockResolvedValue(1);
    ds.rolDeUsuario.mockResolvedValue('participante');
    await expect(viajeService.solicitarUnion('ABCD1234', 2)).rejects.toMatchObject({ status: 409 });

    ds.rolDeUsuario.mockResolvedValue(null);
    ds.crearSolicitudUnion.mockResolvedValue(null);
    await expect(viajeService.solicitarUnion('ABCD1234', 2)).rejects.toMatchObject({ status: 409 });
  });

  test('listar, aceptar y rechazar solicitudes delegan al data source y notifican si no existen', async () => {
    const pendientes = [{ id: 7, usuario_id: 2, nombre: 'Beto', correo: 'b@b.com' }];
    ds.listarSolicitudesUnion.mockResolvedValue(pendientes);
    await expect(viajeService.listarSolicitudesUnion('1')).resolves.toEqual(pendientes);

    const participante = { id: 2, nombre: 'Beto', correo: 'b@b.com', rol: 'participante' as const };
    ds.aceptarSolicitudUnion.mockResolvedValue(participante);
    await expect(viajeService.aceptarSolicitudUnion('1', '7')).resolves.toEqual(participante);
    ds.aceptarSolicitudUnion.mockResolvedValue(null);
    await expect(viajeService.aceptarSolicitudUnion('1', '8')).rejects.toMatchObject({ status: 404 });

    ds.rechazarSolicitudUnion.mockResolvedValueOnce(true);
    await expect(viajeService.rechazarSolicitudUnion('1', '7')).resolves.toBeUndefined();
    ds.rechazarSolicitudUnion.mockResolvedValueOnce(false);
    await expect(viajeService.rechazarSolicitudUnion('1', '8')).rejects.toMatchObject({ status: 404 });
  });

  test('rotar código de invitación devuelve el código nuevo y da 404 si no existe el viaje', async () => {
    ds.rotarCodigoInvitacion.mockResolvedValueOnce('EF901234');
    await expect(viajeService.rotarCodigoInvitacion('1'))
      .resolves.toEqual({ codigo_invitacion: 'EF901234' });
    expect(ds.rotarCodigoInvitacion).toHaveBeenCalledWith('1');

    ds.rotarCodigoInvitacion.mockResolvedValueOnce(null);
    await expect(viajeService.rotarCodigoInvitacion('99')).rejects.toMatchObject({ status: 404 });
  });
});
