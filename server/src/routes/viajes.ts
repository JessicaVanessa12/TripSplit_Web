import { Router } from 'express';
import * as c from '../controllers/viajesController';
import { requireAuth, requireTripMember, requireOrganizer } from '../middlewares/auth';
import { validate, validateIds } from '../middlewares/validate';

const router = Router();

router.use(requireAuth);
router.get('/', c.listar);
router.post('/', validate('viaje'), c.crear);
router.get('/:id', validateIds, requireTripMember, c.detalle);
router.post('/:id/participantes', validateIds, requireTripMember, requireOrganizer, validate('participante'), c.agregarParticipante);
router.delete('/:id/participantes/:usuarioId', validateIds, requireTripMember, requireOrganizer, c.retirarParticipante);

export default router;
