process.env.NODE_ENV = 'test';

import * as gastoDataSource from '../../src/dataSources/gastoDataSource';
import * as pagoDataSource from '../../src/dataSources/pagoDataSource';
import * as viajeDataSource from '../../src/dataSources/viajeDataSource';
import { calcularSaldos, obtenerSaldos, sugerirTransferencias } from '../../src/services/saldoService';
import { repartirEnPartesIguales } from '../../src/services/gastoService';
import Gasto from '../../src/models/gasto';
import Pago from '../../src/models/pago';
import type { Participante } from '../../src/models/viaje';
import type { SaldoUsuario } from '../../src/models/saldo';

jest.mock('../../src/dataSources/gastoDataSource');
jest.mock('../../src/dataSources/pagoDataSource');
jest.mock('../../src/dataSources/viajeDataSource');

const gente: Participante[] = [
  { id: 1, nombre: 'Ana', correo: 'a@a.com', rol: 'organizador' },
  { id: 2, nombre: 'Beto', correo: 'b@b.com', rol: 'participante' },
  { id: 3, nombre: 'Cami', correo: 'c@c.com', rol: 'participante' },
];
const nombreDe = (id: number) => gente.find((p) => p.id === id)?.nombre ?? `Persona ${id}`;

// arma un gasto que paga una persona y se divide en partes iguales entre otras
const gasto = (id: number, monto: number, pagó: number, entre: number[]) => new Gasto({
  id, descripcion: `Gasto ${id}`, monto, categoria: 'otros', fecha: '2026-10-13',
  pagado_por: { id: pagó, nombre: nombreDe(pagó) },
  partes: repartirEnPartesIguales(monto, entre).map((p) => ({ ...p, nombre: nombreDe(p.usuario_id) })),
});
const pago = (id: number, de: number, a: number, monto: number) =>
  new Pago({ id, de: { id: de, nombre: nombreDe(de) }, a: { id: a, nombre: nombreDe(a) }, monto, fecha: '2026-10-20' });
const saldo = (usuario_id: number, neto: number): SaldoUsuario => ({ usuario_id, nombre: nombreDe(usuario_id), pagado: 0, debe: 0, neto });
const sumaCentavos = (saldos: SaldoUsuario[]) => saldos.reduce((s, x) => s + Math.round(x.neto * 100), 0);

beforeEach(() => jest.resetAllMocks());

describe('calcularSaldos', () => {
  test('sin gastos todos quedan en cero', () => {
    const r = calcularSaldos(gente, [], []);
    expect(r).toHaveLength(3);
    r.forEach((s) => expect(s).toMatchObject({ pagado: 0, debe: 0, neto: 0 }));
  });

  test('un gasto pagado por una persona y dividido entre tres', () => {
    const r = calcularSaldos(gente, [gasto(1, 184, 1, [1, 2, 3])], []);
    expect(r).toEqual([
      { usuario_id: 1, nombre: 'Ana', pagado: 184, debe: 61.34, neto: 122.66 },
      { usuario_id: 2, nombre: 'Beto', pagado: 0, debe: 61.33, neto: -61.33 },
      { usuario_id: 3, nombre: 'Cami', pagado: 0, debe: 61.33, neto: -61.33 },
    ]);
    expect(sumaCentavos(r)).toBe(0);
  });

  test('varios gastos de distintas personas se suman', () => {
    const r = calcularSaldos(gente, [gasto(1, 184, 1, [1, 2, 3]), gasto(2, 90, 2, [1, 2, 3])], []);
    expect(r.map((s) => s.neto)).toEqual([92.66, -1.33, -91.33]);
    expect(sumaCentavos(r)).toBe(0);
  });

  test('un gasto dividido solo entre algunas personas no le cobra al resto', () => {
    const r = calcularSaldos(gente, [gasto(1, 50, 1, [2, 3])], []);
    expect(r.map((s) => s.neto)).toEqual([50, -25, -25]);
  });

  test('un pago de liquidación mejora el saldo de quien paga y baja el de quien recibe', () => {
    const r = calcularSaldos(gente, [gasto(1, 184, 1, [1, 2, 3])], [pago(1, 2, 1, 61.33)]);
    expect(r.map((s) => s.neto)).toEqual([61.33, 0, -61.33]);
    expect(sumaCentavos(r)).toBe(0);
  });

  test('pagar todo lo que se debe deja todos en cero', () => {
    const r = calcularSaldos(gente, [gasto(1, 184, 1, [1, 2, 3])], [pago(1, 2, 1, 61.33), pago(2, 3, 1, 61.33)]);
    r.forEach((s) => expect(s.neto).toBe(0));
  });

  test('quien ya no participa en el viaje pero tiene gastos se sigue contando', () => {
    const sinCami = gente.filter((p) => p.id !== 3);
    const r = calcularSaldos(sinCami, [gasto(1, 90, 1, [1, 2, 3])], []);
    expect(r.map((s) => s.usuario_id)).toEqual([1, 2, 3]);
    expect(sumaCentavos(r)).toBe(0);
  });

  test('los centavos sueltos no dejan diferencias', () => {
    const gastos = [gasto(1, 0.01, 1, [1, 2, 3]), gasto(2, 19.99, 2, [1, 2, 3]), gasto(3, 100.01, 3, [1, 2])];
    expect(sumaCentavos(calcularSaldos(gente, gastos, []))).toBe(0);
  });
});

describe('sugerirTransferencias', () => {
  test('nadie debe nada -> sin transferencias', () => {
    expect(sugerirTransferencias([saldo(1, 0), saldo(2, 0)])).toEqual([]);
  });

  test('una deuda sencilla', () => {
    expect(sugerirTransferencias([saldo(1, 61.33), saldo(2, -61.33)])).toEqual([
      { de: { id: 2, nombre: 'Beto' }, a: { id: 1, nombre: 'Ana' }, monto: 61.33 },
    ]);
  });

  test('una cadena de deudas se simplifica: A le debe a B y B a C queda A le paga a C', () => {
    const r = sugerirTransferencias([saldo(1, -10), saldo(2, 0), saldo(3, 10)]);
    expect(r).toEqual([{ de: { id: 1, nombre: 'Ana' }, a: { id: 3, nombre: 'Cami' }, monto: 10 }]);
  });

  test('varios deudores y un acreedor', () => {
    const r = sugerirTransferencias([saldo(1, 92.66), saldo(2, -1.33), saldo(3, -91.33)]);
    expect(r).toEqual([
      { de: { id: 3, nombre: 'Cami' }, a: { id: 1, nombre: 'Ana' }, monto: 91.33 },
      { de: { id: 2, nombre: 'Beto' }, a: { id: 1, nombre: 'Ana' }, monto: 1.33 },
    ]);
  });

  test('si hay empate se elige siempre a la misma persona (menor id)', () => {
    const r = sugerirTransferencias([saldo(1, -20), saldo(2, -20), saldo(3, 40)]);
    expect(r.map((t) => t.de.id)).toEqual([1, 2]);
  });

  test('el resultado no cambia al correrlo otra vez con los mismos datos', () => {
    const datos = [saldo(1, 33.34), saldo(2, -10.1), saldo(3, -23.24)];
    expect(sugerirTransferencias(datos)).toEqual(sugerirTransferencias(datos));
  });
});

describe('propiedades con muchos casos al azar', () => {
  // generador de números repetible, para que la prueba dé siempre lo mismo
  const azar = (semilla: number) => () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };

  test('la suma de los saldos es 0 y las transferencias dejan a todos en cero', () => {
    const rnd = azar(2026);
    for (let caso = 0; caso < 300; caso++) {
      const n = 2 + Math.floor(rnd() * 7);
      const ids = Array.from({ length: n }, (_, i) => i + 1);
      const personas: Participante[] = ids.map((id) => ({ id, nombre: `P${id}`, correo: `p${id}@x.com`, rol: 'participante' }));
      const gastos: Gasto[] = [];
      for (let g = 0; g < 1 + Math.floor(rnd() * 8); g++) {
        const monto = Math.round((0.01 + rnd() * 999) * 100) / 100;
        const entre = ids.filter(() => rnd() < 0.6);
        const quienes = entre.length ? entre : [ids[0]];
        const pagó = ids[Math.floor(rnd() * n)];
        gastos.push(new Gasto({
          id: g, descripcion: 'x', monto, categoria: 'otros', fecha: '2026-10-13', pagado_por: { id: pagó, nombre: `P${pagó}` },
          partes: repartirEnPartesIguales(monto, quienes).map((p) => ({ ...p, nombre: `P${p.usuario_id}` })),
        }));
      }
      const saldos = calcularSaldos(personas, gastos, []);
      expect(sumaCentavos(saldos)).toBe(0);

      const transferencias = sugerirTransferencias(saldos);
      expect(transferencias.length).toBeLessThanOrEqual(n - 1);
      // si todas las transferencias se pagan, nadie debe ni le deben nada
      const pagos = transferencias.map((t, i) => new Pago({ id: i, de: t.de, a: t.a, monto: t.monto, fecha: '2026-10-20' }));
      calcularSaldos(personas, gastos, pagos).forEach((s) => expect(Math.round(s.neto * 100)).toBe(0));
    }
  });
});

describe('obtenerSaldos', () => {
  test('junta participantes, gastos y pagos y devuelve saldos con transferencias', async () => {
    jest.mocked(viajeDataSource.participantes).mockResolvedValue(gente);
    jest.mocked(gastoDataSource.listar).mockResolvedValue([gasto(1, 90, 1, [1, 2, 3])]);
    jest.mocked(pagoDataSource.listar).mockResolvedValue([]);
    const r = await obtenerSaldos('4');
    expect(r.saldos.map((s) => s.neto)).toEqual([60, -30, -30]);
    expect(r.transferencias).toHaveLength(2);
    expect(viajeDataSource.participantes).toHaveBeenCalledWith('4');
  });
});
