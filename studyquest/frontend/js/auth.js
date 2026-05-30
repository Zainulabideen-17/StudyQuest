// Auth flow
const authMsg = document.getElementById('auth-msg');

document.querySelectorAll('.tab').forEach(t => {
  t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.getElementById(t.dataset.tab + '-form').classList.add('active');
    authMsg.textContent = '';
  });
});

document.getElementById('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  authMsg.textContent = '';
  try {
    await API.post('/api/login', {
      username: document.getElementById('login-username').value,
      password: document.getElementById('login-password').value,
    });
    enterApp();
  } catch (err) { authMsg.textContent = err.message; }
});

document.getElementById('register-form').addEventListener('submit', async e => {
  e.preventDefault();
  authMsg.textContent = '';

  const password = document.getElementById('reg-password').value;

   if(password.length < 8){
  authMsg.textContent = "Password should be at least 8 characters long";
  return;
   }
  try {
    await API.post('/api/register', {
      username: document.getElementById('reg-username').value,
      email: document.getElementById('reg-email').value,
      password: document.getElementById('reg-password').value,
    });
    enterApp();
  } catch (err) { authMsg.textContent = err.message; }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await API.post('/api/logout');
  document.getElementById('app-screen').classList.remove('active');
  document.getElementById('auth-screen').classList.add('active');
});

function enterApp() {
  document.getElementById('auth-screen').classList.remove('active');
  document.getElementById('app-screen').classList.add('active');
  Dashboard.load();
}
