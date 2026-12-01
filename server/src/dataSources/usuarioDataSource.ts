// Fuente de datos de usuarios: aquí están todas las consultas SQL de la tabla usuarios.
// Devuelve objetos Usuario para que el resto de la app no dependa de los nombres de las columnas.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import Usuario from '../models/usuario';

export async function crear({ nombre, correo, hash }: { nombre: string; correo: string; hash: string }): Promise<Usuario> {
  const [r] = await db.execute<ResultSetHeader>('INSERT INTO usuarios (nombre, correo, contrasena_hash) VALUES (?, ?, ?)', [nombre, correo, hash]);
  return new Usuario({ id: r.insertId, nombre, correo });
}

export async function buscarPorCorreo(correo: string): Promise<Usuario | null> {
  const [rows] = await db.execute<RowDataPacket[]>('SELECT id, nombre, correo, contrasena_hash FROM usuarios WHERE correo = ?', [correo]);
  const fila = rows[0];
  if (!fila) return null;
  return new Usuario({ id: fila.id, nombre: fila.nombre, correo: fila.correo, contrasenaHash: fila.contrasena_hash });
}
