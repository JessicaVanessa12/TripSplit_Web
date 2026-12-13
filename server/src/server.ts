import app from './app';
import { isValidCorsOrigin } from './config/security';

// el secret firma los tokens, si falta o es corto alguien podría adivinarlo
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  console.error('JWT_SECRET no existe o es muy corto (minimo 32 caracteres). Generalo con: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"');
  process.exit(1);
}

if (!isValidCorsOrigin(process.env.CORS_ORIGIN)) {
  console.error('CORS_ORIGIN no existe o no es un origen HTTP/HTTPS valido (sin ruta ni slash final).');
  process.exit(1);
}

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`TripSplit en http://localhost:${port}`));
