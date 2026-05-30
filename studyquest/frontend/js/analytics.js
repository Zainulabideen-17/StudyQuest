const Analytics = {
  async load() {
    const data = await API.get('/api/analytics');
    document.getElementById('an-total').textContent = data.total_minutes;
    document.getElementById('an-tasks').textContent = data.tasks_done;
    this.draw(data.week);
  },
  draw(week) {
    const c = document.getElementById('chart');
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height, pad = 40;
    ctx.clearRect(0, 0, W, H);
    const max = Math.max(60, ...week.map(d => d.minutes));
    const bw = (W - pad * 2) / week.length;
    // grid
    ctx.strokeStyle = '#2a2c52'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad + ((H - pad * 2) / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke();
    }
    week.forEach((d, i) => {
      const h = (d.minutes / max) * (H - pad * 2);
      const x = pad + bw * i + bw * 0.2;
      const y = H - pad - h;
      const w = bw * 0.6;
      const grad = ctx.createLinearGradient(0, y, 0, H - pad);
      grad.addColorStop(0, '#ff5cb0'); grad.addColorStop(1, '#7c5cff');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#9499c4'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      const label = new Date(d.date).toLocaleDateString(undefined, { weekday: 'short' });
      ctx.fillText(label, x + w / 2, H - pad + 18);
      if (d.minutes) {
        ctx.fillStyle = '#e8ebff';
        ctx.fillText(d.minutes + 'm', x + w / 2, y - 6);
      }
    });
  }
};
