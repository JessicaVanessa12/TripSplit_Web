// Forma de los datos que ya pasaron por validate() y llegan a los controladores
export interface DatosRegistro { nombre: string; correo: string; contrasena: string }
export interface DatosLogin { correo: string; contrasena: string }
export interface DatosViaje { nombre: string; destino: string; fecha_inicio: string; fecha_fin: string; presupuesto_total: number }
export interface DatosParticipante { correo: string }

// Modulo equipaje: formas de los datos validados para crear o actualizar un ítem.
export interface DatosCrearEquipaje {
  nombre: string;
  asignado_a: number | null;
}

export interface DatosPatchEquipaje {
  listo: boolean;
}
