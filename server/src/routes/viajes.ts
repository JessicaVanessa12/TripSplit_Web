import { Router } from 'express';
import * as c from '../controllers/viajesController';
import { requireAuth, requireTripMember, requireOrganizer } from '../middlewares/auth';
import { validate, validateIds } from '../middlewares/validate';
import gastosRoutes from './gastos';
import saldosRoutes from './saldos';
import pagosRoutes from './pagos';
import presupuestoRoutes from './presupuesto';

const router = Router();

// todas las rutas de viajes piden sesión iniciada
router.use(requireAuth);
router.post('/unirse', validate('codigoInvitacion'), c.solicitarUnion);
router.get('/', c.listar);
router.post('/', validate('viaje'), c.crear);
// en las rutas con :id se revisa que el id sea válido, que el usuario participe en el viaje y, si hace falta, que sea organizador
router.get('/:id', validateIds, requireTripMember, c.detalle);
// editar y eliminar el viaje es solo del organizador; la confirmación al eliminar se pide en la pantalla
router.put('/:id', validateIds, requireTripMember, requireOrganizer, validate('viaje'), c.editar);
router.delete('/:id', validateIds, requireTripMember, requireOrganizer, c.eliminar);
// Gastos del viaje (HU-10): la ruta de gastos ya recibe al usuario validado como participante
router.use('/:id/gastos', validateIds, requireTripMember, gastosRoutes);
// Saldos del viaje (HU-11): quién le debe a quién
router.use('/:id/saldos', validateIds, requireTripMember, saldosRoutes);
// Pagos de liquidación (HU-12): pagar lo que se debe
router.use('/:id/pagos', validateIds, requireTripMember, pagosRoutes);
// Presupuesto del viaje (HU-14): cuánto se lleva gastado y cuánto queda
router.use('/:id/presupuesto', validateIds, requireTripMember, presupuestoRoutes);
router.post('/:id/participantes', validateIds, requireTripMember, requireOrganizer, validate('participante'), c.agregarParticipante);
router.delete('/:id/participantes/:usuarioId', validateIds, requireTripMember, requireOrganizer, c.retirarParticipante);
router.get('/:id/solicitudes-union', validateIds, requireTripMember, requireOrganizer, c.listarSolicitudesUnion);
router.post('/:id/solicitudes-union/:solicitudId/aceptar', validateIds, requireTripMember, requireOrganizer, c.aceptarSolicitudUnion);
router.delete('/:id/solicitudes-union/:solicitudId', validateIds, requireTripMember, requireOrganizer, c.rechazarSolicitudUnion);
router.post('/:id/codigo-invitacion/rotar', validateIds, requireTripMember, requireOrganizer, c.rotarCodigoInvitacion);

export default router;
