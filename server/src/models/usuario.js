// Modelo de usuario: solo describe los datos que tiene un usuario.
// No sabe nada de SQL ni de la base de datos, eso está en dataSources/usuarioDataSource.js
class Usuario {
  constructor({ id, nombre, correo, contrasenaHash }) {
    this.id = id;
    this.nombre = nombre;
    this.correo = correo;
    this.contrasenaHash = contrasenaHash;
  }

  // datos que sí se pueden mandar al cliente (nunca el hash de la contraseña)
  publico() {
    return { id: this.id, nombre: this.nombre, correo: this.correo };
  }
}

module.exports = Usuario;

