process.env.NODE_ENV = 'test';

import * as gastoDataSource from '../../src/dataSources/gastoDataSource';
import * as viajeDataSource from '../../src/dataSources/viajeDataSource';
import * as gastoService from '../../src/services/gastoService';
import * as presupuestoService from '../../src/services/presupuestoService';
import Gasto from '../../src/models/gasto';

jest.mock('../../src/dataSources/gastoDataSource');
jest.mock('../../src/dataSources/viajeDataSource');
jest.mock('../../src/services/presupuestoService');
// versiones con tipos de jest para decirle a los datos falsos qué devolver en cada prueba
const gastos = jest.mocked(gastoDataSource);
const viajes = jest.mocked(viajeDataSource);

const unGasto = () => new Gasto({
  id: 7, descripcion: 'Cena', monto: 100, categoria: 'comida', fecha: '2026-10-13',
  pagado_por: { id: 1, nombre: 'Ana' },
  partes: [{ usuario_id: 1, nombre: 'Ana', monto: 33.34 }, { usuario_id: 2, nombre: 'Beto', monto: 33.33 }, { usuario_id: 3, nombre: 'Cami', monto: 33.33 }],
});
const miembros = (...ids: number[]) => viajes.participantes.mockResolvedValue(ids.map((id) => ({ id, nombre: `U${id}`, correo: `u${id}@x.com`, rol: 'participante' as const })));
const datos = { descripcion: 'Cena', monto: 100, categoria: 'comida' as const, fecha: '2026-10-13', pagado_por: 1, participantes: [1, 2, 3] };
const suma = (partes: { monto: number }[]) => Math.round(partes.reduce((s, p) => s + p.monto * 100, 0));

beforeEach(() => jest.resetAllMocks());

describe('repartirEnPartesIguales', () => {
  test('reparto exacto cuando se puede dividir', () => {
    expect(gastoService.repartirEnPartesIguales(90, [1, 2, 3])).toEqual([
      { usuario_id: 1, monto: 30 }, { usuario_id: 2, monto: 30 }, { usuario_id: 3, monto: 30 }]);
  });

  test('lo que sobra de la división se le suma a la primera persona', () => {
    expect(gastoService.repartirEnPartesIguales(100, [1, 2, 3])).toEqual([
      { usuario_id: 1, monto: 33.34 }, { usuario_id: 2, monto: 33.33 }, { usuario_id: 3, monto: 33.33 }]);
    expect(gastoService.repartirEnPartesIguales(184, [1, 2, 3])[0].monto).toBe(61.34);
  });

  test('una sola persona se queda con todo', () => {
    expect(gastoService.repartirEnPartesIguales(45.5, [9])).toEqual([{ usuario_id: 9, monto: 45.5 }]);
  });

  test('la suma de las partes siempre es el monto, aunque haya decimales raros', () => {
    for (const monto of [0.01, 0.07, 0.1, 19.99, 100.01, 1234.56, 99999999.99]) {
      for (const n of [1, 2, 3, 4, 5, 6, 7, 9, 11]) {
        const partes = gastoService.repartirEnPartesIguales(monto, Array.from({ length: n }, (_, i) => i + 1));
        expect(suma(partes)).toBe(Math.round(monto * 100));
      }
    }
  });
});

describe('gastoService.crear', () => {
  test('guarda el gasto con el reparto y devuelve el gasto completo', async () => {
    miembros(1, 2, 3);
    gastos.crear.mockResolvedValue(7);
    gastos.buscarPorId.mockResolvedValue(unGasto());
    const g = await gastoService.crear('4', datos);
    expect(gastos.crear).toHaveBeenCalledWith('4', datos, [
      { usuario_id: 1, monto: 33.34 }, { usuario_id: 2, monto: 33.33 }, { usuario_id: 3, monto: 33.33 }]);
    expect(g.id).toBe(7);
  });

  test('400 si quien pagó no participa en el viaje', async () => {
    miembros(2, 3);
    await expect(gastoService.crear('4', datos)).rejects.toMatchObject({ status: 400 });
    expect(gastos.crear).not.toHaveBeenCalled();
  });

  test('400 si alguien entre quienes se divide no participa en el viaje', async () => {
    miembros(1, 2);
    await expect(gastoService.crear('4', datos)).rejects.toMatchObject({ status: 400 });
    expect(gastos.crear).not.toHaveBeenCalled();
  });

  test('incluye el resumen actualizado y una alerta cuando el gasto excede el presupuesto', async () => {
    miembros(1, 2, 3);
    gastos.crear.mockResolvedValue(7);
    gastos.buscarPorId.mockResolvedValue(unGasto());
    jest.mocked(presupuestoService.obtener).mockResolvedValue({
      total: 80,
      gastado: 100,
      restante: -20,
      porcentaje: 125,
      excedido: true,
      cantidad_participantes: 3,
      cuota_por_persona: 26.67,
      gastado_por_persona: 33.33,
      estado: 'excedido',
      por_categoria: [{ categoria: 'comida', total: 100 }],
    });

    await expect(gastoService.crearConResumenPresupuesto('4', datos)).resolves.toMatchObject({
      gasto: { id: 7 },
      presupuesto: { excedido: true, restante: -20 },
      alerta_presupuesto: 'El gasto registrado supera el presupuesto total del viaje.',
    });
  });

  test('incluye una alerta al alcanzar el 80% sin exceder el presupuesto', async () => {
    miembros(1, 2, 3);
    gastos.crear.mockResolvedValue(7);
    gastos.buscarPorId.mockResolvedValue(unGasto());
    jest.mocked(presupuestoService.obtener).mockResolvedValue({
      total: 100,
      gastado: 80,
      restante: 20,
      porcentaje: 80,
      excedido: false,
      cantidad_participantes: 3,
      cuota_por_persona: 33.33,
      gastado_por_persona: 26.67,
      estado: 'alerta',
      por_categoria: [{ categoria: 'comida', total: 80 }],
    });

    await expect(gastoService.crearConResumenPresupuesto('4', datos)).resolves.toMatchObject({
      presupuesto: { estado: 'alerta', excedido: false, porcentaje: 80 },
      alerta_presupuesto: 'El gasto registrado alcanzó el 80% del presupuesto total del viaje.',
    });
  });

  test('incluye un resumen sin alerta si no se ha excedido el presupuesto', async () => {
    miembros(1, 2, 3);
    gastos.crear.mockResolvedValue(7);
    gastos.buscarPorId.mockResolvedValue(unGasto());
    jest.mocked(presupuestoService.obtener).mockResolvedValue({
      total: 200,
      gastado: 100,
      restante: 100,
      porcentaje: 50,
      excedido: false,
      cantidad_participantes: 3,
      cuota_por_persona: 66.67,
      gastado_por_persona: 33.33,
      estado: 'normal',
      por_categoria: [{ categoria: 'comida', total: 100 }],
    });

    await expect(gastoService.crearConResumenPresupuesto('4', datos)).resolves.toMatchObject({
      presupuesto: { excedido: false, restante: 100 },
      alerta_presupuesto: null,
    });
  });
});

describe('gastoService.eliminar', () => {
  test('lo puede borrar quien lo pagó', async () => {
    gastos.buscarPorId.mockResolvedValue(unGasto());
    await gastoService.eliminar('4', '7', { id: 1, rol: 'participante' });
    expect(gastos.eliminar).toHaveBeenCalledWith('7');
  });

  test('lo puede borrar el organizador aunque no lo haya pagado', async () => {
    gastos.buscarPorId.mockResolvedValue(unGasto());
    await gastoService.eliminar('4', '7', { id: 9, rol: 'organizador' });
    expect(gastos.eliminar).toHaveBeenCalledTimes(1);
  });

  test('403 si no lo pagó ni es organizador', async () => {
    gastos.buscarPorId.mockResolvedValue(unGasto());
    await expect(gastoService.eliminar('4', '7', { id: 2, rol: 'participante' })).rejects.toMatchObject({ status: 403 });
    expect(gastos.eliminar).not.toHaveBeenCalled();
  });

  test('404 si el gasto no existe en ese viaje', async () => {
    gastos.buscarPorId.mockResolvedValue(null);
    await expect(gastoService.eliminar('4', '7', { id: 1, rol: 'organizador' })).rejects.toMatchObject({ status: 404 });
  });
});

describe('listar y modelo', () => {
  test('listar pasa por el data source', async () => {
    gastos.listar.mockResolvedValue([unGasto()]);
    expect(await gastoService.listar('4')).toHaveLength(1);
  });

  test('parteDe devuelve lo que le toca a cada persona y 0 si no participa', () => {
    const g = unGasto();
    expect(g.parteDe(1)).toBe(33.34);
    expect(g.parteDe(2)).toBe(33.33);
    expect(g.parteDe(99)).toBe(0);
  });
});
