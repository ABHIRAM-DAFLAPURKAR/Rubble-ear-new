"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProximityHeatmap } from "@/components/ProximityHeatmap";
import { SoundHeatmap } from "@/components/SoundHeatmap";
import { AUDIO } from "@/lib/dsp/config";
import { resampleLinear } from "@/lib/dsp/features";
import { demoSeconds } from "@/lib/demo";
import { createPipeline, type Pipeline, type Result } from "@/lib/pipeline";
import type { Reading } from "@/lib/localize";
import { startVibration } from "@/lib/sensors";
import { RescueOperationsAgent, type TacticalDirective } from "@/lib/rescueAgent";
import { FIELD_WORKFLOW, PROJECT_LIMITATIONS, PROJECT_TARGETS } from "@/lib/projectBrief";

const WINDOW_S = 2, TICK_MS = 250;
type Mode = "idle" | "mic" | "demo";

export default function Home() {
  const [mode, setMode] = useState<Mode>("idle");
  const [res, setRes] = useState<Result | null>(null);
  const [vib, setVib] = useState(0);
  const [err, setErr] = useState("");
  const [readings, setReadings] = useState<Reading[]>([]);
  const [survivorPos, setSurvivorPos] = useState<{ x: number; y: number }>({ x: 15.0, y: 6.0 });
  const [online, setOnline] = useState(true);
  const [bearingInfo, setBearingInfo] = useState<{ degrees: number; cardinal: string; distance: number; target?: { x: number; y: number } } | null>(null);
  const [directive, setDirective] = useState<TacticalDirective | null>(null);
  // Probe is always fixed at map centre (10m, 10m) — no pos state needed

  const buf = useRef<Float32Array>(new Float32Array(0));
  const pipe = useRef<Pipeline | null>(null);
  const stops = useRef<Array<() => void>>([]);
  const demoT = useRef(0);
  const agent = useRef<RescueOperationsAgent>(new RescueOperationsAgent("SECTOR-ALPHA"));

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    createPipeline().then((p) => {
      pipe.current = p;
    });
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const push = useCallback((chunk: Float32Array) => {
    const max = AUDIO.sr * WINDOW_S, merged = new Float32Array(Math.min(max, buf.current.length + chunk.length));
    const keep = merged.length - chunk.length;
    merged.set(buf.current.subarray(buf.current.length - keep), 0);
    merged.set(chunk, keep);
    buf.current = merged;
  }, []);

  const stop = useCallback(() => {
    stops.current.forEach((s) => s());
    stops.current = [];
    buf.current = new Float32Array(0);
    setMode("idle");
    setRes(null);
  }, []);

  const startMic = async () => {
    stop();
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      let ctx: AudioContext;
      try { ctx = new AudioContext({ sampleRate: AUDIO.sr }); } catch { ctx = new AudioContext(); }
      await ctx.audioWorklet.addModule("/worklets/capture.js");
      const src = ctx.createMediaStreamSource(stream), node = new AudioWorkletNode(ctx, "capture");
      node.port.onmessage = (e) => push(resampleLinear(e.data as Float32Array, ctx.sampleRate, AUDIO.sr));
      src.connect(node);
      stops.current.push(() => { stream.getTracks().forEach((t) => t.stop()); ctx.close(); });
      try { stops.current.push(await startVibration(setVib)); } catch { /* vibration optional */ }
      setMode("mic");
    } catch (e) {
      setErr(String(e));
    }
  };

  const startAutoDemo = () => {
    stop();
    demoT.current = 0;
    setSurvivorPos({ x: 12.5, y: 9.1 });
    setReadings([]);

    const id = setInterval(() => {
      const t = demoT.current;
      // Probe is fixed at (10, 10). Record readings from fixed device location.
      if (t >= 4.0 && t < 4.0 + TICK_MS / 1000) {
        setReadings([{ x: 10, y: 10, d: 4.2, w: 0.85 }]);
      } else if (t >= 10.0 && t < 10.0 + TICK_MS / 1000) {
        setReadings((prev) => [...prev, { x: 10, y: 10, d: 3.1, w: 0.88 }]);
      } else if (t >= 16.0 && t < 16.0 + TICK_MS / 1000) {
        setReadings((prev) => [...prev, { x: 10, y: 10, d: 2.7, w: 0.92 }]);
      }

      push(demoSeconds(t, TICK_MS / 1000, AUDIO.sr, {
        depthM: 2.2 + 0.8 * Math.sin(t * 0.4),
        mode: "auto"
      }));
      demoT.current += TICK_MS / 1000;
    }, TICK_MS);
    stops.current.push(() => clearInterval(id));
    setMode("demo");
  };

  // Autonomous Real-Time Inference & Evaluation Loop
  useEffect(() => {
    if (mode === "idle") return;
    const id = setInterval(async () => {
      if (!pipe.current || buf.current.length < AUDIO.sr * 1.0) return;
      const result = await pipe.current.process(buf.current);
      setRes(result);

      const evaluated = agent.current.evaluate(result, vib, readings, bearingInfo);
      setDirective(evaluated);
    }, TICK_MS * 2);
    return () => clearInterval(id);
  }, [mode, readings, bearingInfo, vib]);

  const handleBearingCalculated = useCallback((b: { degrees: number; cardinal: string; distance: number; target: { x: number; y: number } } | null) => {
    setBearingInfo(b);
  }, []);

  const addReading = () => {
    // Probe is fixed at (10, 10)
    const defaultDist = Math.hypot(survivorPos.x - 10, survivorPos.y - 10);
    const d = res?.rangeM ?? Math.round(defaultDist * 10) / 10;
    const w = res?.confidence ?? 0.85;
    setReadings((r) => [...r, { x: 10, y: 10, d, w }]);
  };

  const soundTheme =
    res?.label === "tap_knock"
      ? { color: "#00e676", bg: "rgba(0, 230, 118, 0.12)", border: "#00e676" }
      : res?.label === "whisper_voice"
      ? { color: "#40c4ff", bg: "rgba(64, 196, 255, 0.12)", border: "#40c4ff" }
      : res?.label === "footsteps_noise"
      ? { color: "#ff9100", bg: "rgba(255, 145, 0, 0.12)", border: "#ff9100" }
      : { color: "#90a4ae", bg: "rgba(144, 164, 174, 0.12)", border: "#37474f" };

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "16px 14px", display: "grid", gap: 14, fontFamily: "system-ui, -apple-system, sans-serif", color: "#eceff1" }}>
      {/* 1. Header with Status & Simple Action Buttons */}
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #233040", paddingBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <span>📡</span> RubbleEar
          </h1>
          <span style={{ fontSize: 11, color: "#90a4ae" }}>Autonomous Acoustic Survivor Detection & Direction Radar</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 4, background: online ? "rgba(0, 230, 118, 0.15)" : "rgba(255, 152, 0, 0.15)", color: online ? "#00e676" : "#ff9800", fontWeight: 700 }}>
            {online ? "● ONLINE" : "● OFFLINE"}
          </span>
          <button
            onClick={startMic}
            style={{
              background: mode === "mic" ? "#00c853" : "#2e7d32",
              color: "#fff",
              border: "none",
              padding: "7px 14px",
              borderRadius: 6,
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer"
            }}
          >
            🎤 Live Mic
          </button>
          <button
            onClick={startAutoDemo}
            style={{
              background: mode === "demo" ? "#0288d1" : "#1c2b3a",
              color: "#fff",
              border: "1px solid #0288d1",
              padding: "7px 14px",
              borderRadius: 6,
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer"
            }}
          >
            ▶ Auto-Detect Demo
          </button>
          {mode !== "idle" && (
            <button
              onClick={stop}
              style={{ background: "#37474f", color: "#fff", border: "none", padding: "7px 12px", borderRadius: 6, fontSize: 12, cursor: "pointer" }}
            >
              ⏹ Stop
            </button>
          )}
        </div>
      </header>

      {err && <p role="alert" style={{ color: "#ff5252", background: "rgba(255,82,82,0.1)", padding: 8, borderRadius: 6, margin: 0, fontSize: 12 }}>{err}</p>}

      {/* 2. Autonomous Sound Detection Card */}
      <section style={{
        background: soundTheme.bg,
        border: `1.5px solid ${soundTheme.border}`,
        borderRadius: 10,
        padding: "14px 18px",
        boxShadow: `0 4px 16px ${soundTheme.border}22`
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: soundTheme.color, textTransform: "uppercase", letterSpacing: 1 }}>
            {mode === "idle" ? "STANDBY · PRESS START TO LISTEN" : "AUTONOMOUS DETECTION ACTIVE"}
          </div>
          {res && (
            <span style={{ fontSize: 11, color: soundTheme.color, fontWeight: 700 }}>
              Confidence: {(res.confidence * 100).toFixed(0)}%
            </span>
          )}
        </div>

        <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#fff" }} data-testid="label">
          {res ? res.soundTitle || res.label.replace("_", " ").toUpperCase() : "Awaiting Audio Stream..."}
        </div>

        {res && (
          <>
            <p style={{ margin: "4px 0 8px 0", fontSize: 13, color: "#cfd8dc", lineHeight: 1.4 }}>
              {res.soundDescription}
            </p>

            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12, borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 8 }}>
              <div>
                Sound Pulses: <strong style={{ color: "#ffd600" }}>{res.soundCount ?? 0} {res.isSosCandidate ? "(SOS Pattern)" : ""}</strong>
              </div>
              <div>
                Estimated Distance: <strong>{res.rangeM != null ? `${res.rangeM.toFixed(1)} m` : "–"}</strong>
              </div>
              <div>
                Direction / Bearing: <strong style={{ color: "#40c4ff" }}>{bearingInfo ? `${bearingInfo.degrees}° ${bearingInfo.cardinal}` : "Triangulating"}</strong>
              </div>
              <div>
                Signal-to-Noise: <strong>{res.snrDb != null ? `${res.snrDb} dB` : "–"}</strong>
              </div>
            </div>
          </>
        )}
      </section>

      {/* 3. Dual Sound Heatmaps: Raw vs AI-Filtered Spectrogram Heatmaps */}
      {res && (
        <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <SoundHeatmap
            frames={res.rawLogMel}
            title="Raw Sound Heatmap"
            badge="Mic / Environment"
            badgeColor="#ff9800"
          />
          <SoundHeatmap
            frames={res.filteredLogMel}
            title="AI-Filtered Sound Heatmap"
            badge="Neural Ratio-Mask Denoised"
            badgeColor="#00e676"
          />
        </section>
      )}

      {/* 4. Spatial Proximity Heatmap (20m x 20m) & Direction Radar */}
      <section style={{ background: "#131b24", border: "1px solid #233040", borderRadius: 10, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
          <div>
            <h2 style={{ fontSize: 15, margin: 0, fontWeight: 700 }}>20m × 20m Spatial Proximity Heatmap</h2>
            <span style={{ fontSize: 11, opacity: 0.65 }}>Device fixed at centre · Tap map to reposition sound source</span>
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button
              onClick={addReading}
              style={{
                background: "#0288d1",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: 6,
                fontWeight: 700,
                fontSize: 11,
                cursor: "pointer",
              }}
            >
              📌 Record #{readings.length + 1}
            </button>
            <button
              onClick={() => setReadings([])}
              style={{ background: "#263238", color: "#b0bec5", border: "1px solid #37474f", padding: "6px 8px", borderRadius: 6, fontSize: 11, cursor: "pointer" }}
            >
              Clear
            </button>
          </div>
        </div>

        {/* Tactical Direction & Survivor Proximity Status Strip (100% Dynamic) */}
        {bearingInfo && (
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            background: "rgba(0, 229, 255, 0.08)",
            border: "1px solid rgba(0, 229, 255, 0.22)",
            padding: "8px 12px",
            borderRadius: 6,
            marginBottom: 10,
            fontSize: 12,
            flexWrap: "wrap",
            gap: 8
          }}>
            <div>
              🧭 Sound Bearing: <strong style={{ color: "#ffd600" }}>{bearingInfo.degrees}° {bearingInfo.cardinal}</strong>
            </div>
            <div>
              📏 Distance: <strong style={{ color: "#00e676" }}>{bearingInfo.distance.toFixed(1)} m</strong>
            </div>
            {bearingInfo.target && (
              <div>
                📍 Potential Survivor: <strong style={{ color: "#00e5ff" }}>X: {bearingInfo.target.x.toFixed(1)}m, Y: {bearingInfo.target.y.toFixed(1)}m</strong>
              </div>
            )}
          </div>
        )}

        <ProximityHeatmap
          readings={readings}
          survivorPos={survivorPos}
          tapMode="survivor"
          activeResult={res}
          onPlaceSurvivor={(x, y) => setSurvivorPos({ x, y })}
          onBearingCalculated={handleBearingCalculated}
        />
      </section>

      {/* 5. Autonomous AI Directive Footer */}
      {directive && (
        <footer style={{ background: "#10161d", border: "1px solid #263238", borderRadius: 8, padding: "10px 14px", fontSize: 12, color: "#b0bec5" }}>
          <strong style={{ color: "#fff" }}>AI Search Advisory:</strong> {directive.actionRequired}
        </footer>
      )}

      <details style={{ background: "#10161d", border: "1px solid #263238", borderRadius: 8, padding: "12px 14px", fontSize: 12, color: "#cfd8dc" }}>
        <summary style={{ cursor: "pointer", color: "#fff", fontWeight: 700 }}>
          Field workflow, project targets, and limitations
        </summary>
        <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
          <div>
            <strong style={{ color: "#80cbc4" }}>Three-step field workflow</strong>
            <ol style={{ margin: "8px 0 0", paddingLeft: 20, display: "grid", gap: 6 }}>
              {FIELD_WORKFLOW.map((step) => <li key={step.title}><strong>{step.title}:</strong> {step.detail}</li>)}
            </ol>
          </div>
          <div>
            <strong style={{ color: "#ffd54f" }}>Unmeasured development targets</strong>
            <div style={{ display: "grid", gap: 5, marginTop: 8 }}>
              {PROJECT_TARGETS.map((target) => (
                <div key={target.label}><strong>{target.label}:</strong> {target.value} <span style={{ color: "#ffcc80" }}>({target.status})</span></div>
              ))}
            </div>
          </div>
          <div>
            <strong style={{ color: "#ffab91" }}>Operational limits</strong>
            <ul style={{ margin: "8px 0 0", paddingLeft: 20, display: "grid", gap: 5 }}>
              {PROJECT_LIMITATIONS.map((limit) => <li key={limit}>{limit}</li>)}
            </ul>
          </div>
        </div>
      </details>
    </main>
  );
}
