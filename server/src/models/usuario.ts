// Modelo de usuario: solo describe los datos que tiene un usuario.
// No sabe nada de SQL ni de la base de datos, eso está en dataSources/usuarioDataSource.ts
export interface DatosUsuario {
  id: number;
  nombre: string;
  correo: string;
  contrasenaHash?: string;
}

export interface UsuarioPublico {
  id: number;
  nombre: string;
  correo: string;
}

export default class Usuario {
  id: number;
  nombre: string;
  correo: string;
  contrasenaHash?: string;

  constructor({ id, nombre, correo, contrasenaHash }: DatosUsuario) {
    this.id = id;
    this.nombre = nombre;
    this.correo = correo;
    this.contrasenaHash = contrasenaHash;
  }

  // datos que sí se pueden mandar al cliente (nunca el hash de la contraseña)
  publico(): UsuarioPublico {
    return { id: this.id, nombre: this.nombre, correo: this.correo };
  }
}
