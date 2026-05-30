// Navigation + bootstrap
const Views = {
  dashboard: Dashboard.load.bind(Dashboard),
  timer: () => {},
  tasks: Tasks.load.bind(Tasks),
  analytics: Analytics.load.bind(Analytics),
  motivation: Motivation.load.bind(Motivation),
  sounds: () => {},
  profile: Profile.load.bind(Profile),
};

function switchView(name) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  if (Views[name]) Views[name]();
}

document.querySelectorAll('.nav-btn').forEach(b => {
  b.addEventListener('click', () => switchView(b.dataset.view));
});
document.querySelectorAll('[data-view-jump]').forEach(b => {
  b.addEventListener('click', () => switchView(b.dataset.viewJump));
});

// Init modules
Timer.init();
Tasks.init();
Motivation.init();
Sounds.init();

// Auto-login check
(async () => {
  try {
    await API.get('/api/me');
    enterApp();
  } catch {
    // stay on auth screen
  }
})();
