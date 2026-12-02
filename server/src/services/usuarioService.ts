// Consultas de usuarios que usan otras partes de la app (por ejemplo, agregar participantes a un viaje)
import * as usuarioDataSource from '../dataSources/usuarioDataSource';
import type { UsuarioPublico } from '../models/usuario';

export async function buscarPorCorreo(correo: string): Promise<UsuarioPublico | null> {
  const usuario = await usuarioDataSource.buscarPorCorreo(correo);
  return usuario ? usuario.publico() : null;
}
