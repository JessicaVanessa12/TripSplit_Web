import { Router } from 'express';
import * as c from '../controllers/gastosController';
import { validate, validateIds } from '../middlewares/validate';

// mergeParams para poder usar el :id del viaje que viene de la ruta de arriba
const router = Router({ mergeParams: true });

router.get('/', c.listar);
router.post('/', validate('gasto'), c.crear);
router.delete('/:gastoId', validateIds, c.eliminar);

export default router;
