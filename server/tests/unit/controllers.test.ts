// Pruebas unitarias de los controladores: el servicio se reemplaza por un doble,
// así se comprueba que cada controlador toma los datos, espera al servicio y responde (o pasa el error a next).
import type { NextFunction, Request, Response } from 'express';
import * as authController from '../../src/controllers/authController';
import * as viajesController from '../../src/controllers/viajesController';
import * as gastosController from '../../src/controllers/gastosController';
import * as pagosController from '../../src/controllers/pagosController';
import * as saldosController from '../../src/controllers/saldosController';
import * as presupuestoController from '../../src/controllers/presupuestoController';
import * as actividadesController from '../../src/controllers/actividadesController';
import * as equipajesController from '../../src/controllers/equipajesController';
import * as authService from '../../src/services/authService';
import * as viajeService from '../../src/services/viajeService';
import * as gastoService from '../../src/services/gastoService';
import * as pagoService from '../../src/services/pagoService';
import * as saldoService from '../../src/services/saldoService';
import * as presupuestoService from '../../src/services/presupuestoService';
import * as actividadService from '../../src/services/actividadService';
import * as equipajeService from '../../src/services/equipajeService';

jest.mock('../../src/services/authService');
jest.mock('../../src/services/viajeService');
jest.mock('../../src/services/gastoService');
jest.mock('../../src/services/pagoService');
jest.mock('../../src/services/saldoService');
jest.mock('../../src/services/presupuestoService');
jest.mock('../../src/services/actividadService');
jest.mock('../../src/services/equipajeService');

type Manejador = (req: Request, res: Response, next: NextFunction) => Promise<void>;
// los dobles de los servicios devuelven cualquier cosa, por eso se tratan como mocks sin tipo
const m = (f: unknown): jest.Mock => f as jest.Mock;

function peticion(extra: Record<string, unknown> = {}): Request {
  return {
    params: { id: '7', actividadId: '3', itemId: '4', gastoId: '5', usuarioId: '9' },
    datos: { dato: 'validado' },
    usuario: { id: 2, nombre: 'Ana' },
    rol: 'organizador',
    ...extra,
  } as unknown as Request;
}

function respuesta() {
  const res = { status: jest.fn(), json: jest.fn(), end: jest.fn() };
  res.status.mockReturnValue(res);
  return res;
}

// ejecuta el controlador y devuelve lo que respondió o el error que pasó a next
async function ejecutar(controlador: Manejador, req: Request = peticion()) {
  const res = respuesta();
  const next = jest.fn();
  await controlador(req, res as unknown as Response, next);
  return { res, next };
}

beforeEach(() => jest.resetAllMocks());

// cada fila: nombre, controlador, servicio, estado, argumentos esperados del servicio, si responde con cuerpo
const casos: [string, Manejador, unknown, number | null, unknown[], boolean][] = [
  ['auth.registro', authController.registro, authService.registrar, 201, [{ dato: 'validado' }], true],
  ['auth.login', authController.login, authService.iniciarSesion, null, [{ dato: 'validado' }], true],
  ['viajes.crear', viajesController.crear, viajeService.crear, 201, [{ dato: 'validado' }, 2], true],
  ['viajes.listar', viajesController.listar, viajeService.listarDeUsuario, null, [2], true],
  ['viajes.detalle', viajesController.detalle, viajeService.detalle, null, ['7', 'organizador'], true],
  ['viajes.editar', viajesController.editar, viajeService.editar, null, ['7', { dato: 'validado' }], true],
  ['viajes.eliminar', viajesController.eliminar, viajeService.eliminar, 204, ['7'], false],
  ['viajes.retirarParticipante', viajesController.retirarParticipante, viajeService.retirarParticipante, 204, ['7', '9'], false],
  ['gastos.listar', gastosController.listar, gastoService.listar, null, ['7'], true],
  ['gastos.eliminar', gastosController.eliminar, gastoService.eliminar, 204, ['7', '5', { id: 2, rol: 'organizador' }], false],
  ['pagos.crear', pagosController.crear, pagoService.registrar, 201, ['7', 2, { dato: 'validado' }], true],
  ['saldos.obtener', saldosController.obtener, saldoService.obtenerSaldos, null, ['7'], true],
  ['presupuesto.obtener', presupuestoController.obtener, presupuestoService.obtener, null, ['7'], true],
  ['actividades.listar', actividadesController.listar, actividadService.listar, null, ['7'], true],
  ['actividades.crear', actividadesController.crear, actividadService.crear, 201, ['7', { dato: 'validado' }, 2], true],
  ['actividades.editar', actividadesController.editar, actividadService.editar, null, ['7', '3', { dato: 'validado' }], true],
  ['actividades.eliminar', actividadesController.eliminar, actividadService.eliminar, 204, ['7', '3'], false],
  ['equipajes.listar', equipajesController.listar, equipajeService.listar, null, ['7'], true],
  ['equipajes.resumen', equipajesController.resumen, equipajeService.obtenerResumen, null, ['7'], true],
  ['equipajes.crear', equipajesController.crear, equipajeService.crear, 201, ['7', { dato: 'validado' }, 2], true],
  ['equipajes.actualizar', equipajesController.actualizar, equipajeService.actualizar, null, ['7', '4', { dato: 'validado' }], true],
  ['equipajes.eliminar', equipajesController.eliminar, equipajeService.eliminar, 204, ['7', '4'], false],
];

describe.each(casos)('%s', (_nombre, controlador, servicio, estado, argumentos, conCuerpo) => {
  it('toma los datos de la petición, espera al servicio y responde', async () => {
    m(servicio).mockResolvedValue({ resultado: 'ok' });
    const { res, next } = await ejecutar(controlador);
    expect(servicio).toHaveBeenCalledWith(...argumentos);
    if (estado !== null) expect(res.status).toHaveBeenCalledWith(estado);
    if (conCuerpo) expect(res.json).toHaveBeenCalledWith({ resultado: 'ok' });
    else expect(res.end).toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('pasa el error a next y no responde', async () => {
    const error = new Error('falló el servicio');
    m(servicio).mockRejectedValue(error);
    const { res, next } = await ejecutar(controlador);
    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
    expect(res.end).not.toHaveBeenCalled();
  });
});

describe('controladores con datos especiales', () => {
  it('gastos.crear incluye el resumen y la alerta de presupuesto', async () => {
    const resultado = {
      gasto: { id: 5, descripcion: 'Cena' },
      presupuesto: { gastado: 50, restante: 150, excedido: false },
      alerta_presupuesto: null,
    };
    m(gastoService.crearConResumenPresupuesto).mockResolvedValue(resultado);

    const { res, next } = await ejecutar(gastosController.crear);

    expect(gastoService.crearConResumenPresupuesto).toHaveBeenCalledWith('7', { dato: 'validado' });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      ...resultado.gasto,
      presupuesto: resultado.presupuesto,
      alerta_presupuesto: resultado.alerta_presupuesto,
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('gastos.crear pasa los errores del servicio a next', async () => {
    const error = new Error('falló el servicio');
    m(gastoService.crearConResumenPresupuesto).mockRejectedValue(error);

    const { res, next } = await ejecutar(gastosController.crear);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
  });

  it('viajes.agregarParticipante manda solo el correo ya validado', async () => {
    m(viajeService.agregarParticipante).mockResolvedValue({ id: 9 });
    const { res } = await ejecutar(viajesController.agregarParticipante, peticion({ datos: { correo: 'a@b.com' } }));
    expect(viajeService.agregarParticipante).toHaveBeenCalledWith('7', 'a@b.com');
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('viajes.agregarParticipante pasa el error a next', async () => {
    const error = new Error('x');
    m(viajeService.agregarParticipante).mockRejectedValue(error);
    const { next } = await ejecutar(viajesController.agregarParticipante, peticion({ datos: { correo: 'a@b.com' } }));
    expect(next).toHaveBeenCalledWith(error);
  });

  it('equipajes.actualizarListo manda solo el valor de "listo"', async () => {
    m(equipajeService.actualizarListo).mockResolvedValue({ id: 4 });
    const { res } = await ejecutar(equipajesController.actualizarListo, peticion({ datos: { listo: true } }));
    expect(equipajeService.actualizarListo).toHaveBeenCalledWith('7', '4', true);
    expect(res.json).toHaveBeenCalledWith({ id: 4 });
  });

  it('equipajes.actualizarListo pasa el error a next', async () => {
    const error = new Error('x');
    m(equipajeService.actualizarListo).mockRejectedValue(error);
    const { next } = await ejecutar(equipajesController.actualizarListo, peticion({ datos: { listo: false } }));
    expect(next).toHaveBeenCalledWith(error);
  });
});
