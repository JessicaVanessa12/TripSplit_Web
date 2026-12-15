import { idValido, textoValido } from '../dataSources/guardas';
import type { PrioridadEquipaje, TipoEquipaje } from '../types/datos';

export interface UsuarioAsignado {
  id: number;
  nombre: string;
}

export type FilaItemEquipaje = Record<string, unknown>;

export default class ItemEquipaje {
  id: number;
  nombre: string;
  listo: boolean;
  tipo: TipoEquipaje;
  categoria: string;
  prioridad: PrioridadEquipaje;
  asignado_a: UsuarioAsignado | null;
  creado_por: number;

  private constructor(fila: {
    id: number;
    nombre: string;
    listo: boolean;
    tipo: TipoEquipaje;
    categoria: string;
    prioridad: PrioridadEquipaje;
    asignado_a: UsuarioAsignado | null;
    creado_por: number;
  }) {
    this.id = fila.id;
    this.nombre = fila.nombre;
    this.listo = fila.listo;
    this.tipo = fila.tipo;
    this.categoria = fila.categoria;
    this.prioridad = fila.prioridad;
    this.asignado_a = fila.asignado_a;
    this.creado_por = fila.creado_por;
  }

  static desdeFila(fila: FilaItemEquipaje): ItemEquipaje {
    const listoValido = fila.listo === true || fila.listo === false
      || fila.listo === 1 || fila.listo === 0
      || fila.listo === '1' || fila.listo === '0';
    const tipo = fila.tipo === 'general' ? 'compartido' : fila.tipo;
    const asignadoNulo = fila.asignado_id === null || fila.asignado_id === undefined;
    let asignado: UsuarioAsignado | null = null;
    if (!asignadoNulo) {
      if (!idValido(fila.asignado_id) || !textoValido(fila.asignado_nombre, 100)) {
        throw new Error('Fila de equipaje inválida.');
      }
      asignado = { id: Number(fila.asignado_id), nombre: fila.asignado_nombre.trim() };
    }

    if (
      !idValido(fila.id)
      || !idValido(fila.creado_por)
      || !textoValido(fila.nombre, 120)
      || !listoValido
      || (tipo !== 'personal' && tipo !== 'compartido')
      || !textoValido(fila.categoria, 40)
      || (fila.prioridad !== 'baja' && fila.prioridad !== 'media' && fila.prioridad !== 'alta')
      || (asignadoNulo && fila.asignado_nombre !== null && fila.asignado_nombre !== undefined)
    ) {
      throw new Error('Fila de equipaje inválida.');
    }

    return new ItemEquipaje({
      id: Number(fila.id),
      nombre: fila.nombre.trim(),
      listo: fila.listo === true || fila.listo === 1 || fila.listo === '1',
      tipo,
      categoria: fila.categoria.trim(),
      prioridad: fila.prioridad,
      asignado_a: asignado,
      creado_por: Number(fila.creado_por),
    });
  }
}
