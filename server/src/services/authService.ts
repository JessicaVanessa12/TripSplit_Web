// Lógica de registro e inicio de sesión. El controlador solo recibe y responde,
// y las consultas a la base de datos están en usuarioDataSource.
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as usuarioDataSource from '../dataSources/usuarioDataSource';
import ErrorServicio from './errorServicio';
import type Usuario from '../models/usuario';
import type { UsuarioPublico } from '../models/usuario';
import type { DatosLogin, DatosRegistro } from '../types/datos';

const DUPLICADO = 'No se pudo crear la cuenta: el correo ya está registrado';

export interface Sesion { usuario: UsuarioPublico; token: string }

const firmar = (u: Usuario): string => jwt.sign(
  { id: u.id, nombre: u.nombre },
  process.env.JWT_SECRET as string,
  { expiresIn: (process.env.JWT_EXPIRES || '2h') as jwt.SignOptions['expiresIn'] },
);

export async function registrar({ nombre, correo, contrasena }: DatosRegistro): Promise<Sesion> {
  if (await usuarioDataSource.buscarPorCorreo(correo)) throw new ErrorServicio(409, DUPLICADO);
  try {
    const hash = await bcrypt.hash(contrasena, 10);
    const usuario = await usuarioDataSource.crear({ nombre, correo, hash });
    return { usuario: usuario.publico(), token: firmar(usuario) };
  } catch (e) {
    // si dos personas se registran a la vez con el mismo correo, la base de datos lo rechaza
    if ((e as { code?: string }).code === 'ER_DUP_ENTRY') throw new ErrorServicio(409, DUPLICADO);
    throw e;
  }
}

export async function iniciarSesion({ correo, contrasena }: DatosLogin): Promise<Sesion> {
  const usuario = await usuarioDataSource.buscarPorCorreo(correo);
  // mismo mensaje si el correo no existe o la contraseña está mal, para no dar pistas
  if (!usuario || !(await bcrypt.compare(contrasena, usuario.contrasenaHash as string)))
    throw new ErrorServicio(401, 'Correo o contraseña incorrectos');
  return { usuario: usuario.publico(), token: firmar(usuario) };
}
