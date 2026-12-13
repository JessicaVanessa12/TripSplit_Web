import request from 'supertest';
import app from '../src/app';
import db from '../src/config/db';

export const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
export async function resetDb(): Promise<void> {
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  // se vacían todas las tablas: si quedan filas sueltas de gastos o pagos, los viajes nuevos
  // (que vuelven a empezar en id 1) las heredarían y las pruebas darían resultados raros
  const tablas = ['pagos', 'gasto_participantes', 'gastos', 'actividades', 'items_equipaje', 'solicitudes_union', 'participantes_viaje', 'viajes', 'usuarios'];
  for (const t of tablas) await db.query(`TRUNCATE TABLE ${t}`);
  await db.query('SET FOREIGN_KEY_CHECKS=1');
}
export const registrar = async (u: object): Promise<string> => (await request(app).post('/api/auth/registro').send(u)).body.token;
export { app, db, request };
