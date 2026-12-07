// Synthesised sound only: every effect is built with WebAudio oscillators and filtered
// noise, so the game ships no audio files and makes no network request. The context is
// created lazily on the first user gesture; every call is guarded, so a browser that
// refuses audio (or a headless screenshot run) simply stays silent.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Unlock (and resume) the context from a user gesture; safe to call any time. */
  function unlock() {
    const audio = ensure();
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
  }

  function tone(freq, start, duration, type, volume) {
    const audio = ensure();
    if (!audio || muted) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audio.currentTime + start);
      gain.gain.setValueAtTime(0.0001, audio.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(volume, audio.currentTime + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + start + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + start);
      osc.stop(audio.currentTime + start + duration + 0.05);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }

  function noiseBurst(start, duration, volume) {
    const audio = ensure();
    if (!audio || muted) return;
    try {
      const length = Math.max(1, Math.floor(audio.sampleRate * duration));
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1200;
      const gain = audio.createGain();
      gain.gain.setValueAtTime(volume, audio.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + start + duration);
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start(audio.currentTime + start);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** A soft click for any hotspot press. */
    click() {
      tone(660, 0, 0.08, 'sine', 0.12);
    },
    /** The radio's burst of static, then a low crackle tone. */
    radio() {
      noiseBurst(0, 0.5, 0.1);
      tone(180, 0.05, 0.4, 'square', 0.03);
      tone(240, 0.3, 0.25, 'square', 0.03);
    },
    /** A wooden creak as the sea chest opens, then a bright pickup chime. */
    chest() {
      tone(140, 0, 0.35, 'sawtooth', 0.05);
      tone(90, 0.1, 0.4, 'sawtooth', 0.04);
      tone(880, 0.45, 0.12, 'sine', 0.12);
      tone(1318, 0.57, 0.2, 'sine', 0.1);
    },
    /** A rising arpeggio as the lamp catches and the beam sweeps out. */
    win() {
      const notes = [523, 659, 784, 1046, 1318];
      for (let index = 0; index < notes.length; index += 1) tone(notes[index], index * 0.12, 0.35, 'sine', 0.12);
    },
  };
}
