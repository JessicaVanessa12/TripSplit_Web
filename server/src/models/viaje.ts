import crypto from 'crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import type { DatosViaje } from '../types/datos';

// las fechas se piden como texto AAAA-MM-DD para que no cambien por la zona horaria
const FECHAS = "DATE_FORMAT(fecha_inicio,'%Y-%m-%d') AS fecha_inicio, DATE_FORMAT(fecha_fin,'%Y-%m-%d') AS fecha_fin";

// Crea el viaje y registra al creador como organizador (transacción)
export async function crear(d: DatosViaje, organizadorId: number) {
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
    return { id: r.insertId, ...d, organizador_id: organizadorId, codigo_invitacion: codigo };
  } catch (e) { await cn.rollback(); throw e; } finally { cn.release(); }
}

// viajes en los que participa el usuario, con su rol en cada uno
export async function listarDeUsuario(usuarioId: number) {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT v.id, v.nombre, v.destino, v.presupuesto_total, p.rol,
            DATE_FORMAT(v.fecha_inicio,'%Y-%m-%d') AS fecha_inicio, DATE_FORMAT(v.fecha_fin,'%Y-%m-%d') AS fecha_fin
     FROM viajes v JOIN participantes_viaje p ON p.viaje_id = v.id
     WHERE p.usuario_id = ? ORDER BY v.fecha_inicio`, [usuarioId]);
  return rows;
}

export async function buscarPorId(id: number | string) {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT id, nombre, destino, presupuesto_total, organizador_id, codigo_invitacion, ${FECHAS} FROM viajes WHERE id = ?`, [id]);
  return rows[0] || null;
}

export async function membresia(viajeId: number | string, usuarioId: number | string) {
  const [rows] = await db.execute<RowDataPacket[]>('SELECT rol FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ?', [viajeId, usuarioId]);
  return rows[0] || null;
}

export async function participantes(viajeId: number | string) {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT u.id, u.nombre, u.correo, p.rol FROM participantes_viaje p
     JOIN usuarios u ON u.id = p.usuario_id WHERE p.viaje_id = ? ORDER BY p.id`, [viajeId]);
  return rows;
}

export async function agregarParticipante(viajeId: number | string, usuarioId: number) {
  await db.execute("INSERT INTO participantes_viaje (viaje_id, usuario_id, rol) VALUES (?, ?, 'participante')", [viajeId, usuarioId]);
}

// el organizador no se puede retirar, por eso la consulta excluye ese rol
export async function retirarParticipante(viajeId: number | string, usuarioId: number | string): Promise<boolean> {
  const [r] = await db.execute<ResultSetHeader>("DELETE FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ? AND rol <> 'organizador'", [viajeId, usuarioId]);
  return r.affectedRows > 0;
}
