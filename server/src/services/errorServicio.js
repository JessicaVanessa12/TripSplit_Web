// Error que lanzan los servicios cuando algo no se puede hacer (correo repetido, contraseña mala, etc.).
// Lleva el código HTTP que corresponde y el middleware errorHandler lo convierte en la respuesta.
class ErrorServicio extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

module.exports = ErrorServicio;

