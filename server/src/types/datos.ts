import type { Categoria } from '../models/gasto';

// Forma de los datos que ya pasaron por validate() y llegan a los controladores
export interface DatosRegistro { nombre: string; correo: string; contrasena: string }
export interface DatosLogin { correo: string; contrasena: string }
export interface DatosViaje { nombre: string; destino: string; fecha_inicio: string; fecha_fin: string; presupuesto_total: number }
export interface DatosParticipante { correo: string }
export interface DatosCodigoInvitacion { codigo_invitacion: string }
export interface DatosGasto { descripcion: string; monto: number; categoria: Categoria; fecha: string; pagado_por: number; participantes: number[] }

// Formas de datos validados para crear o editar actividades.
export interface DatosActividad {
  titulo: string;
  descripcion: string | null;
  lugar: string | null;
  fecha: string;
  hora: string;
}

// Formas de datos validados para crear o actualizar un ítem de equipaje.
export interface DatosCrearEquipaje {
  nombre: string;
  asignado_a: number | null;
}

export interface DatosPatchEquipaje {
  listo: boolean;
}

export interface DatosNuevoPago { a_usuario_id: number; monto: number }

