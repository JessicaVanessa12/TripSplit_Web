// Representa una actividad del itinerario de un viaje.
export interface FilaActividad {
  id: number;
  titulo: string;
  descripcion: string | null;
  lugar: string | null;
  fecha: string;
  hora: string;
  creado_por: number;
}

export default class Actividad {
  id: number;
  titulo: string;
  descripcion: string | null;
  lugar: string | null;
  fecha: string;
  hora: string;
  creado_por: number;

  constructor(fila: FilaActividad) {
    this.id = fila.id;
    this.titulo = fila.titulo;
    this.descripcion = fila.descripcion;
    this.lugar = fila.lugar;
    this.fecha = fila.fecha;
    this.hora = fila.hora;
    this.creado_por = fila.creado_por;
  }
}
