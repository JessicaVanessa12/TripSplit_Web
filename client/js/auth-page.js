import { api, session } from './api.js';
import { form, notify } from './ui.js';

if (session.get()) location.href = 'trips.html';
let register = false;

function setMode(isRegister) {
  register = isRegister;
  $('#field-name').prop('hidden', !isRegister);
  $('#tab-login').toggleClass('active', !isRegister);
  $('#tab-register').toggleClass('active', isRegister);
  $('#auth-title').text(isRegister ? 'Create your account' : 'Welcome back!');
  $('#btn-submit').text(isRegister ? 'Create account' : 'Sign in to TripSplit');
  $('#auth-name').prop('required', isRegister);
  notify('auth-msg', '');
}
$('#tab-login').on('click', () => setMode(false));
$('#tab-register').on('click', () => setMode(true));

$('#auth-form').on('submit', async (e) => {
  e.preventDefault();
  const btn = $('#btn-submit').prop('disabled', true);
  try {
    const r = await api(register ? '/auth/registro' : '/auth/login', 'POST', form(e.target));
    session.set(r.token, r.usuario);
    location.href = 'trips.html';
  } catch (err) { notify('auth-msg', err.message); } finally { btn.prop('disabled', false); }
});

