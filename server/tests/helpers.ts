import request from 'supertest';
import app from '../src/app';
import db from '../src/config/db';

export const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
export async function resetDb(): Promise<void> {
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  for (const t of ['items_equipaje', 'actividades', 'pagos', 'gasto_participantes', 'gastos', 'participantes_viaje', 'viajes', 'usuarios']) {
    await db.query(`TRUNCATE TABLE ${t}`);
  }
  await db.query('SET FOREIGN_KEY_CHECKS=1');
}
export const registrar = async (u: object): Promise<string> => (await request(app).post('/api/auth/registro').send(u)).body.token;
export { app, db, request };
