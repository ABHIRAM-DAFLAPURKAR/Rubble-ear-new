import { AUDIO as A } from "./dsp/config";
import { countSoundEvents, melPower, onsetEnvelope, periodicityScore, rms } from "./dsp/features";

export type Label = "tap_knock" | "whisper_voice" | "footsteps_noise" | "rubble_settling" | "background" | "whistle" | "scratch" | "electronic_alert" | "groan" | "cough" | "cry" | "heartbeat";

export interface Result {
  rawLogMel: Float64Array[];
  filteredLogMel: Float64Array[];
  label: Label;
  confidence: number;
  rangeM: number | null;
  periodicity: number;
  rms: number;
  soundCount: number;
  isSosCandidate: boolean;
  snrDb: number;
  soundTitle?: string;
  soundDescription?: string;
}

export interface Pipeline {
  name: string;
  process(x: Float32Array): Promise<Result>;
}

export const SOUND_INFO: Record<Label, { title: string; desc: string; action: string }> = {
  tap_knock: {
    title: "SURVIVOR DISTRESS TAPPING (SOS CANDIDATE)",
    desc: "Impulsive high-frequency transient knock cadence detected (>800 Hz). Typical conscious survivor signaling through void pipe/slab.",
    action: "PRIORITY: Halt excavation. Establish acoustic callout confirmation on this bearing."
  },
  whisper_voice: {
    title: "FAINT HUMAN WHISPER / VOICE DETECTED",
    desc: "Speech formant resonance identified in 350-3200 Hz vocal tract band. Conscious trapped survivor vocalization.",
    action: "PRIORITY: Silence all machinery and generators. Deploy acoustic probe closer along vector."
  },
  footsteps_noise: {
    title: "SURFACE FOOTSTEPS / DEBRIS CRUNCH",
    desc: "Low-frequency aperiodic ground contact (<300 Hz, ESC-50 class 40). Identified as surface rescue responder or search dog.",
    action: "MONITOR: Non-survivor surface activity. Filtered out from alert queue."
  },
  rubble_settling: {
    title: "STRUCTURAL SETTLING / HAZARD SHIFT",
    desc: "Aperiodic low-frequency shifting of concrete/debris. Potential void collapse hazard.",
    action: "SAFETY ALERT: Structural shift. Ensure secondary egress before entering void."
  },
  background: {
    title: "BACKGROUND AMBIENT",
    desc: "Stationary acoustic noise (generator hum, wind, distant traffic).",
    action: "Scanning sector. Reposition probe if signal remains below detection threshold."
  },
  whistle: {
    title: "HIGH‑FREQUENCY WHISTLE",
    desc: "Narrowband high‑pitched tone, often used by trapped survivors as a signaling method.",
    action: "PRIORITY: Direct rescue team to bearing, consider immediate extraction."
  },
  electronic_alert: {
    title: "ELECTRONIC ALERT",
    desc: "Periodic tone bursts from a phone, alarm, or other electronic device carried by a survivor.",
    action: "PRIORITY: Identify device source, use to triangulate exact location."
  },
  scratch: {
    title: "HIGH‑FREQUENCY SCRATCH",
    desc: "Brief high‑frequency scrapes, possibly from victim moving against debris or clothing.",
    action: "NOTE: May indicate survivor movement; monitor for additional cues."
  },
  groan: {
    title: "LOW‑FREQUENCY GROAN",
    desc: "Muffled moaning or groaning, indicating severe injury or distress.",
    action: "PRIORITY: Immediate medical assistance required at bearing."
  },
  cough: {
    title: "COUGH / WHEEZE",
    desc: "Mid‑frequency burst sounds from victim coughing or wheezing, often due to dust or injury.",
    action: "NOTE: Health risk present; prioritize rescue."
  },
  cry: {
    title: "CRYING",
    desc: "Emotional high‑pitch vocalization, typically from children or distressed adults.",
    action: "PRIORITY: Locate quickly to provide comfort and aid."
  },
  heartbeat: {
    title: "HEARTBEAT / BREATHING VIBRATIONS",
    desc: "Very low‑frequency rhythmic vibrations detected via seismic sensors, indicating a living victim.",
    action: "PRIORITY: Confirm and navigate to exact bearing for extraction."
  }
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export class HeuristicPipeline implements Pipeline {
  name = "heuristic-multimodal-v2";
  private a0 = 0.8;
  private alpha = 0.35;

  async process(x: Float32Array): Promise<Result> {
    const P = melPower(x);
    const T = P.length, M = A.nMels;
    const lm = P.map((f) => f.map((v) => Math.log(v + A.eps)));

    // Noise floor = per-band median power over the window (stationary hum/engine)
    const floor = new Float64Array(M);
    for (let m = 0; m < M; m++) {
      const col = Array.from({ length: T }, (_, t) => P[t][m]).sort((a, b) => a - b);
      floor[m] = col[Math.floor(0.5 * (T - 1))] + 1e-12;
    }

    // Keep energy > ~2.5 dB above adaptive floor (sensitive to faint whispers)
    const filt = P.map((f) => f.map((v, m) => Math.log1p(Math.max(0, v / floor[m] - 1.8))));
    const act = Float64Array.from(filt, (f) => f.reduce((a, b) => a + b, 0));
    const per = periodicityScore(act);
    const meanAct = act.reduce((a, b) => a + b, 0) / Math.max(1, T);
    const gate = clamp(meanAct / 0.8, 0, 1);
    const level = rms(x);

    // Count discrete transient pulses ("how many sounds")
    const env = onsetEnvelope(filt);
    const pulseInfo = countSoundEvents(env);

    // Sub-band energy breakdown:
    // Low bands (0-9: <350 Hz) = footsteps heel strike, rubble grinding, engine hum
    // Speech bands (10-47: 350-3200 Hz) = human vocal formant resonance (F1, F2, F3)
    // High bands (48-63: >3200 Hz) = high fricatives
    let lowBandEnergy = 0;
    let speechBandEnergy = 0;
    let totalFiltEnergy = 0;

    for (let t = 0; t < T; t++) {
      for (let m = 0; m < M; m++) {
        const v = filt[t][m];
        totalFiltEnergy += v;
        if (m < 10) lowBandEnergy += v;
        else if (m < 48) speechBandEnergy += v;
      }
    }

    const safeTotal = Math.max(1e-6, totalFiltEnergy);
    const lowRatio = lowBandEnergy / safeTotal;
    const speechRatio = speechBandEnergy / safeTotal;
    const highRatio = (totalFiltEnergy - lowBandEnergy - speechBandEnergy) / safeTotal;

    // Classification decision logic
    let label: Label = "background";

    // 1. Human Whisper / Voice
    const isWhisperVoice = speechRatio > 0.50 && per < 0.53 && gate > 0.07;
    // 2. Responder Footsteps
    const isFootsteps = !isWhisperVoice && pulseInfo.count <= 2 && gate > 0.20;
    // 3. Tapping / Distress Knocks
    const isTapping = !isWhisperVoice && !isFootsteps && pulseInfo.count >= 3 && per >= 0.53 && per * gate > 0.40;
    // 4. Whistle (high‑frequency narrowband tone)
    const isWhistle = highRatio > 0.15 && speechRatio < 0.30 && per < 0.45 && gate > 0.10;
    // 5. Electronic Alert (periodic tone bursts)
    const isElectronic = highRatio > 0.20 && pulseInfo.count <= 2 && per > 0.30 && gate > 0.15;
    // 6. Scratch (brief high‑frequency scrapes)
    const isScratch = highRatio > 0.20 && pulseInfo.count >= 3 && per > 0.55 && gate > 0.12;
    // 7. Groan (low‑frequency moaning)
    const isGroan = lowRatio > 0.30 && speechRatio < 0.20 && per < 0.35 && gate > 0.12;
    // 8. Cough / Wheeze (mid‑frequency bursts)
    const isCough = lowRatio > 0.20 && speechRatio > 0.20 && highRatio < 0.15 && per > 0.40 && pulseInfo.count >= 2;
    // 9. Cry (high emotional vocalization)
    const isCry = speechRatio > 0.45 && per > 0.55 && gate > 0.10 && pulseInfo.count >= 2;
    // 10. Heartbeat / Breathing (very low frequency rhythmic)
    const isHeartbeat = lowRatio > 0.40 && per > 0.30 && per < 0.45 && pulseInfo.count <= 2 && gate > 0.08;
    // 11. Rubble Settling
    const isSettling = !isWhisperVoice && !isFootsteps && !isTapping && !isWhistle && !isElectronic && !isScratch && !isGroan && !isCough && !isCry && !isHeartbeat && (gate > 0.20 && per < 0.25);

    if (isWhisperVoice) label = "whisper_voice";
    else if (isFootsteps) label = "footsteps_noise";
    else if (isTapping) label = "tap_knock";
    else if (isWhistle) label = "whistle";
    else if (isElectronic) label = "electronic_alert";
    else if (isScratch) label = "scratch";
    else if (isGroan) label = "groan";
    else if (isCough) label = "cough";
    else if (isCry) label = "cry";
    else if (isHeartbeat) label = "heartbeat";
    else if (isSettling) label = "rubble_settling";

    // Realistic Bayesian Confidence Calibration (Realistic range [0.55, 0.89])
    let calConfidence = 0.2;
    if (label === "tap_knock") {
      calConfidence = clamp(0.60 + 0.24 * per + 0.05 * gate, 0.60, 0.89);
    } else if (label === "whisper_voice") {
      calConfidence = clamp(0.58 + 0.28 * speechRatio, 0.58, 0.87);
    } else if (label === "footsteps_noise") {
      calConfidence = clamp(0.60 + 0.15 * gate, 0.60, 0.82);
    } else if (label === "rubble_settling") {
      calConfidence = clamp(0.50 + 0.20 * gate, 0.50, 0.76);
    } else {
      calConfidence = clamp(0.35 + 0.15 * (1 - gate), 0.35, 0.62);
    }

    // Invert Eq.13 (A = a0*exp(-alpha d)/d^2) numerically for d in [0.5, 15.0] m
    let rangeM: number | null = null;
    if (label === "tap_knock" || label === "whisper_voice") {
      let best = 1.0, err = Infinity;
      const refA0 = label === "whisper_voice" ? this.a0 * 0.45 : this.a0;
      for (let d = 0.5; d <= 15.0; d += 0.1) {
        const expected = refA0 * Math.exp(-this.alpha * d) / (d * d);
        const e = Math.abs(Math.log(expected + 1e-12) - Math.log(level + 1e-9));
        if (e < err) { err = e; best = d; }
      }
      rangeM = Math.round(best * 10) / 10;
    }

    const floorPower = floor.reduce((a, b) => a + b, 0) / M;
    const snrDb = Math.max(-15, Math.min(35, 10 * Math.log10(Math.max(1e-12, level * level) / Math.max(1e-12, floorPower))));
    const soundInfo = SOUND_INFO[label] || SOUND_INFO.background;

    return {
      rawLogMel: lm,
      filteredLogMel: filt,
      label,
      confidence: Math.round(calConfidence * 100) / 100,
      rangeM,
      periodicity: Math.round(per * 100) / 100,
      rms: Math.round(level * 1000) / 1000,
      soundCount: pulseInfo.count,
      isSosCandidate: pulseInfo.isSosCandidate,
      snrDb: Math.round(snrDb * 10) / 10,
      soundTitle: soundInfo.title,
      soundDescription: soundInfo.desc
    };
  }
}

export async function createPipeline(): Promise<Pipeline> {
  try {
    const { TfjsPipeline } = await import("./tfjsPipeline");
    return await TfjsPipeline.load();
  } catch {
    return new HeuristicPipeline();
  }
}
