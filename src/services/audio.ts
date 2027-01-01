import type { SoundSurface } from '../types/game';

export interface ProgressiveVoiceStreamSession {
  pushPcmChunk: (base64Pcm: string) => void;
  finalize: () => string | null;
  cancel: () => void;
}

/**
 * Procedural Web Audio synthesizer for NIGHT SHIFT: The Last Employee.
 * Zero external audio assets: synthesizes room tone, 60Hz fluorescent ballast hum,
 * surface-dependent footsteps, mechanical switches, doors, paper rustle, and exertion cues.
 */
class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ballastGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private initialized = false;
  private targetVolume = 0.7;

  public unlockAndStart(volume?: number): void {
    if (typeof window === 'undefined') return;
    if (typeof volume === 'number') {
      this.targetVolume = volume;
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.targetVolume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createBrownNoiseBuffer(this.ctx, 3);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.initialized && this.ctx && this.masterGain) {
      this.startAmbientBed();
      this.initialized = true;
    }
  }

  public setMasterVolume(volume: number): void {
    this.targetVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.targetVolume, this.ctx.currentTime, 0.04);
    }
  }

  public setAmbientActive(active: boolean, fluorescentLit: boolean): void {
    if (!this.ctx || !this.ambientGain || !this.ballastGain) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.setTargetAtTime(active ? 0.14 : 0.03, now, 0.25);
    this.ballastGain.gain.setTargetAtTime(active && fluorescentLit ? 0.022 : 0.002, now, 0.15);
  }

  private createBrownNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.8;
    }
    return buffer;
  }

  private startAmbientBed(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // Subtle HVAC / corporate ventilation room tone
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuffer;
    noiseSrc.loop = true;

    const hvacFilter = this.ctx.createBiquadFilter();
    hvacFilter.type = 'lowpass';
    hvacFilter.frequency.value = 185;
    hvacFilter.Q.value = 0.7;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.04;

    noiseSrc.connect(hvacFilter);
    hvacFilter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);
    noiseSrc.start();

    // Subtle 60Hz + 120Hz fluorescent ballast hum
    const osc60 = this.ctx.createOscillator();
    osc60.type = 'sine';
    osc60.frequency.value = 60;

    const osc120 = this.ctx.createOscillator();
    osc120.type = 'triangle';
    osc120.frequency.value = 120;

    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'bandpass';
    humFilter.frequency.value = 115;
    humFilter.Q.value = 1.4;

    this.ballastGain = this.ctx.createGain();
    this.ballastGain.gain.value = 0.012;

    osc60.connect(humFilter);
    osc120.connect(humFilter);
    humFilter.connect(this.ballastGain);
    this.ballastGain.connect(this.masterGain);

    osc60.start();
    osc120.start();
  }

  public playFootstep(surface: SoundSurface, intensity: 'crouch' | 'walk' | 'sprint'): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const gainScale = intensity === 'sprint' ? 1.15 : intensity === 'crouch' ? 0.42 : 0.78;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    // 1. Impact noise burst shaped by surface material
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    if (surface === 'carpet') {
      filter.type = 'bandpass';
      filter.frequency.value = 210 * pitchJitter;
      filter.Q.value = 0.9;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.22 * gainScale, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else {
      // Corridor vinyl tile: sharper mid-high shoe heel tap
      filter.type = 'bandpass';
      filter.frequency.value = 920 * pitchJitter;
      filter.Q.value = 1.5;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.28 * gainScale, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    }

    noise.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    noise.start(now, Math.random() * 1.5, 0.14);

    // 2. Low structural thud
    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    const baseFreq = surface === 'carpet' ? 76 : 118;
    thud.frequency.setValueAtTime(baseFreq * pitchJitter, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.075);

    const thudGain = this.ctx.createGain();
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime((surface === 'carpet' ? 0.16 : 0.12) * gainScale, now + 0.006);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.09);
  }

  public playFlashlightClick(on: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 1750 : 1380, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 540 : 410, now + 0.025);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 650;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playSwitchToggle(on: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const triggerClick = (offset: number, freq: number, amp: number) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(220, now + offset + 0.022);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.025);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.028);
    };

    triggerClick(0, on ? 1400 : 1100, 0.14);
    triggerClick(0.018, on ? 1950 : 950, 0.11);
  }

  public playDoorOperate(opening: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Latch click
    const latch = this.ctx.createOscillator();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(opening ? 620 : 480, now);
    latch.frequency.exponentialRampToValueAtTime(140, now + 0.045);

    const latchGain = this.ctx.createGain();
    latchGain.gain.setValueAtTime(0.18, now);
    latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    latch.connect(latchGain);
    latchGain.connect(this.masterGain);
    latch.start(now);
    latch.stop(now + 0.06);

    // Subtle hollow-core hinge creak
    const creak = this.ctx.createOscillator();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(opening ? 195 : 230, now + 0.04);
    creak.frequency.linearRampToValueAtTime(opening ? 255 : 175, now + 0.34);

    const creakFilter = this.ctx.createBiquadFilter();
    creakFilter.type = 'bandpass';
    creakFilter.frequency.value = 420;
    creakFilter.Q.value = 4.5;

    const creakGain = this.ctx.createGain();
    creakGain.gain.setValueAtTime(0.001, now + 0.04);
    creakGain.gain.linearRampToValueAtTime(0.045, now + 0.12);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    creak.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(this.masterGain);
    creak.start(now + 0.04);
    creak.stop(now + 0.4);
  }

  public playDoorLocked(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    [0, 0.09].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 290 : 250, now + offset);
      osc.frequency.exponentialRampToValueAtTime(95, now + offset + 0.055);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.2, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.07);
    });
  }

  public playPaperRustle(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1400;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random(), 0.18);
  }

  public playExhaustionBreath(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.linearRampToValueAtTime(340, now + 0.55);
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, 0.2, 0.65);
  }

  private activeRadioSource: AudioBufferSourceNode | null = null;
  private activeRadioStatic: AudioBufferSourceNode | null = null;
  private activeStreamCancel: (() => void) | null = null;

  public stopRadioTransmission(): void {
    if (this.activeStreamCancel) {
      const cancel = this.activeStreamCancel;
      this.activeStreamCancel = null;
      cancel();
    }
    try {
      this.activeRadioSource?.stop();
    } catch {
      // Already stopped
    }
    try {
      this.activeRadioStatic?.stop();
    } catch {
      // Already stopped
    }
    this.activeRadioSource = null;
    this.activeRadioStatic = null;
  }

  public playRadioSquelch(opening: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // VHF carrier squelch burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = opening ? 1950 : 1650;
    hp.Q.value = 1.6;

    const gain = this.ctx.createGain();
    const dur = opening ? 0.085 : 0.11;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.2, dur + 0.02);

    // Subtle keypad/roger chirp on opening
    if (opening) {
      const tone = this.ctx.createOscillator();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(1180, now + 0.04);
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(0.04, now + 0.04);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      tone.connect(tg);
      tg.connect(this.masterGain);
      tone.start(now + 0.04);
      tone.stop(now + 0.1);
    }
  }

  /** Swell of VHF static for a weak or lost radio signal. */
  public playRadioStatic(duration: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(1200, now);
    bp.frequency.linearRampToValueAtTime(2100, now + duration * 0.5);
    bp.frequency.linearRampToValueAtTime(1500, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    gain.gain.setValueAtTime(0.12, now + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private createRadioSaturationCurve(amount = 16): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  /**
   * Decodes a Gemini TTS WAV clip and routes it through an early-2000s analog
   * VHF security radio filter chain (340Hz–2850Hz bandpass, soft clipping, faint carrier hiss).
   */
  public async playRadioTransmission(base64Wav: string, onEnded?: () => void): Promise<void> {
    this.unlockAndStart();
    if (!this.ctx || !this.masterGain) {
      onEnded?.();
      return;
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.stopRadioTransmission();

    const binary = atob(base64Wav);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const audioBuffer = await this.ctx.decodeAudioData(bytes.buffer.slice(0));

    this.playRadioSquelch(true);

    const startTime = this.ctx.currentTime + 0.09;
    const voiceSrc = this.ctx.createBufferSource();
    voiceSrc.buffer = audioBuffer;

    const highpass = this.ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 340;
    highpass.Q.value = 0.8;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2850;
    lowpass.Q.value = 1.1;

    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.createRadioSaturationCurve(14);
    shaper.oversample = '2x';

    const voiceGain = this.ctx.createGain();
    voiceGain.gain.value = 1.08;

    voiceSrc.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(shaper);
    shaper.connect(voiceGain);
    voiceGain.connect(this.masterGain);

    // Faint continuous analog radio hiss during speech
    let staticSrc: AudioBufferSourceNode | null = null;
    if (this.noiseBuffer) {
      staticSrc = this.ctx.createBufferSource();
      staticSrc.buffer = this.noiseBuffer;
      staticSrc.loop = true;

      const hissFilter = this.ctx.createBiquadFilter();
      hissFilter.type = 'bandpass';
      hissFilter.frequency.value = 1700;
      hissFilter.Q.value = 0.9;

      const hissGain = this.ctx.createGain();
      hissGain.gain.value = 0.028;

      staticSrc.connect(hissFilter);
      hissFilter.connect(hissGain);
      hissGain.connect(this.masterGain);
      staticSrc.start(startTime);
      staticSrc.stop(startTime + audioBuffer.duration + 0.05);
      this.activeRadioStatic = staticSrc;
    }

    this.activeRadioSource = voiceSrc;
    voiceSrc.onended = () => {
      if (this.activeRadioSource === voiceSrc) {
        this.activeRadioSource = null;
        this.activeRadioStatic = null;
        this.playRadioSquelch(false);
        onEnded?.();
      }
    };

    voiceSrc.start(startTime);
  }

  public playPaChime(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Classic institutional two-tone descending PA chime (E5 -> C5)
    const notes = [
      { freq: 659.25, offset: 0, dur: 0.42 },
      { freq: 523.25, offset: 0.32, dur: 0.65 },
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.offset);

      const harmonic = this.ctx.createOscillator();
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(n.freq * 2, now + n.offset);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.001, now + n.offset);
      env.gain.linearRampToValueAtTime(0.11, now + n.offset + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, now + n.offset + n.dur);

      const harmGain = this.ctx.createGain();
      harmGain.gain.value = 0.22;

      osc.connect(env);
      harmonic.connect(harmGain);
      harmGain.connect(env);
      env.connect(this.masterGain);

      osc.start(now + n.offset);
      harmonic.start(now + n.offset);
      osc.stop(now + n.offset + n.dur + 0.03);
      harmonic.stop(now + n.offset + n.dur + 0.03);
    }
  }

  /**
   * Decodes a Gemini 3.8 Flash-Lite TTS WAV clip and routes it through an
   * overhead ceiling PA speaker filter + subtle empty-corridor slapback echo.
   */
  public async playPaAnnouncement(base64Wav: string, onEnded?: () => void): Promise<void> {
    this.unlockAndStart();
    if (!this.ctx || !this.masterGain) {
      onEnded?.();
      return;
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.stopRadioTransmission();

    const binary = atob(base64Wav);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const audioBuffer = await this.ctx.decodeAudioData(bytes.buffer.slice(0));
    this.playPaChime();

    const startTime = this.ctx.currentTime + 0.85;
    const voiceSrc = this.ctx.createBufferSource();
    voiceSrc.buffer = audioBuffer;

    // Ceiling speaker metallic bandpass + midrange resonance
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 380;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3600;

    const peak = this.ctx.createBiquadFilter();
    peak.type = 'peaking';
    peak.frequency.value = 1420;
    peak.Q.value = 1.6;
    peak.gain.value = 4.5;

    const dryGain = this.ctx.createGain();
    dryGain.gain.value = 0.88;

    // Two-tap corridor acoustic slapback echo
    const delay1 = this.ctx.createDelay(0.5);
    delay1.delayTime.value = 0.095;
    const delay1Gain = this.ctx.createGain();
    delay1Gain.gain.value = 0.24;

    const delay2 = this.ctx.createDelay(0.5);
    delay2.delayTime.value = 0.19;
    const delay2Gain = this.ctx.createGain();
    delay2Gain.gain.value = 0.13;

    const echoLp = this.ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 1650;

    voiceSrc.connect(hp);
    hp.connect(lp);
    lp.connect(peak);

    peak.connect(dryGain);
    dryGain.connect(this.masterGain);

    peak.connect(echoLp);
    echoLp.connect(delay1);
    delay1.connect(delay1Gain);
    delay1Gain.connect(this.masterGain);

    echoLp.connect(delay2);
    delay2.connect(delay2Gain);
    delay2Gain.connect(this.masterGain);

    this.activeRadioSource = voiceSrc;
    voiceSrc.onended = () => {
      if (this.activeRadioSource === voiceSrc) {
        this.activeRadioSource = null;
        onEnded?.();
      }
    };

    voiceSrc.start(startTime);
  }

  /**
   * Encodes raw 24kHz mono 16-bit little-endian PCM byte chunks into a standard
   * 44-byte RIFF WAV base64 string so streamed clips can be replayed offline instantly.
   */
  private encodePcmChunksToWavBase64(chunks: Uint8Array[], totalBytes: number): string | null {
    const evenBytes = totalBytes - (totalBytes % 2);
    if (evenBytes <= 0) return null;

    const wav = new Uint8Array(44 + evenBytes);
    const view = new DataView(wav.buffer);
    const writeAscii = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    const sampleRate = 24000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;

    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + evenBytes, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM fmt chunk size
    view.setUint16(20, 1, true); // Linear PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeAscii(36, 'data');
    view.setUint32(40, evenBytes, true);

    let offset = 44;
    let remaining = evenBytes;
    for (const chunk of chunks) {
      if (remaining <= 0) break;
      const copyLen = Math.min(chunk.length, remaining);
      wav.set(chunk.subarray(0, copyLen), offset);
      offset += copyLen;
      remaining -= copyLen;
    }

    let binary = '';
    const sliceSize = 0x8000;
    for (let i = 0; i < wav.length; i += sliceSize) {
      binary += String.fromCharCode(...wav.subarray(i, i + sliceSize));
    }
    return btoa(binary);
  }

  /**
   * Gapless progressive 24kHz 16-bit PCM stream player routed through either the
   * VHF Channel 04 radio filter chain or the Floor 14 ceiling-PA slapback echo chain.
   * Starts speaking on the very first network chunk (~0.4s) without waiting for full synthesis.
   */
  public startProgressiveVoiceStream(
    channel: 'radio' | 'pa',
    onEnded?: () => void,
  ): ProgressiveVoiceStreamSession {
    this.unlockAndStart();
    this.stopRadioTransmission();

    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) {
      return {
        pushPcmChunk: () => {},
        finalize: () => {
          onEnded?.();
          return null;
        },
        cancel: () => {},
      };
    }

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const inputBus = ctx.createGain();
    inputBus.gain.value = 1;

    let staticSrc: AudioBufferSourceNode | null = null;
    let nextStartTime = ctx.currentTime + 0.08;

    if (channel === 'radio') {
      this.playRadioSquelch(true);
      nextStartTime = ctx.currentTime + 0.09;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 340;
      highpass.Q.value = 0.8;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2850;
      lowpass.Q.value = 1.1;

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.createRadioSaturationCurve(14);
      shaper.oversample = '2x';

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 1.08;

      inputBus.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(shaper);
      shaper.connect(voiceGain);
      voiceGain.connect(master);

      if (this.noiseBuffer) {
        staticSrc = ctx.createBufferSource();
        staticSrc.buffer = this.noiseBuffer;
        staticSrc.loop = true;

        const hissFilter = ctx.createBiquadFilter();
        hissFilter.type = 'bandpass';
        hissFilter.frequency.value = 1700;
        hissFilter.Q.value = 0.9;

        const hissGain = ctx.createGain();
        hissGain.gain.value = 0.026;

        staticSrc.connect(hissFilter);
        hissFilter.connect(hissGain);
        hissGain.connect(master);
        staticSrc.start(nextStartTime);
      }
    } else {
      this.playPaChime();
      nextStartTime = ctx.currentTime + 0.72;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 380;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3600;

      const peak = ctx.createBiquadFilter();
      peak.type = 'peaking';
      peak.frequency.value = 1420;
      peak.Q.value = 1.6;
      peak.gain.value = 4.5;

      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.88;

      const delay1 = ctx.createDelay(0.5);
      delay1.delayTime.value = 0.095;
      const delay1Gain = ctx.createGain();
      delay1Gain.gain.value = 0.24;

      const delay2 = ctx.createDelay(0.5);
      delay2.delayTime.value = 0.19;
      const delay2Gain = ctx.createGain();
      delay2Gain.gain.value = 0.13;

      const echoLp = ctx.createBiquadFilter();
      echoLp.type = 'lowpass';
      echoLp.frequency.value = 1650;

      inputBus.connect(hp);
      hp.connect(lp);
      lp.connect(peak);

      peak.connect(dryGain);
      dryGain.connect(master);

      peak.connect(echoLp);
      echoLp.connect(delay1);
      delay1.connect(delay1Gain);
      delay1Gain.connect(master);

      echoLp.connect(delay2);
      delay2.connect(delay2Gain);
      delay2Gain.connect(master);
    }

    const activeSources = new Set<AudioBufferSourceNode>();
    const rawChunks: Uint8Array[] = [];
    let totalPcmBytes = 0;
    let carryByte: number | null = null;
    let finalized = false;
    let cancelled = false;
    let endedFired = false;

    const cleanupStatic = () => {
      if (staticSrc) {
        try {
          staticSrc.stop();
        } catch {
          // Already stopped
        }
        staticSrc = null;
      }
    };

    const completeIfFinished = () => {
      if (cancelled || endedFired || !finalized || activeSources.size > 0) return;
      endedFired = true;
      if (this.activeStreamCancel === cancel) {
        this.activeStreamCancel = null;
      }
      cleanupStatic();
      if (channel === 'radio' && totalPcmBytes > 0) {
        this.playRadioSquelch(false);
      }
      onEnded?.();
    };

    const cancel = () => {
      if (cancelled) return;
      cancelled = true;
      cleanupStatic();
      for (const src of activeSources) {
        try {
          src.stop();
        } catch {
          // Already stopped
        }
      }
      activeSources.clear();
      try {
        inputBus.disconnect();
      } catch {
        // Safe no-op
      }
    };

    this.activeStreamCancel = cancel;

    const pushPcmChunk = (base64Pcm: string) => {
      if (cancelled || !base64Pcm) return;
      const binary = atob(base64Pcm);
      if (binary.length === 0) return;

      const hasCarry = carryByte !== null ? 1 : 0;
      const combinedLen = binary.length + hasCarry;
      const bytes = new Uint8Array(combinedLen);
      if (carryByte !== null) {
        bytes[0] = carryByte;
        carryByte = null;
      }
      for (let i = 0; i < binary.length; i++) {
        bytes[i + hasCarry] = binary.charCodeAt(i);
      }

      const evenLen = combinedLen - (combinedLen % 2);
      if (combinedLen % 2 === 1) {
        carryByte = bytes[combinedLen - 1];
      }
      if (evenLen <= 0) return;

      const aligned = evenLen === bytes.length ? bytes : bytes.subarray(0, evenLen);
      rawChunks.push(aligned);
      totalPcmBytes += aligned.length;

      const sampleCount = aligned.length >> 1;
      const audioBuffer = ctx.createBuffer(1, sampleCount, 24000);
      const channelData = audioBuffer.getChannelData(0);
      const dv = new DataView(aligned.buffer, aligned.byteOffset, aligned.byteLength);
      for (let s = 0; s < sampleCount; s++) {
        channelData[s] = dv.getInt16(s * 2, true) / 32768;
      }

      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(inputBus);
      activeSources.add(src);

      const startAt = Math.max(ctx.currentTime + 0.025, nextStartTime);
      nextStartTime = startAt + audioBuffer.duration;

      src.onended = () => {
        activeSources.delete(src);
        completeIfFinished();
      };

      src.start(startAt);
    };

    const finalize = (): string | null => {
      finalized = true;
      completeIfFinished();
      return this.encodePcmChunksToWavBase64(rawChunks, totalPcmBytes);
    };

    return { pushPcmChunk, finalize, cancel };
  }

  /**
   * Metallic electrical contactor snap + faint 120Hz arc crackle when hallway
   * emergency floodlights engage or surge during a Floor 14 brownout.
   */
  public playEmergencyRelayClick(surge = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Contactor clack
    const clack = this.ctx.createOscillator();
    clack.type = 'square';
    clack.frequency.setValueAtTime(surge ? 520 : 390, now);
    clack.frequency.exponentialRampToValueAtTime(88, now + 0.032);

    const clackFilter = this.ctx.createBiquadFilter();
    clackFilter.type = 'bandpass';
    clackFilter.frequency.value = surge ? 1180 : 860;
    clackFilter.Q.value = 1.6;

    const clackGain = this.ctx.createGain();
    clackGain.gain.setValueAtTime(0.001, now);
    clackGain.gain.linearRampToValueAtTime(surge ? 0.14 : 0.09, now + 0.004);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    clack.connect(clackFilter);
    clackFilter.connect(clackGain);
    clackGain.connect(this.masterGain);
    clack.start(now);
    clack.stop(now + 0.05);

    // Brief electrical ballast arc sputter
    const buzz = this.ctx.createOscillator();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(120, now + 0.01);
    buzz.frequency.linearRampToValueAtTime(116, now + (surge ? 0.28 : 0.14));

    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = 'bandpass';
    buzzFilter.frequency.value = 640;
    buzzFilter.Q.value = 2.4;

    const buzzGain = this.ctx.createGain();
    const dur = surge ? 0.28 : 0.14;
    buzzGain.gain.setValueAtTime(0.001, now + 0.01);
    buzzGain.gain.linearRampToValueAtTime(surge ? 0.042 : 0.024, now + 0.03);
    buzzGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    buzz.connect(buzzFilter);
    buzzFilter.connect(buzzGain);
    buzzGain.connect(this.masterGain);
    buzz.start(now + 0.01);
    buzz.stop(now + dur + 0.02);
  }

  /**
   * Restrained early-2000s psychological horror sub-bass swell + cryo-vault freezing draft
   * + brittle crystalline hoarfrost crackles when catching Marcus Hale (#407) in view.
   */
  public playShadowDreadSting(intensity = 0.75, stereoPan = 0): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const level = Math.max(0.25, Math.min(1, intensity));

    // 1. Detuned low sub-bass tension chord (45Hz + 67.5Hz)
    const freqs = [45, 67.5];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 1.55);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11 * level, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.65);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.7);
    }

    // 2. Sub-zero cryo-vault freezing draft exhale
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(760, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 1.3);
    filter.Q.value = 3.4;

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.095 * level, now + 0.14);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.38);

    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now, Math.random() * 1.1, 1.45);

    // 3. Crystalline hoarfrost micro-crackles spiderwebbing across cold air/tile
    const crackleOffsets = [0.04, 0.13, 0.21, 0.34, 0.49, 0.68];
    for (let i = 0; i < crackleOffsets.length; i++) {
      const offset = crackleOffsets[i] + Math.random() * 0.03;
      const cSrc = this.ctx.createBufferSource();
      cSrc.buffer = this.noiseBuffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 2400 + i * 320 + Math.random() * 380;
      hp.Q.value = 6.5;

      const cg = this.ctx.createGain();
      const peak = (0.045 - i * 0.005) * level;
      cg.gain.setValueAtTime(0.0005, now + offset);
      cg.gain.linearRampToValueAtTime(Math.max(0.012, peak), now + offset + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.038);

      const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      if (panner) {
        const jitter = (Math.random() - 0.5) * 0.4;
        panner.pan.value = Math.max(-0.9, Math.min(0.9, stereoPan + jitter));
        panner.connect(this.masterGain);
      }

      cSrc.connect(hp);
      hp.connect(cg);
      cg.connect(panner ?? this.masterGain);
      cSrc.start(now + offset, Math.random() * 1.8, 0.05);
    }
  }

  /**
   * Distant frozen boot step layered with brittle rime crunch and faint ID-lanyard clip tick.
   */
  public playDistantCorridorStep(pan = 0, distanceScale = 0.7): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.15, Math.min(1, distanceScale));

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(this.masterGain);
    }
    const outNode: AudioNode = panner ?? this.masterGain;

    // 1. Hollow corridor boot sole impact + hallway slapback
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 740 + Math.random() * 140;
    bp.Q.value = 2.1;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.14 * vol, now + 0.007);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    const delay = this.ctx.createDelay(0.4);
    delay.delayTime.value = 0.11;
    const echoGain = this.ctx.createGain();
    echoGain.gain.value = 0.34;

    src.connect(bp);
    bp.connect(env);
    env.connect(outNode);
    env.connect(delay);
    delay.connect(echoGain);
    echoGain.connect(outNode);
    src.start(now, Math.random() * 1.4, 0.14);

    // 2. Crisp frost-crust crack under boot heel
    const frostSrc = this.ctx.createBufferSource();
    frostSrc.buffer = this.noiseBuffer;
    const frostHp = this.ctx.createBiquadFilter();
    frostHp.type = 'highpass';
    frostHp.frequency.value = 2150;
    const frostGain = this.ctx.createGain();
    frostGain.gain.setValueAtTime(0.0005, now + 0.004);
    frostGain.gain.linearRampToValueAtTime(0.042 * vol, now + 0.01);
    frostGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.052);
    frostSrc.connect(frostHp);
    frostHp.connect(frostGain);
    frostGain.connect(outNode);
    frostSrc.start(now + 0.004, Math.random() * 1.5, 0.06);

    // 3. Faint metallic Meridian badge-clip clink against overcoat button
    const clipOsc = this.ctx.createOscillator();
    clipOsc.type = 'sine';
    clipOsc.frequency.setValueAtTime(3280 + Math.random() * 220, now + 0.018);
    clipOsc.frequency.exponentialRampToValueAtTime(2450, now + 0.048);
    const clipGain = this.ctx.createGain();
    clipGain.gain.setValueAtTime(0.016 * vol, now + 0.018);
    clipGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.052);
    clipOsc.connect(clipGain);
    clipGain.connect(outNode);
    clipOsc.start(now + 0.018);
    clipOsc.stop(now + 0.055);
  }

  /**
   * Subtle freezing breath exhalation whisper when Officer #408 enters sub-zero chill zones.
   */
  public playFrostBreathExhale(chillLevel = 0.6): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const amp = 0.032 * Math.max(0.25, Math.min(1, chillLevel));

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, now);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.65);
    bp.Q.value = 1.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.72);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.2, 0.78);
  }

  /**
   * Early-2000s PBX office telephone handset lift click + brief dead-line dial tone hum.
   */
  public playPhoneLineCheck(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Plastic handset cradle lift click
    const click = this.ctx.createOscillator();
    click.type = 'triangle';
    click.frequency.setValueAtTime(980, now);
    click.frequency.exponentialRampToValueAtTime(240, now + 0.028);
    const clickGain = this.ctx.createGain();
    clickGain.gain.setValueAtTime(0.14, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    click.connect(clickGain);
    clickGain.connect(this.masterGain);
    click.start(now);
    click.stop(now + 0.04);

    // Dual-tone North American PBX dial tone (350Hz + 440Hz) that cuts off abruptly
    for (const freq of [350, 440]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 0.8;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.05);
      g.gain.linearRampToValueAtTime(0.055, now + 0.075);
      g.gain.setValueAtTime(0.055, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(now + 0.05);
      osc.stop(now + 0.48);
    }
  }

  /**
   * Corporate laser printer / copier soft keypad beep + paper roller stepper hum.
   */
  public playPrinterCheck(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Keypad confirmation chirp
    const beep = this.ctx.createOscillator();
    beep.type = 'sine';
    beep.frequency.value = 1860;
    const beepGain = this.ctx.createGain();
    beepGain.gain.setValueAtTime(0.06, now);
    beepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    beep.connect(beepGain);
    beepGain.connect(this.masterGain);
    beep.start(now);
    beep.stop(now + 0.08);

    // Brief stepper motor / toner drum whir
    const motor = this.ctx.createOscillator();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(140, now + 0.09);
    motor.frequency.linearRampToValueAtTime(188, now + 0.28);
    motor.frequency.linearRampToValueAtTime(125, now + 0.52);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;

    const motorGain = this.ctx.createGain();
    motorGain.gain.setValueAtTime(0.001, now + 0.09);
    motorGain.gain.linearRampToValueAtTime(0.048, now + 0.14);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);

    motor.connect(lp);
    lp.connect(motorGain);
    motorGain.connect(this.masterGain);
    motor.start(now + 0.09);
    motor.stop(now + 0.56);
  }

  /**
   * Sudden East Corridor ballast destabilization prelude (0.35s) right before the lights drop
   * into the anomalous Marcus Hale strobe encounter.
   */
  public playEntityFlickerPrelude(stereoPan = 0): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, stereoPan));
    panner.connect(this.masterGain);

    // Ballast voltage sag downward sweep (120Hz -> 44Hz)
    const hum = this.ctx.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(120, now);
    hum.frequency.exponentialRampToValueAtTime(44, now + 0.34);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.34);

    const humGain = this.ctx.createGain();
    humGain.gain.setValueAtTime(0.001, now);
    humGain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    humGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);

    hum.connect(lp);
    lp.connect(humGain);
    humGain.connect(panner);
    hum.start(now);
    hum.stop(now + 0.38);

    // Sharp starter-tube arc crackle
    const arc = this.ctx.createBufferSource();
    arc.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3400;
    bp.Q.value = 3.2;

    const arcGain = this.ctx.createGain();
    arcGain.gain.setValueAtTime(0.001, now);
    arcGain.gain.linearRampToValueAtTime(0.12, now + 0.012);
    arcGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    arcGain.gain.setValueAtTime(0.09, now + 0.14);
    arcGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);

    arc.connect(bp);
    bp.connect(arcGain);
    arcGain.connect(panner);
    arc.start(now, Math.random() * 1.1, 0.28);
  }

  /**
   * Escalating psychological-horror strobe hit as Marcus Hale flashes closer across
   * each corridor light pulse. Blends fluorescent ballast snap, sub-bass dread thump,
   * dissonant cold metallic resonance, and crystalline frost crackle.
   */
  public playEntityFlickerStrobe(stepIndex: number, totalSteps = 4, stereoPan = 0): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const progress = Math.max(0, Math.min(1, stepIndex / Math.max(1, totalSteps - 1)));
    const isClimax = stepIndex >= totalSteps - 1;

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, stereoPan));
    panner.connect(this.masterGain);

    // 1. Sub-bass psychological dread punch (deepens & intensifies on closer beats)
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    const baseSubFreq = 56 - progress * 16;
    sub.frequency.setValueAtTime(baseSubFreq, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + (isClimax ? 0.42 : 0.24));

    const subGain = this.ctx.createGain();
    const subAmp = 0.13 + progress * 0.16;
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(subAmp, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + (isClimax ? 0.46 : 0.26));

    sub.connect(subGain);
    subGain.connect(panner);
    sub.start(now);
    sub.stop(now + (isClimax ? 0.48 : 0.28));

    // 2. Harsh fluorescent tube ballast re-ignition snap (120Hz buzz + transient pop)
    const buzz = this.ctx.createOscillator();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(120 + progress * 24, now);
    buzz.frequency.linearRampToValueAtTime(118, now + 0.16);

    const buzzBp = this.ctx.createBiquadFilter();
    buzzBp.type = 'bandpass';
    buzzBp.frequency.value = 880 + progress * 900;
    buzzBp.Q.value = 2.4;

    const buzzGain = this.ctx.createGain();
    buzzGain.gain.setValueAtTime(0.001, now);
    buzzGain.gain.linearRampToValueAtTime(0.08 + progress * 0.06, now + 0.008);
    buzzGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    buzz.connect(buzzBp);
    buzzBp.connect(buzzGain);
    buzzGain.connect(panner);
    buzz.start(now);
    buzz.stop(now + 0.19);

    // 3. Freezing rime crystal crackle + cold metallic dissonance (sharper on climax)
    const frostSrc = this.ctx.createBufferSource();
    frostSrc.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3600 + progress * 2200, now);
    hp.Q.value = 4.2;

    const frostGain = this.ctx.createGain();
    frostGain.gain.setValueAtTime(0.001, now);
    frostGain.gain.linearRampToValueAtTime(0.075 + progress * 0.09, now + 0.01);
    frostGain.gain.exponentialRampToValueAtTime(0.0008, now + (isClimax ? 0.34 : 0.19));

    frostSrc.connect(hp);
    hp.connect(frostGain);
    frostGain.connect(panner);
    frostSrc.start(now, Math.random() * 1.4, isClimax ? 0.38 : 0.22);

    // 4. Dissonant high crystalline harmonic on the final two close-range beats
    if (progress >= 0.5) {
      const shimmerFreqs = isClimax ? [1174.66, 1244.51] : [987.77]; // tense minor second on climax
      for (const freq of shimmerFreqs) {
        const tone = this.ctx.createOscillator();
        tone.type = 'triangle';
        tone.frequency.setValueAtTime(freq, now);
        tone.frequency.exponentialRampToValueAtTime(freq * 0.94, now + (isClimax ? 0.42 : 0.2));

        const toneGain = this.ctx.createGain();
        toneGain.gain.setValueAtTime(0.0005, now);
        toneGain.gain.linearRampToValueAtTime(isClimax ? 0.042 : 0.022, now + 0.018);
        toneGain.gain.exponentialRampToValueAtTime(0.0005, now + (isClimax ? 0.45 : 0.22));

        tone.connect(toneGain);
        toneGain.connect(panner);
        tone.start(now);
        tone.stop(now + (isClimax ? 0.48 : 0.24));
      }
    }
  }

  /**
   * Abrupt breaker-cut blackout snap followed by a lingering freezing corridor draft whoosh
   * as Marcus Hale vanishes into thin air at the end of the strobe sequence.
   */
  public playEntityFlickerVanish(stereoPan = 0): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, stereoPan));
    panner.connect(this.masterGain);

    // Heavy electrical contactor cut-off thud
    const thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.09);

    const thudGain = this.ctx.createGain();
    thudGain.gain.setValueAtTime(0.16, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    thud.connect(thudGain);
    thudGain.connect(panner);
    thud.start(now);
    thud.stop(now + 0.13);

    // Sub-zero air-displacement draft rushing past Officer #408 after the snap
    const draft = this.ctx.createBufferSource();
    draft.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now + 0.04);
    bp.frequency.exponentialRampToValueAtTime(380, now + 1.15);
    bp.Q.value = 1.6;

    const draftGain = this.ctx.createGain();
    draftGain.gain.setValueAtTime(0.0005, now + 0.04);
    draftGain.gain.linearRampToValueAtTime(0.14, now + 0.16);
    draftGain.gain.exponentialRampToValueAtTime(0.0006, now + 1.25);

    draft.connect(bp);
    bp.connect(draftGain);
    draftGain.connect(panner);
    draft.start(now + 0.04, Math.random() * 1.1, 1.3);
  }

  /**
   * Early-2000s magnetic guard-tour checkpoint badge swipe double-beep.
   */
  public playCheckpointSwipe(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const freqs = [1480, 2093];
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * 0.095;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.09, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.085);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.092);
    });
  }

  /**
   * Heavy industrial auxiliary circuit breaker throw + brief ballast lock-in hum.
   */
  public playBreakerThrow(restored: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const clunk = this.ctx.createOscillator();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(restored ? 210 : 145, now);
    clunk.frequency.exponentialRampToValueAtTime(48, now + 0.085);

    const clunkGain = this.ctx.createGain();
    clunkGain.gain.setValueAtTime(0.22, now);
    clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    clunk.connect(clunkGain);
    clunkGain.connect(this.masterGain);
    clunk.start(now);
    clunk.stop(now + 0.12);

    if (restored) {
      const hum = this.ctx.createOscillator();
      hum.type = 'sawtooth';
      hum.frequency.setValueAtTime(60, now + 0.04);
      hum.frequency.linearRampToValueAtTime(120, now + 0.18);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;

      const humGain = this.ctx.createGain();
      humGain.gain.setValueAtTime(0.001, now + 0.04);
      humGain.gain.linearRampToValueAtTime(0.07, now + 0.12);
      humGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);

      hum.connect(lp);
      lp.connect(humGain);
      humGain.connect(this.masterGain);
      hum.start(now + 0.04);
      hum.stop(now + 0.68);
    }
  }

  /**
   * Maintenance Wing 14-M Glycol Cryo-Chiller Master Valve shutdown: iron wheel turn + pressurized bleed-down.
   */
  public playValveShutdown(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Metallic valve groan
    const groan = this.ctx.createOscillator();
    groan.type = 'sawtooth';
    groan.frequency.setValueAtTime(118, now);
    groan.frequency.linearRampToValueAtTime(86, now + 0.55);
    groan.frequency.exponentialRampToValueAtTime(42, now + 1.15);

    const groanBp = this.ctx.createBiquadFilter();
    groanBp.type = 'bandpass';
    groanBp.frequency.value = 260;
    groanBp.Q.value = 3.2;

    const groanGain = this.ctx.createGain();
    groanGain.gain.setValueAtTime(0.001, now);
    groanGain.gain.linearRampToValueAtTime(0.14, now + 0.1);
    groanGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    groan.connect(groanBp);
    groanBp.connect(groanGain);
    groanGain.connect(this.masterGain);
    groan.start(now);
    groan.stop(now + 1.25);

    // Depressurization hiss tapering down
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;

    const hissBp = this.ctx.createBiquadFilter();
    hissBp.type = 'bandpass';
    hissBp.frequency.setValueAtTime(2800, now + 0.18);
    hissBp.frequency.exponentialRampToValueAtTime(520, now + 2.0);
    hissBp.Q.value = 1.4;

    const hissGain = this.ctx.createGain();
    hissGain.gain.setValueAtTime(0.001, now + 0.15);
    hissGain.gain.linearRampToValueAtTime(0.13, now + 0.35);
    hissGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.05);

    hiss.connect(hissBp);
    hissBp.connect(hissGain);
    hissGain.connect(this.masterGain);
    hiss.start(now + 0.15, Math.random() * 0.8, 2.0);
  }

  /**
   * Filtered analog PBX voicemail tape cue (answering-machine beep + vintage narrowband tape hiss).
   */
  public playPbxVoicemailCue(variant: 'distress' | 'containment' | 'final'): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // PBX answering machine tone
    const beep = this.ctx.createOscillator();
    beep.type = 'sine';
    beep.frequency.setValueAtTime(variant === 'final' ? 880 : 1046, now);
    const beepGain = this.ctx.createGain();
    beepGain.gain.setValueAtTime(0.001, now);
    beepGain.gain.linearRampToValueAtTime(0.085, now + 0.01);
    beepGain.gain.setValueAtTime(0.085, now + 0.19);
    beepGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.23);
    beep.connect(beepGain);
    beepGain.connect(this.masterGain);
    beep.start(now);
    beep.stop(now + 0.25);

    // Narrowband telephone tape carrier bed (1.8s)
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = variant === 'final' ? 1950 : 1350;
    bp.Q.value = variant === 'final' ? 2.6 : 1.7;

    const hissGain = this.ctx.createGain();
    hissGain.gain.setValueAtTime(0.0008, now + 0.24);
    hissGain.gain.linearRampToValueAtTime(variant === 'final' ? 0.068 : 0.045, now + 0.36);
    hissGain.gain.setValueAtTime(variant === 'final' ? 0.055 : 0.036, now + 1.55);
    hissGain.gain.exponentialRampToValueAtTime(0.0006, now + 1.95);

    hiss.connect(bp);
    bp.connect(hissGain);
    hissGain.connect(this.masterGain);
    hiss.start(now + 0.24, Math.random() * 0.6, 1.8);
  }

  /**
   * Early-2000s corporate external fax/modem uplink handshake + transmission confirmation chime.
   */
  public playModemUplink(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // 2100Hz CED fax answer carrier + stepped handshake chirps
    const steps: [number, number, number][] = [
      [0.0, 0.22, 2100],
      [0.24, 0.12, 1650],
      [0.37, 0.12, 1850],
      [0.5, 0.16, 1280],
      [0.68, 0.22, 1980],
    ];
    for (const [offset, dur, freq] of steps) {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + offset);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 3.0;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.055, now + offset + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, now + offset + dur);

      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
    }
  }

  /**
   * Atmospheric narrative act transition swell (somber tension for Act II, urgent lockout pulse for Act III).
   */
  public playActTransition(act: 2 | 3): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const freqs = act === 3 ? [55, 82.41, 116.54] : [65.41, 98.0];
    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = act === 3 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 1.8);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = act === 3 ? 280 : 210;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(act === 3 ? 0.075 : 0.065, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 1.9);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.95);
    }
  }

  /**
   * Warm two-tone corporate lobby elevator arrival chime when Car 14-A unlocks.
   */
  public playElevatorChime(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const notes: [number, number][] = [
      [0, 783.99], // G5
      [0.34, 659.25], // E5
    ];
    for (const [offset, freq] of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.11, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, now + offset + 0.95);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 1.0);
    }
  }

  /**
   * Muffled distant metallic thud + suspended-ceiling rattle when an off-screen
   * Act II/III obstacle shift rearranges a hallway behind the player.
   */
  public playDistantShiftCrash(pan = 0): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const outNode: AudioNode =
      typeof this.ctx.createStereoPanner === 'function'
        ? (() => {
            const p = this.ctx.createStereoPanner();
            p.pan.value = Math.max(-0.75, Math.min(0.75, pan));
            p.connect(this.masterGain!);
            return p;
          })()
        : this.masterGain;

    // 1. Deep architectural sub-thump (heavy desk/cabinet impact carried through concrete slab)
    const thumpOsc = this.ctx.createOscillator();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(92, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    const thumpLp = this.ctx.createBiquadFilter();
    thumpLp.type = 'lowpass';
    thumpLp.frequency.value = 135;
    const thumpGain = this.ctx.createGain();
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.16, now + 0.018);
    thumpGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.52);
    thumpOsc.connect(thumpLp);
    thumpLp.connect(thumpGain);
    thumpGain.connect(outNode);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.55);

    // 2. Distant metallic T-bar grid / filing drawer rattle tail
    const rattle = this.ctx.createBufferSource();
    rattle.buffer = this.noiseBuffer;
    const rattleBp = this.ctx.createBiquadFilter();
    rattleBp.type = 'bandpass';
    rattleBp.frequency.setValueAtTime(780, now + 0.04);
    rattleBp.frequency.exponentialRampToValueAtTime(420, now + 0.72);
    rattleBp.Q.value = 2.6;
    const rattleGain = this.ctx.createGain();
    rattleGain.gain.setValueAtTime(0.0008, now);
    rattleGain.gain.linearRampToValueAtTime(0.085, now + 0.06);
    rattleGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.85);
    rattle.connect(rattleBp);
    rattleBp.connect(rattleGain);
    rattleGain.connect(outNode);
    rattle.start(now, Math.random() * 1.2, 0.9);
  }

  /**
   * Restrained, grounded cinema bed swell for in-engine cutscenes (shift intro,
   * Suite 1408 unseal, and ending sequences). Keeps NIGHT SHIFT's quiet fluorescent
   * dread rather than loud jump-scare stingers.
   */
  public playCutsceneTone(kind: 'intro' | 'vault' | 'ending'): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const duration = kind === 'vault' ? 4.8 : kind === 'ending' ? 5.2 : 4.2;
    const baseFreq = kind === 'vault' ? 46 : kind === 'ending' ? 52 : 58;
    const peakGain = kind === 'vault' ? 0.12 : 0.085;

    // Warm/cold low sub-drone swell
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(baseFreq, now);
    subOsc.frequency.exponentialRampToValueAtTime(
      kind === 'vault' ? 38 : baseFreq * 0.94,
      now + duration,
    );

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(peakGain, now + 1.15);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + duration + 0.05);

    // Subtle fifth/minor-second tension harmonic (fluorescent ballast overtone)
    const harmOsc = this.ctx.createOscillator();
    harmOsc.type = 'triangle';
    const harmFreq = kind === 'vault' ? 116.5 : kind === 'ending' ? 130.8 : 146.8;
    harmOsc.frequency.setValueAtTime(harmFreq, now);
    harmOsc.frequency.linearRampToValueAtTime(harmFreq * 0.985, now + duration);

    const harmLp = this.ctx.createBiquadFilter();
    harmLp.type = 'lowpass';
    harmLp.frequency.value = kind === 'vault' ? 280 : 340;

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.0005, now);
    harmGain.gain.linearRampToValueAtTime(peakGain * 0.32, now + 1.4);
    harmGain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    harmOsc.connect(harmLp);
    harmLp.connect(harmGain);
    harmGain.connect(this.masterGain);
    harmOsc.start(now);
    harmOsc.stop(now + duration + 0.05);

    // For Vault 1408 unseal, add a brief cold pressurized air hiss
    if (kind === 'vault' && this.noiseBuffer) {
      const hiss = this.ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;
      const hissBp = this.ctx.createBiquadFilter();
      hissBp.type = 'bandpass';
      hissBp.frequency.setValueAtTime(1650, now);
      hissBp.frequency.exponentialRampToValueAtTime(620, now + 2.4);
      hissBp.Q.value = 1.8;

      const hissGain = this.ctx.createGain();
      hissGain.gain.setValueAtTime(0.0008, now);
      hissGain.gain.linearRampToValueAtTime(0.075, now + 0.25);
      hissGain.gain.exponentialRampToValueAtTime(0.0006, now + 2.6);

      hiss.connect(hissBp);
      hissBp.connect(hissGain);
      hissGain.connect(this.masterGain);
      hiss.start(now, 0.1, 2.7);
    }
  }
}

export const audioEngine = new ProceduralAudioEngine();
