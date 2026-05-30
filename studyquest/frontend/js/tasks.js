const Tasks = {
  init() {
    document.getElementById('task-form').addEventListener('submit', async e => {
      e.preventDefault();
      const title = document.getElementById('task-title').value.trim();
      const priority = document.getElementById('task-priority').value;
      if (!title) return;
      await API.post('/api/tasks', { title, priority });
      document.getElementById('task-title').value = '';
      this.load();
    });
  },
  async load() {
    const tasks = await API.get('/api/tasks');
    const list = document.getElementById('task-list');
    list.innerHTML = '';
    if (!tasks.length) { list.innerHTML = '<p class="muted">No tasks yet. Add one above!</p>'; return; }
    tasks.forEach(t => {
      const li = document.createElement('li');
      li.className = 'task-item' + (t.done ? ' done' : '');
      li.innerHTML = `
        <input type="checkbox" ${t.done ? 'checked' : ''} />
        <span class="title">${escapeHtml(t.title)}</span>
        <span class="priority-tag priority-${t.priority}">${t.priority}</span>
        <button class="del">✕</button>`;
      li.querySelector('input').addEventListener('change', async () => {
        const r = await API.post(`/api/tasks/${t.id}/toggle`);
        if (r.xp_gained) toast(`+${r.xp_gained} XP! Task complete 🎯`);
        this.load(); Dashboard.load();
      });
      li.querySelector('.del').addEventListener('click', async () => {
        await API.del(`/api/tasks/${t.id}`); this.load();
      });
      list.appendChild(li);
    });
  }
};
function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
