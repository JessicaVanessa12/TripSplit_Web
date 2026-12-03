// Modelo de gasto: describe un gasto compartido del viaje y cómo se divide entre las personas.
// No sabe nada de SQL, eso está en dataSources/gastoDataSource.ts
export const CATEGORIAS = ['hospedaje', 'transporte', 'comida', 'otros'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export interface Pagador { id: number; nombre: string }
// lo que le toca pagar a cada persona de este gasto
export interface ParteGasto { usuario_id: number; nombre: string; monto: number }

export interface DatosModeloGasto {
  id: number;
  descripcion: string;
  monto: number;
  categoria: Categoria;
  fecha: string; // AAAA-MM-DD
  pagado_por: Pagador;
  partes: ParteGasto[];
}

export default class Gasto {
  id: number;
  descripcion: string;
  monto: number;
  categoria: Categoria;
  fecha: string;
  pagado_por: Pagador;
  partes: ParteGasto[];

  constructor(d: DatosModeloGasto) {
    this.id = d.id;
    this.descripcion = d.descripcion;
    this.monto = d.monto;
    this.categoria = d.categoria;
    this.fecha = d.fecha;
    this.pagado_por = d.pagado_por;
    this.partes = d.partes;
  }

  // cuánto le toca pagar a una persona de este gasto (0 si no participa en él)
  parteDe(usuarioId: number): number {
    return this.partes.find((p) => p.usuario_id === usuarioId)?.monto ?? 0;
  }
}
