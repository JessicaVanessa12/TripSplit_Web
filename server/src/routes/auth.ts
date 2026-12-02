import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as c from '../controllers/authController';
import { validate } from '../middlewares/validate';

const router = Router();

// limita los intentos por IP para frenar adivinar contraseñas (20 cada 15 minutos)
const limite = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos, intenta de nuevo más tarde.' },
});

// primero se limitan los intentos, luego se validan los datos y al final responde el controlador
router.post('/registro', limite, validate('registro'), c.registro);
router.post('/login', limite, validate('login'), c.login);

export default router;
