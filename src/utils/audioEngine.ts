// Pure Mechanical & Diesel Web Audio API Synthesizer for Toyota Hilux 3.0 D-4D,
// Rocket-Truck / Optimus Prime 4.2s 3D Mechanical Transformation, and Overheat Alerts.
// (Zero speech synthesis / voice output per driver preference.)

class HiluxAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
  }

  /**
   * Realistic Toyota Hilux 3.0 D-4D (1KD-FTV) Turbinada ("Pente na Turbina" + Diretão):
   * 1) Straight-pipe 4-cyl 3.0L diesel firing pulse & saturated exhaust bark
   * 2) Authentic D-4D direct-injection clatter bursts
   * 3) High-boost VGT turbo spool + "pente na turbina" metallic whistle (1.5kHz -> 5.4kHz)
   * 4) Throttle-lift deceleration turbo flutter ("tchu-tchu-tchu") & descending spool tail
   */
  public playDieselEngineRev(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Soft exhaust waveshaper for authentic stainless straight-pipe 3.0 D-4D growl
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 2.8);
    }
    shaper.curve = curve;

    // 1. 4-Cylinder 3.0L 1KD-FTV Exhaust Fundamental + Harmonics (Idle 820 -> 3600 RPM -> Idle)
    const subOsc = ctx.createOscillator();
    const midOsc = ctx.createOscillator();
    const barkOsc = ctx.createOscillator();
    const exhaustFilter = ctx.createBiquadFilter();
    const exhaustGain = ctx.createGain();

    subOsc.type = 'sawtooth';
    midOsc.type = 'triangle';
    barkOsc.type = 'sawtooth';

    // 4-stroke 4-cyl firing rate: ~28Hz idle -> ~122Hz hard rev -> drop to ~30Hz
    subOsc.frequency.setValueAtTime(28, now);
    subOsc.frequency.exponentialRampToValueAtTime(64, now + 0.32);
    subOsc.frequency.exponentialRampToValueAtTime(124, now + 0.88);
    subOsc.frequency.exponentialRampToValueAtTime(52, now + 1.55);
    subOsc.frequency.exponentialRampToValueAtTime(29, now + 2.25);

    midOsc.frequency.setValueAtTime(56, now);
    midOsc.frequency.exponentialRampToValueAtTime(128, now + 0.32);
    midOsc.frequency.exponentialRampToValueAtTime(248, now + 0.88);
    midOsc.frequency.exponentialRampToValueAtTime(104, now + 1.55);
    midOsc.frequency.exponentialRampToValueAtTime(58, now + 2.25);

    barkOsc.frequency.setValueAtTime(84, now);
    barkOsc.frequency.exponentialRampToValueAtTime(192, now + 0.32);
    barkOsc.frequency.exponentialRampToValueAtTime(372, now + 0.88);
    barkOsc.frequency.exponentialRampToValueAtTime(156, now + 1.55);
    barkOsc.frequency.exponentialRampToValueAtTime(87, now + 2.25);

    exhaustFilter.type = 'lowpass';
    exhaustFilter.frequency.setValueAtTime(260, now);
    exhaustFilter.frequency.exponentialRampToValueAtTime(980, now + 0.85);
    exhaustFilter.frequency.exponentialRampToValueAtTime(320, now + 1.6);
    exhaustFilter.frequency.exponentialRampToValueAtTime(210, now + 2.25);
    exhaustFilter.Q.value = 3.8;

    exhaustGain.gain.setValueAtTime(0.001, now);
    exhaustGain.gain.linearRampToValueAtTime(0.28, now + 0.1);
    exhaustGain.gain.linearRampToValueAtTime(0.34, now + 0.86);
    exhaustGain.gain.exponentialRampToValueAtTime(0.14, now + 1.45);
    exhaustGain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);

    subOsc.connect(shaper);
    midOsc.connect(shaper);
    barkOsc.connect(shaper);
    shaper.connect(exhaustFilter);
    exhaustFilter.connect(exhaustGain);
    exhaustGain.connect(ctx.destination);

    subOsc.start(now);
    midOsc.start(now);
    barkOsc.start(now);
    subOsc.stop(now + 2.35);
    midOsc.stop(now + 2.35);
    barkOsc.stop(now + 2.35);

    // 2. D-4D Common-Rail Diesel Injector Clatter + Straight-Pipe Exhaust Air Rush
    const noiseLen = Math.floor(ctx.sampleRate * 2.35);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }

    const clatterSrc = ctx.createBufferSource();
    clatterSrc.buffer = noiseBuf;
    const clatterBp = ctx.createBiquadFilter();
    clatterBp.type = 'bandpass';
    clatterBp.frequency.setValueAtTime(1650, now);
    clatterBp.frequency.linearRampToValueAtTime(2600, now + 0.85);
    clatterBp.frequency.linearRampToValueAtTime(1400, now + 2.2);
    clatterBp.Q.value = 2.4;

    const clatterLfo = ctx.createOscillator();
    const clatterLfoGain = ctx.createGain();
    const clatterGain = ctx.createGain();
    clatterLfo.type = 'square';
    clatterLfo.frequency.setValueAtTime(28, now);
    clatterLfo.frequency.exponentialRampToValueAtTime(112, now + 0.88);
    clatterLfo.frequency.exponentialRampToValueAtTime(29, now + 2.2);
    clatterLfoGain.gain.setValueAtTime(0.045, now);

    clatterGain.gain.setValueAtTime(0.055, now);
    clatterGain.gain.linearRampToValueAtTime(0.085, now + 0.85);
    clatterGain.gain.exponentialRampToValueAtTime(0.001, now + 2.28);

    clatterLfo.connect(clatterLfoGain);
    clatterLfoGain.connect(clatterGain.gain);
    clatterSrc.connect(clatterBp);
    clatterBp.connect(clatterGain);
    clatterGain.connect(ctx.destination);
    clatterSrc.start(now);
    clatterLfo.start(now);
    clatterSrc.stop(now + 2.32);
    clatterLfo.stop(now + 2.32);

    // 3. Famous "Pente na Turbina" Dual-Harmonic VGT Spool Whistle (Piado da Hilux Turbinada!)
    const turbo1 = ctx.createOscillator();
    const turbo2 = ctx.createOscillator();
    const turboBp = ctx.createBiquadFilter();
    const turboGain = ctx.createGain();

    turbo1.type = 'sine';
    turbo2.type = 'triangle';

    // Spools aggressively up on acceleration (0.14s -> 0.90s), then sings down with "pente" whine!
    turbo1.frequency.setValueAtTime(1380, now + 0.12);
    turbo1.frequency.exponentialRampToValueAtTime(4850, now + 0.9);
    turbo1.frequency.exponentialRampToValueAtTime(1750, now + 1.85);
    turbo1.frequency.exponentialRampToValueAtTime(980, now + 2.28);

    // Metallic overtone created by the laser-cut "pente" fin on the turbine outlet
    turbo2.frequency.setValueAtTime(2150, now + 0.12);
    turbo2.frequency.exponentialRampToValueAtTime(6100, now + 0.9);
    turbo2.frequency.exponentialRampToValueAtTime(2420, now + 1.85);
    turbo2.frequency.exponentialRampToValueAtTime(1320, now + 2.28);

    turboBp.type = 'bandpass';
    turboBp.frequency.setValueAtTime(2800, now + 0.12);
    turboBp.frequency.exponentialRampToValueAtTime(5200, now + 0.9);
    turboBp.frequency.exponentialRampToValueAtTime(1900, now + 2.2);
    turboBp.Q.value = 3.2;

    turboGain.gain.setValueAtTime(0.0001, now + 0.12);
    turboGain.gain.linearRampToValueAtTime(0.085, now + 0.55);
    turboGain.gain.linearRampToValueAtTime(0.115, now + 0.9);
    turboGain.gain.exponentialRampToValueAtTime(0.055, now + 1.55);
    turboGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

    turbo1.connect(turboBp);
    turbo2.connect(turboBp);
    turboBp.connect(turboGain);
    turboGain.connect(ctx.destination);
    turbo1.start(now + 0.12);
    turbo2.start(now + 0.12);
    turbo1.stop(now + 2.32);
    turbo2.stop(now + 2.32);

    // 4. Throttle-Lift Turbo Flutter / Espirro ("Tchu-tchu-tchu-uuul!") at t = 0.90s -> 1.72s
    const flutterSrc = ctx.createBufferSource();
    flutterSrc.buffer = noiseBuf;
    const flutterBp = ctx.createBiquadFilter();
    flutterBp.type = 'bandpass';
    flutterBp.frequency.setValueAtTime(3400, now + 0.9);
    flutterBp.frequency.exponentialRampToValueAtTime(1450, now + 1.72);
    flutterBp.Q.value = 9.5; // High-Q whistling surge air resonance

    const flutterGain = ctx.createGain();
    flutterGain.gain.setValueAtTime(0.0001, now + 0.89);

    // 5 crisp chopped compressor-surge pulses right after releasing throttle
    const pulseTimes = [0.91, 1.03, 1.15, 1.29, 1.44];
    pulseTimes.forEach((pt, idx) => {
      const peak = 0.16 * Math.pow(0.76, idx);
      flutterGain.gain.linearRampToValueAtTime(peak, now + pt + 0.02);
      flutterGain.gain.exponentialRampToValueAtTime(0.008, now + pt + 0.095);
    });
    flutterGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.74);

    flutterSrc.connect(flutterBp);
    flutterBp.connect(flutterGain);
    flutterGain.connect(ctx.destination);
    flutterSrc.start(now + 0.89);
    flutterSrc.stop(now + 1.76);
  }

  /** Heavy 4.2s Rocket-Truck / Optimus 3D Cinema Transformation SFX (Pure Mechanical + Rockets + Diesel + Slams) */
  public playTransformSound(toMonster: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. 12-Step Heavy Metallic Transformers FM Shifting Ratchet Cascade
    const ratchetSteps = toMonster
      ? [
          { t: 0.08, f1: 150, f2: 560, modF: 62, dur: 0.18 },
          { t: 0.34, f1: 680, f2: 185, modF: 98, dur: 0.2 },
          { t: 0.62, f1: 210, f2: 840, modF: 86, dur: 0.22 },
          { t: 0.94, f1: 760, f2: 160, modF: 122, dur: 0.24 },
          { t: 1.28, f1: 280, f2: 920, modF: 94, dur: 0.24 },
          { t: 1.62, f1: 860, f2: 140, modF: 130, dur: 0.24 },
          { t: 2.02, f1: 230, f2: 780, modF: 78, dur: 0.24 },
          { t: 2.36, f1: 720, f2: 170, modF: 112, dur: 0.25 },
          { t: 2.72, f1: 310, f2: 940, modF: 90, dur: 0.25 },
          { t: 3.08, f1: 820, f2: 210, modF: 116, dur: 0.24 },
          { t: 3.44, f1: 420, f2: 1080, modF: 74, dur: 0.22 }, // Battle mask snap!
          { t: 3.72, f1: 520, f2: 64, modF: 46, dur: 0.44 },   // Final armor lock!
        ]
      : [
          { t: 0.04, f1: 520, f2: 160, modF: 52, dur: 0.22 },
          { t: 0.36, f1: 840, f2: 230, modF: 96, dur: 0.24 },
          { t: 0.72, f1: 210, f2: 720, modF: 88, dur: 0.24 },
          { t: 1.08, f1: 660, f2: 185, modF: 104, dur: 0.24 },
          { t: 1.48, f1: 250, f2: 610, modF: 74, dur: 0.26 },
          { t: 1.88, f1: 540, f2: 165, modF: 68, dur: 0.28 },
          { t: 2.32, f1: 200, f2: 380, modF: 44, dur: 0.38 },
        ];

    ratchetSteps.forEach((step) => {
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const bp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      carrier.type = 'sawtooth';
      mod.type = 'square';
      mod.frequency.setValueAtTime(step.modF, now + step.t);
      modGain.gain.setValueAtTime(225, now + step.t);

      carrier.frequency.setValueAtTime(step.f1, now + step.t);
      carrier.frequency.exponentialRampToValueAtTime(step.f2, now + step.t + step.dur);

      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((step.f1 + step.f2) * 0.85, now + step.t);
      bp.Q.value = 2.3;

      gain.gain.setValueAtTime(0.001, now + step.t);
      gain.gain.linearRampToValueAtTime(0.24, now + step.t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + step.t + step.dur);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);

      carrier.start(now + step.t);
      mod.start(now + step.t);
      carrier.stop(now + step.t + step.dur + 0.03);
      mod.stop(now + step.t + step.dur + 0.03);
    });

    // 2. Deep 3.0 D-4D Diesel Roar sustaining across transformation
    const totalDur = toMonster ? 4.2 : 3.2;
    const diesel1 = ctx.createOscillator();
    const diesel2 = ctx.createOscillator();
    const dieselFilter = ctx.createBiquadFilter();
    const dieselGain = ctx.createGain();

    diesel1.type = 'sawtooth';
    diesel2.type = 'triangle';
    if (toMonster) {
      diesel1.frequency.setValueAtTime(36, now);
      diesel1.frequency.exponentialRampToValueAtTime(126, now + 0.95);
      diesel1.frequency.exponentialRampToValueAtTime(162, now + 2.8);
      diesel1.frequency.exponentialRampToValueAtTime(48, now + 4.1);

      diesel2.frequency.setValueAtTime(72, now);
      diesel2.frequency.exponentialRampToValueAtTime(252, now + 0.95);
      diesel2.frequency.exponentialRampToValueAtTime(324, now + 2.8);
      diesel2.frequency.exponentialRampToValueAtTime(96, now + 4.1);
    } else {
      diesel1.frequency.setValueAtTime(120, now);
      diesel1.frequency.exponentialRampToValueAtTime(42, now + 3.0);
      diesel2.frequency.setValueAtTime(240, now);
      diesel2.frequency.exponentialRampToValueAtTime(84, now + 3.0);
    }

    dieselFilter.type = 'lowpass';
    dieselFilter.frequency.setValueAtTime(240, now);
    dieselFilter.frequency.linearRampToValueAtTime(920, now + 2.2);
    dieselFilter.frequency.exponentialRampToValueAtTime(240, now + totalDur);
    dieselFilter.Q.value = 3.4;

    dieselGain.gain.setValueAtTime(0.001, now);
    dieselGain.gain.linearRampToValueAtTime(0.24, now + 0.16);
    dieselGain.gain.setValueAtTime(0.22, now + totalDur - 0.9);
    dieselGain.gain.exponentialRampToValueAtTime(0.001, now + totalDur);

    diesel1.connect(dieselFilter);
    diesel2.connect(dieselFilter);
    dieselFilter.connect(dieselGain);
    dieselGain.connect(ctx.destination);
    diesel1.start(now);
    diesel2.start(now);
    diesel1.stop(now + totalDur + 0.05);
    diesel2.stop(now + totalDur + 0.05);

    // 3. Rocket Booster Afterburner Ignition & 37" Tire Skid Roar (0.18s -> 1.85s)
    const bufferSize = Math.floor(ctx.sampleRate * 1.9);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.9;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const rocketFilter = ctx.createBiquadFilter();
    rocketFilter.type = 'bandpass';
    rocketFilter.frequency.setValueAtTime(toMonster ? 540 : 1200, now + 0.15);
    rocketFilter.frequency.exponentialRampToValueAtTime(toMonster ? 2400 : 520, now + 1.25);
    rocketFilter.frequency.exponentialRampToValueAtTime(420, now + 1.9);
    rocketFilter.Q.value = 2.6;

    const rocketGain = ctx.createGain();
    rocketGain.gain.setValueAtTime(0.001, now + 0.14);
    rocketGain.gain.linearRampToValueAtTime(0.25, now + 0.42);
    rocketGain.gain.setValueAtTime(0.2, now + 1.35);
    rocketGain.gain.exponentialRampToValueAtTime(0.001, now + 1.95);

    noise.connect(rocketFilter);
    rocketFilter.connect(rocketGain);
    rocketGain.connect(ctx.destination);
    noise.start(now + 0.14);
    noise.stop(now + 2.0);

    // 4. Twin Heavy Sub-Bass Ground Slams (Knee-Drop Impact @ 1.85s + Final Heroic Lock @ 3.62s)
    if (toMonster) {
      [1.85, 3.62].forEach((slamTime, idx) => {
        const slam = ctx.createOscillator();
        const slamGain = ctx.createGain();
        slam.type = 'sine';
        slam.frequency.setValueAtTime(idx === 0 ? 148 : 165, now + slamTime);
        slam.frequency.exponentialRampToValueAtTime(26, now + slamTime + 0.56);

        slamGain.gain.setValueAtTime(0.001, now + slamTime);
        slamGain.gain.linearRampToValueAtTime(idx === 0 ? 0.38 : 0.42, now + slamTime + 0.03);
        slamGain.gain.exponentialRampToValueAtTime(0.001, now + slamTime + 0.6);

        slam.connect(slamGain);
        slamGain.connect(ctx.destination);
        slam.start(now + slamTime);
        slam.stop(now + slamTime + 0.62);
      });
    }
  }

  /** Monster metallic impact + power-up surge when single-tapped */
  public playMonsterRoarChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.48);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.54);
  }

  /** Subtle Toyota head-unit touch feedback beep */
  public playTouchBeep(high = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 1120 : 780, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Full Toyota Hilux SRV 2013 3.0 D-4D (1KD-FTV) Sequence triggered on Double-Tap:
   * 1) 0.00s - 1.15s: 12V starter solenoid click + heavy 4-cyl diesel compression cranking ("nhê-nhê-nhê-nhê")
   * 2) 1.10s - 2.25s: 3.0L diesel ignition fire-up roar + D-4D common-rail idle rumble
   * 3) 2.22s - 4.05s: Hard diesel acceleration (820 -> 3950 RPM) + pronounced VNT Turbo spool whistle ("pente na turbina")
   * 4) 3.95s - 5.45s: Throttle-lift compressor surge flutter ("tchu-tchu-tchu") & descending turbine whine tail
   */
  public playHiluxStartupAndTurboSequence(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Shared white-noise buffer (5.6s) for diesel injector clatter, intake rush, and turbo flutter
    const noiseLen = Math.floor(ctx.sampleRate * 5.6);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }

    // Soft exhaust waveshaper for authentic stainless 3.0 D-4D diesel bark
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 3.0);
    }
    shaper.curve = curve;

    // =========================================================================
    // STAGE 1 (0.00s - 1.15s): STARTER SOLENOID CLICK + DIESEL CRANKING
    // =========================================================================
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(1650, now);
    clickOsc.frequency.exponentialRampToValueAtTime(240, now + 0.03);
    clickGain.gain.setValueAtTime(0.001, now);
    clickGain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.045);

    // High-torque reduction gear starter motor whine modulated by 4 heavy diesel compression strokes
    const starterWhine = ctx.createOscillator();
    const starterGear = ctx.createOscillator();
    const starterBp = ctx.createBiquadFilter();
    const starterGain = ctx.createGain();
    starterWhine.type = 'sawtooth';
    starterGear.type = 'triangle';
    starterWhine.frequency.setValueAtTime(188, now + 0.05);
    starterGear.frequency.setValueAtTime(376, now + 0.05);

    starterBp.type = 'bandpass';
    starterBp.frequency.setValueAtTime(420, now + 0.05);
    starterBp.Q.value = 2.2;

    starterGain.gain.setValueAtTime(0.001, now + 0.04);

    // 4 heavy compression strokes (nhê - nhê - nhê - nhê)
    const crankBeats = [0.06, 0.31, 0.56, 0.81];
    crankBeats.forEach((beat, idx) => {
      const t0 = now + beat;
      const pitchBoost = idx * 10;
      starterWhine.frequency.setValueAtTime(172 + pitchBoost, t0);
      starterWhine.frequency.linearRampToValueAtTime(228 + pitchBoost, t0 + 0.13);
      starterWhine.frequency.linearRampToValueAtTime(165 + pitchBoost, t0 + 0.23);

      starterGear.frequency.setValueAtTime((172 + pitchBoost) * 2.1, t0);
      starterGear.frequency.linearRampToValueAtTime((228 + pitchBoost) * 2.1, t0 + 0.13);
      starterGear.frequency.linearRampToValueAtTime((165 + pitchBoost) * 2.1, t0 + 0.23);

      starterGain.gain.linearRampToValueAtTime(0.19, t0 + 0.08);
      starterGain.gain.linearRampToValueAtTime(0.065, t0 + 0.22);

      // Low diesel compression thump on each cylinder TDC
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(78, t0 + 0.04);
      thump.frequency.exponentialRampToValueAtTime(34, t0 + 0.21);
      thumpGain.gain.setValueAtTime(0.001, t0 + 0.03);
      thumpGain.gain.linearRampToValueAtTime(0.24, t0 + 0.07);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      thump.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thump.start(t0 + 0.03);
      thump.stop(t0 + 0.23);
    });
    starterGain.gain.exponentialRampToValueAtTime(0.001, now + 1.14);

    starterWhine.connect(starterBp);
    starterGear.connect(starterBp);
    starterBp.connect(starterGain);
    starterGain.connect(ctx.destination);
    starterWhine.start(now + 0.04);
    starterGear.start(now + 0.04);
    starterWhine.stop(now + 1.16);
    starterGear.stop(now + 1.16);

    // =========================================================================
    // STAGE 2 & 3 (1.08s - 5.40s): DIESEL IGNITION CATCH -> IDLE -> HARD REV
    // =========================================================================
    const subOsc = ctx.createOscillator();
    const midOsc = ctx.createOscillator();
    const barkOsc = ctx.createOscillator();
    const exhaustFilter = ctx.createBiquadFilter();
    const exhaustGain = ctx.createGain();

    subOsc.type = 'sawtooth';
    midOsc.type = 'triangle';
    barkOsc.type = 'sawtooth';

    // 4-cyl 3.0L 1KD-FTV firing frequency envelope:
    // Catch burst (1.08->1.36: 22->56Hz) -> Idle (1.75->2.22: 28Hz)
    // -> Hard Acceleration (2.22->3.95: 28->134Hz) -> Drop back to idle (3.95->5.35: 134->29Hz)
    subOsc.frequency.setValueAtTime(22, now + 1.08);
    subOsc.frequency.exponentialRampToValueAtTime(56, now + 1.36);
    subOsc.frequency.exponentialRampToValueAtTime(28, now + 1.82);
    subOsc.frequency.setValueAtTime(28, now + 2.22);
    subOsc.frequency.exponentialRampToValueAtTime(76, now + 2.75);
    subOsc.frequency.exponentialRampToValueAtTime(134, now + 3.92);
    subOsc.frequency.exponentialRampToValueAtTime(54, now + 4.65);
    subOsc.frequency.exponentialRampToValueAtTime(29, now + 5.35);

    midOsc.frequency.setValueAtTime(44, now + 1.08);
    midOsc.frequency.exponentialRampToValueAtTime(112, now + 1.36);
    midOsc.frequency.exponentialRampToValueAtTime(56, now + 1.82);
    midOsc.frequency.setValueAtTime(56, now + 2.22);
    midOsc.frequency.exponentialRampToValueAtTime(152, now + 2.75);
    midOsc.frequency.exponentialRampToValueAtTime(268, now + 3.92);
    midOsc.frequency.exponentialRampToValueAtTime(108, now + 4.65);
    midOsc.frequency.exponentialRampToValueAtTime(58, now + 5.35);

    barkOsc.frequency.setValueAtTime(66, now + 1.08);
    barkOsc.frequency.exponentialRampToValueAtTime(168, now + 1.36);
    barkOsc.frequency.exponentialRampToValueAtTime(84, now + 1.82);
    barkOsc.frequency.setValueAtTime(84, now + 2.22);
    barkOsc.frequency.exponentialRampToValueAtTime(228, now + 2.75);
    barkOsc.frequency.exponentialRampToValueAtTime(402, now + 3.92);
    barkOsc.frequency.exponentialRampToValueAtTime(162, now + 4.65);
    barkOsc.frequency.exponentialRampToValueAtTime(87, now + 5.35);

    exhaustFilter.type = 'lowpass';
    exhaustFilter.frequency.setValueAtTime(190, now + 1.08);
    exhaustFilter.frequency.exponentialRampToValueAtTime(580, now + 1.36);
    exhaustFilter.frequency.exponentialRampToValueAtTime(240, now + 1.9);
    exhaustFilter.frequency.setValueAtTime(250, now + 2.22);
    exhaustFilter.frequency.exponentialRampToValueAtTime(1180, now + 3.9);
    exhaustFilter.frequency.exponentialRampToValueAtTime(340, now + 4.7);
    exhaustFilter.frequency.exponentialRampToValueAtTime(210, now + 5.35);
    exhaustFilter.Q.value = 3.9;

    exhaustGain.gain.setValueAtTime(0.001, now + 1.06);
    exhaustGain.gain.linearRampToValueAtTime(0.32, now + 1.24);
    exhaustGain.gain.linearRampToValueAtTime(0.18, now + 1.85);
    exhaustGain.gain.linearRampToValueAtTime(0.22, now + 2.22);
    exhaustGain.gain.linearRampToValueAtTime(0.36, now + 3.88);
    exhaustGain.gain.exponentialRampToValueAtTime(0.14, now + 4.65);
    exhaustGain.gain.exponentialRampToValueAtTime(0.001, now + 5.42);

    subOsc.connect(shaper);
    midOsc.connect(shaper);
    barkOsc.connect(shaper);
    shaper.connect(exhaustFilter);
    exhaustFilter.connect(exhaustGain);
    exhaustGain.connect(ctx.destination);

    subOsc.start(now + 1.06);
    midOsc.start(now + 1.06);
    barkOsc.start(now + 1.06);
    subOsc.stop(now + 5.46);
    midOsc.stop(now + 5.46);
    barkOsc.stop(now + 5.46);

    // D-4D Common-Rail Diesel Clatter ("taca-taca-taca") synced to firing rate
    const clatterSrc = ctx.createBufferSource();
    clatterSrc.buffer = noiseBuf;
    const clatterBp = ctx.createBiquadFilter();
    clatterBp.type = 'bandpass';
    clatterBp.frequency.setValueAtTime(1600, now + 1.1);
    clatterBp.frequency.linearRampToValueAtTime(1500, now + 2.22);
    clatterBp.frequency.linearRampToValueAtTime(2750, now + 3.9);
    clatterBp.frequency.linearRampToValueAtTime(1450, now + 5.3);
    clatterBp.Q.value = 2.6;

    const clatterLfo = ctx.createOscillator();
    const clatterLfoGain = ctx.createGain();
    const clatterGain = ctx.createGain();
    clatterLfo.type = 'square';
    clatterLfo.frequency.setValueAtTime(48, now + 1.1);
    clatterLfo.frequency.exponentialRampToValueAtTime(28, now + 1.8);
    clatterLfo.frequency.setValueAtTime(28, now + 2.22);
    clatterLfo.frequency.exponentialRampToValueAtTime(124, now + 3.92);
    clatterLfo.frequency.exponentialRampToValueAtTime(29, now + 5.3);
    clatterLfoGain.gain.setValueAtTime(0.045, now + 1.1);

    clatterGain.gain.setValueAtTime(0.001, now + 1.08);
    clatterGain.gain.linearRampToValueAtTime(0.072, now + 1.3);
    clatterGain.gain.linearRampToValueAtTime(0.055, now + 2.2);
    clatterGain.gain.linearRampToValueAtTime(0.092, now + 3.88);
    clatterGain.gain.exponentialRampToValueAtTime(0.001, now + 5.38);

    clatterLfo.connect(clatterLfoGain);
    clatterLfoGain.connect(clatterGain.gain);
    clatterSrc.connect(clatterBp);
    clatterBp.connect(clatterGain);
    clatterGain.connect(ctx.destination);
    clatterSrc.start(now + 1.08);
    clatterLfo.start(now + 1.08);
    clatterSrc.stop(now + 5.42);
    clatterLfo.stop(now + 5.42);

    // =========================================================================
    // STAGE 3 & 4 (2.30s - 5.45s): VNT TURBOCHARGER SPOOL + "PENTE NA TURBINA" + FLUTTER
    // =========================================================================
    const turbo1 = ctx.createOscillator();
    const turbo2 = ctx.createOscillator();
    const turboBp = ctx.createBiquadFilter();
    const turboGain = ctx.createGain();

    turbo1.type = 'sine';
    turbo2.type = 'triangle';

    // Spools aggressively up from 1.35kHz -> 5.75kHz during acceleration, then sings down!
    turbo1.frequency.setValueAtTime(1280, now + 2.28);
    turbo1.frequency.exponentialRampToValueAtTime(3200, now + 3.05);
    turbo1.frequency.exponentialRampToValueAtTime(5650, now + 3.94);
    turbo1.frequency.exponentialRampToValueAtTime(2150, now + 4.85);
    turbo1.frequency.exponentialRampToValueAtTime(1020, now + 5.42);

    // Metallic overtone from VNT turbine vanes / "pente na turbina"
    turbo2.frequency.setValueAtTime(1980, now + 2.28);
    turbo2.frequency.exponentialRampToValueAtTime(4450, now + 3.05);
    turbo2.frequency.exponentialRampToValueAtTime(6850, now + 3.94);
    turbo2.frequency.exponentialRampToValueAtTime(2820, now + 4.85);
    turbo2.frequency.exponentialRampToValueAtTime(1380, now + 5.42);

    turboBp.type = 'bandpass';
    turboBp.frequency.setValueAtTime(2400, now + 2.28);
    turboBp.frequency.exponentialRampToValueAtTime(5600, now + 3.94);
    turboBp.frequency.exponentialRampToValueAtTime(1850, now + 5.38);
    turboBp.Q.value = 3.0;

    turboGain.gain.setValueAtTime(0.0001, now + 2.28);
    turboGain.gain.linearRampToValueAtTime(0.095, now + 3.05);
    turboGain.gain.linearRampToValueAtTime(0.145, now + 3.92);
    turboGain.gain.exponentialRampToValueAtTime(0.068, now + 4.65);
    turboGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.44);

    turbo1.connect(turboBp);
    turbo2.connect(turboBp);
    turboBp.connect(turboGain);
    turboGain.connect(ctx.destination);
    turbo1.start(now + 2.28);
    turbo2.start(now + 2.28);
    turbo1.stop(now + 5.46);
    turbo2.stop(now + 5.46);

    // High-pressure turbo intake air whoosh (2.45s -> 4.10s)
    const rushSrc = ctx.createBufferSource();
    rushSrc.buffer = noiseBuf;
    const rushBp = ctx.createBiquadFilter();
    rushBp.type = 'bandpass';
    rushBp.frequency.setValueAtTime(1800, now + 2.45);
    rushBp.frequency.exponentialRampToValueAtTime(4600, now + 3.94);
    rushBp.frequency.exponentialRampToValueAtTime(1600, now + 4.5);
    rushBp.Q.value = 4.2;

    const rushGain = ctx.createGain();
    rushGain.gain.setValueAtTime(0.0001, now + 2.45);
    rushGain.gain.linearRampToValueAtTime(0.075, now + 3.85);
    rushGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.55);

    rushSrc.connect(rushBp);
    rushBp.connect(rushGain);
    rushGain.connect(ctx.destination);
    rushSrc.start(now + 2.45);
    rushSrc.stop(now + 4.6);

    // Throttle-Lift Turbo Flutter / Espirro ("Pshhh-tchu-tchu-tchu-uuul!") at t = 3.94s -> 5.05s
    const flutterSrc = ctx.createBufferSource();
    flutterSrc.buffer = noiseBuf;
    const flutterBp = ctx.createBiquadFilter();
    flutterBp.type = 'bandpass';
    flutterBp.frequency.setValueAtTime(3850, now + 3.94);
    flutterBp.frequency.exponentialRampToValueAtTime(1450, now + 5.02);
    flutterBp.Q.value = 9.8;

    const flutterGain = ctx.createGain();
    flutterGain.gain.setValueAtTime(0.0001, now + 3.92);

    const pulseTimes = [3.96, 4.1, 4.24, 4.4, 4.58, 4.76];
    pulseTimes.forEach((pt, idx) => {
      const peak = 0.2 * Math.pow(0.76, idx);
      flutterGain.gain.linearRampToValueAtTime(peak, now + pt + 0.022);
      flutterGain.gain.exponentialRampToValueAtTime(0.009, now + pt + 0.11);
    });
    flutterGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.06);

    flutterSrc.connect(flutterBp);
    flutterBp.connect(flutterGain);
    flutterGain.connect(ctx.destination);
    flutterSrc.start(now + 3.92);
    flutterSrc.stop(now + 5.1);
  }

  /** Authentic Toyota dashboard hazard flasher relay mechanical click ("tic-tac") */
  public playHazardRelayTick(onBeat: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(onBeat ? 1480 : 1080, now);
    osc.frequency.exponentialRampToValueAtTime(onBeat ? 620 : 440, now + 0.016);

    bp.type = 'bandpass';
    bp.frequency.value = onBeat ? 1400 : 1020;
    bp.Q.value = 2.0;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(onBeat ? 0.055 : 0.04, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.026);
  }

  /** Overheat warning beep (> 105°C) */
  public playOverheatWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.18].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(980, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }
}

export const audioEngine = new HiluxAudioEngine();
