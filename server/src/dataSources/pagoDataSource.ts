// Fuente de datos de pagos de liquidación: aquí están las consultas SQL de la tabla pagos.
import type { RowDataPacket } from 'mysql2';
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
