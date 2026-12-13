import { isValidCorsOrigin } from '../../src/config/security';

describe('isValidCorsOrigin', () => {
  test.each([
    'http://localhost:3000',
    'https://tripsplit.example',
  ])('acepta un origen HTTP/HTTPS válido: %s', (origin) => {
    expect(isValidCorsOrigin(origin)).toBe(true);
  });

  test.each([
    undefined,
    '',
    '*',
    'ftp://tripsplit.example',
    'https://tripsplit.example/',
    'https://tripsplit.example/ruta',
  ])('rechaza una configuración CORS inválida: %s', (origin) => {
    expect(isValidCorsOrigin(origin)).toBe(false);
  });
});
