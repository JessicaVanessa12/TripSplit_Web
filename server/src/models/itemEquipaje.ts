// Representa un ítem de la lista de equipaje dentro de un viaje.
export interface UsuarioAsignado {
  id: number;
  nombre: string;
}

export interface FilaItemEquipaje {
  id: number;
  nombre: string;
  listo: boolean;
  asignado_a: UsuarioAsignado | null;
  creado_por: number;
}

export default class ItemEquipaje {
  id: number;
  nombre: string;
  listo: boolean;
  asignado_a: UsuarioAsignado | null;
  creado_por: number;

  constructor(fila: FilaItemEquipaje) {
    this.id = fila.id;
    this.nombre = fila.nombre;
    this.listo = fila.listo;
    this.asignado_a = fila.asignado_a;
    this.creado_por = fila.creado_por;
  }
}
