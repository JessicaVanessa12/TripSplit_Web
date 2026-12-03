// Modelo de pago de liquidación: dinero que una persona le entrega a otra para saldar lo que debe.
// No sabe nada de SQL, eso está en dataSources/pagoDataSource.ts
export interface Persona { id: number; nombre: string }

export interface DatosPago {
  id: number;
  de: Persona;
  a: Persona;
  monto: number;
  fecha: string; // AAAA-MM-DD
}

export default class Pago {
  id: number;
  de: Persona;
  a: Persona;
  monto: number;
  fecha: string;

  constructor(d: DatosPago) {
    this.id = d.id;
    this.de = d.de;
    this.a = d.a;
    this.monto = d.monto;
    this.fecha = d.fecha;
  }
}
