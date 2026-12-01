// Consultas de usuarios que usan otras partes de la app (por ejemplo, agregar participantes a un viaje)
const usuarioDataSource = require('../dataSources/usuarioDataSource');

async function buscarPorCorreo(correo) {
  const usuario = await usuarioDataSource.buscarPorCorreo(correo);
  return usuario ? usuario.publico() : null;
}

module.exports = { buscarPorCorreo };

