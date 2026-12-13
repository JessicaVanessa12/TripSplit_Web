process.env.NODE_ENV = 'test';

import * as pagoDataSource from '../../src/dataSources/pagoDataSource';
import * as viajeDataSource from '../../src/dataSources/viajeDataSource';
import * as saldoService from '../../src/services/saldoService';
import * as pagoService from '../../src/services/pagoService';
import Pago from '../../src/models/pago';
import type { SaldoUsuario } from '../../src/models/saldo';

jest.mock('../../src/dataSources/pagoDataSource');
jest.mock('../../src/dataSources/viajeDataSource');
jest.mock('../../src/services/saldoService');
// versiones con tipos de jest para decirle a los datos falsos qué devolver en cada prueba
const pagos = jest.mocked(pagoDataSource);
const viajes = jest.mocked(viajeDataSource);
const saldos = jest.mocked(saldoService);

const saldo = (usuario_id: number, neto: number): SaldoUsuario => ({ usuario_id, nombre: `U${usuario_id}`, pagado: 0, debe: 0, neto });
// ana (1) está a favor, beto (2) debe 61.33, cami (3) debe 61.33
const conSaldos = () => saldos.obtenerSaldos.mockResolvedValue({ saldos: [saldo(1, 122.66), saldo(2, -61.33), saldo(3, -61.33)], transferencias: [] });
const miembros = (...ids: number[]) => viajes.participantes.mockResolvedValue(ids.map((id) => ({ id, nombre: `U${id}`, correo: `u${id}@x.com`, rol: 'participante' as const })));
// el bloqueo de la base de datos se reemplaza por una función que solo corre la validación y devuelve un id
const bloqueoQueValida = () => pagos.crearConBloqueo.mockImplementation(async (_viaje, _datos, validar) => { await validar(); return 9; });
const pagoGuardado = (monto: number) => new Pago({ id: 9, de: { id: 2, nombre: 'U2' }, a: { id: 1, nombre: 'U1' }, monto, fecha: '2026-12-03' });

beforeEach(() => jest.resetAllMocks());

describe('pagoService.registrar', () => {
  test('registra un pago correcto y devuelve el formato del contrato', async () => {
    miembros(1, 2, 3); conSaldos(); bloqueoQueValida();
    pagos.buscarPorId.mockResolvedValue(pagoGuardado(61.33));
    const r = await pagoService.registrar('4', 2, { a_usuario_id: 1, monto: 61.33 });
    expect(r).toEqual({ id: 9, de_usuario_id: 2, a_usuario_id: 1, monto: 61.33, fecha: '2026-12-03' });
    expect(pagos.crearConBloqueo).toHaveBeenCalledWith('4', { de: 2, a: 1, monto: 61.33 }, expect.any(Function));
  });

  test('un pago parcial menor a la deuda también se acepta', async () => {
    miembros(1, 2, 3); conSaldos(); bloqueoQueValida();
    pagos.buscarPorId.mockResolvedValue(pagoGuardado(20));
    await expect(pagoService.registrar('4', 2, { a_usuario_id: 1, monto: 20 })).resolves.toMatchObject({ monto: 20 });
  });

  test('400 si se paga a uno mismo', async () => {
    await expect(pagoService.registrar('4', 2, { a_usuario_id: 2, monto: 10 })).rejects.toMatchObject({ status: 400 });
    expect(pagos.crearConBloqueo).not.toHaveBeenCalled();
  });

  test('400 si quien recibe no participa en el viaje', async () => {
    miembros(1, 2);
    await expect(pagoService.registrar('4', 2, { a_usuario_id: 7, monto: 10 })).rejects.toMatchObject({ status: 400 });
    expect(pagos.crearConBloqueo).not.toHaveBeenCalled();
  });

  test('400 si el pago es mayor a lo que se debe, con el máximo en el mensaje', async () => {
    miembros(1, 2, 3); conSaldos(); bloqueoQueValida();
    await expect(pagoService.registrar('4', 2, { a_usuario_id: 1, monto: 61.34 }))
      .rejects.toThrow('El pago no puede ser mayor a lo que se debe: máximo $61.33.');
    expect(pagos.buscarPorId).not.toHaveBeenCalled();
  });

  test('el máximo es lo menor entre lo que yo debo y lo que le deben a la otra persona', async () => {
    miembros(1, 2, 3); bloqueoQueValida();
    saldos.obtenerSaldos.mockResolvedValue({ saldos: [saldo(1, 10), saldo(2, -61.33), saldo(3, 51.33)], transferencias: [] });
    await expect(pagoService.registrar('4', 2, { a_usuario_id: 1, monto: 10.01 })).rejects.toThrow('máximo $10.00');
  });

  test('400 si quien paga no debe nada', async () => {
    miembros(1, 2, 3); conSaldos(); bloqueoQueValida();
    await expect(pagoService.registrar('4', 1, { a_usuario_id: 2, monto: 10 }))
      .rejects.toThrow('No hay saldo pendiente entre ustedes');
  });

  test('400 si a quien se le paga no le deben nada', async () => {
    miembros(1, 2, 3); conSaldos(); bloqueoQueValida();
    await expect(pagoService.registrar('4', 2, { a_usuario_id: 3, monto: 10 }))
      .rejects.toThrow('No hay saldo pendiente entre ustedes');
  });

  test('una persona que no aparece en los saldos se trata como si no debiera nada', async () => {
    miembros(1, 2, 3); bloqueoQueValida();
    saldos.obtenerSaldos.mockResolvedValue({ saldos: [saldo(1, 5)], transferencias: [] });
    await expect(pagoService.registrar('4', 2, { a_usuario_id: 1, monto: 5 })).rejects.toMatchObject({ status: 400 });
  });
});
