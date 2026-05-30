const Profile = {
  async load() {
    const me = await API.get('/api/me');
    document.getElementById('prof-name').textContent = me.username;
    document.getElementById('prof-email').textContent = me.email;
    document.getElementById('prof-level').textContent = me.level;
    document.getElementById('prof-xp').textContent = me.xp;
    document.getElementById('prof-streak').textContent = me.streak;
    const ach = await API.get('/api/achievements');
    const grid = document.getElementById('achievements');
    grid.innerHTML = '';
    ach.forEach(a => {
      const div = document.createElement('div');
      div.className = 'ach' + (a.unlocked ? ' unlocked' : '');
      div.innerHTML = `<div style="font-size:28px">${a.unlocked ? '🏆' : '🔒'}</div>
        <div class="ach-name">${a.name}</div>
        <div class="ach-desc">${a.desc}</div>`;
      grid.appendChild(div);
    });
  }
};
