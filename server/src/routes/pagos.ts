import { Router } from 'express';
import * as c from '../controllers/pagosController';
import { validate } from '../middlewares/validate';

// mergeParams para poder usar el :id del viaje que viene de la ruta de arriba
const router = Router({ mergeParams: true });

router.post('/', validate('pago'), c.crear);

export default router;
