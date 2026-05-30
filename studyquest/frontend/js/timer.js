const Timer = {
  duration: 25 * 60, remaining: 25 * 60, interval: null, running: false, mode: 'focus',
  init() {
    document.querySelectorAll('.mode-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.mode-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        this.mode = b.dataset.mode;
        this.duration = parseInt(b.dataset.min) * 60;
        this.reset();
      });
    });
    document.getElementById('timer-start').addEventListener('click', () => this.start());
    document.getElementById('timer-pause').addEventListener('click', () => this.pause());
    document.getElementById('timer-reset').addEventListener('click', () => this.reset());
    this.render();
  },
  render() {
    const m = Math.floor(this.remaining / 60).toString().padStart(2, '0');
    const s = (this.remaining % 60).toString().padStart(2, '0');
    document.getElementById('timer-display').textContent = `${m}:${s}`;
    document.title = `${m}:${s} — StudyQuest`;
  },
  start() {
    if (this.running) return;
    this.running = true;
    this.interval = setInterval(() => {
      this.remaining--;
      this.render();
      if (this.remaining <= 0) this.complete();
    }, 1000);
  },
  pause() { this.running = false; clearInterval(this.interval); },
  reset() { this.pause(); this.remaining = this.duration; this.render(); },
  async complete() {
    this.pause();
    const minutes = Math.round(this.duration / 60);
    try {
      const r = await API.post('/api/sessions', { minutes, type: this.mode });
      if (r.xp_gained) toast(`🎉 +${r.xp_gained} XP for ${minutes} min focus!`);
      else toast('Break complete!');
      Dashboard.load();
    } catch (e) { toast('Session not saved (login?)'); }
    this.reset();
    try { new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=').play(); } catch {}
  }
};
