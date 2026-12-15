import { fechaValida, idValido, montoValido, textoValido } from '../../src/dataSources/guardas';
import Actividad from '../../src/models/actividad';
import ItemEquipaje from '../../src/models/itemEquipaje';

describe('guardas de filas', () => {
  test.each([1, '42', 2147483647])('acepta id válido %s', (valor) => {
    expect(idValido(valor)).toBe(true);
  });

  test.each([0, -1, 1.5, '1; DROP TABLE', '2147483648', null])('rechaza id inválido %s', (valor) => {
    expect(idValido(valor)).toBe(false);
  });

  test('valida texto no vacío con límite de longitud', () => {
    expect(textoValido('  artículo  ', 12)).toBe(true);
    expect(textoValido('   ', 12)).toBe(false);
    expect(textoValido('demasiado largo', 4)).toBe(false);
  });

  test.each([0, 12.34, '99999999.99'])('acepta monto válido %s', (valor) => {
    expect(montoValido(valor)).toBe(true);
  });

  test.each([-1, 1.234, '1.234', 'abc', '100000000', Infinity, null])('rechaza monto inválido %s', (valor) => {
    expect(montoValido(valor)).toBe(false);
  });

  test.each(['2024-02-29', '2026-10-12'])('acepta fecha válida %s', (valor) => {
    expect(fechaValida(valor)).toBe(true);
  });

  test.each(['2025-02-29', '2026-13-01', '12/10/2026', '0999-01-01', null])('rechaza fecha inválida %s', (valor) => {
    expect(fechaValida(valor)).toBe(false);
  });
});

describe('modelos desdeFila', () => {
  test('mapea una fila de actividad validada y rechaza valores inválidos', () => {
    const actividad = Actividad.desdeFila({
      id: 1,
      titulo: '  Museo  ',
      descripcion: null,
      lugar: ' Centro ',
      categoria: 'turismo',
      fecha: '2026-10-12',
      hora: '09:30',
      hora_fin: '12:00',
      costo_estimado: '0.00',
      responsable_id: '2',
      responsable_nombre: 'Ana',
      creado_por: 2,
    });
    expect(actividad).toMatchObject({
      titulo: 'Museo',
      lugar: 'Centro',
      categoria: 'turismo',
      hora_fin: '12:00',
      costo_estimado: 0,
      responsable: { id: 2, nombre: 'Ana' },
      id: 1,
    });
    expect(() => Actividad.desdeFila({
      id: 0, titulo: 'Museo', descripcion: null, lugar: null,
      categoria: 'general', fecha: '2026-10-12', hora: '09:30',
      hora_fin: null, costo_estimado: null, responsable_id: null,
      responsable_nombre: null, creado_por: 2,
    })).toThrow('Fila de actividad inválida.');
  });

  test('mapea booleanos de MySQL y valida la persona asignada', () => {
    const item = ItemEquipaje.desdeFila({
      id: 1, nombre: 'Botiquín', listo: 1, asignado_id: '2',
      tipo: 'personal', categoria: 'salud', prioridad: 'alta',
      asignado_nombre: 'Ana', creado_por: 2,
    });
    expect(item).toMatchObject({
      listo: true,
      tipo: 'personal',
      categoria: 'salud',
      prioridad: 'alta',
      asignado_a: { id: 2, nombre: 'Ana' },
    });
    expect(ItemEquipaje.desdeFila({
      id: 3, nombre: 'Manta', listo: false, tipo: 'general', categoria: 'general',
      prioridad: 'media', asignado_id: null, asignado_nombre: null, creado_por: 2,
    }).tipo).toBe('compartido');
    expect(() => ItemEquipaje.desdeFila({
      id: 1, nombre: 'Botiquín', listo: 'yes', asignado_id: null,
      asignado_nombre: null, creado_por: 2,
    })).toThrow('Fila de equipaje inválida.');
  });
});
