import { fechaValida, idValido, textoValido } from '../dataSources/guardas';

export type FilaActividad = Record<string, unknown>;

export default class Actividad {
  id: number;
  titulo: string;
  descripcion: string | null;
  lugar: string | null;
  fecha: string;
  hora: string;
  creado_por: number;

  private constructor(fila: {
    id: number;
    titulo: string;
    descripcion: string | null;
    lugar: string | null;
    fecha: string;
    hora: string;
    creado_por: number;
  }) {
    this.id = fila.id;
    this.titulo = fila.titulo;
    this.descripcion = fila.descripcion;
    this.lugar = fila.lugar;
    this.fecha = fila.fecha;
    this.hora = fila.hora;
    this.creado_por = fila.creado_por;
  }

  static desdeFila(fila: FilaActividad): Actividad {
    const textoOpcionalValido = (valor: unknown, maximo: number): valor is string | null =>
      valor === null || textoValido(valor, maximo);
    if (
      !idValido(fila.id)
      || !idValido(fila.creado_por)
      || !textoValido(fila.titulo, 150)
      || !textoOpcionalValido(fila.descripcion, 300)
      || !textoOpcionalValido(fila.lugar, 150)
      || !fechaValida(fila.fecha)
      || typeof fila.hora !== 'string'
      || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(fila.hora)
    ) {
      throw new Error('Fila de actividad inválida.');
    }

    return new Actividad({
      id: Number(fila.id),
      titulo: fila.titulo.trim(),
      descripcion: fila.descripcion === null ? null : fila.descripcion.trim(),
      lugar: fila.lugar === null ? null : fila.lugar.trim(),
      fecha: fila.fecha,
      hora: fila.hora,
      creado_por: Number(fila.creado_por),
    });
  }
}
