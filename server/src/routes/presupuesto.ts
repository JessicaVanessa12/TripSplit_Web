import { Router } from 'express';
import * as c from '../controllers/presupuestoController';

// mergeParams para poder usar el :id del viaje que viene de la ruta de arriba
const router = Router({ mergeParams: true });

router.get('/', c.obtener);

export default router;
