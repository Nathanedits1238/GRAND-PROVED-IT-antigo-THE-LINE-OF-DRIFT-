import { REAL_AUDIO_ASSETS } from '../data/gameData';

import { LocomotionMode, CutsceneSfx, VehicleCategory } from '../types/game';

export type CityEnvironment = 'rain' | 'intersection' | 'highway';
export type GroundSurfaceType = 'concrete' | 'wood';

type SampleKey = keyof typeof REAL_AUDIO_ASSETS;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Fallback synthetic vehicle & pursuit synths (used only until real WAV buffers finish decoding)
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc1: OscillatorNode | null = null;
  private sirenOsc2: OscillatorNode | null = null;
  private sirenFilter: BiquadFilterNode | null = null;
  private sirenGain: GainNode | null = null;
  private driftGain: GainNode | null = null;
  private sharedNoiseBuffer: AudioBuffer | null = null;

  // Real Recorded Audio Buffers & Continuous Loop Buses
  private buffers: Partial<Record<SampleKey, AudioBuffer>> = {};
  private loadingStarted = false;
  private vehicleCategory: 'jdm' | 'muscle' | 'super' | 'police' = 'jdm';

  private realLoopSources: Partial<Record<SampleKey, AudioBufferSourceNode>> = {};
  private realLoopGains: Partial<Record<SampleKey, GainNode>> = {};
  private windSampleFilter: BiquadFilterNode | null = null;

  // Dynamic City Soundscape Buses
  private ambienceMasterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainSprayGain: GainNode | null = null;
  private intersectionGain: GainNode | null = null;
  private intersectionTrafficLfo: OscillatorNode | null = null;
  private highwayGain: GainNode | null = null;
  private highwayWindFilter: BiquadFilterNode | null = null;

  private currentEnv: CityEnvironment = 'intersection';
  private ambienceEnabled = true;
  private voiceAudio: HTMLAudioElement | null = null;
  private musicAudio: HTMLAudioElement | null = null;
  private musicEnabled = true;
  private musicVolume = 0.45;
  private isInitialized = false;
  private currentVolume = 0.85;
  private lastSkateTrickAt = 0;

  public init() {
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxClass();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.currentVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Shared procedural pink noise buffer (used for rain & drift tire friction)
      const bufferSize = this.ctx.sampleRate * 3;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.0990460;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        output[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.18));
      }

      this.sharedNoiseBuffer = noiseBuffer;

      // 1. Subtle fallback engine synth (fades to 0 as soon as real WAV engines decode)
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.engineGain.connect(this.masterGain);

      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'triangle';
      this.engineOsc1.frequency.setValueAtTime(55, this.ctx.currentTime);
      this.engineOsc1.connect(this.engineGain);
      this.engineOsc1.start();

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'sine';
      this.engineOsc2.frequency.setValueAtTime(110, this.ctx.currentTime);
      this.engineOsc2.connect(this.engineGain);
      this.engineOsc2.start();

      // 2. Realistic Dual-Oscillator Horn-Filtered Police Siren (Wail + Yelp)
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.sirenGain.connect(this.masterGain);

      this.sirenFilter = this.ctx.createBiquadFilter();
      this.sirenFilter.type = 'bandpass';
      this.sirenFilter.frequency.setValueAtTime(1250, this.ctx.currentTime);
      this.sirenFilter.Q.setValueAtTime(1.45, this.ctx.currentTime);
      this.sirenFilter.connect(this.sirenGain);

      this.sirenOsc1 = this.ctx.createOscillator();
      this.sirenOsc1.type = 'sawtooth';
      this.sirenOsc1.frequency.setValueAtTime(680, this.ctx.currentTime);
      this.sirenOsc1.connect(this.sirenFilter);
      this.sirenOsc1.start();

      this.sirenOsc2 = this.ctx.createOscillator();
      this.sirenOsc2.type = 'triangle';
      this.sirenOsc2.frequency.setValueAtTime(686, this.ctx.currentTime);
      this.sirenOsc2.connect(this.sirenFilter);
      this.sirenOsc2.start();

      // 3. Drift Tire Screech Noise
      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

      const driftFilter = this.ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.setValueAtTime(1750, this.ctx.currentTime);
      driftFilter.Q.setValueAtTime(3.2, this.ctx.currentTime);
      driftFilter.connect(this.driftGain);
      this.driftGain.connect(this.masterGain);

      const driftNoiseSource = this.ctx.createBufferSource();
      driftNoiseSource.buffer = noiseBuffer;
      driftNoiseSource.loop = true;
      driftNoiseSource.connect(driftFilter);
      driftNoiseSource.start();

      // 4. Dynamic City Soundscape Subgraphs
      this.initSoundscapes(noiseBuffer);

      // 5. Decode and wire all 8 real recorded WAV audio files
      this.preloadRealAudioBuffers();

      this.isInitialized = true;
    } catch (e) {
      console.warn('Audio Context init warning:', e);
    }
  }

  private async preloadRealAudioBuffers() {
    if (!this.ctx || this.loadingStarted) return;
    this.loadingStarted = true;

    const entries = Object.entries(REAL_AUDIO_ASSETS) as Array<[SampleKey, string]>;
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arrayBuf = await res.arrayBuffer();
          if (!this.ctx) return;
          const decoded = await this.ctx.decodeAudioData(arrayBuf);
          this.buffers[key] = decoded;

          // Setup continuous loop buses for real environment & locomotion sounds
          if (key !== 'tacticalReload') {
            this.setupRealLoopBus(key, decoded);
          }
        } catch {
          // Non-fatal audio decode fallback
        }
      })
    );
  }

  private setupRealLoopBus(key: SampleKey, buffer: AudioBuffer) {
    if (!this.ctx || !this.masterGain) return;
    if (this.realLoopSources[key]) return;

    const now = this.ctx.currentTime;
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, now);

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    // Trim silence tails slightly on recorded clips for seamless looping
    if (key === 'carEngineJaguar') {
      src.loopStart = 0.35;
      src.loopEnd = Math.max(2.0, buffer.duration - 0.5);
    } else if (key === 'carEngineMini') {
      src.loopStart = 0.25;
      src.loopEnd = Math.max(2.0, buffer.duration - 0.4);
    } else if (key === 'motorcycleLoop') {
      src.loopStart = 0.15;
      src.loopEnd = Math.max(1.2, buffer.duration - 0.25);
    } else if (key === 'skateTricks') {
      src.loopStart = 0.4;
      src.loopEnd = Math.max(2.2, buffer.duration - 0.5);
    } else if (key === 'footstepsConcrete' || key === 'footstepsWood') {
      src.loopStart = 0.3;
      src.loopEnd = Math.max(2.0, buffer.duration - 0.4);
    }

    if (key === 'windCity' && this.ambienceMasterGain) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      src.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.ambienceMasterGain);
      this.windSampleFilter = filter;
    } else {
      src.connect(gainNode);
      gainNode.connect(this.masterGain);
    }

    src.start(now);
    this.realLoopSources[key] = src;
    this.realLoopGains[key] = gainNode;
  }

  private initSoundscapes(noiseBuffer: AudioBuffer) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    this.ambienceMasterGain = this.ctx.createGain();
    this.ambienceMasterGain.gain.setValueAtTime(this.ambienceEnabled ? 1.0 : 0.0, now);
    this.ambienceMasterGain.connect(this.masterGain);

    // A) RAIN SOUNDSCAPE
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.setValueAtTime(0, now);
    this.rainGain.connect(this.ambienceMasterGain);

    const rainBedFilter = this.ctx.createBiquadFilter();
    rainBedFilter.type = 'bandpass';
    rainBedFilter.frequency.setValueAtTime(950, now);
    rainBedFilter.Q.setValueAtTime(0.7, now);
    rainBedFilter.connect(this.rainGain);

    const rainPatterFilter = this.ctx.createBiquadFilter();
    rainPatterFilter.type = 'highpass';
    rainPatterFilter.frequency.setValueAtTime(2800, now);
    rainPatterFilter.connect(this.rainGain);

    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;
    rainSource.connect(rainBedFilter);
    rainSource.connect(rainPatterFilter);
    rainSource.start();

    this.rainSprayGain = this.ctx.createGain();
    this.rainSprayGain.gain.setValueAtTime(0, now);
    this.rainSprayGain.connect(this.ambienceMasterGain);
    const sprayFilter = this.ctx.createBiquadFilter();
    sprayFilter.type = 'bandpass';
    sprayFilter.frequency.setValueAtTime(3400, now);
    sprayFilter.Q.setValueAtTime(1.2, now);
    sprayFilter.connect(this.rainSprayGain);
    rainSource.connect(sprayFilter);

    // B) BUSY INTERSECTIONS SOUNDSCAPE
    this.intersectionGain = this.ctx.createGain();
    this.intersectionGain.gain.setValueAtTime(0, now);
    this.intersectionGain.connect(this.ambienceMasterGain);

    const cityHumFilter = this.ctx.createBiquadFilter();
    cityHumFilter.type = 'lowpass';
    cityHumFilter.frequency.setValueAtTime(340, now);
    cityHumFilter.connect(this.intersectionGain);

    const trafficSwellGain = this.ctx.createGain();
    trafficSwellGain.gain.setValueAtTime(0.38, now);
    trafficSwellGain.connect(this.intersectionGain);

    const trafficFilter = this.ctx.createBiquadFilter();
    trafficFilter.type = 'bandpass';
    trafficFilter.frequency.setValueAtTime(580, now);
    trafficFilter.Q.setValueAtTime(1.5, now);
    trafficFilter.connect(trafficSwellGain);

    this.intersectionTrafficLfo = this.ctx.createOscillator();
    this.intersectionTrafficLfo.type = 'sine';
    this.intersectionTrafficLfo.frequency.setValueAtTime(0.32, now);
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.setValueAtTime(240, now);
    this.intersectionTrafficLfo.connect(lfoDepth);
    lfoDepth.connect(trafficFilter.frequency);
    this.intersectionTrafficLfo.start();

    const citySource = this.ctx.createBufferSource();
    citySource.buffer = noiseBuffer;
    citySource.loop = true;
    citySource.connect(cityHumFilter);
    citySource.connect(trafficFilter);
    citySource.start();

    // C) HIGHWAY WIND FALLBACK BUS (reduced when real windCity WAV is loaded)
    this.highwayGain = this.ctx.createGain();
    this.highwayGain.gain.setValueAtTime(0, now);
    this.highwayGain.connect(this.ambienceMasterGain);

    this.highwayWindFilter = this.ctx.createBiquadFilter();
    this.highwayWindFilter.type = 'bandpass';
    this.highwayWindFilter.frequency.setValueAtTime(420, now);
    this.highwayWindFilter.Q.setValueAtTime(2.0, now);
    this.highwayWindFilter.connect(this.highwayGain);

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;
    windSource.connect(this.highwayWindFilter);
    windSource.start();
  }

  public setVehicleAudioProfile(category: VehicleCategory) {
    if (
      category === 'jdm' ||
      category === 'muscle' ||
      category === 'super' ||
      category === 'police'
    ) {
      this.vehicleCategory = category;
    } else {
      this.vehicleCategory = 'jdm';
    }
  }

  public setAmbienceEnabled(enabled: boolean) {
    this.ambienceEnabled = enabled;
    if (this.ambienceMasterGain && this.ctx) {
      this.ambienceMasterGain.gain.setTargetAtTime(enabled ? 1.0 : 0.0, this.ctx.currentTime, 0.25);
    }
  }

  public isAmbienceEnabled(): boolean {
    return this.ambienceEnabled;
  }

  public getEnvironment(): CityEnvironment {
    return this.currentEnv;
  }

  public updateCitySoundscape(env: CityEnvironment, speedKmh: number) {
    this.currentEnv = env;
    if (!this.ctx || !this.rainGain || !this.intersectionGain || !this.highwayGain) return;

    const now = this.ctx.currentTime;
    const speedRatio = Math.min(1, Math.abs(speedKmh) / 240);
    const hasRealWind = Boolean(this.realLoopGains.windCity);

    // Crossfade target levels for each location soundscape
    const rainTarget = env === 'rain' ? 0.25 : 0.0;
    const intersectionTarget = env === 'intersection' ? 0.16 : 0.02;
    const syntheticHighwayFallback = hasRealWind
      ? 0.0
      : env === 'highway'
      ? 0.12 + speedRatio * 0.18
      : speedRatio * 0.05;

    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.65);
    this.intersectionGain.gain.setTargetAtTime(intersectionTarget, now, 0.65);
    this.highwayGain.gain.setTargetAtTime(syntheticHighwayFallback, now, 0.45);

    // Natural Recorded City Wind Rustling (`windCity`)
    const windGain = this.realLoopGains.windCity;
    const windSrc = this.realLoopSources.windCity;
    if (windGain && windSrc) {
      const targetWind =
        env === 'highway'
          ? 0.24 + speedRatio * 0.34
          : env === 'intersection'
          ? 0.10 + speedRatio * 0.22
          : 0.08 + speedRatio * 0.18;
      windGain.gain.setTargetAtTime(targetWind, now, 0.45);
      windSrc.playbackRate.setTargetAtTime(0.88 + speedRatio * 0.42, now, 0.35);
      if (this.windSampleFilter) {
        this.windSampleFilter.frequency.setTargetAtTime(650 + speedRatio * 2200, now, 0.3);
      }
    }

    if (this.rainSprayGain) {
      const sprayTarget = env === 'rain' ? speedRatio * 0.15 : 0;
      this.rainSprayGain.gain.setTargetAtTime(sprayTarget, now, 0.2);
    }

    if (this.highwayWindFilter) {
      const windFreq = 260 + speedRatio * 950;
      this.highwayWindFilter.frequency.setTargetAtTime(windFreq, now, 0.2);
    }
  }

  public setVolume(val: number) {
    this.currentVolume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.currentVolume, this.ctx.currentTime, 0.05);
    }
    if (this.voiceAudio) {
      this.voiceAudio.volume = this.currentVolume;
    }
  }

  public updateEngineSound(
    speedKmh: number,
    isAccelerating: boolean,
    isNitro: boolean,
    mode: LocomotionMode = 'car',
    surface: GroundSurfaceType = 'concrete'
  ) {
    if (!this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineGain) return;

    const now = this.ctx.currentTime;
    const absSpeed = Math.abs(speedKmh);

    // Silence all real locomotion loops by default unless active for current mode
    let targetJaguar = 0;
    let targetMini = 0;
    let targetMoto = 0;
    let targetSkate = 0;
    let targetFootConcrete = 0;
    let targetFootWood = 0;
    let synthFallbackGain = 0;

    if (mode === 'car') {
      const useJaguar =
        this.vehicleCategory === 'super' ||
        this.vehicleCategory === 'muscle' ||
        this.vehicleCategory === 'police';
      const preferredKey: SampleKey = useJaguar ? 'carEngineJaguar' : 'carEngineMini';
      const altKey: SampleKey = useJaguar ? 'carEngineMini' : 'carEngineJaguar';
      const activeKey = this.realLoopGains[preferredKey]
        ? preferredKey
        : this.realLoopGains[altKey]
        ? altKey
        : null;

      if (activeKey && this.realLoopSources[activeKey]) {
        const rate = Math.min(
          1.95,
          Math.max(0.76, 0.78 + (absSpeed / 260) * 0.92 + (isAccelerating ? 0.14 : 0) + (isNitro ? 0.22 : 0))
        );
        this.realLoopSources[activeKey]!.playbackRate.setTargetAtTime(rate, now, 0.08);
        const vol = isAccelerating ? 0.42 : absSpeed > 12 ? 0.26 : 0.14;
        if (activeKey === 'carEngineJaguar') targetJaguar = vol;
        else targetMini = vol;
      } else {
        const baseFreq = 45 + absSpeed * 1.5 + (isAccelerating ? 20 : 0);
        this.engineOsc1.frequency.setTargetAtTime(Math.min(480, baseFreq), now, 0.08);
        this.engineOsc2.frequency.setTargetAtTime(Math.min(720, baseFreq * 1.5), now, 0.08);
        synthFallbackGain = isAccelerating ? 0.08 : 0.03;
      }
    } else if (mode === 'motorcycle') {
      if (this.realLoopGains.motorcycleLoop && this.realLoopSources.motorcycleLoop) {
        const rate = Math.min(
          1.85,
          Math.max(0.82, 0.85 + (absSpeed / 220) * 0.85 + (isAccelerating ? 0.14 : 0) + (isNitro ? 0.2 : 0))
        );
        this.realLoopSources.motorcycleLoop.playbackRate.setTargetAtTime(rate, now, 0.08);
        targetMoto = isAccelerating ? 0.36 : absSpeed > 10 ? 0.22 : 0.11;
      } else {
        const baseFreq = (45 + absSpeed * 1.6) * 1.4;
        this.engineOsc1.frequency.setTargetAtTime(Math.min(620, baseFreq), now, 0.08);
        this.engineOsc2.frequency.setTargetAtTime(Math.min(820, baseFreq * 1.4), now, 0.08);
        synthFallbackGain = isAccelerating ? 0.07 : 0.025;
      }
    } else if (mode === 'skateboard') {
      if (this.realLoopGains.skateTricks && this.realLoopSources.skateTricks) {
        const rate = Math.min(1.45, Math.max(0.8, 0.82 + (absSpeed / 54) * 0.55));
        this.realLoopSources.skateTricks.playbackRate.setTargetAtTime(rate, now, 0.08);
        targetSkate = absSpeed > 3 ? Math.min(0.32, (absSpeed / 48) * 0.32) : 0;
      }
    } else if (mode === 'bicycle') {
      const whirrFreq = 120 + absSpeed * 2.1;
      this.engineOsc1.frequency.setTargetAtTime(whirrFreq, now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(whirrFreq * 1.25, now, 0.08);
      synthFallbackGain = absSpeed > 4 ? Math.min(0.024, (absSpeed / 70) * 0.024) : 0;
    } else if (mode === 'on_foot') {
      if (absSpeed > 1.5) {
        const rate = Math.min(1.5, Math.max(0.85, 0.85 + (absSpeed / 28) * 0.58));
        if (surface === 'wood' && this.realLoopGains.footstepsWood && this.realLoopSources.footstepsWood) {
          this.realLoopSources.footstepsWood.playbackRate.setTargetAtTime(rate, now, 0.08);
          targetFootWood = Math.min(0.45, 0.18 + (absSpeed / 28) * 0.27);
        } else if (this.realLoopGains.footstepsConcrete && this.realLoopSources.footstepsConcrete) {
          this.realLoopSources.footstepsConcrete.playbackRate.setTargetAtTime(rate, now, 0.08);
          targetFootConcrete = Math.min(0.45, 0.18 + (absSpeed / 28) * 0.27);
        }
      }
    } else if (mode === 'train_steam') {
      const chuffFreq = 32 + (absSpeed / 140) * 95;
      this.engineOsc1.frequency.setTargetAtTime(chuffFreq, now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(chuffFreq * 2.0, now, 0.08);
      synthFallbackGain = isAccelerating ? 0.09 : absSpeed > 3 ? 0.05 : 0.02;
    } else if (mode === 'train_electric') {
      const humFreq = 88 + (absSpeed / 180) * 165;
      this.engineOsc1.frequency.setTargetAtTime(humFreq, now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(humFreq * 1.5, now, 0.08);
      synthFallbackGain = isAccelerating ? 0.08 : absSpeed > 3 ? 0.04 : 0.015;
    }

    this.engineGain.gain.setTargetAtTime(synthFallbackGain, now, 0.08);
    this.realLoopGains.carEngineJaguar?.gain.setTargetAtTime(targetJaguar, now, 0.09);
    this.realLoopGains.carEngineMini?.gain.setTargetAtTime(targetMini, now, 0.09);
    this.realLoopGains.motorcycleLoop?.gain.setTargetAtTime(targetMoto, now, 0.09);
    this.realLoopGains.skateTricks?.gain.setTargetAtTime(targetSkate, now, 0.09);
    this.realLoopGains.footstepsConcrete?.gain.setTargetAtTime(targetFootConcrete, now, 0.08);
    this.realLoopGains.footstepsWood?.gain.setTargetAtTime(targetFootWood, now, 0.08);
  }

  public playSkateTrickSound() {
    const perfNow = performance.now();
    if (perfNow - this.lastSkateTrickAt < 750) return;
    this.lastSkateTrickAt = perfNow;

    if (!this.ctx || !this.masterGain) return;
    const buf = this.buffers.skateTricks;
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(1.05, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.42, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.masterGain);
      const offset = Math.min(0.15, Math.max(0, buf.duration - 1.2));
      src.start(this.ctx.currentTime, offset, Math.min(1.1, buf.duration - offset));
    } catch {
      // Ignore sample playback errors
    }
  }

  public playTacticalReloadSound() {
    if (!this.ctx || !this.masterGain) return;
    const buf = this.buffers.tacticalReload;
    if (!buf) {
      this.playPhoneBeep();
      return;
    }
    try {
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = buf;
      gain.gain.setValueAtTime(0.38, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(this.ctx.currentTime, 0, Math.min(1.6, buf.duration));
    } catch {
      // Ignore sample playback errors
    }
  }

  public playGunshotSound(silenced = false) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = silenced ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(silenced ? 420 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(silenced ? 95 : 42, now + (silenced ? 0.08 : 0.16));
      gain.gain.setValueAtTime(silenced ? 0.16 : 0.34, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + (silenced ? 0.09 : 0.18));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);

      if (this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = silenced ? 'bandpass' : 'lowpass';
        filter.frequency.setValueAtTime(silenced ? 1600 : 2400, now);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(silenced ? 0.14 : 0.36, now);
        nGain.gain.exponentialRampToValueAtTime(0.002, now + (silenced ? 0.07 : 0.16));
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.masterGain);
        noise.start(now, 0, silenced ? 0.08 : 0.18);
      }
    } catch {
      // Ignore audio errors
    }
  }

  public playPickupSound() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [660, 990];
      notes.forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        const t0 = now + idx * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0.14, t0);
        gain.gain.exponentialRampToValueAtTime(0.003, t0 + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(t0);
        osc.stop(t0 + 0.13);
      });
    } catch {
      // Ignore audio errors
    }
  }

  public updateDriftSound(driftSlip: number) {
    if (!this.ctx || !this.driftGain) return;
    const gain = Math.min(0.24, Math.max(0, (driftSlip - 0.25) * 0.36));
    this.driftGain.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.05);
  }

  public updatePoliceSiren(heatLevel: number, copDistance: number, isPursuing = true) {
    if (!this.ctx || !this.sirenGain || !this.sirenOsc1 || !this.sirenOsc2 || !this.sirenFilter) return;

    const now = this.ctx.currentTime;
    if (!isPursuing || heatLevel <= 0 || copDistance > 150) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.16);
      return;
    }

    const proximity = Math.pow(Math.max(0, 1 - copDistance / 150), 1.3);
    const targetGain = Math.min(0.24, proximity * 0.19 * (0.7 + heatLevel * 0.08));
    this.sirenGain.gain.setTargetAtTime(targetGain, now, 0.08);

    // Alternate smoothly between authoritative Wail sweep and urgent Yelp when close
    const useYelp = copDistance < 44 || Math.floor(now / 5) % 3 === 2;
    let freq: number;
    if (useYelp) {
      const yelpPhase = (now * 3.1) % 1;
      const tri = yelpPhase < 0.5 ? yelpPhase * 2 : 2 - yelpPhase * 2;
      freq = 640 + tri * 740;
    } else {
      const wailPhase = (Math.sin(now * 1.95 - Math.PI / 2) + 1) * 0.5;
      freq = 590 + Math.pow(wailPhase, 0.85) * 760;
    }

    this.sirenOsc1.frequency.setTargetAtTime(freq, now, 0.025);
    this.sirenOsc2.frequency.setTargetAtTime(freq * 1.009, now, 0.025);
    this.sirenFilter.frequency.setTargetAtTime(freq * 1.42, now, 0.03);
  }

  public playPoliceAlertSound() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    try {
      // Crisp 2-tone police radio dispatch chirp
      const beep = this.ctx.createOscillator();
      const beepGain = this.ctx.createGain();
      beep.type = 'triangle';
      beep.frequency.setValueAtTime(1180, now);
      beep.frequency.setValueAtTime(1580, now + 0.09);
      beepGain.gain.setValueAtTime(0.18, now);
      beepGain.gain.exponentialRampToValueAtTime(0.005, now + 0.24);
      beep.connect(beepGain);
      beepGain.connect(this.masterGain);
      beep.start(now);
      beep.stop(now + 0.25);

      // Subtle radio squelch static burst
      if (this.sharedNoiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2200, now);
        bp.Q.setValueAtTime(2.5, now);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.08, now + 0.2);
        nGain.gain.exponentialRampToValueAtTime(0.002, now + 0.38);
        noise.connect(bp);
        bp.connect(nGain);
        nGain.connect(this.masterGain);
        noise.start(now + 0.2, 0, 0.2);
      }
    } catch {
      // Ignore audio errors
    }
  }

  public playImpactSound() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.26);
    } catch {
      // Audio fallback
    }
  }

  public playCrashSound() {
    this.playImpactSound();
  }

  public playTrainWhistle(isSteam = true) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      gain.connect(this.masterGain);

      if (isSteam) {
        // Multi-chime steam whistle (3 harmonic pipes: 440Hz, 554Hz, 659Hz)
        const freqs = [440, 554, 659];
        freqs.forEach((f) => {
          const osc = this.ctx!.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.linearRampToValueAtTime(f * 1.02, now + 0.5);
          osc.connect(gain);
          osc.start(now);
          osc.stop(now + 1.15);
        });
      } else {
        // Modern dual-tone electric locomotive horn
        const freqs = [311, 470];
        freqs.forEach((f) => {
          const osc = this.ctx!.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc.connect(gain);
          osc.start(now);
          osc.stop(now + 0.85);
        });
      }
    } catch {
      // Audio fallback
    }
  }

  public playNitroSound() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.42);
    } catch {
      // Audio fallback
    }
  }

  public playCameraShutter() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      // Click 1 (mechanical click)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(1400, now);
      osc1.frequency.exponentialRampToValueAtTime(400, now + 0.04);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc1.connect(gain1);
      gain1.connect(this.masterGain);
      osc1.start(now);
      osc1.stop(now + 0.045);

      // Click 2 (shutter release curtain)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(800, now + 0.06);
      osc2.frequency.exponentialRampToValueAtTime(250, now + 0.12);
      gain2.gain.setValueAtTime(0.4, now + 0.06);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc2.connect(gain2);
      gain2.connect(this.masterGain);
      osc2.start(now + 0.06);
      osc2.stop(now + 0.13);
    } catch {
      // Audio fallback
    }
  }

  public playTimeRewindSound() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(950, now + 0.45);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.52);
    } catch {
      // Audio fallback
    }
  }

  public playVoiceLine(url: string): Promise<void> {
    return new Promise((resolve) => {
      try {
        if (this.voiceAudio) {
          this.voiceAudio.pause();
          this.voiceAudio.currentTime = 0;
        }
        if (this.musicAudio && !this.musicAudio.paused) {
          this.musicAudio.volume = Math.min(this.musicAudio.volume, 0.12);
        }
        this.voiceAudio = new Audio(url);
        this.voiceAudio.volume = this.currentVolume;
        const restoreMusic = () => {
          if (this.musicAudio && this.musicEnabled) {
            this.musicAudio.volume = this.musicVolume;
          }
          resolve();
        };
        this.voiceAudio.onended = restoreMusic;
        this.voiceAudio.onerror = restoreMusic;
        this.voiceAudio.play().catch(restoreMusic);
      } catch {
        resolve();
      }
    });
  }

  public stopVoiceLine() {
    if (this.voiceAudio) {
      this.voiceAudio.pause();
      this.voiceAudio.currentTime = 0;
    }
    if (this.musicAudio && this.musicEnabled) {
      this.musicAudio.volume = this.musicVolume;
    }
  }

  public playMusicTrack(url: string) {
    if (!this.musicEnabled) return;
    try {
      if (this.musicAudio && this.musicAudio.src.includes(url)) {
        if (this.musicAudio.paused) {
          this.musicAudio.volume = this.musicVolume;
          this.musicAudio.play().catch(() => {});
        }
        return;
      }
      if (this.musicAudio) {
        this.musicAudio.pause();
      }
      this.musicAudio = new Audio(url);
      this.musicAudio.loop = true;
      this.musicAudio.volume = this.musicVolume;
      this.musicAudio.play().catch(() => {});
    } catch {
      // Autoplay blocked until interaction
    }
  }

  public stopMusic() {
    if (this.musicAudio) {
      this.musicAudio.pause();
      this.musicAudio.currentTime = 0;
    }
  }

  public setMusicEnabled(enabled: boolean, trackUrl?: string) {
    this.musicEnabled = enabled;
    if (!enabled) {
      if (this.musicAudio) this.musicAudio.pause();
    } else if (trackUrl) {
      this.playMusicTrack(trackUrl);
    } else if (this.musicAudio) {
      this.musicAudio.volume = this.musicVolume;
      this.musicAudio.play().catch(() => {});
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicVolume(val: number) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    if (this.musicAudio) {
      this.musicAudio.volume = this.musicVolume;
    }
  }

  public playPhoneBeep() {
    if (!this.ctx || !this.masterGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.005, this.ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.13);
    } catch {
      // Ignore audio errors
    }
  }

  public playCutsceneSfx(sfx?: CutsceneSfx) {
    if (!sfx || sfx === 'none') return;
    if (sfx === 'radio_beep') {
      this.playPhoneBeep();
      return;
    }
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      if (sfx === 'comic_boing') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(185, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(290, now + 0.34);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.004, now + 0.38);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (sfx === 'horn_honk') {
        [370, 466].forEach((freq) => {
          const osc = this.ctx!.createOscillator();
          const gain = this.ctx!.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.setValueAtTime(0.09, now + 0.14);
          gain.gain.exponentialRampToValueAtTime(0.003, now + 0.32);
          osc.connect(gain);
          gain.connect(this.masterGain!);
          osc.start(now);
          osc.stop(now + 0.34);
        });
      } else if (sfx === 'siren_chirp') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.linearRampToValueAtTime(1220, now + 0.18);
        osc.frequency.linearRampToValueAtTime(690, now + 0.36);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.004, now + 0.42);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.44);
      } else if (sfx === 'engine_rev') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(75, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.32);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.72);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.78);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.8);
      } else if (sfx === 'victory_fanfare') {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, idx) => {
          const osc = this.ctx!.createOscillator();
          const gain = this.ctx!.createGain();
          const t0 = now + idx * 0.09;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t0);
          gain.gain.setValueAtTime(0.15, t0);
          gain.gain.exponentialRampToValueAtTime(0.003, t0 + (idx === notes.length - 1 ? 0.55 : 0.2));
          osc.connect(gain);
          gain.connect(this.masterGain!);
          osc.start(t0);
          osc.stop(t0 + (idx === notes.length - 1 ? 0.58 : 0.22));
        });
      }
    } catch {
      // Ignore cutscene audio errors
    }
  }

  public stopAll() {
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.engineGain) this.engineGain.gain.setValueAtTime(0, now);
      if (this.sirenGain) this.sirenGain.gain.setValueAtTime(0, now);
      if (this.driftGain) this.driftGain.gain.setValueAtTime(0, now);
      if (this.rainGain) this.rainGain.gain.setValueAtTime(0, now);
      if (this.rainSprayGain) this.rainSprayGain.gain.setValueAtTime(0, now);
      if (this.intersectionGain) this.intersectionGain.gain.setValueAtTime(0, now);
      if (this.highwayGain) this.highwayGain.gain.setValueAtTime(0, now);
      (Object.values(this.realLoopGains) as Array<GainNode | undefined>).forEach((g) => {
        if (g) g.gain.setValueAtTime(0, now);
      });
    }
    this.stopVoiceLine();
    this.stopMusic();
  }
}

export const audioEngine = new SoundEngine();
