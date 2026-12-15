// Ayudantes para el DOM usando jQuery (se carga antes de estos módulos, en cada html).
// Siempre se usa .text() y nunca .html() para evitar XSS con datos de usuarios.
import { session } from './api.js';

export function el(tag, cls, text) {
  const n = $('<' + tag + '>');
  if (cls) n.addClass(cls);
  if (text !== undefined) n.text(text);
  return n;
}
export const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export const money = (n) => '$' + Number(n).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const form = (f) => Object.fromEntries(new FormData(f));
export function notify(id, text, ok = false) { $('#' + id).text(text).attr('class', 'alert' + (ok ? ' ok' : '')); }
export function avatar(name) { return el('span', 'avatar', initials(name)).attr('title', name); }

// Envía al inicio de sesión si no hay sesión activa y conecta el botón de cerrar sesión.
export function requireSession() {
  const s = session.get();
  if (!s) { location.href = 'index.html'; return null; }
  $('#user-name').text(s.user.nombre);
  $('#btn-logout').on('click', () => { session.clear(); location.href = 'index.html'; });
  return s.user;
}
export function tripStatus(t) {
  const today = new Date().toISOString().slice(0, 10);
  return t.fecha_fin < today ? 'past' : t.fecha_inicio > today ? 'upcoming' : 'ongoing';
}
