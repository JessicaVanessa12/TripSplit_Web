process.env.JWT_SECRET = 'secreto_para_pruebas_unitarias_1234567890';
process.env.NODE_ENV = 'test';

import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as usuarioDataSource from '../../src/dataSources/usuarioDataSource';
import Usuario from '../../src/models/usuario';
import ErrorServicio from '../../src/services/errorServicio';
import * as authService from '../../src/services/authService';
import * as usuarioService from '../../src/services/usuarioService';
import { errorHandler } from '../../src/middlewares/errorHandler';

jest.mock('../../src/dataSources/usuarioDataSource');
// versión del data source con tipos de jest, para poder decirle qué devolver en cada prueba
const ds = jest.mocked(usuarioDataSource);

const datos = { nombre: 'Ana', correo: 'ana@correo.com', contrasena: 'Clave1234' };
const mkRes = () => { const r: Record<string, jest.Mock> = {}; r.status = jest.fn(() => r); r.json = jest.fn(() => r); return r; };

beforeEach(() => jest.resetAllMocks());

describe('Usuario (modelo)', () => {
  test('publico() no incluye el hash de la contraseña', () => {
    const u = new Usuario({ id: 1, nombre: 'Ana', correo: 'a@a.com', contrasenaHash: 'secreto' });
    expect(u.publico()).toEqual({ id: 1, nombre: 'Ana', correo: 'a@a.com' });
  });
});

describe('authService.registrar', () => {
  test('crea el usuario con la contraseña cifrada y devuelve token', async () => {
    ds.buscarPorCorreo.mockResolvedValue(null);
    ds.crear.mockImplementation(async ({ nombre, correo }) => new Usuario({ id: 5, nombre, correo }));
    const r = await authService.registrar(datos);
    const { hash } = ds.crear.mock.calls[0][0];
    expect(hash).not.toBe(datos.contrasena);
    expect(await bcrypt.compare(datos.contrasena, hash)).toBe(true);
    expect(r.usuario).toEqual({ id: 5, nombre: 'Ana', correo: 'ana@correo.com' });
    expect((jwt.verify(r.token, process.env.JWT_SECRET as string) as jwt.JwtPayload).id).toBe(5);
  });

  test('409 si el correo ya existe', async () => {
    ds.buscarPorCorreo.mockResolvedValue(new Usuario({ id: 1, nombre: 'Otra', correo: datos.correo }));
    await expect(authService.registrar(datos)).rejects.toMatchObject({ status: 409 });
    expect(ds.crear).not.toHaveBeenCalled();
  });

  test('409 si la base de datos rechaza el correo repetido', async () => {
    ds.buscarPorCorreo.mockResolvedValue(null);
    ds.crear.mockRejectedValue(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' }));
    await expect(authService.registrar(datos)).rejects.toMatchObject({ status: 409 });
  });

  test('otros errores se propagan tal cual', async () => {
    ds.buscarPorCorreo.mockResolvedValue(null);
    ds.crear.mockRejectedValue(new Error('se cayó la base'));
    await expect(authService.registrar(datos)).rejects.toThrow('se cayó la base');
  });
});

describe('authService.iniciarSesion', () => {
  const guardado = async () => new Usuario({ id: 2, nombre: 'Ana', correo: datos.correo, contrasenaHash: await bcrypt.hash(datos.contrasena, 4) });

  test('devuelve usuario público y token con datos correctos', async () => {
    ds.buscarPorCorreo.mockResolvedValue(await guardado());
    const r = await authService.iniciarSesion({ correo: datos.correo, contrasena: datos.contrasena });
    expect(r.usuario).toEqual({ id: 2, nombre: 'Ana', correo: datos.correo });
    expect(r.usuario).not.toHaveProperty('contrasenaHash');
    expect((jwt.verify(r.token, process.env.JWT_SECRET as string) as jwt.JwtPayload).nombre).toBe('Ana');
  });

  test('401 si la contraseña es incorrecta', async () => {
    ds.buscarPorCorreo.mockResolvedValue(await guardado());
    await expect(authService.iniciarSesion({ correo: datos.correo, contrasena: 'otra1234' })).rejects.toMatchObject({ status: 401 });
  });

  test('401 con el mismo mensaje si el correo no existe', async () => {
    ds.buscarPorCorreo.mockResolvedValue(null);
    await expect(authService.iniciarSesion({ correo: 'no@existe.com', contrasena: 'x' }))
      .rejects.toThrow('Correo o contraseña incorrectos');
  });
});

describe('usuarioService.buscarPorCorreo', () => {
  test('devuelve solo los datos públicos', async () => {
    ds.buscarPorCorreo.mockResolvedValue(new Usuario({ id: 3, nombre: 'Luis', correo: 'l@l.com', contrasenaHash: 'h' }));
    expect(await usuarioService.buscarPorCorreo('l@l.com')).toEqual({ id: 3, nombre: 'Luis', correo: 'l@l.com' });
  });
  test('devuelve null si no existe', async () => {
    ds.buscarPorCorreo.mockResolvedValue(null);
    expect(await usuarioService.buscarPorCorreo('x@x.com')).toBeNull();
  });
});

describe('errorHandler con ErrorServicio', () => {
  test('responde con el código y el mensaje del servicio', () => {
    const res = mkRes();
    errorHandler(new ErrorServicio(409, 'ya existe'), {} as Request, res as unknown as Response, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: 'ya existe' });
  });
});
