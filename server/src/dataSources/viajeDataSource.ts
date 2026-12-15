// Fuente de datos de viajes: aquí están todas las consultas SQL de viajes y participantes_viaje.
import crypto from 'crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import Viaje from '../models/viaje';
import type { Participante, Rol, ViajeDeUsuario } from '../models/viaje';
import type { SolicitudUnion } from '../models/solicitudUnion';
import type { DatosViaje as DatosFormulario } from '../types/datos';

// las fechas se piden como texto AAAA-MM-DD para que no cambien por la zona horaria
const FECHAS = "DATE_FORMAT(fecha_inicio,'%Y-%m-%d') AS fecha_inicio, DATE_FORMAT(fecha_fin,'%Y-%m-%d') AS fecha_fin";
const nuevoCodigoInvitacion = (): string => crypto.randomBytes(4).toString('hex').toUpperCase();

// Crea el viaje y registra al creador como organizador (transacción)
export async function crear(d: DatosFormulario, organizadorId: number): Promise<Viaje> {
  const cn = await db.getConnection();
  try {
    await cn.beginTransaction();
    const codigo = nuevoCodigoInvitacion();
    const [r] = await cn.execute<ResultSetHeader>(
      `INSERT INTO viajes (nombre, destino, fecha_inicio, fecha_fin, presupuesto_total, organizador_id, codigo_invitacion)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [d.nombre, d.destino, d.fecha_inicio, d.fecha_fin, d.presupuesto_total, organizadorId, codigo]);
    await cn.execute("INSERT INTO participantes_viaje (viaje_id, usuario_id, rol) VALUES (?, ?, 'organizador') ON DUPLICATE KEY UPDATE rol = 'organizador'", [r.insertId, organizadorId]);
    await cn.commit();
    return new Viaje({ id: r.insertId, ...d, organizador_id: organizadorId, codigo_invitacion: codigo });
  } catch (e) { await cn.rollback(); throw e; } finally { cn.release(); }
}

// viajes en los que participa el usuario, con su rol en cada uno
export async function listarDeUsuario(usuarioId: number): Promise<ViajeDeUsuario[]> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT v.id, v.nombre, v.destino, v.presupuesto_total, p.rol,
            DATE_FORMAT(v.fecha_inicio,'%Y-%m-%d') AS fecha_inicio, DATE_FORMAT(v.fecha_fin,'%Y-%m-%d') AS fecha_fin
     FROM viajes v JOIN participantes_viaje p ON p.viaje_id = v.id
     WHERE p.usuario_id = ? ORDER BY v.fecha_inicio`, [usuarioId]);
  return rows.map((f) => ({
    id: f.id, nombre: f.nombre, destino: f.destino, fecha_inicio: f.fecha_inicio,
    fecha_fin: f.fecha_fin, presupuesto_total: f.presupuesto_total, rol: f.rol,
  }));
}

export async function buscarPorId(id: number | string): Promise<Viaje | null> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT id, nombre, destino, presupuesto_total, organizador_id, codigo_invitacion, ${FECHAS} FROM viajes WHERE id = ?`, [id]);
  const f = rows[0];
  if (!f) return null;
  return new Viaje({
    id: f.id, nombre: f.nombre, destino: f.destino, fecha_inicio: f.fecha_inicio, fecha_fin: f.fecha_fin,
    presupuesto_total: f.presupuesto_total, organizador_id: f.organizador_id, codigo_invitacion: f.codigo_invitacion,
  });
}

// cambia los datos del viaje (no toca al organizador ni el código de invitación)
export async function actualizar(id: number | string, d: DatosFormulario): Promise<void> {
  await db.execute(
    'UPDATE viajes SET nombre = ?, destino = ?, fecha_inicio = ?, fecha_fin = ?, presupuesto_total = ? WHERE id = ?',
    [d.nombre, d.destino, d.fecha_inicio, d.fecha_fin, d.presupuesto_total, id]);
}

// al borrar el viaje, la base de datos borra solas sus actividades, gastos, pagos, equipaje y participantes (ON DELETE CASCADE)
export async function eliminar(id: number | string): Promise<boolean> {
  const [r] = await db.execute<ResultSetHeader>('DELETE FROM viajes WHERE id = ?', [id]);
  return r.affectedRows > 0;
}

export async function rolDeUsuario(viajeId: number | string, usuarioId: number | string): Promise<Rol | null> {
  const [rows] = await db.execute<RowDataPacket[]>('SELECT rol FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ?', [viajeId, usuarioId]);
  return rows[0] ? rows[0].rol : null;
}

export async function participantes(viajeId: number | string): Promise<Participante[]> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT u.id, u.nombre, u.correo, p.rol FROM participantes_viaje p
     JOIN usuarios u ON u.id = p.usuario_id WHERE p.viaje_id = ? ORDER BY p.id`, [viajeId]);
  return rows.map((f) => ({ id: f.id, nombre: f.nombre, correo: f.correo, rol: f.rol }));
}

export async function agregarParticipante(viajeId: number | string, usuarioId: number): Promise<void> {
  const cn = await db.getConnection();
  try {
    await cn.beginTransaction();
    await cn.execute("INSERT INTO participantes_viaje (viaje_id, usuario_id, rol) VALUES (?, ?, 'participante')", [viajeId, usuarioId]);
    await cn.execute('DELETE FROM solicitudes_union WHERE viaje_id = ? AND usuario_id = ?', [viajeId, usuarioId]);
    await cn.commit();
  } catch (error) {
    await cn.rollback();
    throw error;
  } finally {
    cn.release();
  }
}

// el organizador no se puede retirar, por eso la consulta excluye ese rol
export async function retirarParticipante(viajeId: number | string, usuarioId: number | string): Promise<boolean> {
  const [r] = await db.execute<ResultSetHeader>("DELETE FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ? AND rol <> 'organizador'", [viajeId, usuarioId]);
  return r.affectedRows > 0;
}

export async function buscarIdPorCodigo(codigo: string): Promise<number | null> {
  const [rows] = await db.execute<RowDataPacket[]>('SELECT id FROM viajes WHERE codigo_invitacion = ?', [codigo]);
  return rows[0] ? Number(rows[0].id) : null;
}

function esEntradaDuplicada(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY';
}

export async function rotarCodigoInvitacion(viajeId: number | string): Promise<string | null> {
  const [viajes] = await db.execute<RowDataPacket[]>(
    'SELECT codigo_invitacion FROM viajes WHERE id = ?',
    [viajeId],
  );
  if (!viajes[0]) return null;
  const codigoActual = String(viajes[0].codigo_invitacion);

  for (let intento = 0; intento < 5; intento += 1) {
    const codigo = nuevoCodigoInvitacion();
    if (codigo === codigoActual) continue;
    try {
      const [resultado] = await db.execute<ResultSetHeader>(
        'UPDATE viajes SET codigo_invitacion = ? WHERE id = ?',
        [codigo, viajeId],
      );
      return resultado.affectedRows > 0 ? codigo : null;
    } catch (error) {
      if (!esEntradaDuplicada(error)) throw error;
    }
  }
  throw new Error('No se pudo generar un código de invitación único.');
}

export async function crearSolicitudUnion(viajeId: number, usuarioId: number): Promise<number | null> {
  try {
    const [r] = await db.execute<ResultSetHeader>(
      'INSERT INTO solicitudes_union (viaje_id, usuario_id) VALUES (?, ?)', [viajeId, usuarioId]);
    return r.insertId;
  } catch (error) {
    if (esEntradaDuplicada(error)) return null;
    throw error;
  }
}

export async function listarSolicitudesUnion(viajeId: number | string): Promise<SolicitudUnion[]> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT s.id, u.id AS usuario_id, u.nombre, u.correo
     FROM solicitudes_union s JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.viaje_id = ? ORDER BY s.solicitada_en, s.id`, [viajeId]);
  return rows.map((f) => ({
    id: Number(f.id), usuario_id: Number(f.usuario_id), nombre: f.nombre, correo: f.correo,
  }));
}

export async function aceptarSolicitudUnion(viajeId: number | string, solicitudId: number | string): Promise<Participante | null> {
  const cn = await db.getConnection();
  try {
    await cn.beginTransaction();
    const [solicitudes] = await cn.execute<RowDataPacket[]>(
      `SELECT s.usuario_id, u.nombre, u.correo
       FROM solicitudes_union s JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.id = ? AND s.viaje_id = ? FOR UPDATE`, [solicitudId, viajeId]);
    const solicitud = solicitudes[0];
    if (!solicitud) {
      await cn.rollback();
      return null;
    }

    const [miembros] = await cn.execute<RowDataPacket[]>(
      'SELECT rol FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ? FOR UPDATE',
      [viajeId, solicitud.usuario_id]);
    const rol = miembros[0] ? miembros[0].rol as Rol : 'participante';
    if (!miembros[0]) {
      await cn.execute(
        "INSERT INTO participantes_viaje (viaje_id, usuario_id, rol) VALUES (?, ?, 'participante')",
        [viajeId, solicitud.usuario_id]);
    }
    await cn.execute('DELETE FROM solicitudes_union WHERE id = ?', [solicitudId]);
    await cn.commit();
    return { id: Number(solicitud.usuario_id), nombre: solicitud.nombre, correo: solicitud.correo, rol };
  } catch (error) {
    await cn.rollback();
    throw error;
  } finally {
    cn.release();
  }
}

export async function rechazarSolicitudUnion(viajeId: number | string, solicitudId: number | string): Promise<boolean> {
  const [r] = await db.execute<ResultSetHeader>(
    'DELETE FROM solicitudes_union WHERE id = ? AND viaje_id = ?', [solicitudId, viajeId]);
  return r.affectedRows > 0;
}
