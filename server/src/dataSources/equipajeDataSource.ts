// Fuente de datos de equipaje: concentra las consultas SQL parametrizadas de items_equipaje.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import { idValido, textoValido } from './guardas';
import ItemEquipaje from '../models/itemEquipaje';
import type { DatosCrearEquipaje, ResumenEquipaje } from '../types/datos';

const CONSULTA_BASE = `
  SELECT
    ie.id,
    ie.nombre,
    ie.listo,
    ie.tipo,
    ie.categoria,
    ie.prioridad,
    ie.asignado_a AS asignado_id,
    u.nombre AS asignado_nombre,
    ie.creado_por
  FROM items_equipaje ie
  LEFT JOIN usuarios u ON u.id = ie.asignado_a
`;

function mapearFila(r: RowDataPacket): ItemEquipaje {
  return ItemEquipaje.desdeFila(r);
}

function validarId(valor: unknown, campo: string): void {
  if (!idValido(valor)) throw new Error(`Identificador inválido: ${campo}.`);
}

function validarDatos(datos: DatosCrearEquipaje): void {
  if (
    !textoValido(datos.nombre, 120)
    || (datos.tipo !== 'personal' && datos.tipo !== 'compartido')
    || !textoValido(datos.categoria, 40)
    || (datos.prioridad !== 'baja' && datos.prioridad !== 'media' && datos.prioridad !== 'alta')
    || (datos.asignado_a !== null && !idValido(datos.asignado_a))
  ) {
    throw new Error('Datos de equipaje inválidos.');
  }
}

export async function usuarioParticipaEnViaje(viajeId: string, usuarioId: number): Promise<boolean> {
  validarId(viajeId, 'viaje');
  validarId(usuarioId, 'usuario');
  const [rows] = await db.execute<RowDataPacket[]>(
    'SELECT 1 FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ? LIMIT 1',
    [viajeId, usuarioId]
  );
  return rows.length > 0;
}

export async function listarPorViaje(viajeId: string): Promise<ItemEquipaje[]> {
  validarId(viajeId, 'viaje');
  const [rows] = await db.execute<RowDataPacket[]>(
    `${CONSULTA_BASE} WHERE ie.viaje_id = ? ORDER BY ie.id ASC`,
    [viajeId]
  );
  return rows.map(mapearFila);
}

export async function obtenerResumen(viajeId: string): Promise<ResumenEquipaje> {
  validarId(viajeId, 'viaje');
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN listo = TRUE THEN 1 ELSE 0 END), 0) AS listos
    FROM items_equipaje
    WHERE viaje_id = ?`,
    [viajeId]
  );
  const total = Number(rows[0]?.total);
  const listos = Number(rows[0]?.listos);
  if (!Number.isSafeInteger(total) || total < 0 || !Number.isSafeInteger(listos) || listos < 0 || listos > total) {
    throw new Error('El resumen de equipaje devuelto por la base de datos es inválido.');
  }
  return {
    total,
    listos,
    pendientes: total - listos,
    porcentaje: total === 0 ? 0 : Math.round((listos / total) * 1000) / 10,
  };
}

export async function buscarPorIdYViaje(viajeId: string, itemId: string): Promise<ItemEquipaje | null> {
  validarId(viajeId, 'viaje');
  validarId(itemId, 'ítem');
  const [rows] = await db.execute<RowDataPacket[]>(
    `${CONSULTA_BASE} WHERE ie.id = ? AND ie.viaje_id = ?`,
    [itemId, viajeId]
  );
  const fila = rows[0];
  return fila ? mapearFila(fila) : null;
}

export async function crear(viajeId: string, datos: DatosCrearEquipaje, creadoPor: number): Promise<ItemEquipaje> {
  validarId(viajeId, 'viaje');
  validarId(creadoPor, 'creador');
  validarDatos(datos);
  const [res] = await db.execute<ResultSetHeader>(
    `INSERT INTO items_equipaje
      (viaje_id, nombre, listo, tipo, categoria, prioridad, asignado_a, creado_por)
      VALUES (?, ?, FALSE, ?, ?, ?, ?, ?)`,
    [viajeId, datos.nombre, datos.tipo, datos.categoria, datos.prioridad, datos.asignado_a, creadoPor]
  );
  const creado = await buscarPorIdYViaje(viajeId, String(res.insertId));
  if (!creado) throw new Error('No se pudo recuperar el ítem de equipaje creado.');
  return creado;
}

export async function actualizar(
  viajeId: string,
  itemId: string,
  datos: DatosCrearEquipaje
): Promise<ItemEquipaje | null> {
  validarId(viajeId, 'viaje');
  validarId(itemId, 'ítem');
  validarDatos(datos);
  await db.execute<ResultSetHeader>(
    `UPDATE items_equipaje
      SET nombre = ?, tipo = ?, categoria = ?, prioridad = ?, asignado_a = ?
      WHERE id = ? AND viaje_id = ?`,
    [datos.nombre, datos.tipo, datos.categoria, datos.prioridad, datos.asignado_a, itemId, viajeId]
  );
  return buscarPorIdYViaje(viajeId, itemId);
}

export async function actualizarListo(viajeId: string, itemId: string, listo: boolean): Promise<ItemEquipaje | null> {
  validarId(viajeId, 'viaje');
  validarId(itemId, 'ítem');
  if (typeof listo !== 'boolean') throw new Error('El estado del ítem debe ser booleano.');
  const [res] = await db.execute<ResultSetHeader>(
    'UPDATE items_equipaje SET listo = ? WHERE id = ? AND viaje_id = ?',
    [listo ? 1 : 0, itemId, viajeId]
  );
  if (res.affectedRows === 0) return null;
  return buscarPorIdYViaje(viajeId, itemId);
}

export async function eliminar(viajeId: string, itemId: string): Promise<boolean> {
  validarId(viajeId, 'viaje');
  validarId(itemId, 'ítem');
  const [res] = await db.execute<ResultSetHeader>(
    'DELETE FROM items_equipaje WHERE id = ? AND viaje_id = ?',
    [itemId, viajeId]
  );
  return res.affectedRows > 0;
}
