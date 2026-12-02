// Error que lanzan los servicios cuando algo no se puede hacer (correo repetido, contraseña mala, etc.).
// Lleva el código HTTP que corresponde y el middleware errorHandler lo convierte en la respuesta.
export default class ErrorServicio extends Error {
  status: number;

  constructor(status: number, mensaje: string) {
    super(mensaje);
    this.status = status;
  }
}
