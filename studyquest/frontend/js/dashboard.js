const Dashboard = {
  async load() {
    try {
      const me = await API.get('/api/me');
      document.getElementById('dash-user').textContent = me.username;
      document.getElementById('stat-level').textContent = me.level;
      document.getElementById('stat-xp').textContent = me.xp;
      document.getElementById('stat-streak').textContent = me.streak;
      const an = await API.get('/api/analytics');
      document.getElementById('stat-tasks').textContent = an.tasks_done;
      // XP bar progress to next level: xp needed = level^2 * 100
      const need = me.level * me.level * 100;
      const prev = (me.level - 1) * (me.level - 1) * 100;
      const pct = Math.min(100, Math.max(0, ((me.xp - prev) / (need - prev)) * 100));
      document.getElementById('xp-fill').style.width = pct + '%';
      document.getElementById('xp-label').textContent =
        `${me.xp - prev} / ${need - prev} XP to level ${me.level + 1}`;
      const q = await API.get('/api/quote');
      document.getElementById('dash-quote').textContent = '“' + q.text + '”';
    } catch (e) { /* not logged in */ }
  }
};
