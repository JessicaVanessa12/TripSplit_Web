// Fuente de datos de pagos de liquidación: aquí están las consultas SQL de la tabla pagos.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import Pago from '../models/pago';

// pagos registrados en un viaje, del más antiguo al más reciente
export async function listar(viajeId: string): Promise<Pago[]> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT p.id, p.de_usuario_id, ud.nombre AS de_nombre, p.a_usuario_id, ua.nombre AS a_nombre,
            p.monto, DATE_FORMAT(p.fecha,'%Y-%m-%d') AS fecha
     FROM pagos p
     JOIN usuarios ud ON ud.id = p.de_usuario_id
     JOIN usuarios ua ON ua.id = p.a_usuario_id
     WHERE p.viaje_id = ? ORDER BY p.id`, [viajeId]);
  return rows.map((f) => new Pago({
    id: f.id, de: { id: f.de_usuario_id, nombre: f.de_nombre }, a: { id: f.a_usuario_id, nombre: f.a_nombre },
    monto: f.monto, fecha: f.fecha,
  }));
}

const SQL_PAGO = `SELECT p.id, p.de_usuario_id, ud.nombre AS de_nombre, p.a_usuario_id, ua.nombre AS a_nombre,
                         p.monto, DATE_FORMAT(p.fecha,'%Y-%m-%d') AS fecha
                  FROM pagos p
                  JOIN usuarios ud ON ud.id = p.de_usuario_id
                  JOIN usuarios ua ON ua.id = p.a_usuario_id`;

// busca el pago solo dentro de ese viaje
export async function buscarPorId(viajeId: string, pagoId: number): Promise<Pago | null> {
  const [rows] = await db.execute<RowDataPacket[]>(`${SQL_PAGO} WHERE p.id = ? AND p.viaje_id = ?`, [pagoId, viajeId]);
  const f = rows[0];
  if (!f) return null;
  return new Pago({
    id: f.id, de: { id: f.de_usuario_id, nombre: f.de_nombre }, a: { id: f.a_usuario_id, nombre: f.a_nombre },
    monto: f.monto, fecha: f.fecha,
  });
}

// Guarda el pago dentro de una transacción que bloquea el viaje. Así, si llegan dos pagos al mismo tiempo
// (por ejemplo, un doble clic), el segundo espera a que termine el primero y se valida con los saldos ya actualizados.
// "validar" es la comprobación de saldos que hace el servicio; si lanza un error, no se guarda nada.
export async function crearConBloqueo(
  viajeId: string,
  d: { de: number; a: number; monto: number },
  validar: () => Promise<void>,
): Promise<number> {
  const cn = await db.getConnection();
  try {
    await cn.beginTransaction();
    await cn.execute('SELECT id FROM viajes WHERE id = ? FOR UPDATE', [viajeId]);
    await validar();
    const [r] = await cn.execute<ResultSetHeader>(
      'INSERT INTO pagos (viaje_id, de_usuario_id, a_usuario_id, monto, fecha) VALUES (?, ?, ?, ?, CURDATE())',
      [viajeId, d.de, d.a, d.monto]);
    await cn.commit();
    return r.insertId;
  } catch (e) { await cn.rollback(); throw e; } finally { cn.release(); }
}
