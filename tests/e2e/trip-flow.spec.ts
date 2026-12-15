import { expect, test } from '@playwright/test';

test('el viaje conecta invitaciones, actividades, equipaje, gastos, balances y presupuesto', async ({ page, request, browser }) => {
  const correo = `e2e-${Date.now()}@example.com`;

  await page.goto('/index.html');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.locator('#auth-name').fill('Usuario de prueba');
  await page.locator('input[name="correo"]').fill(correo);
  await page.locator('input[name="contrasena"]').fill('Prueba1234');
  await page.locator('#btn-submit').click();
  await expect(page).toHaveURL(/trips\.html$/);
  const principal = page.getByRole('navigation', { name: 'Principal' });
  await expect(principal.getByRole('link')).toHaveCount(1);
  await expect(principal.getByRole('link', { name: 'Viajes' })).toHaveAttribute('href', 'trips.html');

  await page.locator('#btn-new').click();
  await page.locator('#trip-form [name="nombre"]').fill('Viaje de Playwright');
  await page.locator('#trip-form [name="destino"]').fill('Oaxaca');
  await page.locator('#trip-form [name="fecha_inicio"]').fill('2027-01-05');
  await page.locator('#trip-form [name="fecha_fin"]').fill('2027-01-10');
  await page.locator('#trip-form [name="presupuesto_total"]').fill('2500');
  await page.locator('#trip-form [type="submit"]').click();

  const viaje = page.locator('.trip-card').filter({ hasText: 'Viaje de Playwright' });
  await expect(viaje).toBeVisible();
  await expect(viaje.locator('.progress')).toHaveCount(0);
  await viaje.click();
  await expect(page.locator('#t-name')).toHaveText('Viaje de Playwright');
  await expect(page.locator('#activity-form')).toHaveCount(0);
  await expect(page.locator('#luggage-form')).toHaveCount(0);
  const tripId = new URL(page.url()).searchParams.get('id');
  expect(tripId).toMatch(/^\d+$/);
  await expect(page.getByRole('link', { name: 'Actividades', exact: true }))
    .toHaveAttribute('href', `actividades.html?id=${tripId}`);
  await expect(page.getByRole('link', { name: 'Equipaje', exact: true }))
    .toHaveAttribute('href', `equipaje.html?id=${tripId}`);

  await page.getByRole('link', { name: 'Actividades', exact: true }).click();
  await expect(page).toHaveURL(`http://127.0.0.1:3000/actividades.html?id=${tripId}`);
  await page.getByRole('link', { name: 'Ver resumen del viaje' }).click();
  await expect(page).toHaveURL(`http://127.0.0.1:3000/trip.html?id=${tripId}`);
  await expect(page.locator('#t-name')).toHaveText('Viaje de Playwright');
  await page.getByRole('link', { name: 'Actividades', exact: true }).click();
  await expect(page).toHaveURL(`http://127.0.0.1:3000/actividades.html?id=${tripId}`);
  await page.locator('#btn-new-activity').click();
  await page.locator('#act-titulo').fill('Paseo por el centro');
  await page.locator('#act-categoria').selectOption('turismo');
  await page.locator('#act-fecha').fill('2027-01-06');
  await page.locator('#act-hora').fill('09:00');
  await page.locator('#act-hora-fin').fill('10:30');
  await page.locator('#act-costo').fill('30.50');
  await page.locator('#act-responsable').selectOption({ label: 'Usuario de prueba' });
  await page.locator('#btn-save-activity').click();
  const activity = page.locator('.activity-item').filter({ hasText: 'Paseo por el centro' });
  await expect(activity).toContainText('09:00 – 10:30');
  await expect(activity).toContainText('turismo');
  await expect(activity).toContainText('Usuario de prueba');
  await activity.getByRole('button', { name: 'Editar' }).click();
  await page.locator('#act-titulo').fill('Paseo editado');
  await page.locator('#btn-save-activity').click();
  await expect(page.locator('.activity-item')).toContainText('Paseo editado');

  await page.getByRole('link', { name: 'Equipaje', exact: true }).click();
  await expect(page).toHaveURL(`http://127.0.0.1:3000/equipaje.html?id=${tripId}`);
  await page.locator('#btn-new-luggage').click();
  await page.locator('#luggage-name').fill('Pasaporte');
  await page.locator('#luggage-type').selectOption('personal');
  await page.locator('#luggage-category').fill('documentos');
  await page.locator('#luggage-priority').selectOption('alta');
  await page.locator('#btn-save-luggage').click();
  const personalList = page.locator('#personal-luggage-list');
  await expect(personalList).toContainText('Pasaporte');
  await expect(personalList).toContainText('Usuario de prueba');
  await personalList.locator('input[type="checkbox"]').check();
  await expect(page.locator('#luggage-progress-label')).toContainText('100%');

  await page.locator('#btn-new-luggage').click();
  await page.locator('#luggage-name').fill('Botiquín del grupo');
  await page.locator('#luggage-type').selectOption('compartido');
  await page.locator('#luggage-category').fill('salud');
  await page.locator('#luggage-priority').selectOption('media');
  await page.locator('#btn-save-luggage').click();
  const sharedList = page.locator('#shared-luggage-list');
  await expect(sharedList).toContainText('Botiquín del grupo');
  await page.locator('#luggage-status-filter').selectOption('listos');
  await expect(sharedList).not.toContainText('Botiquín del grupo');
  await expect(personalList).toContainText('Pasaporte');

  await page.locator('#luggage-status-filter').selectOption('todos');
  await sharedList.getByRole('button', { name: 'Editar' }).click();
  await page.locator('#luggage-name').fill('Botiquín compartido');
  await page.locator('#luggage-priority').selectOption('alta');
  await page.locator('#btn-save-luggage').click();
  await expect(sharedList).toContainText('Botiquín compartido');
  await expect(sharedList).toContainText('Prioridad alta');

  await page.getByRole('link', { name: 'Resumen', exact: true }).click();
  const correoAcompanante = `e2e-acompanante-${Date.now()}@example.com`;
  const registroAcompanante = await request.post('/api/auth/registro', {
    data: {
      nombre: 'Acompañante E2E',
      correo: correoAcompanante,
      contrasena: 'Prueba1234',
    },
  });
  expect(registroAcompanante.status()).toBe(201);

  const codigoInvitacion = await page.locator('#t-code').innerText();
  expect(codigoInvitacion).toMatch(/^[A-F0-9]{8}$/);
  const contextoAcompanante = await browser.newContext();
  const paginaAcompanante = await contextoAcompanante.newPage();
  await paginaAcompanante.goto(new URL('/index.html', page.url()).toString());
  await paginaAcompanante.locator('input[name="correo"]').fill(correoAcompanante);
  await paginaAcompanante.locator('input[name="contrasena"]').fill('Prueba1234');
  await paginaAcompanante.locator('#btn-submit').click();
  await expect(paginaAcompanante).toHaveURL(/trips\.html$/);
  await paginaAcompanante.locator('#join-trip-code').fill(codigoInvitacion.toLowerCase());
  await paginaAcompanante.locator('#join-trip-form [type="submit"]').click();
  await expect(paginaAcompanante.locator('#join-trip-msg')).toContainText('Solicitud pendiente');
  await paginaAcompanante.reload();
  await expect(paginaAcompanante.locator('.trip-card')).toHaveCount(0);
  await expect(paginaAcompanante.locator('#empty')).toBeVisible();

  await page.reload();
  const solicitudes = page.locator('#join-requests');
  await expect(solicitudes).toContainText('Acompañante E2E');
  await solicitudes.getByRole('button', { name: 'Aceptar' }).click();
  await expect(page.locator('#people')).toContainText('Acompañante E2E');
  await paginaAcompanante.reload();
  await expect(paginaAcompanante.locator('.trip-card')).toContainText('Viaje de Playwright');
  await contextoAcompanante.close();
  await expect(page.locator('#people')).toContainText('Acompañante E2E');
  await expect(page.locator('#exp-participantes input[type="checkbox"]')).toHaveCount(2);

  await page.locator('#exp-descripcion').fill('Comida de prueba');
  await page.locator('#exp-monto').fill('2000');
  await page.locator('#exp-categoria').selectOption('comida');
  await page.locator('#exp-fecha').fill('2027-01-06');
  await page.locator('#exp-pagador').selectOption({ label: 'Usuario de prueba' });
  await page.locator('#expense-form [type="submit"]').click();
  await expect(page.locator('#expenses-msg')).toContainText('alcanzó el 80%');

  await page.getByRole('link', { name: 'Balances', exact: true }).click();
  await expect(page.locator('#balances-list')).toContainText('Le deben $1,000.00');
  await expect(page.locator('#balances-list')).toContainText('Debe $1,000.00');
  await expect(page.locator('#transfers-list')).toContainText('Acompañante E2E → Usuario de prueba');
  await expect(page.locator('#transfers-list')).toContainText('$1,000.00');

  await page.getByRole('link', { name: 'Presupuesto', exact: true }).click();
  await expect(page.locator('#budget-per-person')).toHaveText('$1,250.00');
  await expect(page.locator('#budget-spent-per-person')).toHaveText('$1,000.00');
  await expect(page.locator('#budget-participant-count')).toContainText('2 participantes');
  await expect(page.locator('#budget-alert')).toContainText('utilizado el 80%');
});
