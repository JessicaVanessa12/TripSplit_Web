// Lógica de registro e inicio de sesión. El controlador solo recibe y responde,
// y las consultas a la base de datos están en usuarioDataSource.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarioDataSource = require('../dataSources/usuarioDataSource');
const ErrorServicio = require('./errorServicio');

const DUPLICADO = 'No se pudo crear la cuenta: el correo ya está registrado';

const firmar = (u) => jwt.sign({ id: u.id, nombre: u.nombre }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '2h' });

async function registrar({ nombre, correo, contrasena }) {
  if (await usuarioDataSource.buscarPorCorreo(correo)) throw new ErrorServicio(409, DUPLICADO);
  try {
    const hash = await bcrypt.hash(contrasena, 10);
    const usuario = await usuarioDataSource.crear({ nombre, correo, hash });
    return { usuario: usuario.publico(), token: firmar(usuario) };
  } catch (e) {
    // si dos personas se registran a la vez con el mismo correo, la base de datos lo rechaza
    if (e.code === 'ER_DUP_ENTRY') throw new ErrorServicio(409, DUPLICADO);
    throw e;
  }
}

async function iniciarSesion({ correo, contrasena }) {
  const usuario = await usuarioDataSource.buscarPorCorreo(correo);
  // mismo mensaje si el correo no existe o la contraseña está mal, para no dar pistas
  if (!usuario || !(await bcrypt.compare(contrasena, usuario.contrasenaHash)))
    throw new ErrorServicio(401, 'Correo o contraseña incorrectos');
  return { usuario: usuario.publico(), token: firmar(usuario) };
}

module.exports = { registrar, iniciarSesion };

