// Rutas de actividades del itinerario dentro de un viaje (/api/viajes/:id/actividades).
import { Router } from 'express';
import * as c from '../controllers/actividadesController';
import { requireAuth, requireTripMember } from '../middlewares/auth';
import { validate, validateIds } from '../middlewares/validate';

const router = Router({ mergeParams: true });

// Pide sesión, valida IDs numéricos y comprueba que el usuario participe en el viaje.
router.use(requireAuth, validateIds, requireTripMember);

router.get('/', c.listar);
router.post('/', validate('actividad'), c.crear);
router.put('/:actividadId', validate('actividad'), c.editar);
router.delete('/:actividadId', c.eliminar);

export default router;
