const Motivation = {
  init() {
    document.getElementById('get-quote').addEventListener('click', () => this.quote());
    document.getElementById('get-roast').addEventListener('click', () => this.roast());
  },
  async quote() {
    const q = await API.get('/api/quote');
    document.getElementById('motivation-box').textContent = '“' + q.text + '”';
  },
  async roast() {
    const q = await API.get('/api/roast');
    document.getElementById('motivation-box').textContent = '🔥 ' + q.text;
  },
  load() { this.quote(); }
};
