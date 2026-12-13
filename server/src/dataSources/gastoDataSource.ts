// Fuente de datos de gastos: aquí están todas las consultas SQL de gastos y gasto_participantes.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import Gasto from '../models/gasto';
import type { Categoria, ParteGasto } from '../models/gasto';
import type { DatosGasto } from '../types/datos';

const SQL_GASTOS = `SELECT g.id, g.descripcion, g.monto, g.categoria, DATE_FORMAT(g.fecha,'%Y-%m-%d') AS fecha,
                           g.pagado_por, u.nombre AS pagador
                    FROM gastos g JOIN usuarios u ON u.id = g.pagado_por`;
const SQL_PARTES = `SELECT gp.gasto_id, gp.usuario_id, u.nombre, gp.monto_asignado AS monto
                    FROM gasto_participantes gp JOIN usuarios u ON u.id = gp.usuario_id`;

const aGasto = (f: RowDataPacket, partes: ParteGasto[]): Gasto => new Gasto({
  id: f.id, descripcion: f.descripcion, monto: f.monto, categoria: f.categoria as Categoria,
  fecha: f.fecha, pagado_por: { id: f.pagado_por, nombre: f.pagador }, partes,
});
const aParte = (f: RowDataPacket): ParteGasto => ({ usuario_id: f.usuario_id, nombre: f.nombre, monto: f.monto });

// Guarda el gasto y lo que le toca a cada persona en una transacción: o se guarda todo o no se guarda nada
export async function crear(viajeId: string, d: DatosGasto, partes: { usuario_id: number; monto: number }[]): Promise<number> {
  const cn = await db.getConnection();
  try {
    await cn.beginTransaction();
    const [r] = await cn.execute<ResultSetHeader>(
      'INSERT INTO gastos (viaje_id, descripcion, monto, categoria, fecha, pagado_por) VALUES (?, ?, ?, ?, ?, ?)',
      [viajeId, d.descripcion, d.monto, d.categoria, d.fecha, d.pagado_por]);
    for (const p of partes) {
      await cn.execute('INSERT INTO gasto_participantes (gasto_id, usuario_id, monto_asignado) VALUES (?, ?, ?)', [r.insertId, p.usuario_id, p.monto]);
    }
    await cn.commit();
    return r.insertId;
  } catch (e) { await cn.rollback(); throw e; } finally { cn.release(); }
}

// busca el gasto solo dentro de ese viaje, para que no se pueda llegar a gastos de otros viajes
export async function buscarPorId(viajeId: string, gastoId: string | number): Promise<Gasto | null> {
  const [gastos] = await db.execute<RowDataPacket[]>(`${SQL_GASTOS} WHERE g.id = ? AND g.viaje_id = ?`, [gastoId, viajeId]);
  if (!gastos[0]) return null;
  const [partes] = await db.execute<RowDataPacket[]>(`${SQL_PARTES} WHERE gp.gasto_id = ? ORDER BY gp.id`, [gastoId]);
  return aGasto(gastos[0], partes.map(aParte));
}

// gastos del viaje, del más reciente al más antiguo
export async function listar(viajeId: string): Promise<Gasto[]> {
  const [gastos] = await db.execute<RowDataPacket[]>(`${SQL_GASTOS} WHERE g.viaje_id = ? ORDER BY g.fecha DESC, g.id DESC`, [viajeId]);
  const [partes] = await db.execute<RowDataPacket[]>(
    `${SQL_PARTES} JOIN gastos g ON g.id = gp.gasto_id WHERE g.viaje_id = ? ORDER BY gp.id`, [viajeId]);
  return gastos.map((g) => aGasto(g, partes.filter((p) => p.gasto_id === g.id).map(aParte)));
}

// las partes se borran solas junto con el gasto (ON DELETE CASCADE)
export async function eliminar(gastoId: string | number): Promise<void> {
  await db.execute('DELETE FROM gastos WHERE id = ?', [gastoId]);
}

// suma de los gastos del viaje por categoría (solo vienen las categorías que tienen gastos)
export async function totalesPorCategoria(viajeId: string): Promise<{ categoria: Categoria; total: number }[]> {
  const [rows] = await db.execute<RowDataPacket[]>(
    'SELECT categoria, SUM(monto) AS total FROM gastos WHERE viaje_id = ? GROUP BY categoria', [viajeId]);
  return rows.map((f) => ({ categoria: f.categoria as Categoria, total: Number(f.total) }));
}
