// Revisa y limpia lo que manda el usuario antes de que llegue a los controladores.
// Si algo está mal se responde 400 con un mensaje y la lista de lo que hay que corregir.
import { CATEGORIAS } from '../models/gasto';
import { fechaValida, idValido, montoValido } from '../dataSources/guardas';
import type { NextFunction, Request, Response } from 'express';

// lo que llega en el body no es de fiar, por eso cada campo se trata como unknown
type Cuerpo = Record<string, unknown>;
type Resultado = { e: string[]; datos: object };

const limpiar = (t: unknown): string => String(t ?? '').replace(/<[^>]*>/g, '').trim();
const esFecha = (f: unknown): boolean => typeof f === 'string' && fechaValida(f);
const esCorreo = (c: string): boolean => c.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
// entero positivo o null si el valor no sirve
const entero = (v: unknown): number | null => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
const enteroEstricto = (v: unknown): number | null =>
  idValido(v) ? Number(v) : null;

function validarEquipaje(b: Cuerpo): Resultado {
  const e: string[] = [];
  const nombre = limpiar(b.nombre);
  const tipo = b.tipo === undefined ? 'compartido' : typeof b.tipo === 'string' ? limpiar(b.tipo) : '';
  const categoria = b.categoria === undefined ? 'general' : typeof b.categoria === 'string' ? limpiar(b.categoria) : '';
  const prioridad = b.prioridad === undefined ? 'media' : typeof b.prioridad === 'string' ? limpiar(b.prioridad) : '';
  let asignadoA: number | null = null;

  if (!nombre || nombre.length > 120) e.push('El nombre del ítem es obligatorio (máx. 120 caracteres).');
  if (tipo !== 'personal' && tipo !== 'compartido') e.push('El tipo debe ser personal o compartido.');
  if (!categoria || categoria.length > 40) e.push('La categoría es obligatoria (máx. 40 caracteres).');
  if (!['baja', 'media', 'alta'].includes(prioridad)) e.push('La prioridad debe ser baja, media o alta.');
  if (b.asignado_a !== undefined && b.asignado_a !== null && b.asignado_a !== '') {
    asignadoA = enteroEstricto(b.asignado_a);
    if (asignadoA === null) e.push('El usuario asignado debe ser un identificador válido.');
  }

  return { e, datos: { nombre, tipo, categoria, prioridad, asignado_a: asignadoA } };
}

const esquemas = {
  registro(b: Cuerpo): Resultado {
    const e: string[] = [];
    const nombre = limpiar(b.nombre);
    const correo = limpiar(b.correo).toLowerCase();
    const contrasena = typeof b.contrasena === 'string' ? b.contrasena : '';
    if (!nombre || nombre.length > 100) e.push('Nombre obligatorio (máx. 100 caracteres).');
    if (!esCorreo(correo)) e.push('Correo inválido.');
    if (contrasena.length < 8 || contrasena.length > 72 || !/[A-Za-z]/.test(contrasena) || !/\d/.test(contrasena))
      e.push('La contraseña debe tener 8 a 72 caracteres, con letras y números.');
    return { e, datos: { nombre, correo, contrasena } };
  },
  login(b: Cuerpo): Resultado {
    const correo = limpiar(b.correo).toLowerCase();
    const contrasena = typeof b.contrasena === 'string' ? b.contrasena : '';
    const e = !esCorreo(correo) || !contrasena ? ['Correo y contraseña son obligatorios.'] : [];
    return { e, datos: { correo, contrasena } };
  },
  viaje(b: Cuerpo): Resultado {
    const e: string[] = [];
    const nombre = limpiar(b.nombre);
    const destino = limpiar(b.destino);
    const presupuesto = Number(b.presupuesto_total);
    const inicio = String(b.fecha_inicio);
    const fin = String(b.fecha_fin);
    if (!nombre || nombre.length > 120) e.push('Nombre obligatorio (máx. 120 caracteres).');
    if (!destino || destino.length > 120) e.push('Destino obligatorio (máx. 120 caracteres).');
    if (!esFecha(inicio) || !esFecha(fin)) e.push('Fechas con formato AAAA-MM-DD.');
    else if (fin < inicio) e.push('La fecha de fin no puede ser anterior a la de inicio.');
    if (!Number.isFinite(presupuesto) || presupuesto > 99999999 || !/^\d+(\.\d{1,2})?$/.test(String(b.presupuesto_total)))
      e.push('Presupuesto numérico, mayor o igual a 0, con máximo 2 decimales.');
    return { e, datos: { nombre, destino, fecha_inicio: inicio, fecha_fin: fin, presupuesto_total: presupuesto } };
  },
  gasto(b: Cuerpo): Resultado {
    const e: string[] = [];
    const descripcion = limpiar(b.descripcion);
    const monto = Number(b.monto);
    const categoria = String(b.categoria);
    const fecha = String(b.fecha);
    const pagadoPor = entero(b.pagado_por);
    // sin repetidos y respetando el orden en que se mandaron (la primera persona recibe lo que sobra del reparto)
    const personas = Array.isArray(b.participantes) ? b.participantes.map(entero) : [];
    const participantes = [...new Set(personas.filter((id): id is number => id !== null))];
    if (!descripcion || descripcion.length > 200) e.push('Descripción obligatoria (máx. 200 caracteres).');
    if (!Number.isFinite(monto) || monto <= 0 || monto > 99999999 || !/^\d+(\.\d{1,2})?$/.test(String(b.monto)))
      e.push('Monto numérico mayor a 0, con máximo 2 decimales.');
    if (!(CATEGORIAS as readonly string[]).includes(categoria)) e.push('Categoría inválida (hospedaje, transporte, comida u otros).');
    if (!esFecha(fecha)) e.push('Fecha con formato AAAA-MM-DD.');
    if (pagadoPor === null) e.push('Indica quién pagó el gasto.');
    if (!participantes.length) e.push('Elige al menos una persona entre quienes se divide el gasto.');
    else if (personas.includes(null) || personas.length > 50) e.push('La lista de personas del gasto no es válida.');
    return { e, datos: { descripcion, monto, categoria, fecha, pagado_por: pagadoPor, participantes } };
  },
  actividad(b: Cuerpo): Resultado {
    const e: string[] = [];
    const titulo = limpiar(b.titulo);
    const descripcion = limpiar(b.descripcion);
    const lugar = limpiar(b.lugar);
    const fecha = String(b.fecha ?? '');
    const hora = String(b.hora ?? '');
    const categoria = b.categoria === undefined ? 'general' : typeof b.categoria === 'string' ? limpiar(b.categoria) : '';
    const horaFinAusente = b.hora_fin === undefined || b.hora_fin === null || b.hora_fin === '';
    const horaFin = horaFinAusente ? null : typeof b.hora_fin === 'string' ? b.hora_fin : '';
    const costoAusente = b.costo_estimado === undefined || b.costo_estimado === null || b.costo_estimado === '';
    const costoValido = costoAusente || montoValido(b.costo_estimado);
    const costoEstimado = costoAusente ? null : costoValido ? Number(b.costo_estimado) : null;
    const responsableAusente = b.responsable_id === undefined || b.responsable_id === null || b.responsable_id === '';
    const responsableId = responsableAusente ? null : enteroEstricto(b.responsable_id);
    if (!titulo || titulo.length > 150) e.push('El título es obligatorio (máx. 150 caracteres).');
    if (descripcion.length > 300) e.push('La descripción no puede pasar de 300 caracteres.');
    if (lugar.length > 150) e.push('El lugar no puede pasar de 150 caracteres.');
    if (!esFecha(fecha)) e.push('La fecha debe tener formato AAAA-MM-DD.');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) e.push('La hora debe tener formato HH:MM.');
    if (!categoria || categoria.length > 40) e.push('La categoría es obligatoria (máx. 40 caracteres).');
    if (!horaFinAusente && (!horaFin || !/^([01]\d|2[0-3]):[0-5]\d$/.test(horaFin) || horaFin <= hora)) {
      e.push('La hora de fin debe ser posterior a la hora de inicio y tener formato HH:MM.');
    }
    if (!costoValido) e.push('El costo estimado debe ser mayor o igual a 0 y tener máximo 2 decimales.');
    if (!responsableAusente && responsableId === null) e.push('El responsable debe ser un identificador válido.');
    return {
      e,
      datos: {
        titulo,
        descripcion: descripcion || null,
        lugar: lugar || null,
        categoria,
        fecha,
        hora,
        hora_fin: horaFin,
        costo_estimado: costoEstimado,
        responsable_id: responsableId,
      },
    };
  },
  equipajeCrear(b: Cuerpo): Resultado {
    return validarEquipaje(b);
  },
  equipajeActualizar(b: Cuerpo): Resultado {
    return validarEquipaje(b);
  },
  equipajePatch(b: Cuerpo): Resultado {
    const e: string[] = [];
    if (typeof b.listo !== 'boolean') {
      e.push('El campo "listo" debe ser verdadero o falso.');
    }
    return { e, datos: { listo: Boolean(b.listo) } };
  },
  pago(b: Cuerpo): Resultado {
    const e: string[] = [];
    const aUsuario = entero(b.a_usuario_id);
    const monto = Number(b.monto);
    if (aUsuario === null) e.push('Elige a quién le vas a pagar.');
    if (!Number.isFinite(monto) || monto <= 0 || monto > 99999999 || !/^\d+(\.\d{1,2})?$/.test(String(b.monto)))
      e.push('Monto numérico mayor a 0, con máximo 2 decimales.');
    return { e, datos: { a_usuario_id: aUsuario, monto } };
  },
  participante(b: Cuerpo): Resultado {
    const correo = limpiar(b.correo).toLowerCase();
    return { e: esCorreo(correo) ? [] : ['Correo inválido.'], datos: { correo } };
  },
  codigoInvitacion(b: Cuerpo): Resultado {
    const codigo = typeof b.codigo_invitacion === 'string' ? b.codigo_invitacion.trim().toUpperCase() : '';
    return {
      e: /^[A-F0-9]{8}$/.test(codigo) ? [] : ['El código de invitación debe tener 8 caracteres válidos.'],
      datos: { codigo_invitacion: codigo },
    };
  },
};

// devuelve el middleware que valida el esquema indicado y deja los datos limpios en req.datos
export const validate = (nombre: keyof typeof esquemas) => (req: Request, res: Response, next: NextFunction): void => {
  const { e, datos } = esquemas[nombre](req.body || {});
  if (e.length) { res.status(400).json({ error: 'Revisa los datos que escribiste.', detalles: e }); return; }
  req.datos = datos;
  next();
};

// los números que van en la dirección (como el id del viaje) deben ser enteros positivos
export const validateIds = (req: Request, res: Response, next: NextFunction): void => {
  for (const v of Object.values(req.params)) {
    if (!/^[1-9]\d{0,9}$/.test(v)) { res.status(400).json({ error: 'La dirección que abriste no es válida.' }); return; }
  }
  next();
};
