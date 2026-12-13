// Formas de los resultados del presupuesto (HU-14). Son solo datos, el cálculo está en services/presupuestoService.ts
import type { Categoria } from './gasto';

export interface TotalCategoria { categoria: Categoria; total: number }

export interface Presupuesto {
  total: number; // presupuesto del viaje
  gastado: number; // suma de todos los gastos
  restante: number; // total - gastado (negativo si se pasó)
  porcentaje: number; // gastado / total * 100, con un decimal
  excedido: boolean; // true si lo gastado supera el presupuesto
  por_categoria: TotalCategoria[];
}
