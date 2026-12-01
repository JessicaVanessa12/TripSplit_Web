process.env.JWT_SECRET = 'secreto_para_pruebas_unitarias_1234567890';
process.env.NODE_ENV = 'test';

jest.mock('../../src/dataSources/usuarioDataSource');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarioDataSource = require('../../src/dataSources/usuarioDataSource');
const Usuario = require('../../src/models/usuario');
const ErrorServicio = require('../../src/services/errorServicio');
const authService = require('../../src/services/authService');
const usuarioService = require('../../src/services/usuarioService');
const { errorHandler } = require('../../src/middlewares/errorHandler');

const datos = { nombre: 'Ana', correo: 'ana@correo.com', contrasena: 'Clave1234' };
const mkRes = () => { const r = {}; r.status = jest.fn(() => r); r.json = jest.fn(() => r); return r; };

beforeEach(() => jest.resetAllMocks());

describe('Usuario (modelo)', () => {
  test('publico() no incluye el hash de la contraseña', () => {
    const u = new Usuario({ id: 1, nombre: 'Ana', correo: 'a@a.com', contrasenaHash: 'secreto' });
    expect(u.publico()).toEqual({ id: 1, nombre: 'Ana', correo: 'a@a.com' });
  });
});

describe('authService.registrar', () => {
  test('crea el usuario con la contraseña cifrada y devuelve token', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(null);
    usuarioDataSource.crear.mockImplementation(async ({ nombre, correo }) => new Usuario({ id: 5, nombre, correo }));
    const r = await authService.registrar(datos);
    const { hash } = usuarioDataSource.crear.mock.calls[0][0];
    expect(hash).not.toBe(datos.contrasena);
    expect(await bcrypt.compare(datos.contrasena, hash)).toBe(true);
    expect(r.usuario).toEqual({ id: 5, nombre: 'Ana', correo: 'ana@correo.com' });
    expect(jwt.verify(r.token, process.env.JWT_SECRET).id).toBe(5);
  });

  test('409 si el correo ya existe', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(new Usuario({ id: 1 }));
    await expect(authService.registrar(datos)).rejects.toMatchObject({ status: 409 });
    expect(usuarioDataSource.crear).not.toHaveBeenCalled();
  });

  test('409 si la base de datos rechaza el correo repetido', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(null);
    usuarioDataSource.crear.mockRejectedValue(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' }));
    await expect(authService.registrar(datos)).rejects.toMatchObject({ status: 409 });
  });

  test('otros errores se propagan tal cual', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(null);
    usuarioDataSource.crear.mockRejectedValue(new Error('se cayó la base'));
    await expect(authService.registrar(datos)).rejects.toThrow('se cayó la base');
  });
});

describe('authService.iniciarSesion', () => {
  const guardado = async () => new Usuario({ id: 2, nombre: 'Ana', correo: datos.correo, contrasenaHash: await bcrypt.hash(datos.contrasena, 4) });

  test('devuelve usuario público y token con datos correctos', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(await guardado());
    const r = await authService.iniciarSesion({ correo: datos.correo, contrasena: datos.contrasena });
    expect(r.usuario).toEqual({ id: 2, nombre: 'Ana', correo: datos.correo });
    expect(r.usuario.contrasenaHash).toBeUndefined();
    expect(jwt.verify(r.token, process.env.JWT_SECRET).nombre).toBe('Ana');
  });

  test('401 si la contraseña es incorrecta', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(await guardado());
    await expect(authService.iniciarSesion({ correo: datos.correo, contrasena: 'otra1234' })).rejects.toMatchObject({ status: 401 });
  });

  test('401 con el mismo mensaje si el correo no existe', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(null);
    await expect(authService.iniciarSesion({ correo: 'no@existe.com', contrasena: 'x' }))
      .rejects.toThrow('Correo o contraseña incorrectos');
  });
});

describe('usuarioService.buscarPorCorreo', () => {
  test('devuelve solo los datos públicos', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(new Usuario({ id: 3, nombre: 'Luis', correo: 'l@l.com', contrasenaHash: 'h' }));
    expect(await usuarioService.buscarPorCorreo('l@l.com')).toEqual({ id: 3, nombre: 'Luis', correo: 'l@l.com' });
  });
  test('devuelve null si no existe', async () => {
    usuarioDataSource.buscarPorCorreo.mockResolvedValue(null);
    expect(await usuarioService.buscarPorCorreo('x@x.com')).toBeNull();
  });
});

describe('errorHandler con ErrorServicio', () => {
  test('responde con el código y el mensaje del servicio', () => {
    const res = mkRes();
    errorHandler(new ErrorServicio(409, 'ya existe'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: 'ya existe' });
  });
});