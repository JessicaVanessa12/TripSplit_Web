// Rutas de equipaje dentro de un viaje (/api/viajes/:id/equipaje).
import { Router } from 'express';
import * as c from '../controllers/equipajesController';
import { requireAuth, requireTripMember } from '../middlewares/auth';
import { validate, validateIds } from '../middlewares/validate';

const router = Router({ mergeParams: true });

router.use(requireAuth, validateIds, requireTripMember);

router.get('/', c.listar);
router.get('/resumen', c.resumen);
router.post('/', validate('equipajeCrear'), c.crear);
router.put('/:itemId', validateIds, validate('equipajeActualizar'), c.actualizar);
router.patch('/:itemId', validateIds, validate('equipajePatch'), c.actualizarListo);
router.delete('/:itemId', validateIds, c.eliminar);

export default router;
