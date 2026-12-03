// Revisa y limpia lo que manda el usuario antes de que llegue a los controladores.
// Si algo estÃ¡ mal se responde 400 con un mensaje y la lista de lo que hay que corregir.
import type { NextFunction, Request, Response } from 'express';

// lo que llega en el body no es de fiar, por eso cada campo se trata como unknown
type Cuerpo = Record<string, unknown>;
type Resultado = { e: string[]; datos: object };

const limpiar = (t: unknown): string => String(t ?? '').replace(/<[^>]*>/g, '').trim();
const esFecha = (f: unknown): boolean => /^\d{4}-\d{2}-\d{2}$/.test(String(f)) && !Number.isNaN(Date.parse(String(f)));
const esCorreo = (c: string): boolean => c.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);

const esquemas = {
  registro(b: Cuerpo): Resultado {
    const e: string[] = [];
    const nombre = limpiar(b.nombre);
    const correo = limpiar(b.correo).toLowerCase();
    const contrasena = typeof b.contrasena === 'string' ? b.contrasena : '';
    if (!nombre || nombre.length > 100) e.push('Nombre obligatorio (mÃ¡x. 100 caracteres).');
    if (!esCorreo(correo)) e.push('Correo invÃ¡lido.');
    if (contrasena.length < 8 || contrasena.length > 72 || !/[A-Za-z]/.test(contrasena) || !/\d/.test(contrasena))
      e.push('La contraseÃ±a debe tener 8 a 72 caracteres, con letras y nÃºmeros.');
    return { e, datos: { nombre, correo, contrasena } };
  },
  login(b: Cuerpo): Resultado {
    const correo = limpiar(b.correo).toLowerCase();
    const contrasena = typeof b.contrasena === 'string' ? b.contrasena : '';
    const e = !esCorreo(correo) || !contrasena ? ['Correo y contraseÃ±a son obligatorios.'] : [];
    return { e, datos: { correo, contrasena } };
  },
  viaje(b: Cuerpo): Resultado {
    const e: string[] = [];
    const nombre = limpiar(b.nombre);
    const destino = limpiar(b.destino);
    const presupuesto = Number(b.presupuesto_total);
    const inicio = String(b.fecha_inicio);
    const fin = String(b.fecha_fin);
    if (!nombre || nombre.length > 120) e.push('Nombre obligatorio (mÃ¡x. 120 caracteres).');
    if (!destino || destino.length > 120) e.push('Destino obligatorio (mÃ¡x. 120 caracteres).');
    if (!esFecha(inicio) || !esFecha(fin)) e.push('Fechas con formato AAAA-MM-DD.');
    else if (fin < inicio) e.push('La fecha de fin no puede ser anterior a la de inicio.');
    if (!Number.isFinite(presupuesto) || presupuesto > 99999999 || !/^\d+(\.\d{1,2})?$/.test(String(b.presupuesto_total)))
      e.push('Presupuesto numÃ©rico, mayor o igual a 0, con mÃ¡ximo 2 decimales.');
    return { e, datos: { nombre, destino, fecha_inicio: inicio, fecha_fin: fin, presupuesto_total: presupuesto } };
  },
  participante(b: Cuerpo): Resultado {
    const correo = limpiar(b.correo).toLowerCase();
    return { e: esCorreo(correo) ? [] : ['Correo invÃ¡lido.'], datos: { correo } };
  },
};

// devuelve el middleware que valida el esquema indicado y deja los datos limpios en req.datos
export const validate = (nombre: keyof typeof esquemas | 'equipajeCrear' | 'equipajePatch') => (req: Request, res: Response, next: NextFunction): void => {
  const { e, datos } = esquemasConEquipaje[nombre](req.body || {});
  if (e.length) { res.status(400).json({ error: 'Revisa los datos que escribiste.', detalles: e }); return; }
  req.datos = datos;
  next();
};

// los nÃºmeros que van en la direcciÃ³n (como el id del viaje) deben ser enteros positivos
export const validateIds = (req: Request, res: Response, next: NextFunction): void => {
  for (const v of Object.values(req.params)) {
    if (!/^[1-9]\d{0,9}$/.test(v)) { res.status(400).json({ error: 'La direcciÃ³n que abriste no es vÃ¡lida.' }); return; }
  }
  next();
};

// Modulo equipaje: valida la creación y el cambio de estado ("listo") de ítems.
type EsquemaEquipaje = (b: Cuerpo) => Resultado;
const esquemasConEquipaje = esquemas as Record<string, EsquemaEquipaje>;

esquemasConEquipaje.equipajeCrear = (b: Cuerpo): Resultado => {
  const e: string[] = [];
  const nombre = limpiar(b.nombre);
  let asignadoA: number | null = null;
  if (!nombre || nombre.length > 120) {
    e.push('El nombre del ítem es obligatorio (máx. 120 caracteres).');
  }
  if (b.asignado_a !== undefined && b.asignado_a !== null && String(b.asignado_a) !== '') {
    const num = Number(b.asignado_a);
    if (!Number.isInteger(num) || num <= 0) {
      e.push('El usuario asignado debe ser un identificador válido.');
    } else {
      asignadoA = num;
    }
  }
  return { e, datos: { nombre, asignado_a: asignadoA } };
};

esquemasConEquipaje.equipajePatch = (b: Cuerpo): Resultado => {
  const e: string[] = [];
  if (typeof b.listo !== 'boolean') {
    e.push('El campo "listo" debe ser verdadero o falso.');
  }
  return { e, datos: { listo: Boolean(b.listo) } };
};

