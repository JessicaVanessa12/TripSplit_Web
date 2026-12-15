import { fechaValida, idValido, montoValido, textoValido } from '../dataSources/guardas';

export type FilaActividad = Record<string, unknown>;

export interface UsuarioResponsable {
  id: number;
  nombre: string;
}

export default class Actividad {
  id: number;
  titulo: string;
  descripcion: string | null;
  lugar: string | null;
  categoria: string;
  fecha: string;
  hora: string;
  hora_fin: string | null;
  costo_estimado: number | null;
  responsable: UsuarioResponsable | null;
  creado_por: number;

  private constructor(fila: {
    id: number;
    titulo: string;
    descripcion: string | null;
    lugar: string | null;
    categoria: string;
    fecha: string;
    hora: string;
    hora_fin: string | null;
    costo_estimado: number | null;
    responsable: UsuarioResponsable | null;
    creado_por: number;
  }) {
    this.id = fila.id;
    this.titulo = fila.titulo;
    this.descripcion = fila.descripcion;
    this.lugar = fila.lugar;
    this.categoria = fila.categoria;
    this.fecha = fila.fecha;
    this.hora = fila.hora;
    this.hora_fin = fila.hora_fin;
    this.costo_estimado = fila.costo_estimado;
    this.responsable = fila.responsable;
    this.creado_por = fila.creado_por;
  }

  static desdeFila(fila: FilaActividad): Actividad {
    const textoOpcionalValido = (valor: unknown, maximo: number): valor is string | null =>
      valor === null || textoValido(valor, maximo);
    const responsableNulo = fila.responsable_id === null || fila.responsable_id === undefined;
    const horaFinValida = fila.hora_fin === null
      || (typeof fila.hora_fin === 'string'
        && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(fila.hora_fin)
        && fila.hora_fin > String(fila.hora));
    let responsable: UsuarioResponsable | null = null;
    if (!responsableNulo) {
      if (!idValido(fila.responsable_id) || !textoValido(fila.responsable_nombre, 100)) {
        throw new Error('Fila de actividad inválida.');
      }
      responsable = { id: Number(fila.responsable_id), nombre: fila.responsable_nombre.trim() };
    }

    if (
      !idValido(fila.id)
      || !idValido(fila.creado_por)
      || !textoValido(fila.titulo, 150)
      || !textoOpcionalValido(fila.descripcion, 300)
      || !textoOpcionalValido(fila.lugar, 150)
      || !textoValido(fila.categoria, 40)
      || !fechaValida(fila.fecha)
      || typeof fila.hora !== 'string'
      || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(fila.hora)
      || !horaFinValida
      || (fila.costo_estimado !== null && !montoValido(fila.costo_estimado))
      || (responsableNulo && fila.responsable_nombre !== null && fila.responsable_nombre !== undefined)
    ) {
      throw new Error('Fila de actividad inválida.');
    }

    return new Actividad({
      id: Number(fila.id),
      titulo: fila.titulo.trim(),
      descripcion: fila.descripcion === null ? null : fila.descripcion.trim(),
      lugar: fila.lugar === null ? null : fila.lugar.trim(),
      categoria: fila.categoria.trim(),
      fecha: fila.fecha,
      hora: fila.hora,
      hora_fin: fila.hora_fin === null ? null : String(fila.hora_fin),
      costo_estimado: fila.costo_estimado === null ? null : Number(fila.costo_estimado),
      responsable,
      creado_por: Number(fila.creado_por),
    });
  }
}
