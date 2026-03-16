(function () {
  const canvas = document.getElementById('waveform');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let animationId;
  let peaks = new Float32Array(64).fill(0);
  let audioCtx = null;

  function getAudioContext() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
  }

  function playKick() {
    const ac = getAudioContext();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.frequency.setValueAtTime(150, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.01, ac.currentTime + 0.4);
    osc.type = 'sine';
    gain.gain.setValueAtTime(1, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ac.currentTime + 0.4);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.4);
  }

  function playSnare() {
    const ac = getAudioContext();
    const bufferSize = ac.sampleRate * 0.2;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.1));
    const noise = ac.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.4, ac.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, ac.currentTime + 0.15);
    noise.connect(noiseGain);
    noiseGain.connect(ac.destination);
    noise.start(ac.currentTime);
    const osc = ac.createOscillator();
    const oscGain = ac.createGain();
    osc.connect(oscGain);
    oscGain.connect(ac.destination);
    osc.frequency.setValueAtTime(180, ac.currentTime);
    osc.type = 'triangle';
    oscGain.gain.setValueAtTime(0.3, ac.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.01, ac.currentTime + 0.1);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.1);
  }

  function playTom(freq) {
    const ac = getAudioContext();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, ac.currentTime + 0.25);
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.6, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ac.currentTime + 0.25);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.25);
  }

  function playHat(duration) {
    const ac = getAudioContext();
    const bufferSize = ac.sampleRate * duration;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    const noise = ac.createBufferSource();
    noise.buffer = buffer;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.15, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ac.currentTime + duration);
    noise.connect(gain);
    gain.connect(ac.destination);
    noise.start(ac.currentTime);
  }

  const sounds = {
    kick: playKick,
    snare: playSnare,
    'tom-low': () => playTom(120),
    'tom-high': () => playTom(200),
    'hat-closed': () => playHat(0.08),
    'hat-open': () => playHat(0.25),
  };

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);
    drawWaveform(rect.width, rect.height);
  }

  function drawWaveform(w, h) {
    ctx.clearRect(0, 0, w, h);
    const centerY = h / 2;
    const barWidth = Math.max(2, (w - (peaks.length - 1) * 4) / peaks.length);
    const gap = 4;
    const maxAmp = h * 0.35;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let i = 0; i < peaks.length; i++) {
      const x = i * (barWidth + gap);
      const barHeight = peaks[i] * maxAmp;
      ctx.fillRect(x, centerY - barHeight / 2, barWidth, barHeight);
    }
  }

  function animate() {
    const rect = canvas.getBoundingClientRect();
    for (let i = 0; i < peaks.length; i++) {
      peaks[i] *= 0.92;
      if (Math.random() < 0.02) peaks[i] = Math.max(peaks[i], 0.1 + Math.random() * 0.4);
    }
    drawWaveform(rect.width, rect.height);
    animationId = requestAnimationFrame(animate);
  }

  canvas.addEventListener('click', () => {
    for (let i = 0; i < peaks.length; i++) peaks[i] = 0.3 + Math.random() * 0.7;
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  animate();

  document.querySelectorAll('.drum-pad').forEach((pad) => {
    const play = () => {
      const sound = pad.dataset.sound;
      if (sounds[sound]) sounds[sound]();
    };
    pad.addEventListener('mousedown', () => {
      pad.classList.add('pressed');
      play();
      for (let i = 0; i < peaks.length; i++) peaks[i] = Math.max(peaks[i], 0.4 + Math.random() * 0.6);
    });
    pad.addEventListener('mouseup', () => pad.classList.remove('pressed'));
    pad.addEventListener('mouseleave', () => pad.classList.remove('pressed'));
    pad.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        pad.classList.add('pressed');
        play();
        for (let i = 0; i < peaks.length; i++) peaks[i] = Math.max(peaks[i], 0.4 + Math.random() * 0.6);
      }
    });
    pad.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') pad.classList.remove('pressed');
    });
  });
})();
