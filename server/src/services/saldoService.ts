// Cálculo de saldos del viaje (HU-11): quién puso de más, quién debe y qué transferencias lo dejan todo en cero.
// Todas las cuentas se hacen en centavos (enteros) para que no haya errores de decimales.
import * as gastoDataSource from '../dataSources/gastoDataSource';
import * as pagoDataSource from '../dataSources/pagoDataSource';
import * as viajeDataSource from '../dataSources/viajeDataSource';
import type Gasto from '../models/gasto';
import type Pago from '../models/pago';
import type { Participante } from '../models/viaje';
import type { ResumenSaldos, SaldoUsuario, Transferencia } from '../models/saldo';

const centavos = (n: number): number => Math.round(n * 100);

interface Cuenta { nombre: string; pagado: number; debe: number; pagosHechos: number; pagosRecibidos: number }

export function calcularSaldos(participantes: Participante[], gastos: Gasto[], pagos: Pago[]): SaldoUsuario[] {
  const cuentas = new Map<number, Cuenta>();
  // si alguien ya no participa pero tiene gastos o pagos, se sigue contando para que la suma de todos siga dando cero
  const cuentaDe = (id: number, nombre: string): Cuenta => {
    if (!cuentas.has(id)) cuentas.set(id, { nombre, pagado: 0, debe: 0, pagosHechos: 0, pagosRecibidos: 0 });
    return cuentas.get(id)!;
  };

  participantes.forEach((p) => cuentaDe(p.id, p.nombre));
  for (const g of gastos) {
    cuentaDe(g.pagado_por.id, g.pagado_por.nombre).pagado += centavos(g.monto);
    for (const parte of g.partes) cuentaDe(parte.usuario_id, parte.nombre).debe += centavos(parte.monto);
  }
  for (const p of pagos) {
    cuentaDe(p.de.id, p.de.nombre).pagosHechos += centavos(p.monto);
    cuentaDe(p.a.id, p.a.nombre).pagosRecibidos += centavos(p.monto);
  }

  return [...cuentas.entries()].map(([id, c]) => ({
    usuario_id: id,
    nombre: c.nombre,
    pagado: c.pagado / 100,
    debe: c.debe / 100,
    // quien paga una liquidación mejora su saldo y quien la recibe lo baja
    neto: (c.pagado - c.debe + c.pagosHechos - c.pagosRecibidos) / 100,
  }));
}

// Va juntando a quien más debe con a quien más le deben hasta dejar todo en cero.
// Así quedan pocas transferencias (a lo mucho una menos que el número de personas).
export function sugerirTransferencias(saldos: SaldoUsuario[]): Transferencia[] {
  const aLista = (signo: 1 | -1) => saldos
    .map((s) => ({ id: s.usuario_id, nombre: s.nombre, resta: signo * centavos(s.neto) }))
    .filter((s) => s.resta > 0);
  const deudores = aLista(-1);
  const acreedores = aLista(1);
  // el más grande primero y, si empatan, el de menor id, para que el resultado siempre sea el mismo
  const masGrande = (a: { id: number; resta: number }, b: { id: number; resta: number }) => b.resta - a.resta || a.id - b.id;

  const transferencias: Transferencia[] = [];
  while (deudores.length && acreedores.length) {
    deudores.sort(masGrande);
    acreedores.sort(masGrande);
    const deudor = deudores[0];
    const acreedor = acreedores[0];
    const monto = Math.min(deudor.resta, acreedor.resta);
    transferencias.push({ de: { id: deudor.id, nombre: deudor.nombre }, a: { id: acreedor.id, nombre: acreedor.nombre }, monto: monto / 100 });
    deudor.resta -= monto;
    acreedor.resta -= monto;
    if (deudor.resta === 0) deudores.shift();
    if (acreedor.resta === 0) acreedores.shift();
  }
  return transferencias;
}

export async function obtenerSaldos(viajeId: string): Promise<ResumenSaldos> {
  const [participantes, gastos, pagos] = await Promise.all([
    viajeDataSource.participantes(viajeId),
    gastoDataSource.listar(viajeId),
    pagoDataSource.listar(viajeId),
  ]);
  const saldos = calcularSaldos(participantes, gastos, pagos);
  return { saldos, transferencias: sugerirTransferencias(saldos) };
}
