import type { Categoria } from '../models/gasto';

// Forma de los datos que ya pasaron por validate() y llegan a los controladores
export interface DatosRegistro { nombre: string; correo: string; contrasena: string }
export interface DatosLogin { correo: string; contrasena: string }
export interface DatosViaje { nombre: string; destino: string; fecha_inicio: string; fecha_fin: string; presupuesto_total: number }
export interface DatosParticipante { correo: string }

// Modulo actividades: forma de los datos validados para crear o editar una actividad.
export interface DatosActividad {
  titulo: string;
  descripcion: string | null;
  lugar: string | null;
  fecha: string;
  hora: string;
}

export interface DatosGasto { descripcion: string; monto: number; categoria: Categoria; fecha: string; pagado_por: number; participantes: number[] }

