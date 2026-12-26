/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Tone from 'tone';
import type { GuqinSoundType, InstrumentType, MusoJianpuDocument } from './types.ts';
import { buildErhuPlaybackTimeline, type ScheduledErhuEvent } from './timeline.ts';

/** The instruments of one voice. Most play one note at a time, so voices cannot share them. */
class VoiceSynths {
  private bowedSynth: Tone.MonoSynth | null = null;
  private bowedPolySynth: Tone.PolySynth | null = null;
  private pipaSynth: Tone.PolySynth | null = null;
  private pipaBodyFilter: Tone.Filter | null = null;
  private guzhengSynth: Tone.PolySynth | null = null;
  private guqinOpenSynth: Tone.PolySynth | null = null;
  private guqinStoppedSynth: Tone.MonoSynth | null = null;
  private guqinHarmonicSynth: Tone.PolySynth | null = null;
  private guqinVibrato: Tone.Vibrato | null = null;
  private guqinBodyFilter: Tone.Filter | null = null;
  private diziSynth: Tone.MonoSynth | null = null;
  private diziFlutter: Tone.Tremolo | null = null;
  private xiaoSynth: Tone.MonoSynth | null = null;
  private shakuhachiSynth: Tone.MonoSynth | null = null;
  private shakuhachiVibrato: Tone.Vibrato | null = null;
  private shakuhachiFlutter: Tone.Tremolo | null = null;
  private shakuhachiBreath: Tone.NoiseSynth | null = null;
  private shakuhachiBreathFilter: Tone.Filter | null = null;
  private breathNoise: Tone.NoiseSynth | null = null;
  private breathFilter: Tone.Filter | null = null;
  private windVibrato: Tone.Vibrato | null = null;
  private windFilter: Tone.Filter | null = null;
  private pizzSynth: Tone.PluckSynth | null = null;
  private vibrato: Tone.Vibrato | null = null;
  private filter: Tone.Filter | null = null;

  /** What comes out, so that a voice can be muted at any moment. */
  private output: Tone.Gain;

  constructor(reverb: Tone.Reverb) {
    this.output = new Tone.Gain(1).connect(reverb);

    // Erhu wooden soundbox formant emphasis (~1.15kHz nasal warmth)
    this.filter = new Tone.Filter({
      type: 'peaking',
      frequency: 1150,
      Q: 1.8,
      gain: 5
    }).connect(this.output);

    this.vibrato = new Tone.Vibrato({
      frequency: 5.4,
      depth: 0.08,
      wet: 0.35
    }).connect(this.filter);

    this.bowedSynth = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      filter: { Q: 2.2, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.065, decay: 0.12, sustain: 0.85, release: 0.22 },
      filterEnvelope: {
        attack: 0.06,
        decay: 0.15,
        sustain: 0.7,
        release: 0.2,
        baseFrequency: 420,
        octaves: 2.4
      }
    }).connect(this.vibrato);

    // Polyphonic bowed voice for chords & double-stops on Erhu
    this.bowedPolySynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.06, decay: 0.15, sustain: 0.72, release: 0.24 }
    }).connect(this.vibrato);
    this.bowedPolySynth.volume.value = -5;

    // Pipa (琵琶): crisp nail-pluck attack decaying naturally into woody pear-body resonance (zero sustain!)
    this.pipaBodyFilter = new Tone.Filter({
      type: 'peaking',
      frequency: 460,
      Q: 1.2,
      gain: 4.5
    }).connect(this.output);

    this.pipaSynth = new Tone.PolySynth(Tone.MonoSynth, {
      oscillator: {
        type: 'custom',
        partials: [1, 0.82, 0.52, 0.35, 0.22, 0.13, 0.07, 0.04]
      },
      filter: { Q: 1.2, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.003, decay: 0.52, sustain: 0.0, release: 0.22 },
      filterEnvelope: {
        attack: 0.002,
        decay: 0.11,
        sustain: 0.05,
        release: 0.14,
        baseFrequency: 460,
        octaves: 3.1
      }
    }).connect(this.pipaBodyFilter);
    this.pipaSynth.volume.value = -2;

    // Guzheng (古筝): warm, singing plucked zither with zero sustain & long resonant ring
    this.guzhengSynth = new Tone.PolySynth(Tone.MonoSynth, {
      oscillator: {
        type: 'custom',
        partials: [1, 0.64, 0.34, 0.18, 0.1, 0.05, 0.02]
      },
      filter: { Q: 1.0, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.005, decay: 1.9, sustain: 0.0, release: 1.1 },
      filterEnvelope: {
        attack: 0.004,
        decay: 0.26,
        sustain: 0.1,
        release: 0.35,
        baseFrequency: 480,
        octaves: 3.0
      }
    }).connect(this.output);
    this.guzhengSynth.volume.value = -2;

    // Guqin (古琴) 3-timbre acoustic engine: 散音 (open warm silk), 按音 (stopped expressive glide), 泛音 (crystalline bell)
    this.guqinBodyFilter = new Tone.Filter({
      type: 'peaking',
      frequency: 260,
      Q: 1.1,
      gain: 4.5
    }).connect(this.output);

    this.guqinVibrato = new Tone.Vibrato({
      frequency: 4.1,
      depth: 0.085,
      wet: 0
    }).connect(this.guqinBodyFilter);

    // 散音 (Open string): deep, warm, lingering paulownia soundbox resonance
    this.guqinOpenSynth = new Tone.PolySynth(Tone.MonoSynth, {
      oscillator: {
        type: 'custom',
        partials: [1, 0.48, 0.22, 0.1, 0.04, 0.015]
      },
      filter: { Q: 0.9, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.012, decay: 2.8, sustain: 0.0, release: 1.4 },
      filterEnvelope: {
        attack: 0.008,
        decay: 0.35,
        sustain: 0.08,
        release: 0.4,
        baseFrequency: 260,
        octaves: 2.5
      }
    }).connect(this.guqinBodyFilter);
    this.guqinOpenSynth.volume.value = -1;

    // 按音 (Stopped string): intimate singing fingerboard voice supporting 绰/注/上/下 glides and 吟/猱 vibrato
    this.guqinStoppedSynth = new Tone.MonoSynth({
      oscillator: {
        type: 'custom',
        partials: [1, 0.56, 0.28, 0.12, 0.05]
      },
      filter: { Q: 1.1, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.014, decay: 2.2, sustain: 0.02, release: 0.85 },
      filterEnvelope: {
        attack: 0.01,
        decay: 0.28,
        sustain: 0.12,
        release: 0.3,
        baseFrequency: 310,
        octaves: 2.4
      }
    }).connect(this.guqinVibrato);
    this.guqinStoppedSynth.volume.value = -2;

    // 泛音 (Harmonics): pure crystalline bell overtone
    this.guqinHarmonicSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: 'custom',
        partials: [1, 0.14, 0.03]
      },
      envelope: { attack: 0.008, decay: 2.6, sustain: 0.0, release: 1.3 }
    }).connect(this.output);
    this.guqinHarmonicSynth.volume.value = -3;

    // Wind chain for Dizi (笛子) & Xiao (箫): warm lowpass (preserves strong fundamental!), subtle vibrato & flutter tremolo
    this.windFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: 3400,
      Q: 0.7
    }).connect(this.output);

    this.windVibrato = new Tone.Vibrato({
      frequency: 5.1,
      depth: 0.065,
      wet: 0.22
    }).connect(this.windFilter);

    this.diziFlutter = new Tone.Tremolo({
      frequency: 17,
      depth: 0.58,
      wet: 0
    }).connect(this.windVibrato).start();

    // Dizi (笛子): pure bamboo fundamental + delicate dimo reed-membrane upper harmonics (never harsh FM/bandpass!)
    this.diziSynth = new Tone.MonoSynth({
      oscillator: {
        type: 'custom',
        partials: [1, 0.42, 0.24, 0.12, 0.06, 0.03]
      },
      filter: { Q: 0.8, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.036, decay: 0.1, sustain: 0.86, release: 0.2 },
      filterEnvelope: {
        attack: 0.03,
        decay: 0.12,
        sustain: 0.8,
        release: 0.18,
        baseFrequency: 1350,
        octaves: 1.6
      }
    }).connect(this.diziFlutter);
    this.diziSynth.volume.value = -3;

    // Xiao (箫): warm, hollow, contemplative vertical bamboo flute
    this.xiaoSynth = new Tone.MonoSynth({
      oscillator: {
        type: 'custom',
        partials: [1, 0.2, 0.06, 0.02]
      },
      filter: { Q: 0.7, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.08, decay: 0.16, sustain: 0.82, release: 0.34 },
      filterEnvelope: {
        attack: 0.08,
        decay: 0.18,
        sustain: 0.68,
        release: 0.28,
        baseFrequency: 620,
        octaves: 1.4
      }
    }).connect(this.windVibrato);
    this.xiaoSynth.volume.value = -2;

    // Delicate airy breath chiff for Dizi / Xiao attacks
    this.breathFilter = new Tone.Filter({
      type: 'bandpass',
      frequency: 2400,
      Q: 1.4
    }).connect(this.output);

    this.breathNoise = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.015, decay: 0.055, sustain: 0.0, release: 0.03 }
    }).connect(this.breathFilter);
    this.breathNoise.volume.value = -26;

    // Shakuhachi (尺八): rich hollow end-blown bamboo flute + expressive yuri vibrato + utaguchi wind rush (ムラ息)
    this.shakuhachiVibrato = new Tone.Vibrato({
      frequency: 4.3,
      depth: 0.11,
      wet: 0.18
    }).connect(this.output);

    this.shakuhachiFlutter = new Tone.Tremolo({
      frequency: 15.5,
      depth: 0.52,
      wet: 0
    }).connect(this.shakuhachiVibrato).start();

    this.shakuhachiSynth = new Tone.MonoSynth({
      oscillator: {
        type: 'custom',
        partials: [1, 0.34, 0.15, 0.06, 0.025, 0.01]
      },
      filter: { Q: 1.0, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.095, decay: 0.18, sustain: 0.84, release: 0.42 },
      filterEnvelope: {
        attack: 0.1,
        decay: 0.22,
        sustain: 0.72,
        release: 0.35,
        baseFrequency: 560,
        octaves: 1.85
      }
    }).connect(this.shakuhachiFlutter);
    this.shakuhachiSynth.volume.value = -2;

    // Utaguchi edge-tone bamboo breath layer (gentle normally, dramatic for Muraiki ムラ息)
    this.shakuhachiBreathFilter = new Tone.Filter({
      type: 'bandpass',
      frequency: 1850,
      Q: 1.25
    }).connect(this.output);

    this.shakuhachiBreath = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.04, decay: 0.28, sustain: 0.18, release: 0.25 }
    }).connect(this.shakuhachiBreathFilter);
    this.shakuhachiBreath.volume.value = -22;

    this.pizzSynth = new Tone.PluckSynth({
      attackNoise: 1.2,
      dampening: 3200,
      resonance: 0.92
    }).connect(this.output);
  }

  trigger(
    ev: ScheduledErhuEvent,
    instrument: InstrumentType,
    toneTime: number,
    durSec: number
  ) {
    if (ev.midi === null) return;
    const playDur = ev.isStaccato ? Math.min(durSec * 0.42, 0.16) : Math.max(0.05, durSec * 0.94);

    // Guqin (古琴) 3-Timbre Playback: 散音 (open), 按音 (stopped + 绰/注/上/下/吟/猱), 泛音 (crystalline harmonic)
    if (instrument === 'guqin') {
      const pitchList = ev.chordMidis && ev.chordMidis.length > 0 ? [...ev.chordMidis] : [ev.midi];
      const soundType: GuqinSoundType = ev.guqinSoundType || 'san';

      if (soundType === 'fan' && this.guqinHarmonicSynth) {
        const freqs = pitchList.map(m => Tone.Frequency(m, 'midi').toFrequency());
        this.guqinHarmonicSynth.triggerAttackRelease(freqs, Math.max(0.55, playDur), toneTime, ev.velocity * 0.85);
        return;
      }

      if (soundType === 'an' && pitchList.length === 1 && this.guqinStoppedSynth) {
        const targetFreq = Tone.Frequency(ev.midi, 'midi').toFrequency();
        const startFreq = ev.slideFromMidi !== undefined
          ? Tone.Frequency(ev.slideFromMidi, 'midi').toFrequency()
          : targetFreq;

        if (this.guqinVibrato) {
          this.guqinVibrato.wet.setValueAtTime(ev.hasVibrato ? 0.65 : 0.08, toneTime);
        }
        this.guqinStoppedSynth.portamento = 0.015;
        this.guqinStoppedSynth.triggerAttackRelease(startFreq, Math.max(0.35, playDur), toneTime, ev.velocity);

        if (ev.slideFromMidi !== undefined) {
          this.guqinStoppedSynth.frequency.exponentialRampToValueAtTime(
            targetFreq,
            toneTime + Math.min(0.18, playDur * 0.34)
          );
        }
        if (ev.slideTargetMidi !== undefined) {
          const slideOutFreq = Tone.Frequency(ev.slideTargetMidi, 'midi').toFrequency();
          const glideStart = toneTime + Math.min(0.24, playDur * 0.4);
          this.guqinStoppedSynth.frequency.setValueAtTime(targetFreq, glideStart);
          this.guqinStoppedSynth.frequency.exponentialRampToValueAtTime(
            slideOutFreq,
            toneTime + playDur * 0.85
          );
        }
        return;
      }

      if (this.guqinOpenSynth) {
        const ordered = ev.arpeggio === 'down' ? [...pitchList].reverse() : pitchList;
        const freqs = ordered.map(m => Tone.Frequency(m, 'midi').toFrequency());
        this.guqinOpenSynth.triggerAttackRelease(freqs, Math.max(0.5, playDur), toneTime, ev.velocity);
      }
      return;
    }

    // Shakuhachi (尺八) Expressive Bamboo Playback: Nayashi bloom, Yuri, Muraiki wind rush, Korokoro warble, Merikomi/Otoshi glides
    if (instrument === 'shakuhachi' && this.shakuhachiSynth) {
      const targetFreq = Tone.Frequency(ev.midi, 'midi').toFrequency();
      const startFreq = ev.slideFromMidi !== undefined
        ? Tone.Frequency(ev.slideFromMidi, 'midi').toFrequency()
        : targetFreq;

      if (this.shakuhachiVibrato) {
        this.shakuhachiVibrato.wet.setValueAtTime(ev.hasVibrato ? 0.72 : 0.14, toneTime);
      }
      if (this.shakuhachiFlutter) {
        this.shakuhachiFlutter.wet.setValueAtTime(ev.isFlutter ? 0.92 : 0, toneTime);
      }

      // Breath / Muraiki utaguchi wind noise burst
      if (this.shakuhachiBreath) {
        if (this.shakuhachiBreathFilter) {
          this.shakuhachiBreathFilter.frequency.setValueAtTime(
            ev.isMuraiki ? 1450 : 2100,
            toneTime
          );
        }
        const breathDur = ev.isMuraiki ? Math.min(playDur * 0.85, 0.75) : Math.min(0.18, playDur * 0.4);
        const breathVel = ev.isMuraiki ? Math.min(1.0, ev.velocity * 1.45) : ev.velocity * 0.38;
        this.shakuhachiBreath.volume.setValueAtTime(ev.isMuraiki ? -11 : -24, toneTime);
        this.shakuhachiBreath.triggerAttackRelease(breathDur, toneTime, breathVel);
      }

      // Korokoro / Karakara characteristic rapid bamboo finger warble
      if (ev.isKorokoro && playDur >= 0.24) {
        const subDur = 0.085;
        const count = Math.min(10, Math.max(3, Math.floor(playDur / subDur)));
        const altFreq = Tone.Frequency(ev.midi - 2, 'midi').toFrequency();
        this.shakuhachiSynth.portamento = 0.008;
        for (let k = 0; k < count; k++) {
          const t = toneTime + k * subDur;
          const f = k % 2 === 0 ? targetFreq : altFreq;
          this.shakuhachiSynth.triggerAttackRelease(f, subDur * 0.92, t, ev.velocity * (k % 2 === 0 ? 0.92 : 0.78));
        }
        return;
      }

      this.shakuhachiSynth.portamento = 0.025;
      this.shakuhachiSynth.triggerAttackRelease(startFreq, Math.max(0.12, playDur), toneTime, ev.velocity);

      // Nayashi (萎し): bloom smoothly upward from meri into target pitch
      if (ev.slideFromMidi !== undefined) {
        this.shakuhachiSynth.frequency.exponentialRampToValueAtTime(
          targetFreq,
          toneTime + Math.min(0.42, playDur * 0.36)
        );
      }

      // Sori (反り): subtle upward scoop then settle back
      if (ev.shakuhachiBends?.includes('sori')) {
        const scoopFreq = Tone.Frequency(ev.midi + 1.5, 'midi').toFrequency();
        this.shakuhachiSynth.frequency.exponentialRampToValueAtTime(scoopFreq, toneTime + playDur * 0.35);
        this.shakuhachiSynth.frequency.exponentialRampToValueAtTime(targetFreq, toneTime + playDur * 0.72);
      }

      // Suri / Merikomi / Otoshi tail glide
      if (ev.slideTargetMidi !== undefined) {
        const slideOutFreq = Tone.Frequency(ev.slideTargetMidi, 'midi').toFrequency();
        const isOtoshi = ev.shakuhachiBends?.includes('otoshi');
        const glideStart = toneTime + (isOtoshi ? playDur * 0.68 : Math.min(0.45, playDur * 0.48));
        this.shakuhachiSynth.frequency.setValueAtTime(targetFreq, glideStart);
        this.shakuhachiSynth.frequency.exponentialRampToValueAtTime(
          slideOutFreq,
          toneTime + playDur * 0.94
        );
      }
      return;
    }

    // Dizi (笛子) & Xiao (箫) Wind Playback
    if (instrument === 'dizi' || instrument === 'xiao') {
      const windVoice = instrument === 'dizi' ? this.diziSynth : this.xiaoSynth;
      if (!windVoice) return;

      if (this.windFilter) {
        this.windFilter.frequency.setValueAtTime(instrument === 'dizi' ? 3500 : 1700, toneTime);
      }

      // Rapid 历音 / 飞指 scale run lead-in on bamboo flute
      let mainStart = toneTime;
      let mainDur = playDur;
      if (ev.glissMidis && ev.glissMidis.length > 0) {
        const stepSec = Math.min(0.036, (playDur * 0.32) / ev.glissMidis.length);
        ev.glissMidis.forEach((gm, gIdx) => {
          const gFreq = Tone.Frequency(gm, 'midi').toFrequency();
          windVoice.triggerAttackRelease(gFreq, stepSec * 0.95, toneTime + gIdx * stepSec, ev.velocity * 0.72);
        });
        const runTotal = ev.glissMidis.length * stepSec;
        mainStart = toneTime + runTotal;
        mainDur = Math.max(0.05, playDur - runTotal);
      }

      const freq = Tone.Frequency(ev.midi, 'midi').toFrequency();

      // Smooth flutter-tongue tremolo on Dizi (花舌) instead of harsh clicky retriggers
      if (this.diziFlutter) {
        this.diziFlutter.wet.setValueAtTime(ev.isFlutter || ev.isTremolo ? 0.95 : 0, mainStart);
      }
      if (this.windVibrato) {
        this.windVibrato.wet.setValueAtTime(
          ev.hasVibrato ? 0.78 : (instrument === 'xiao' ? 0.24 : 0.18),
          mainStart
        );
      }
      if (this.breathNoise && mainDur >= 0.12) {
        if (this.breathFilter) {
          this.breathFilter.frequency.setValueAtTime(instrument === 'dizi' ? 2600 : 1500, mainStart);
        }
        this.breathNoise.triggerAttackRelease(0.05, mainStart, ev.velocity * (instrument === 'dizi' ? 0.65 : 0.45));
      }

      windVoice.portamento = ev.slideTargetMidi !== undefined ? 0.085 : 0.012;
      windVoice.triggerAttackRelease(freq, mainDur, mainStart, ev.velocity);
      if (ev.slideTargetMidi !== undefined) {
        const slideFreq = Tone.Frequency(ev.slideTargetMidi, 'midi').toFrequency();
        windVoice.frequency.exponentialRampToValueAtTime(slideFreq, mainStart + mainDur * 0.75);
      }
      return;
    }

    // Optional Guzheng/Pipa glissando lead-in (刮奏 / 花指)
    if (ev.glissMidis && ev.glissMidis.length > 0) {
      const glissVoice = instrument === 'pipa' ? this.pipaSynth : this.guzhengSynth;
      if (glissVoice) {
        const stepSec = Math.min(0.032, (durSec * 0.35) / ev.glissMidis.length);
        ev.glissMidis.forEach((gm, gIdx) => {
          const gFreq = Tone.Frequency(gm, 'midi').toFrequency();
          glissVoice.triggerAttackRelease(gFreq, 0.28, toneTime + gIdx * stepSec, ev.velocity * 0.65);
        });
      }
    }

    // Plucked instruments (Pipa & Guzheng)
    if (instrument === 'pipa' || instrument === 'guzheng') {
      const voice = instrument === 'pipa' ? this.pipaSynth : this.guzhengSynth;
      if (!voice) return;

      const pitchList = ev.chordMidis && ev.chordMidis.length > 0 ? [...ev.chordMidis] : [ev.midi];
      if (ev.arpeggio === 'down') pitchList.reverse();
      const staggerSec = ev.arpeggio === 'roll' ? 0.042 : ev.arpeggio ? 0.022 : 0;

      if (ev.isTremolo) {
        // Rapid 轮指 / 滚 (Pipa) or 摇指 (Guzheng)
        const subDur = instrument === 'pipa' ? 0.072 : 0.082;
        const count = Math.max(2, Math.floor(playDur / subDur));
        const freqs = pitchList.map(m => Tone.Frequency(m, 'midi').toFrequency());
        for (let k = 0; k < count; k++) {
          const t = toneTime + k * subDur;
          voice.triggerAttackRelease(freqs, subDur * 0.85, t, ev.velocity * (k % 2 === 0 ? 0.85 : 0.72));
        }
      } else if (staggerSec > 0 && pitchList.length > 1) {
        pitchList.forEach((m, pIdx) => {
          const f = Tone.Frequency(m, 'midi').toFrequency();
          const noteDur = ev.isMuted ? 0.045 : Math.max(0.2, playDur - pIdx * staggerSec);
          voice.triggerAttackRelease(f, noteDur, toneTime + pIdx * staggerSec, ev.velocity * 0.88);
        });
      } else {
        const freqs = pitchList.map(m => Tone.Frequency(m, 'midi').toFrequency());
        const noteDur = ev.isMuted ? 0.045 : (instrument === 'guzheng' ? Math.max(0.32, playDur) : Math.max(0.18, playDur));
        voice.triggerAttackRelease(freqs, noteDur, toneTime, ev.velocity);
      }
      return;
    }

    // Erhu playback (mono expressive voice for single notes, polyphonic bowed voice for chords/double-stops)
    if (ev.chordMidis && ev.chordMidis.length >= 2) {
      if (this.bowedPolySynth) {
        const ordered = ev.arpeggio === 'down' ? [...ev.chordMidis].reverse() : ev.chordMidis;
        const staggerSec = ev.arpeggio ? 0.035 : 0;
        if (staggerSec > 0) {
          ordered.forEach((m, pIdx) => {
            const f = Tone.Frequency(m, 'midi').toFrequency();
            this.bowedPolySynth!.triggerAttackRelease(f, Math.max(0.1, playDur - pIdx * staggerSec), toneTime + pIdx * staggerSec, ev.velocity * 0.85);
          });
        } else {
          const freqs = ordered.map(m => Tone.Frequency(m, 'midi').toFrequency());
          this.bowedPolySynth.triggerAttackRelease(freqs, playDur, toneTime, ev.velocity * 0.85);
        }
      }
      return;
    }

    const freq = Tone.Frequency(ev.midi, 'midi').toFrequency();
    if (ev.isPizzicato && this.pizzSynth) {
      this.pizzSynth.triggerAttack(freq, toneTime);
    } else if (this.bowedSynth) {
      if (ev.isTremolo) {
        const subDur = 0.09;
        const count = Math.max(2, Math.floor(playDur / subDur));
        for (let k = 0; k < count; k++) {
          this.bowedSynth.triggerAttackRelease(freq, subDur * 0.85, toneTime + k * subDur, ev.velocity * (k % 2 === 0 ? 1 : 0.82));
        }
      } else {
        this.bowedSynth.portamento = ev.slideTargetMidi !== undefined ? 0.08 : 0.015;
        if (this.vibrato) {
          this.vibrato.wet.setValueAtTime(ev.hasVibrato ? 0.85 : 0.22, toneTime);
        }
        this.bowedSynth.triggerAttackRelease(freq, playDur, toneTime, ev.velocity);
        if (ev.slideTargetMidi !== undefined) {
          const slideFreq = Tone.Frequency(ev.slideTargetMidi, 'midi').toFrequency();
          this.bowedSynth.frequency.exponentialRampToValueAtTime(slideFreq, toneTime + playDur * 0.78);
        }
      }
    }
  }

  setMuted(muted: boolean) {
    this.output.gain.rampTo(muted ? 0 : 1, 0.03);
  }

  /** Ends whatever is sounding. */
  silence(now: number) {
    this.bowedSynth?.frequency.cancelScheduledValues(now);
    this.guqinStoppedSynth?.frequency.cancelScheduledValues(now);
    this.diziSynth?.frequency.cancelScheduledValues(now);
    this.xiaoSynth?.frequency.cancelScheduledValues(now);
    this.shakuhachiSynth?.frequency.cancelScheduledValues(now);
    this.bowedSynth?.triggerRelease(now);
    this.bowedPolySynth?.releaseAll(now);
    this.pipaSynth?.releaseAll(now);
    this.guzhengSynth?.releaseAll(now);
    this.guqinOpenSynth?.releaseAll(now);
    this.guqinStoppedSynth?.triggerRelease(now);
    this.guqinHarmonicSynth?.releaseAll(now);
    this.diziSynth?.triggerRelease(now);
    this.xiaoSynth?.triggerRelease(now);
    this.shakuhachiSynth?.triggerRelease(now);
    this.shakuhachiBreath?.triggerRelease(now);
    this.breathNoise?.triggerRelease(now);
  }

  dispose() {
    try {
      this.bowedSynth?.dispose();
      this.bowedPolySynth?.dispose();
      this.pipaSynth?.dispose();
      this.pipaBodyFilter?.dispose();
      this.guzhengSynth?.dispose();
      this.guqinOpenSynth?.dispose();
      this.guqinStoppedSynth?.dispose();
      this.guqinHarmonicSynth?.dispose();
      this.guqinVibrato?.dispose();
      this.guqinBodyFilter?.dispose();
      this.diziSynth?.dispose();
      this.diziFlutter?.dispose();
      this.xiaoSynth?.dispose();
      this.shakuhachiSynth?.dispose();
      this.shakuhachiVibrato?.dispose();
      this.shakuhachiFlutter?.dispose();
      this.shakuhachiBreath?.dispose();
      this.shakuhachiBreathFilter?.dispose();
      this.breathNoise?.dispose();
      this.breathFilter?.dispose();
      this.windVibrato?.dispose();
      this.windFilter?.dispose();
      this.pizzSynth?.dispose();
      this.vibrato?.dispose();
      this.filter?.dispose();
      this.output.dispose();
    } catch {
      // ignore
    }
  }
}

/**
 * Multi-Instrument Tone.js Chinese Ensemble Synthesizer Player:
 * - Uses a 25ms lookahead Web Audio scheduler + instant output gate silencing so Stop is immediate (<15ms).
 * - Erhu (二胡): Expressive bowed resonator + vibrato + portamento + polyphonic double-stop support
 * - Pipa (琵琶): Woody pear-body plucked lute with zero sustain & rapid pluck-to-wood filter decay
 * - Guzheng (古筝): Shimmering silk-steel zither with long acoustic decay, 刮奏 glissando & 琶音 arpeggios
 * - Dizi (笛子): Pure singing bamboo flute with subtle dimo harmonic warmth, soft breath chiff & smooth 花舌 flutter tremolo
 * - Xiao (箫): Deep, mellow, hollow end-blown bamboo flute with gentle breathy swell & 气震音 vibrato
 */
export class MusoJianpuPlayer {
  private isPlayingState = false;
  private playSessionId = 0;
  private schedulerInterval: number | null = null;
  private timeouts: number[] = [];

  /** By voice. */
  private synths: VoiceSynths[] = [];
  private muted: number[] = [];
  private reverb: Tone.Reverb | null = null;
  private gain: Tone.Gain | null = null;

  private ensureAudioGraph(voices: number) {
    this.gain ??= new Tone.Gain(0.58).toDestination();
    this.reverb ??= new Tone.Reverb({ decay: 2.0, wet: 0.22 }).connect(this.gain);
    while (this.synths.length < voices) {
      const synths = new VoiceSynths(this.reverb);
      if (this.muted.includes(this.synths.length)) synths.setMuted(true);
      this.synths.push(synths);
    }
  }

  /** Silences these voices, by index, also while playing. They keep their place and are still highlighted. */
  setMuted(voices: number[]) {
    this.muted = voices;
    this.synths.forEach((synths, v) => synths.setMuted(voices.includes(v)));
  }

  async play(
    doc: MusoJianpuDocument,
    options: {
      tempoOverride?: number;
      transposeSemitones?: number;
      /** The notes to highlight, at most one for each voice. */
      onNotesActive?: (noteIds: string[]) => void;
      onComplete?: () => void;
    } = {}
  ) {
    this.stop();
    const sessionId = ++this.playSessionId;
    await Tone.start();
    if (sessionId !== this.playSessionId) return;

    const parts = doc.voices ?? [doc];
    this.ensureAudioGraph(parts.length);
    if (this.gain) {
      const now = Tone.now();
      this.gain.gain.cancelScheduledValues(now);
      // Leaves room for the voices to add up.
      this.gain.gain.setValueAtTime(0.58 / Math.sqrt(parts.length), now);
    }

    const instruments = parts.map((p): InstrumentType => p.header.instrument || 'erhu');
    const bpm = options.tempoOverride || doc.header.tempo || 80;
    const secPerBeat = 60 / bpm;
    const { events, totalBeats } = buildErhuPlaybackTimeline(doc, options.transposeSemitones || 0);

    if (events.length === 0) {
      options.onComplete?.();
      return;
    }

    this.isPlayingState = true;
    const baseNow = Tone.now() + 0.06;
    const LOOKAHEAD_SEC = 0.095;
    let nextIdx = 0;
    const active = new Map<number, { noteId: string; endBeat: number }>();

    const pump = () => {
      if (!this.isPlayingState || sessionId !== this.playSessionId) return;
      const now = Tone.now();
      const horizon = now + LOOKAHEAD_SEC;

      while (nextIdx < events.length) {
        const ev = events[nextIdx];
        const eventToneTime = baseNow + ev.startBeat * secPerBeat;
        if (eventToneTime > horizon) break;

        const durSec = Math.max(0.06, ev.durationBeats * secPerBeat);
        const safeToneTime = Math.max(now + 0.004, eventToneTime);
        const voice = ev.voice ?? 0;
        this.synths[voice].trigger(ev, instruments[voice], safeToneTime, durSec);

        const uiDelayMs = Math.max(0, (safeToneTime - now) * 1000);
        const uiTimer = window.setTimeout(() => {
          if (!this.isPlayingState || sessionId !== this.playSessionId) return;
          // Voices that have stopped, because they have no more bars, should not stay lit.
          for (const [v, a] of active) if (a.endBeat <= ev.startBeat + 1e-6) active.delete(v);
          active.set(voice, { noteId: ev.noteId, endBeat: ev.startBeat + ev.durationBeats });
          options.onNotesActive?.([...active.values()].map(a => a.noteId));
        }, uiDelayMs);
        this.timeouts.push(uiTimer);

        nextIdx++;
      }

      if (nextIdx >= events.length) {
        if (this.schedulerInterval !== null) {
          window.clearInterval(this.schedulerInterval);
          this.schedulerInterval = null;
        }
        const remainingMs = Math.max(80, (baseNow + totalBeats * secPerBeat - Tone.now() + 0.35) * 1000);
        const endTimer = window.setTimeout(() => {
          if (!this.isPlayingState || sessionId !== this.playSessionId) return;
          this.isPlayingState = false;
          options.onNotesActive?.([]);
          options.onComplete?.();
        }, remainingMs);
        this.timeouts.push(endTimer);
      }
    };

    pump();
    if (nextIdx < events.length) {
      this.schedulerInterval = window.setInterval(pump, 25);
    }
  }

  stop() {
    this.isPlayingState = false;
    this.playSessionId++;
    if (this.schedulerInterval !== null) {
      window.clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
    for (const id of this.timeouts) {
      window.clearTimeout(id);
    }
    this.timeouts = [];
    try {
      const now = Tone.now();
      // Instant click-free mute so no lingering lookahead note (<95ms) or release tail plays after Stop
      if (this.gain) {
        this.gain.gain.cancelScheduledValues(now);
        this.gain.gain.setTargetAtTime(0, now, 0.005);
      }
      for (const synths of this.synths) synths.silence(now);
    } catch {
      // ignore if not triggered
    }
  }

  dispose() {
    this.stop();
    for (const synths of this.synths) synths.dispose();
    this.synths = [];
    try {
      this.reverb?.dispose();
      this.gain?.dispose();
    } catch {
      // ignore
    }
    this.reverb = null;
    this.gain = null;
  }
}
