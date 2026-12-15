// Lógica de viajes y participantes. El controlador solo recibe y responde,
// y las consultas a la base de datos están en viajeDataSource.
import * as viajeDataSource from '../dataSources/viajeDataSource';
import * as usuarioService from './usuarioService';
import ErrorServicio from './errorServicio';
import type Viaje from '../models/viaje';
import type { Participante, Rol, ViajeDeUsuario } from '../models/viaje';
import type { SolicitudUnion } from '../models/solicitudUnion';
import type { DatosViaje } from '../types/datos';

const NO_ENCONTRADO = 'Viaje no encontrado';

export function crear(datos: DatosViaje, organizadorId: number): Promise<Viaje> {
  return viajeDataSource.crear(datos, organizadorId);
}

export function listarDeUsuario(usuarioId: number): Promise<ViajeDeUsuario[]> {
  return viajeDataSource.listarDeUsuario(usuarioId);
}

// rol del usuario en el viaje, o null si no participa
export function obtenerRol(viajeId: string, usuarioId: number): Promise<Rol | null> {
  return viajeDataSource.rolDeUsuario(viajeId, usuarioId);
}

export async function existe(viajeId: string): Promise<boolean> {
  return (await viajeDataSource.buscarPorId(viajeId)) !== null;
}

export async function detalle(viajeId: string, rol: Rol): Promise<Viaje & { rol: Rol; participantes: Participante[] }> {
  const viaje = await viajeDataSource.buscarPorId(viajeId);
  if (!viaje) throw new ErrorServicio(404, NO_ENCONTRADO);
  return Object.assign(viaje, { rol, participantes: await viajeDataSource.participantes(viajeId) });
}

export async function editar(viajeId: string, datos: DatosViaje): Promise<Viaje> {
  await viajeDataSource.actualizar(viajeId, datos);
  const viaje = await viajeDataSource.buscarPorId(viajeId);
  if (!viaje) throw new ErrorServicio(404, NO_ENCONTRADO);
  return viaje;
}

export async function eliminar(viajeId: string): Promise<void> {
  if (!(await viajeDataSource.eliminar(viajeId))) throw new ErrorServicio(404, NO_ENCONTRADO);
}

export async function agregarParticipante(viajeId: string, correo: string): Promise<Participante> {
  const usuario = await usuarioService.buscarPorCorreo(correo);
  if (!usuario) throw new ErrorServicio(404, 'No hay un usuario registrado con ese correo');
  if (await viajeDataSource.rolDeUsuario(viajeId, usuario.id)) throw new ErrorServicio(409, 'La persona ya participa en el viaje');
  await viajeDataSource.agregarParticipante(viajeId, usuario.id);
  return { ...usuario, rol: 'participante' };
}

export async function retirarParticipante(viajeId: string, usuarioId: string): Promise<void> {
  if (!(await viajeDataSource.retirarParticipante(viajeId, usuarioId)))
    throw new ErrorServicio(404, 'Participante no encontrado (el organizador no se puede retirar)');
}

export async function solicitarUnion(codigo: string, usuarioId: number): Promise<{ id: number; viaje_id: number; estado: 'pendiente' }> {
  const viajeId = await viajeDataSource.buscarIdPorCodigo(codigo);
  if (viajeId === null) throw new ErrorServicio(404, 'El código de invitación no es válido');
  if (await viajeDataSource.rolDeUsuario(viajeId, usuarioId))
    throw new ErrorServicio(409, 'Ya participas en este viaje');
  const solicitudId = await viajeDataSource.crearSolicitudUnion(viajeId, usuarioId);
  if (solicitudId === null) throw new ErrorServicio(409, 'Ya enviaste una solicitud para este viaje');
  return { id: solicitudId, viaje_id: viajeId, estado: 'pendiente' };
}

export function listarSolicitudesUnion(viajeId: string): Promise<SolicitudUnion[]> {
  return viajeDataSource.listarSolicitudesUnion(viajeId);
}

export async function aceptarSolicitudUnion(viajeId: string, solicitudId: string): Promise<Participante> {
  const participante = await viajeDataSource.aceptarSolicitudUnion(viajeId, solicitudId);
  if (!participante) throw new ErrorServicio(404, 'Solicitud no encontrada');
  return participante;
}

export async function rechazarSolicitudUnion(viajeId: string, solicitudId: string): Promise<void> {
  if (!(await viajeDataSource.rechazarSolicitudUnion(viajeId, solicitudId)))
    throw new ErrorServicio(404, 'Solicitud no encontrada');
}

export async function rotarCodigoInvitacion(viajeId: string): Promise<{ codigo_invitacion: string }> {
  const codigo = await viajeDataSource.rotarCodigoInvitacion(viajeId);
  if (!codigo) throw new ErrorServicio(404, NO_ENCONTRADO);
  return { codigo_invitacion: codigo };
}
