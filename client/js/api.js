// Aquí está todo lo que habla con el servidor y la sesión del usuario.
// Las peticiones usan fetch porque ya viene en el navegador, trabaja con async/await
// y así no ligamos la comunicación con el servidor a jQuery (que solo usamos para el DOM).
const KEY = 'ts_session';

// La sesión se guarda en sessionStorage, así se borra al cerrar la pestaña
export const session = {
  get: () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } },
  set: (token, user) => sessionStorage.setItem(KEY, JSON.stringify({ token, user })),
  clear: () => sessionStorage.removeItem(KEY),
};

export async function api(path, method = 'GET', body) {
  const s = session.get();
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(s ? { Authorization: 'Bearer ' + s.token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  // si el token ya no sirve (401) se cierra la sesión y se manda al login
  if (res.status === 401 && s) { session.clear(); location.href = 'index.html'; }
  // fetch no falla con errores 400 o 401, por eso se revisa res.ok y se lanza el mensaje del servidor
  if (!res.ok) throw new Error([data.error, ...(data.detalles || [])].filter(Boolean).join(' '));
  return data;
}

