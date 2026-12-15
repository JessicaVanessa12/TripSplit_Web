import { expect, test } from '@playwright/test';

test('una persona registra una cuenta, crea un viaje y abre su resumen', async ({ page }) => {
  const correo = `e2e-${Date.now()}@example.com`;

  await page.goto('/index.html');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.locator('#auth-name').fill('Usuario de prueba');
  await page.locator('input[name="correo"]').fill(correo);
  await page.locator('input[name="contrasena"]').fill('Prueba1234');
  await page.locator('#btn-submit').click();
  await expect(page).toHaveURL(/trips\.html$/);

  await page.locator('#btn-new').click();
  await page.locator('#trip-form [name="nombre"]').fill('Viaje de Playwright');
  await page.locator('#trip-form [name="destino"]').fill('Oaxaca');
  await page.locator('#trip-form [name="fecha_inicio"]').fill('2027-01-05');
  await page.locator('#trip-form [name="fecha_fin"]').fill('2027-01-10');
  await page.locator('#trip-form [name="presupuesto_total"]').fill('2500');
  await page.locator('#trip-form [type="submit"]').click();

  const viaje = page.locator('.trip-card').filter({ hasText: 'Viaje de Playwright' });
  await expect(viaje).toBeVisible();
  await viaje.click();
  await expect(page.locator('#t-name')).toHaveText('Viaje de Playwright');
});
