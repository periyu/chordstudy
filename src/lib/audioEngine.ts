import { midiToFrequency } from './musicTheory';

export type VoiceId =
  | 'piano'
  | 'distortion-guitar'
  | 'clean-guitar'
  | 'synth-pad'
  | 'synth-lead';

export interface VoiceOption {
  id: VoiceId;
  label: string;
  shortLabel: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'piano', label: '피아노', shortLabel: '피아노' },
  { id: 'distortion-guitar', label: '디스토션 기타', shortLabel: '디스토션' },
  { id: 'clean-guitar', label: '클린톤 기타', shortLabel: '클린기타' },
  { id: 'synth-pad', label: '신스패드', shortLabel: '신스패드' },
  { id: 'synth-lead', label: '신스 리드', shortLabel: '신스리드' },
];

interface ActiveVoice {
  stopAt: (time: number, releaseSec?: number) => void;
}

function makeDistortionCurve(drive = 18): Float32Array<ArrayBuffer> {
  const samples = 512;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const norm = Math.tanh(drive * 0.14);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    // Asymmetric tube-inspired soft-to-firm clipping
    const biased = x + 0.08 * x * x;
    curve[i] = Math.tanh(drive * 0.14 * biased) / norm;
  }
  return curve;
}

/**
 * Lightweight, zero-dependency Web Audio API multi-voice synthesizer.
 * Supports Warm Electric Piano, Distortion Guitar, Clean Guitar, Synth Pad, and Synth Lead.
 * All voices route through a DynamicsCompressorNode and Master GainNode to prevent clipping.
 */
class ChordSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private distortionCurve: Float32Array<ArrayBuffer> = makeDistortionCurve(20);
  private currentVoice: VoiceId = 'piano';
  private activeChordVoices: ActiveVoice[] = [];
  private manualVoices = new Map<number, ActiveVoice>();
  private arpTimers: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      // DynamicsCompressorNode prevents harsh clipping on rapid tapping or dense 4-note chords
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.16, this.ctx.currentTime);

      // Gentle master headroom
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.74, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVoice(voiceId: VoiceId): void {
    this.currentVoice = voiceId;
  }

  public getVoice(): VoiceId {
    return this.currentVoice;
  }

  public cancelArpeggio(): void {
    for (const timer of this.arpTimers) {
      window.clearTimeout(timer);
    }
    this.arpTimers = [];
  }

  private stopVoices(voices: ActiveVoice[], releaseSec = 0.09): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const voice of voices) {
      voice.stopAt(now, releaseSec);
    }
  }

  private finalizeVoice(
    ctx: AudioContext,
    voiceGain: GainNode,
    oscs: OscillatorNode[],
    nodes: AudioNode[],
    stopTimeDefault: number,
    autoStop: boolean,
  ): ActiveVoice {
    let stopped = false;

    const cleanup = (stopTime: number) => {
      for (const osc of oscs) {
        try {
          osc.stop(stopTime + 0.03);
        } catch {
          // Ignore already-stopped oscillator
        }
      }
      window.setTimeout(() => {
        for (const node of nodes) {
          try {
            node.disconnect();
          } catch {
            // Ignore already-disconnected node
          }
        }
      }, Math.max(90, (stopTime - ctx.currentTime + 0.14) * 1000));
    };

    const stopAt = (time: number, releaseSec = 0.14) => {
      if (stopped) return;
      stopped = true;
      const t = Math.max(ctx.currentTime, time);
      voiceGain.gain.cancelScheduledValues(t);
      const currentVal = Math.max(0.0001, voiceGain.gain.value);
      voiceGain.gain.setValueAtTime(currentVal, t);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, t + releaseSec);
      cleanup(t + releaseSec);
    };

    if (autoStop) {
      cleanup(stopTimeDefault + 0.04);
      window.setTimeout(() => {
        stopped = true;
      }, Math.max(50, (stopTimeDefault - ctx.currentTime) * 1000));
    }

    return { stopAt };
  }

  private createPianoVoice(
    ctx: AudioContext,
    destination: AudioNode,
    midi: number,
    velocity: number,
    now: number,
    autoDurationSec?: number,
  ): ActiveVoice {
    const freq = midiToFrequency(midi);
    const registerBalance = midi < 48 ? 0.88 : midi > 72 ? 0.72 : 0.82;
    const peakGain = Math.min(0.42, 0.29 * velocity * registerBalance);

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 6.5 + 420), now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(1800, freq * 2.2 + 280), now + 0.55);
    filter.Q.setValueAtTime(0.7, now);

    const fundOsc = ctx.createOscillator();
    fundOsc.type = 'sine';
    fundOsc.frequency.setValueAtTime(freq, now);
    const fundGain = ctx.createGain();
    fundGain.gain.setValueAtTime(0.78, now);

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(freq, now);
    bodyOsc.detune.setValueAtTime(2.6, now);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.24, now);

    const tineOsc = ctx.createOscillator();
    tineOsc.type = 'sine';
    tineOsc.frequency.setValueAtTime(freq * (midi > 72 ? 2 : 3), now);
    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.0001, now);
    tineGain.gain.linearRampToValueAtTime(0.11 * velocity, now + 0.005);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    fundOsc.connect(fundGain);
    bodyOsc.connect(bodyGain);
    tineOsc.connect(tineGain);
    fundGain.connect(filter);
    bodyGain.connect(filter);
    tineGain.connect(voiceGain);
    filter.connect(voiceGain);
    voiceGain.connect(destination);

    const attackSec = 0.008;
    const decaySec = autoDurationSec ? Math.max(0.6, autoDurationSec) : 2.1;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    voiceGain.gain.exponentialRampToValueAtTime(peakGain * 0.34, now + 0.32);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + decaySec);

    fundOsc.start(now);
    bodyOsc.start(now);
    tineOsc.start(now);

    return this.finalizeVoice(
      ctx,
      voiceGain,
      [fundOsc, bodyOsc, tineOsc],
      [voiceGain, filter, fundGain, bodyGain, tineGain],
      now + attackSec + decaySec,
      autoDurationSec !== undefined,
    );
  }

  private createCleanGuitarVoice(
    ctx: AudioContext,
    destination: AudioNode,
    midi: number,
    velocity: number,
    now: number,
    autoDurationSec?: number,
  ): ActiveVoice {
    const freq = midiToFrequency(midi);
    const registerBalance = midi < 48 ? 0.86 : midi > 72 ? 0.72 : 0.8;
    const peakGain = Math.min(0.4, 0.27 * velocity * registerBalance);

    const voiceGain = ctx.createGain();
    const hpFilter = ctx.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.setValueAtTime(95, now);

    const lpFilter = ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    // Fast pluck brightness envelope settling into warm neck-pickup tone
    lpFilter.frequency.setValueAtTime(Math.min(5400, freq * 8.5 + 950), now);
    lpFilter.frequency.exponentialRampToValueAtTime(Math.min(2000, freq * 2.5 + 340), now + 0.24);
    lpFilter.Q.setValueAtTime(1.1, now);

    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.setValueAtTime(560, now);
    bodyPeak.Q.setValueAtTime(1.2, now);
    bodyPeak.gain.setValueAtTime(3.2, now);

    const mainOsc = ctx.createOscillator();
    mainOsc.type = 'triangle';
    mainOsc.frequency.setValueAtTime(freq, now);
    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.76, now);

    const pickOsc = ctx.createOscillator();
    pickOsc.type = 'sawtooth';
    pickOsc.frequency.setValueAtTime(freq, now);
    pickOsc.detune.setValueAtTime(2.2, now);
    const pickGain = ctx.createGain();
    pickGain.gain.setValueAtTime(0.3, now);

    const harmOsc = ctx.createOscillator();
    harmOsc.type = 'sine';
    harmOsc.frequency.setValueAtTime(freq * 2, now);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.0001, now);
    harmGain.gain.linearRampToValueAtTime(0.16, now + 0.004);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    mainOsc.connect(mainGain);
    pickOsc.connect(pickGain);
    harmOsc.connect(harmGain);
    mainGain.connect(hpFilter);
    pickGain.connect(hpFilter);
    harmGain.connect(hpFilter);
    hpFilter.connect(lpFilter);
    lpFilter.connect(bodyPeak);
    bodyPeak.connect(voiceGain);
    voiceGain.connect(destination);

    const attackSec = 0.003;
    const decaySec = autoDurationSec ? Math.max(0.65, autoDurationSec) : 1.9;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    voiceGain.gain.exponentialRampToValueAtTime(peakGain * 0.42, now + 0.18);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + decaySec);

    mainOsc.start(now);
    pickOsc.start(now);
    harmOsc.start(now);

    return this.finalizeVoice(
      ctx,
      voiceGain,
      [mainOsc, pickOsc, harmOsc],
      [voiceGain, hpFilter, lpFilter, bodyPeak, mainGain, pickGain, harmGain],
      now + attackSec + decaySec,
      autoDurationSec !== undefined,
    );
  }

  private createDistortionGuitarVoice(
    ctx: AudioContext,
    destination: AudioNode,
    midi: number,
    velocity: number,
    now: number,
    autoDurationSec?: number,
  ): ActiveVoice {
    const freq = midiToFrequency(midi);
    const registerBalance = midi < 48 ? 0.78 : midi > 72 ? 0.65 : 0.72;
    // Lower output gain to match clean instruments after waveshaping compression
    const peakGain = Math.min(0.28, 0.19 * velocity * registerBalance);

    const voiceGain = ctx.createGain();

    const preDrive = ctx.createGain();
    preDrive.gain.setValueAtTime(2.6, now);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.distortionCurve;
    shaper.oversample = '2x';

    // Guitar cabinet simulation: remove sub mud and harsh upper fizz
    const cabHp = ctx.createBiquadFilter();
    cabHp.type = 'highpass';
    cabHp.frequency.setValueAtTime(125, now);

    const cabMid = ctx.createBiquadFilter();
    cabMid.type = 'peaking';
    cabMid.frequency.setValueAtTime(1150, now);
    cabMid.Q.setValueAtTime(1.1, now);
    cabMid.gain.setValueAtTime(3.5, now);

    const cabLp = ctx.createBiquadFilter();
    cabLp.type = 'lowpass';
    cabLp.frequency.setValueAtTime(Math.min(3100, freq * 4.5 + 1350), now);
    cabLp.Q.setValueAtTime(1.3, now);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, now);
    oscA.detune.setValueAtTime(-3.5, now);
    const gainA = ctx.createGain();
    gainA.gain.setValueAtTime(0.46, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'sawtooth';
    oscB.frequency.setValueAtTime(freq, now);
    oscB.detune.setValueAtTime(4.5, now);
    const gainB = ctx.createGain();
    gainB.gain.setValueAtTime(0.38, now);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq, now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.34, now);

    oscA.connect(gainA);
    oscB.connect(gainB);
    subOsc.connect(subGain);
    gainA.connect(preDrive);
    gainB.connect(preDrive);
    subGain.connect(preDrive);

    preDrive.connect(shaper);
    shaper.connect(cabHp);
    cabHp.connect(cabMid);
    cabMid.connect(cabLp);
    cabLp.connect(voiceGain);
    voiceGain.connect(destination);

    const attackSec = 0.005;
    const decaySec = autoDurationSec ? Math.max(0.65, autoDurationSec) : 1.95;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    // Compressed sustained guitar tail
    voiceGain.gain.exponentialRampToValueAtTime(peakGain * 0.64, now + 0.35);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + decaySec);

    oscA.start(now);
    oscB.start(now);
    subOsc.start(now);

    return this.finalizeVoice(
      ctx,
      voiceGain,
      [oscA, oscB, subOsc],
      [voiceGain, preDrive, shaper, cabHp, cabMid, cabLp, gainA, gainB, subGain],
      now + attackSec + decaySec,
      autoDurationSec !== undefined,
    );
  }

  private createSynthPadVoice(
    ctx: AudioContext,
    destination: AudioNode,
    midi: number,
    velocity: number,
    now: number,
    autoDurationSec?: number,
  ): ActiveVoice {
    const freq = midiToFrequency(midi);
    const registerBalance = midi < 48 ? 0.8 : midi > 72 ? 0.66 : 0.74;
    const peakGain = Math.min(0.28, 0.19 * velocity * registerBalance);

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const startCut = Math.min(1200, freq * 1.6 + 240);
    const openCut = Math.min(3400, freq * 4.4 + 780);
    filter.frequency.setValueAtTime(startCut, now);
    filter.frequency.exponentialRampToValueAtTime(openCut, now + 0.45);
    filter.frequency.exponentialRampToValueAtTime(Math.min(1800, freq * 2.2 + 320), now + 2.2);
    filter.Q.setValueAtTime(1.1, now);

    const oscL = ctx.createOscillator();
    oscL.type = 'sawtooth';
    oscL.frequency.setValueAtTime(freq, now);
    oscL.detune.setValueAtTime(-9, now);
    const gainL = ctx.createGain();
    gainL.gain.setValueAtTime(0.36, now);

    const oscR = ctx.createOscillator();
    oscR.type = 'sawtooth';
    oscR.frequency.setValueAtTime(freq, now);
    oscR.detune.setValueAtTime(9, now);
    const gainR = ctx.createGain();
    gainR.gain.setValueAtTime(0.36, now);

    const warmOsc = ctx.createOscillator();
    warmOsc.type = 'triangle';
    warmOsc.frequency.setValueAtTime(freq, now);
    const warmGain = ctx.createGain();
    warmGain.gain.setValueAtTime(0.45, now);

    oscL.connect(gainL);
    oscR.connect(gainR);
    warmOsc.connect(warmGain);
    gainL.connect(filter);
    gainR.connect(filter);
    warmGain.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(destination);

    const attackSec = 0.22;
    const decaySec = autoDurationSec ? Math.max(1.2, autoDurationSec + 0.55) : 2.8;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    if (autoDurationSec !== undefined) {
      voiceGain.gain.setValueAtTime(peakGain * 0.85, now + attackSec + decaySec * 0.4);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + decaySec);
    } else {
      voiceGain.gain.exponentialRampToValueAtTime(peakGain * 0.78, now + attackSec + 0.45);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + decaySec);
    }

    oscL.start(now);
    oscR.start(now);
    warmOsc.start(now);

    return this.finalizeVoice(
      ctx,
      voiceGain,
      [oscL, oscR, warmOsc],
      [voiceGain, filter, gainL, gainR, warmGain],
      now + attackSec + decaySec,
      autoDurationSec !== undefined,
    );
  }

  private createSynthLeadVoice(
    ctx: AudioContext,
    destination: AudioNode,
    midi: number,
    velocity: number,
    now: number,
    autoDurationSec?: number,
  ): ActiveVoice {
    const freq = midiToFrequency(midi);
    const registerBalance = midi < 48 ? 0.78 : midi > 72 ? 0.68 : 0.74;
    const peakGain = Math.min(0.3, 0.21 * velocity * registerBalance);

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6200, freq * 7.2 + 1200), now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(2800, freq * 3.0 + 460), now + 0.28);
    filter.Q.setValueAtTime(3.0, now);

    const sawOsc = ctx.createOscillator();
    sawOsc.type = 'sawtooth';
    sawOsc.frequency.setValueAtTime(freq, now);
    const sawGain = ctx.createGain();
    sawGain.gain.setValueAtTime(0.62, now);

    const sqOsc = ctx.createOscillator();
    sqOsc.type = 'square';
    sqOsc.frequency.setValueAtTime(freq, now);
    sqOsc.detune.setValueAtTime(-4, now);
    const sqGain = ctx.createGain();
    sqGain.gain.setValueAtTime(0.28, now);

    // Subtle expressive pitch vibrato fading in gently after attack
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.0001, now);
    lfoGain.gain.setValueAtTime(0.0001, now + 0.14);
    lfoGain.gain.linearRampToValueAtTime(6.5, now + 0.45);
    lfo.connect(lfoGain);
    lfoGain.connect(sawOsc.detune);
    lfoGain.connect(sqOsc.detune);

    sawOsc.connect(sawGain);
    sqOsc.connect(sqGain);
    sawGain.connect(filter);
    sqGain.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(destination);

    const attackSec = 0.01;
    const decaySec = autoDurationSec ? Math.max(0.6, autoDurationSec) : 2.0;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    voiceGain.gain.exponentialRampToValueAtTime(peakGain * 0.62, now + 0.22);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + attackSec + decaySec);

    sawOsc.start(now);
    sqOsc.start(now);
    lfo.start(now);

    return this.finalizeVoice(
      ctx,
      voiceGain,
      [sawOsc, sqOsc, lfo],
      [voiceGain, filter, sawGain, sqGain, lfoGain],
      now + attackSec + decaySec,
      autoDurationSec !== undefined,
    );
  }

  private createVoice(
    midi: number,
    velocity = 0.85,
    startTime?: number,
    autoDurationSec?: number,
  ): ActiveVoice | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.compressor) return null;

    const now = startTime ?? ctx.currentTime;

    switch (this.currentVoice) {
      case 'clean-guitar':
        return this.createCleanGuitarVoice(ctx, this.compressor, midi, velocity, now, autoDurationSec);
      case 'distortion-guitar':
        return this.createDistortionGuitarVoice(
          ctx,
          this.compressor,
          midi,
          velocity,
          now,
          autoDurationSec,
        );
      case 'synth-pad':
        return this.createSynthPadVoice(ctx, this.compressor, midi, velocity, now, autoDurationSec);
      case 'synth-lead':
        return this.createSynthLeadVoice(ctx, this.compressor, midi, velocity, now, autoDurationSec);
      case 'piano':
      default:
        return this.createPianoVoice(ctx, this.compressor, midi, velocity, now, autoDurationSec);
    }
  }

  /**
   * Plays a chord either simultaneously or arpeggiated.
   * Calls `onStep` as each note sounds so UI keys stay in tight visual sync.
   */
  public playChord(
    midiNotes: number[],
    mode: 'chord' | 'arp',
    onStep?: (midi: number, index: number, isDone: boolean) => void,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.cancelArpeggio();
    const stopRelease = this.currentVoice === 'synth-pad' ? 0.16 : 0.075;
    this.stopVoices(this.activeChordVoices, stopRelease);
    this.activeChordVoices = [];

    const count = midiNotes.length;
    const baseVelocity = count >= 4 ? 0.72 : 0.82;
    const now = ctx.currentTime;

    if (mode === 'chord') {
      const strumOffset = this.currentVoice.includes('guitar') ? 0.012 : 0.004;
      const chordDur = this.currentVoice === 'synth-pad' ? 2.1 : 1.95;
      midiNotes.forEach((midi, idx) => {
        const voice = this.createVoice(midi, baseVelocity, now + idx * strumOffset, chordDur);
        if (voice) this.activeChordVoices.push(voice);
      });

      if (onStep) {
        midiNotes.forEach((midi, idx) => {
          onStep(midi, idx, false);
        });
        const doneTimer = window.setTimeout(() => {
          onStep(-1, -1, true);
        }, 480);
        this.arpTimers.push(doneTimer);
      }
      return;
    }

    const stepMs = 115;
    const arpDur = this.currentVoice === 'synth-pad' ? 1.9 : 1.85;
    midiNotes.forEach((midi, idx) => {
      const startTime = now + (idx * stepMs) / 1000;
      const voice = this.createVoice(midi, baseVelocity * 1.04, startTime, arpDur);
      if (voice) this.activeChordVoices.push(voice);

      if (onStep) {
        const timer = window.setTimeout(() => {
          onStep(midi, idx, false);
        }, idx * stepMs);
        this.arpTimers.push(timer);
      }
    });

    if (onStep) {
      const doneTimer = window.setTimeout(() => {
        onStep(-1, -1, true);
      }, midiNotes.length * stepMs + 340);
      this.arpTimers.push(doneTimer);
    }
  }

  public noteOn(midi: number, pointerKey?: number): void {
    const key = pointerKey ?? midi;
    const existing = this.manualVoices.get(key);
    if (existing) {
      this.stopVoices([existing], 0.04);
      this.manualVoices.delete(key);
    }

    const voice = this.createVoice(midi, 0.9);
    if (voice) {
      this.manualVoices.set(key, voice);
    }
  }

  public noteOff(midi: number, pointerKey?: number): void {
    const key = pointerKey ?? midi;
    const existing = this.manualVoices.get(key);
    if (existing) {
      const tailSec = this.currentVoice === 'synth-pad' ? 0.65 : this.currentVoice === 'synth-lead' ? 0.24 : 0.42;
      this.stopVoices([existing], tailSec);
      this.manualVoices.delete(key);
    }
  }

  public stopAllManual(): void {
    this.stopVoices(Array.from(this.manualVoices.values()), 0.14);
    this.manualVoices.clear();
  }
}

export const audioEngine = new ChordSynthEngine();
