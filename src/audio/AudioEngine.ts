/**
 * Tiny synthesised audio engine (Web Audio API). No audio files are downloaded – every
 * sound is generated, which keeps the game light and works offline.
 */
export type Sfx = 'tap' | 'select' | 'pickup' | 'drop' | 'crunch' | 'bite' | 'munch' | 'sniff' | 'pop' | 'giggle' | 'correct' | 'wrong' | 'warning' | 'reward' | 'star' | 'whoosh';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain!: GainNode;
  private musicGain!: GainNode;
  private musicTimer: ReturnType<typeof setInterval> | undefined;
  private nextNote = 0;
  private step = 0;
  private sfxVol = 0.8;
  private musicVol = 0.4;
  private noise: AudioBuffer | null = null;

  /** Must be called from a user gesture (browsers block audio until then). */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.startMusic();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(music: number, sfx: number) {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.sfxVol * 0.6;
    this.musicGain.gain.value = this.musicVol * 0.18;
  }

  /** Pause everything while the tab is hidden to save battery. */
  suspend(hidden: boolean) {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.5, slideTo?: number, out?: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(out ?? this.sfxGain);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  private noiseBurst(start: number, dur: number, vol: number, freq: number) {
    const ctx = this.ctx!;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f).connect(g).connect(this.sfxGain);
    src.start(start);
    src.stop(start + dur);
  }

  play(name: Sfx) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'tap': this.tone(660, t, 0.08, 'triangle', 0.35); break;
      case 'select': this.tone(523, t, 0.1, 'triangle', 0.4); this.tone(784, t + 0.08, 0.14, 'triangle', 0.4); break;
      case 'pickup': this.tone(400, t, 0.12, 'sine', 0.4, 700); break;
      case 'drop': this.tone(700, t, 0.15, 'sine', 0.4, 300); break;
      case 'whoosh': this.noiseBurst(t, 0.25, 0.25, 1200); break;
      case 'crunch': for (let i = 0; i < 4; i++) this.noiseBurst(t + i * 0.22, 0.09, 0.5, 1800 + (i % 2) * 600); break;
      case 'bite': this.noiseBurst(t, 0.08, 0.55, 1900 + Math.random() * 700); this.tone(190, t, 0.07, 'sine', 0.35, 90); break;
      case 'munch': for (let i = 0; i < 3; i++) this.noiseBurst(t + i * 0.16, 0.06, 0.25, 1200 + i * 200); break;
      case 'sniff': for (let i = 0; i < 3; i++) this.noiseBurst(t + i * 0.11, 0.06, 0.18, 3200); break;
      case 'pop': this.tone(320, t, 0.09, 'sine', 0.35, 640); break;
      case 'giggle': [900, 1150, 980, 1250].forEach((f, i) => this.tone(f, t + i * 0.07, 0.07, 'triangle', 0.25, f * 1.1)); break;
      case 'correct': [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.09, 0.25, 'triangle', 0.4)); break;
      case 'wrong': this.tone(330, t, 0.2, 'triangle', 0.35); this.tone(262, t + 0.16, 0.3, 'triangle', 0.35); break;
      case 'warning': this.tone(440, t, 0.18, 'sine', 0.35); this.tone(370, t + 0.2, 0.28, 'sine', 0.35); break;
      case 'star': this.tone(1046, t, 0.2, 'sine', 0.35, 1568); break;
      case 'reward': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, t + i * 0.1, 0.3, 'triangle', 0.35)); break;
    }
  }

  petSound(kind: string) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const t = this.ctx.currentTime;
    if (kind === 'cat') {
      // "Meow": rising then falling pitch through a vowel-like filter.
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(900, t);
      f.frequency.linearRampToValueAtTime(1600, t + 0.25);
      f.frequency.linearRampToValueAtTime(800, t + 0.6);
      f.Q.value = 1.5;
      f.connect(this.sfxGain);
      this.tone(520, t, 0.26, 'sawtooth', 0.4, 760, f);
      this.tone(760, t + 0.24, 0.38, 'sawtooth', 0.4, 470, f);
    } else if (kind === 'dog') {
      // Puppy "woof woof": short, low bursts.
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1100;
      f.connect(this.sfxGain);
      for (const d of [0, 0.22]) {
        this.tone(330, t + d, 0.13, 'square', 0.3, 180, f);
        this.noiseBurst(t + d, 0.08, 0.2, 600);
      }
    } else if (kind === 'chick') {
      this.tone(2600, t, 0.09, 'sine', 0.3, 3400);
      this.tone(2700, t + 0.14, 0.09, 'sine', 0.3, 3500);
    } else {
      // rabbit: soft happy "purr" squeaks
      this.tone(1200, t, 0.07, 'sine', 0.25, 1500);
      this.tone(1300, t + 0.1, 0.07, 'sine', 0.25, 1600);
      this.tone(1250, t + 0.2, 0.07, 'sine', 0.25, 1550);
    }
  }

  // Gentle looping tune on a pentatonic scale – scheduled ahead so it never stutters.
  private startMusic() {
    const melody = [0, 2, 4, 7, 4, 2, 4, 9, 7, 4, 2, 0, 2, 4, 2, -1];
    const bass = [0, 0, 5, 5, 7, 7, 5, 5];
    const scale = (n: number) => 392 * Math.pow(2, n / 12);
    const beat = 0.32;
    this.nextNote = this.ctx!.currentTime + 0.1;
    this.musicTimer = setInterval(() => {
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || this.musicVol <= 0) {
        if (ctx) this.nextNote = ctx.currentTime + 0.1;
        return;
      }
      while (this.nextNote < ctx.currentTime + 0.6) {
        const n = melody[this.step % melody.length];
        if (n >= 0 && this.step % 32 < 28) this.tone(scale(n), this.nextNote, beat * 0.9, 'triangle', 0.22, undefined, this.musicGain);
        if (this.step % 2 === 0) this.tone(scale(bass[(this.step / 2) % bass.length] - 12), this.nextNote, beat * 1.8, 'sine', 0.3, undefined, this.musicGain);
        this.nextNote += beat;
        this.step++;
      }
    }, 150);
  }

  dispose() {
    clearInterval(this.musicTimer);
    void this.ctx?.close();
    this.ctx = null;
  }
}

export const audio = new AudioEngine();
