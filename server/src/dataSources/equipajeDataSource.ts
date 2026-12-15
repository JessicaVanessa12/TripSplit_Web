// Fuente de datos de equipaje: concentra las consultas SQL parametrizadas de items_equipaje.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import { idValido, textoValido } from './guardas';
import ItemEquipaje from '../models/itemEquipaje';
import type { DatosCrearEquipaje } from '../types/datos';

const CONSULTA_BASE = `
  SELECT
    ie.id,
    ie.nombre,
    ie.listo,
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
  if (!textoValido(datos.nombre, 120)
    || (datos.asignado_a !== null && !idValido(datos.asignado_a))) {
    throw new Error('Datos de equipaje inválidos.');
  }
  const [res] = await db.execute<ResultSetHeader>(
    'INSERT INTO items_equipaje (viaje_id, nombre, listo, asignado_a, creado_por) VALUES (?, ?, FALSE, ?, ?)',
    [viajeId, datos.nombre, datos.asignado_a, creadoPor]
  );
  const creado = await buscarPorIdYViaje(viajeId, String(res.insertId));
  if (!creado) throw new Error('No se pudo recuperar el ítem de equipaje creado.');
  return creado;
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
