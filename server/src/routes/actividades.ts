// Rutas de actividades del itinerario dentro de un viaje (/api/viajes/:id/actividades).
import { Router } from 'express';
import * as c from '../controllers/actividadesController';
import { requireAuth, requireTripMember } from '../middlewares/auth';
import { validate, validateIds } from '../middlewares/validate';

const router = Router({ mergeParams: true });

// Pide sesión, valida el id del viaje y comprueba que el usuario participe en él.
router.use(requireAuth, validateIds, requireTripMember);

router.get('/', c.listar);
router.post('/', validate('actividad'), c.crear);
router.put('/:actividadId', validateIds, validate('actividad'), c.editar);
router.delete('/:actividadId', validateIds, c.eliminar);

export default router;
