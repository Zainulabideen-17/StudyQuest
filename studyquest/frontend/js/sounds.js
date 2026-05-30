const Sounds = {
  currentAudio: null,

  list: [
    { id: 'rain', name: 'Rain', emoji: '🌧️', file: 'assets/sounds/rain.mp3' },
    { id: 'forest', name: 'Forest', emoji: '🌲', file: 'assets/sounds/forest.mp3' },
    { id: 'cafe', name: 'Focus', emoji: '🧘', file: 'assets/sounds/focus.mp3' },
    { id: 'waves', name: 'Waves', emoji: '🌊', file: 'assets/sounds/waves.mp3' },
    { id: 'fire', name: 'Fire', emoji: '🔥', file: 'assets/sounds/fire.mp3' },
    { id: 'none', name: 'Silence', emoji: '🔇', file: null },
  ],

  init() {
    const grid = document.getElementById('sounds-grid');

    this.list.forEach(s => {
      const card = document.createElement('div');
      card.className = 'sound-card';
      card.dataset.id = s.id;

      card.innerHTML = `
        <div class="emoji">${s.emoji}</div>
        <div>${s.name}</div>
      `;

      card.addEventListener('click', () => this.play(s));
      grid.appendChild(card);
    });

    document.getElementById('volume').addEventListener('input', e => {
      if (this.currentAudio) {
        this.currentAudio.volume = e.target.value;
      }
    });
  },

  play(sound) {

    document.querySelectorAll('.sound-card').forEach(c => {
      c.classList.toggle('active', c.dataset.id === sound.id);
    });

    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
    }

    if (sound.id === 'none') return;

    this.currentAudio = new Audio(sound.file);
    this.currentAudio.loop = true;
    this.currentAudio.volume = document.getElementById('volume').value;
    this.currentAudio.play();
  }
};
