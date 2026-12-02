// Agrega a la petición de Express los campos que ponen nuestros middlewares
import 'express-serve-static-core';

declare module 'express-serve-static-core' {
  interface Request {
    usuario?: { id: number; nombre: string };
    rol?: string;
    datos?: unknown;
  }
}
