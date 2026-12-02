// Modelo de viaje: describe los datos de un viaje y reglas simples sobre sus fechas.
// No sabe nada de SQL, eso está en dataSources/viajeDataSource.ts
export type Rol = 'organizador' | 'participante';

export interface DatosViaje {
  id: number;
  nombre: string;
  destino: string;
  fecha_inicio: string; // AAAA-MM-DD
  fecha_fin: string; // AAAA-MM-DD
  presupuesto_total: number;
  organizador_id: number;
  codigo_invitacion: string;
}

// un viaje tal como se muestra en la lista de "mis viajes" (incluye el rol de quien lo ve)
export interface ViajeDeUsuario {
  id: number;
  nombre: string;
  destino: string;
  fecha_inicio: string;
  fecha_fin: string;
  presupuesto_total: number;
  rol: Rol;
}

export interface Participante {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
}

export default class Viaje {
  id: number;
  nombre: string;
  destino: string;
  fecha_inicio: string;
  fecha_fin: string;
  presupuesto_total: number;
  organizador_id: number;
  codigo_invitacion: string;

  constructor(d: DatosViaje) {
    this.id = d.id;
    this.nombre = d.nombre;
    this.destino = d.destino;
    this.fecha_inicio = d.fecha_inicio;
    this.fecha_fin = d.fecha_fin;
    this.presupuesto_total = d.presupuesto_total;
    this.organizador_id = d.organizador_id;
    this.codigo_invitacion = d.codigo_invitacion;
  }

  // las fechas son texto AAAA-MM-DD, por eso se pueden comparar directamente
  contieneFecha(fecha: string): boolean {
    return fecha >= this.fecha_inicio && fecha <= this.fecha_fin;
  }
}
