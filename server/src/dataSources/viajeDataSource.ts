// Fuente de datos de viajes: aquí están todas las consultas SQL de viajes y participantes_viaje.
import crypto from 'crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import Viaje from '../models/viaje';
import type { Participante, Rol, ViajeDeUsuario } from '../models/viaje';
import type { DatosViaje as DatosFormulario } from '../types/datos';

// las fechas se piden como texto AAAA-MM-DD para que no cambien por la zona horaria
const FECHAS = "DATE_FORMAT(fecha_inicio,'%Y-%m-%d') AS fecha_inicio, DATE_FORMAT(fecha_fin,'%Y-%m-%d') AS fecha_fin";

// Crea el viaje y registra al creador como organizador (transacción)
export async function crear(d: DatosFormulario, organizadorId: number): Promise<Viaje> {
  const cn = await db.getConnection();
  try {
    await cn.beginTransaction();
    const codigo = crypto.randomBytes(4).toString('hex').toUpperCase();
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
  await db.execute("INSERT INTO participantes_viaje (viaje_id, usuario_id, rol) VALUES (?, ?, 'participante')", [viajeId, usuarioId]);
}

// el organizador no se puede retirar, por eso la consulta excluye ese rol
export async function retirarParticipante(viajeId: number | string, usuarioId: number | string): Promise<boolean> {
  const [r] = await db.execute<ResultSetHeader>("DELETE FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ? AND rol <> 'organizador'", [viajeId, usuarioId]);
  return r.affectedRows > 0;
}
