// Fuente de datos de usuarios: aquí están todas las consultas SQL de la tabla usuarios.
// Devuelve objetos Usuario para que el resto de la app no dependa de los nombres de las columnas.
const db = require('../config/db');
const Usuario = require('../models/usuario');

module.exports = {
  async crear({ nombre, correo, hash }) {
    const [r] = await db.execute('INSERT INTO usuarios (nombre, correo, contrasena_hash) VALUES (?, ?, ?)', [nombre, correo, hash]);
    return new Usuario({ id: r.insertId, nombre, correo });
  },
  async buscarPorCorreo(correo) {
    const [rows] = await db.execute('SELECT id, nombre, correo, contrasena_hash FROM usuarios WHERE correo = ?', [correo]);
    if (!rows[0]) return null;
    const { contrasena_hash: contrasenaHash, ...datos } = rows[0];
    return new Usuario({ ...datos, contrasenaHash });
  },
};

