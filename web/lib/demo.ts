/**
 * Browser-side synthetic source so the demo works with no mic (judges, CI, desktop).
 * Supports automatic timeline cycling ("auto") or explicit sound generation:
 *  - Intentional distress taps (including SOS 3-burst cadence)
 *  - Faint human whispers with speech resonance formants
 *  - Responder footsteps on rubble/glass/timber (ESC-50 class 40) - filtered out to prevent false alarms
 *  - Aperiodic rubble settling / structural grinding
 *  - Heavy machinery / diesel generator background drone
 */
export interface DemoOptions {
  taps?: boolean;
  depthM: number;
  mode?: "auto" | "taps" | "whisper" | "footsteps" | "settling" | "machinery";
}

export function demoSeconds(startS: number, seconds: number, sr: number, opts: DemoOptions): Float32Array {
  const n = Math.floor(seconds * sr);
  const x = new Float32Array(n);
  let seed = 12345 + Math.floor(startS * 1000);
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

  // Physical attenuation model: Eq. 13 A(d) = A0 * exp(-alpha * d) / d^2
  const gain = (Math.exp(-0.6 * opts.depthM) / Math.max(opts.depthM, 0.3) ** 2) * 0.25;

  for (let i = 0; i < n; i++) {
    const t = startS + i / sr;

    // Determine active acoustic event (if 'auto', cycle through authentic disaster sequence)
    let activeMode = opts.mode || (opts.taps ? "taps" : "machinery");
    if (activeMode === "auto") {
      const cycleT = t % 24; // 24-second continuous disaster sequence
      if (cycleT < 3.5) {
        activeMode = "machinery";
      } else if (cycleT < 9.5) {
        activeMode = "taps"; // Survivor tapping
      } else if (cycleT < 13.5) {
        activeMode = "footsteps"; // Walking on surface
      } else if (cycleT < 19.5) {
        activeMode = "whisper"; // Faint survivor whisper
      } else {
        activeMode = "settling"; // Rubble debris shifting
      }
    }

    let v = 0.03 * rnd();

    // Constant background generator hum (60 Hz + 7 harmonics)
    for (let k = 1; k <= 8; k++) {
      v += (0.1 / k) * Math.sin(2 * Math.PI * 60 * k * t);
    }

    if (activeMode === "taps") {
      // 100 BPM tapping (0.6s period)
      const ph = t % 0.6;
      if (ph < 0.08) {
        v += gain * Math.sin(2 * Math.PI * 920 * ph) * Math.exp(-65 * ph);
      }
    } else if (activeMode === "whisper") {
      // Faint human whisper: modulated turbulent breath airflow through vocal tract formants (F1: 750Hz, F2: 1700Hz, F3: 2600Hz)
      const speechCycle = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.75 * t);
      const whisperGain = Math.max(0.14, gain * 2.8);
      const f1 = Math.sin(2 * Math.PI * 750 * t);
      const f2 = Math.sin(2 * Math.PI * 1700 * t);
      const f3 = Math.sin(2 * Math.PI * 2600 * t);
      const vocalFormants = 0.5 * f1 + 0.35 * f2 + 0.15 * f3;
      v += (0.6 * rnd() + 0.4 * vocalFormants) * whisperGain * speechCycle;
    } else if (activeMode === "footsteps") {
      // Surface responder footsteps (ESC-50 class 40): low-frequency heel-strike thud + debris crunch
      const stepPhase = t % 0.85;
      if (stepPhase < 0.12) {
        const thud = Math.sin(2 * Math.PI * 90 * stepPhase) * Math.exp(-35 * stepPhase);
        const crunch = rnd() * 0.35 * Math.exp(-25 * stepPhase);
        v += 0.22 * (thud + crunch);
      }
    } else if (activeMode === "settling") {
      // Aperiodic rubble settling: sudden grinding burst and decay
      const burstPhase = t % 2.5;
      if (burstPhase < 0.4) {
        v += 0.18 * rnd() * Math.exp(-6 * burstPhase) * (1 + 0.5 * Math.sin(2 * Math.PI * 120 * burstPhase));
      }
    }

    x[i] = v;
  }
  return x;
}
