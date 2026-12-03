// Formas de los resultados de saldos (HU-11). Son solo datos, el cálculo está en services/saldoService.ts
import type { Persona } from './pago';

// pagado: lo que la persona puso de su bolsillo en los gastos
// debe: lo que le toca de todos los gastos
// neto: pagado - debe, ajustado con los pagos de liquidación (positivo = le deben, negativo = debe)
export interface SaldoUsuario {
  usuario_id: number;
  nombre: string;
  pagado: number;
  debe: number;
  neto: number;
}

export interface Transferencia { de: Persona; a: Persona; monto: number }

export interface ResumenSaldos {
  saldos: SaldoUsuario[];
  transferencias: Transferencia[];
}
