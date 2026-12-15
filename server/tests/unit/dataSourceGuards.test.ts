jest.mock('../../src/config/db', () => ({
  __esModule: true,
  default: { execute: jest.fn() },
}));

import db from '../../src/config/db';
import * as actividadDataSource from '../../src/dataSources/actividadDataSource';
import * as equipajeDataSource from '../../src/dataSources/equipajeDataSource';

describe('validación de entradas en data sources', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rechaza ids y datos de actividad inválidos antes de consultar', async () => {
    await expect(actividadDataSource.listarPorViaje('abc')).rejects.toThrow('Identificador inválido: viaje.');
    await expect(actividadDataSource.crear('1', {
      titulo: 'Paseo',
      descripcion: null,
      lugar: null,
      categoria: 'general',
      fecha: '2026-02-30',
      hora: '09:00',
      hora_fin: null,
      costo_estimado: null,
      responsable_id: null,
    }, 2)).rejects.toThrow('Datos de actividad inválidos.');
    await expect(actividadDataSource.crear('1', {
      titulo: 'Paseo',
      descripcion: null,
      lugar: null,
      categoria: 'general',
      fecha: '2026-02-28',
      hora: '09:00',
      hora_fin: '08:59',
      costo_estimado: -1,
      responsable_id: null,
    }, 2)).rejects.toThrow('Datos de actividad inválidos.');
    expect(db.execute).not.toHaveBeenCalled();
  });

  test('rechaza ids y datos de equipaje inválidos antes de consultar', async () => {
    await expect(equipajeDataSource.usuarioParticipaEnViaje('1', 0))
      .rejects.toThrow('Identificador inválido: usuario.');
    await expect(equipajeDataSource.crear('1', {
      nombre: ' ',
      tipo: 'compartido',
      categoria: 'general',
      prioridad: 'media',
      asignado_a: null,
    }, 2))
      .rejects.toThrow('Datos de equipaje inválidos.');
    expect(db.execute).not.toHaveBeenCalled();
  });
});
