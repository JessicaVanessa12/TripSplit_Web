process.env.NODE_ENV = 'test';

import * as gastoDataSource from '../../src/dataSources/gastoDataSource';
import * as viajeDataSource from '../../src/dataSources/viajeDataSource';
import { calcularPresupuesto, obtener } from '../../src/services/presupuestoService';
import Viaje from '../../src/models/viaje';

jest.mock('../../src/dataSources/gastoDataSource');
jest.mock('../../src/dataSources/viajeDataSource');

const unViaje = (presupuesto_total: number) => new Viaje({
  id: 1, nombre: 'Kioto', destino: 'Japón', fecha_inicio: '2026-10-12', fecha_fin: '2026-10-24',
  presupuesto_total, organizador_id: 9, codigo_invitacion: 'ABCD1234',
});

beforeEach(() => jest.resetAllMocks());

describe('calcularPresupuesto', () => {
  test('sin gastos: todo el presupuesto queda disponible y las 4 categorías salen en cero', () => {
    expect(calcularPresupuesto(3200, [], 2)).toEqual({
      total: 3200, gastado: 0, restante: 3200, porcentaje: 0, excedido: false,
      cantidad_participantes: 2, cuota_por_persona: 1600, gastado_por_persona: 0, estado: 'normal',
      por_categoria: [
        { categoria: 'hospedaje', total: 0 }, { categoria: 'transporte', total: 0 },
        { categoria: 'comida', total: 0 }, { categoria: 'otros', total: 0 },
      ],
    });
  });

  test('con gastos en varias categorías', () => {
    const r = calcularPresupuesto(3200, [
      { categoria: 'comida', total: 440.5 }, { categoria: 'hospedaje', total: 950 },
      { categoria: 'otros', total: 200 }, { categoria: 'transporte', total: 820 },
    ], 2);
    expect(r).toMatchObject({
      total: 3200, gastado: 2410.5, restante: 789.5, porcentaje: 75.3, excedido: false,
      cantidad_participantes: 2, cuota_por_persona: 1600, gastado_por_persona: 1205.25, estado: 'normal',
    });
    // siempre en el mismo orden, sin importar cómo lleguen
    expect(r.por_categoria.map((c) => c.categoria)).toEqual(['hospedaje', 'transporte', 'comida', 'otros']);
    expect(r.por_categoria.map((c) => c.total)).toEqual([950, 820, 440.5, 200]);
  });

  test('si se pasa del presupuesto: restante negativo, porcentaje mayor a 100 y excedido', () => {
    const r = calcularPresupuesto(3200, [{ categoria: 'hospedaje', total: 3410.5 }], 2);
    expect(r).toMatchObject({
      gastado: 3410.5, restante: -210.5, porcentaje: 106.6, excedido: true,
      cuota_por_persona: 1600, gastado_por_persona: 1705.25, estado: 'excedido',
    });
  });

  test('gastar exactamente el presupuesto no cuenta como excedido', () => {
    const r = calcularPresupuesto(100, [{ categoria: 'otros', total: 100 }], 1);
    expect(r).toMatchObject({
      restante: 0, porcentaje: 100, excedido: false,
      cuota_por_persona: 100, gastado_por_persona: 100, estado: 'alerta',
    });
  });

  test('presupuesto en 0: sin gastos es 0% y con gastos es 100% y excedido', () => {
    expect(calcularPresupuesto(0, [], 1)).toMatchObject({
      porcentaje: 0, excedido: false, cuota_por_persona: 0, gastado_por_persona: 0, estado: 'normal',
    });
    expect(calcularPresupuesto(0, [{ categoria: 'otros', total: 5 }], 1)).toMatchObject({
      porcentaje: 100, excedido: true, restante: -5, estado: 'excedido',
    });
  });

  test('con cero participantes no divide entre cero y deja las cuotas no disponibles', () => {
    expect(calcularPresupuesto(120, [{ categoria: 'comida', total: 30 }], 0)).toMatchObject({
      cantidad_participantes: 0, cuota_por_persona: null, gastado_por_persona: null, estado: 'normal',
    });
  });

  test('con un participante la cuota y el gasto por persona son los totales', () => {
    expect(calcularPresupuesto(120, [{ categoria: 'comida', total: 100 }], 1)).toMatchObject({
      cantidad_participantes: 1, cuota_por_persona: 120, gastado_por_persona: 100, estado: 'alerta',
    });
  });

  test('activa la alerta desde 80% de uso y conserva estado normal por debajo', () => {
    expect(calcularPresupuesto(100, [{ categoria: 'comida', total: 79.9 }], 2))
      .toMatchObject({ porcentaje: 79.9, estado: 'normal' });
    expect(calcularPresupuesto(100, [{ categoria: 'comida', total: 80 }], 2))
      .toMatchObject({ porcentaje: 80, excedido: false, estado: 'alerta' });
  });

  test('los centavos no dejan errores de decimales', () => {
    const r = calcularPresupuesto(1, [{ categoria: 'otros', total: 0.1 }, { categoria: 'comida', total: 0.2 }], 2);
    expect(r.gastado).toBe(0.3);
    expect(r.restante).toBe(0.7);
    expect(r.gastado_por_persona).toBe(0.15);
  });

  test('si una categoría llega repetida se suman sus totales', () => {
    const r = calcularPresupuesto(100, [{ categoria: 'comida', total: 10.01 }, { categoria: 'comida', total: 20.02 }], 1);
    expect(r.por_categoria.find((c) => c.categoria === 'comida')?.total).toBe(30.03);
  });

  test('el porcentaje lleva un decimal', () => {
    expect(calcularPresupuesto(3, [{ categoria: 'otros', total: 1 }], 1).porcentaje).toBe(33.3);
    expect(calcularPresupuesto(3, [{ categoria: 'otros', total: 2 }], 1).porcentaje).toBe(66.7);
  });

  test('rechaza una cantidad de participantes que no sea un entero no negativo', () => {
    expect(() => calcularPresupuesto(100, [], -1)).toThrow(RangeError);
    expect(() => calcularPresupuesto(100, [], 1.5)).toThrow(RangeError);
  });
});

describe('presupuestoService.obtener', () => {
  test('junta el presupuesto del viaje con los totales por categoría', async () => {
    jest.mocked(viajeDataSource.buscarPorId).mockResolvedValue(unViaje(500));
    jest.mocked(gastoDataSource.totalesPorCategoria).mockResolvedValue([{ categoria: 'comida', total: 125 }]);
    jest.mocked(viajeDataSource.participantes).mockResolvedValue([
      { id: 1, nombre: 'Ana', correo: 'ana@test.com', rol: 'organizador' },
      { id: 2, nombre: 'Beto', correo: 'beto@test.com', rol: 'participante' },
    ]);
    const r = await obtener('1');
    expect(r).toMatchObject({
      total: 500, gastado: 125, restante: 375, porcentaje: 25,
      cantidad_participantes: 2, cuota_por_persona: 250, gastado_por_persona: 62.5, estado: 'normal',
    });
    expect(gastoDataSource.totalesPorCategoria).toHaveBeenCalledWith('1');
    expect(viajeDataSource.participantes).toHaveBeenCalledWith('1');
  });

  test('404 si el viaje no existe', async () => {
    jest.mocked(viajeDataSource.buscarPorId).mockResolvedValue(null);
    await expect(obtener('1')).rejects.toMatchObject({ status: 404 });
  });
});
