"use client";
import { useEffect, useRef } from "react";

interface SoundHeatmapProps {
  frames: Float64Array[];
  title: string;
  badge?: string;
  badgeColor?: string;
}

/**
 * High-resolution Time-Frequency Sound Heatmap.
 * Maps 64 mel-bands across rolling time frames using a thermo-energy colormap.
 */
export function SoundHeatmap({ frames, title, badge, badgeColor = "#40c4ff" }: SoundHeatmapProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c || frames.length === 0) return;
    const ctx = c.getContext("2d")!;
    const T = frames.length, M = frames[0].length;
    const w = c.width, h = c.height;

    let lo = Infinity, hi = -Infinity;
    for (const f of frames) {
      for (let m = 0; m < M; m++) {
        if (f[m] < lo) lo = f[m];
        if (f[m] > hi) hi = f[m];
      }
    }

    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const melIdx = M - 1 - Math.floor((y / h) * M);
      for (let x = 0; x < w; x++) {
        const timeIdx = Math.floor((x / w) * T);
        const v = frames[timeIdx][melIdx];
        const u = Math.max(0, Math.min(1, (v - lo) / (hi - lo + 1e-9)));
        const o = (y * w + x) * 4;

        // Thermo-fire colormap: Dark Navy -> Purple -> Crimson -> Warm Orange -> Bright Yellow
        let r = 0, g = 0, b = 0;
        if (u < 0.25) {
          const t = u / 0.25;
          r = Math.floor(20 * t);
          g = Math.floor(15 * t);
          b = Math.floor(50 + 120 * t);
        } else if (u < 0.5) {
          const t = (u - 0.25) / 0.25;
          r = Math.floor(20 + 160 * t);
          g = Math.floor(15 + 20 * t);
          b = Math.floor(170 - 70 * t);
        } else if (u < 0.75) {
          const t = (u - 0.5) / 0.25;
          r = Math.floor(180 + 75 * t);
          g = Math.floor(35 + 130 * t);
          b = Math.floor(100 * (1 - t));
        } else {
          const t = (u - 0.75) / 0.25;
          r = 255;
          g = Math.floor(165 + 90 * t);
          b = Math.floor(180 * t);
        }

        img.data[o] = r;
        img.data[o + 1] = g;
        img.data[o + 2] = b;
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Overlay frequency grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((p) => {
      ctx.beginPath();
      ctx.moveTo(0, h * p);
      ctx.lineTo(w, h * p);
      ctx.stroke();
    });
  }, [frames]);

  return (
    <figure style={{ margin: 0, display: "grid", gap: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <figcaption style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: "#eceff1", textTransform: "uppercase" }}>
          {title}
        </figcaption>
        {badge && (
          <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 4, background: "rgba(255,255,255,0.08)", color: badgeColor, fontWeight: 700 }}>
            {badge}
          </span>
        )}
      </div>
      <div style={{ position: "relative" }}>
        <canvas
          ref={ref}
          width={320}
          height={110}
          style={{ width: "100%", height: "auto", borderRadius: 6, background: "#0a0e14", border: "1px solid #1f2b38", display: "block" }}
          aria-label={title}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#78909c", marginTop: 2 }}>
          <span>0s</span>
          <span>Rolling 2.0s Time Window (64 Mel-Bands, 20Hz–8kHz)</span>
          <span>2.0s</span>
        </div>
      </div>
    </figure>
  );
}
