"use client";
import { useEffect, useRef, useCallback } from "react";
import { argmaxCell, estimateBearing, ringHeatmap, type Reading } from "@/lib/localize";
import type { Result } from "@/lib/pipeline";

export const EXTENT_M = 20, SIZE = 60;

// Probe is ALWAYS locked to map center (10m, 10m)
const PROBE_X = 10.0, PROBE_Y = 10.0;

const CARDINALS = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
function cardinalFromDeg(deg: number) {
  const n = ((deg % 360) + 360) % 360;
  return CARDINALS[Math.round(n / 22.5) % 16];
}

interface ProximityHeatmapProps {
  readings: Reading[];
  survivorPos?: { x: number; y: number };
  tapMode?: "probe" | "survivor";
  activeResult?: Result | null;
  onPlaceProbe?: (x: number, y: number) => void;
  onPlaceSurvivor?: (x: number, y: number) => void;
  onBearingCalculated?: (bearing: { degrees: number; cardinal: string; distance: number; target: { x: number; y: number } } | null) => void;
}

export function ProximityHeatmap({
  readings,
  survivorPos = { x: 15.0, y: 6.0 },
  tapMode = "survivor",
  activeResult,
  onPlaceSurvivor,
  onBearingCalculated,
}: ProximityHeatmapProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const sweepAngleRef = useRef<number>(0);       // current rotating radar sweep angle (radians)
  const lockFramesRef = useRef<number>(0);        // frames before sweep re-locks to target
  const lastBearingRef = useRef<string>("");
  const bearingCallbackRef = useRef(onBearingCalculated);
  bearingCallbackRef.current = onBearingCalculated;

  // Keep prop refs stable so RAF loop always reads latest values
  const readingsRef = useRef(readings);
  readingsRef.current = readings;
  const survivorPosRef = useRef(survivorPos);
  survivorPosRef.current = survivorPos;
  const activeResultRef = useRef(activeResult);
  activeResultRef.current = activeResult;

  const draw = useCallback((ts: number) => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const W = c.width, H = c.height;

    const readings = readingsRef.current;
    const survivorPos = survivorPosRef.current;
    const activeResult = activeResultRef.current;

    // ── Centre pixel = probe fixed position ──────────────────────────────────
    const cx = W / 2, cy = H / 2;
    const scale = W / EXTENT_M;    // pixels per metre

    // ── Target resolution ────────────────────────────────────────────────────
    let targetCoords = { ...survivorPos };
    let targetType: "CONFIRMED" | "POTENTIAL" = "POTENTIAL";
    if (readings.length >= 2) {
      const g = ringHeatmap(readings, SIZE, EXTENT_M, 1.2);
      targetCoords = argmaxCell(g, SIZE, EXTENT_M);
      targetType = "CONFIRMED";
    }

    // Convert target from map-coords to canvas pixels relative to probe-centre
    const tdx = (targetCoords.x - PROBE_X) * scale;
    const tdy = (targetCoords.y - PROBE_Y) * scale;
    const tx = cx + tdx;
    const ty = cy + tdy;
    const targetBearingRad = Math.atan2(tdy, tdx);  // canvas angle to target

    // ── Bearing & distance (real metres) ─────────────────────────────────────
    const b = estimateBearing({ x: PROBE_X, y: PROBE_Y }, targetCoords);
    const distM = b.distance;

    // ── 1. Background ─────────────────────────────────────────────────────────
    ctx.fillStyle = "#080c12";
    ctx.fillRect(0, 0, W, H);

    // ── 2. Grid lines (every 5 m = every 5*scale px) ─────────────────────────
    ctx.strokeStyle = "#141e2b";
    ctx.lineWidth = 1;
    for (let m = 5; m < EXTENT_M; m += 5) {
      const p = m * scale;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(W, p); ctx.stroke();
    }

    // ── 3. Concentric range rings centred on probe ────────────────────────────
    [3, 6, 10, 15].forEach((r) => {
      const rPx = r * scale;
      ctx.strokeStyle = r <= 6
        ? "rgba(255,255,255,0.10)"
        : "rgba(255,255,255,0.05)";
      ctx.lineWidth = r === 10 ? 1.5 : 1;
      ctx.beginPath(); ctx.arc(cx, cy, rPx, 0, Math.PI * 2); ctx.stroke();
      // Distance labels at top of each ring
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.font = "9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${r}m`, cx, cy - rPx + 12);
    });

    // ── 4. Cardinal compass labels ────────────────────────────────────────────
    ctx.fillStyle = "rgba(100,181,246,0.75)";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("N 0°",  cx,       14);
    ctx.fillText("S 180°", cx,       H - 5);
    ctx.textAlign = "left";
    ctx.fillText("W 270°", 4,       cy + 4);
    ctx.textAlign = "right";
    ctx.fillText("E 90°",  W - 4,   cy + 4);
    ctx.textAlign = "left";

    // ── 5. Rotating radar sweep ───────────────────────────────────────────────
    // Speed: when scan finds target, decelerate and lock. Otherwise sweep at ~30°/s.
    const angleDiff = ((targetBearingRad - sweepAngleRef.current) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    const FAR_ENOUGH = Math.abs(angleDiff) > 0.08;

    if (lockFramesRef.current > 0) {
      lockFramesRef.current--;
      // Stay locked, tiny wobble ±2°
      sweepAngleRef.current = targetBearingRad + 0.035 * Math.sin(ts * 0.005);
    } else if (FAR_ENOUGH) {
      // Accelerate toward target
      sweepAngleRef.current += angleDiff * 0.045;
    } else {
      // Snap lock
      sweepAngleRef.current = targetBearingRad;
      lockFramesRef.current = 90; // hold for ~1.5s
    }

    const sweep = sweepAngleRef.current;
    const sweepDegLive = (((sweep * 180 / Math.PI) % 360) + 360) % 360;

    // Sweep tail (trailing glow wedge)
    const tailArc = Math.PI / 4; // 45° tail
    // Fallback: radial-gradient sector
    for (let i = 0; i < 8; i++) {
      const frac = i / 8;
      const a1 = sweep - tailArc * (1 - frac);
      const a2 = sweep - tailArc * (1 - frac - 1 / 8);
      ctx.fillStyle = `rgba(0,230,118,${0.09 * frac})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, W * 0.72, a1, a2);
      ctx.closePath();
      ctx.fill();
    }

    // Leading bright sweep line
    const sweepLen = W * 0.72;
    ctx.strokeStyle = "rgba(0,255,120,0.80)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + sweepLen * Math.cos(sweep), cy + sweepLen * Math.sin(sweep));
    ctx.stroke();

    // Sweep angle label at tip
    const tipX = cx + (sweepLen - 18) * Math.cos(sweep);
    const tipY = cy + (sweepLen - 18) * Math.sin(sweep);
    ctx.fillStyle = "rgba(0,255,120,0.9)";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${sweepDegLive.toFixed(0)}° ${cardinalFromDeg(sweepDegLive)}`, tipX, tipY);
    ctx.textAlign = "left";

    // ── 6. Acoustic heat halo around survivor ─────────────────────────────────
    if (readings.length > 0) {
      const g = ringHeatmap(readings, SIZE, EXTENT_M, 1.2);
      const mx = Math.max(...g, 1e-9);
      const px = W / SIZE;
      for (let j = 0; j < SIZE; j++) {
        for (let i = 0; i < SIZE; i++) {
          const u = g[j * SIZE + i] / mx;
          if (u > 0.08) {
            ctx.fillStyle = `rgba(255,${Math.floor(190 * (1 - u))},${Math.floor(20 * (1 - u))},${u * 0.80})`;
            ctx.fillRect(i * px, j * px, px, px);
          }
        }
      }
      readings.forEach((r, idx) => {
        const rX = cx + (r.x - PROBE_X) * scale;
        const rY = cy + (r.y - PROBE_Y) * scale;
        const rPx = r.d * scale;
        ctx.strokeStyle = "rgba(64,196,255,0.4)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(rX, rY, rPx, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#00b0ff";
        ctx.beginPath(); ctx.arc(rX, rY, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 9px monospace";
        ctx.fillText(`P${idx + 1}`, rX + 6, rY - 3);
      });
    } else {
      const heatR = Math.min(distM * 0.55 + 2.5, 9) * scale;
      const grad = ctx.createRadialGradient(tx, ty, 0, tx, ty, heatR);
      grad.addColorStop(0.00, "rgba(255, 40, 0, 0.72)");
      grad.addColorStop(0.22, "rgba(255,100, 0, 0.50)");
      grad.addColorStop(0.50, "rgba(255,175, 0, 0.22)");
      grad.addColorStop(0.78, "rgba(255,215, 0, 0.07)");
      grad.addColorStop(1.00, "rgba(255,215, 0, 0.00)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(tx, ty, heatR, 0, Math.PI * 2); ctx.fill();
    }

    // ── 7. Direction vector from probe to survivor ────────────────────────────
    const distPx = Math.hypot(tx - cx, ty - cy);
    const vecAngle = Math.atan2(ty - cy, tx - cx);

    if (distPx > 10) {
      // Dashed connection line
      ctx.strokeStyle = "#ffd600";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead
      const aLen = Math.min(13, Math.max(6, distPx * 0.25));
      ctx.fillStyle = "#ffd600";
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - aLen * Math.cos(vecAngle - Math.PI / 6), ty - aLen * Math.sin(vecAngle - Math.PI / 6));
      ctx.lineTo(tx - aLen * Math.cos(vecAngle + Math.PI / 6), ty - aLen * Math.sin(vecAngle + Math.PI / 6));
      ctx.closePath(); ctx.fill();
    }

    // Distance & bearing tag on midpoint of vector
    if (distPx > 60) {
      const mx2 = (cx + tx) / 2, my2 = (cy + ty) / 2;
      const tag = `${distM.toFixed(1)}m · ${b.cardinal} ${b.degrees}°`;
      ctx.font = "bold 10px monospace";
      const tw = ctx.measureText(tag).width + 14;
      ctx.fillStyle = "rgba(8,12,20,0.92)";
      ctx.strokeStyle = "#ffd600";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(mx2 - tw / 2, my2 - 11, tw, 22, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd600";
      ctx.textAlign = "center";
      ctx.fillText(tag, mx2, my2 + 4);
      ctx.textAlign = "left";
    }

    // ── 8. Sound-wave ripples from survivor (animated) ────────────────────────
    const ripplePhase = (ts * 0.0012) % 1;
    [0, 0.33, 0.66].forEach((offset) => {
      const p = (ripplePhase + offset) % 1;
      const rr = 10 + p * 32;
      ctx.strokeStyle = `rgba(255,214,0,${0.55 * (1 - p)})`;
      ctx.lineWidth = 1.5 * (1 - p);
      ctx.beginPath();
      ctx.arc(tx, ty, rr, vecAngle + Math.PI - 0.65, vecAngle + Math.PI + 0.65);
      ctx.stroke();
    });

    // ── 9. Survivor beacon (pulsing) ─────────────────────────────────────────
    const pulse = 0.5 + 0.5 * Math.sin(ts * 0.004);
    const tColor = targetType === "CONFIRMED" ? "#00e676" : "#00e5ff";
    // Outer pulsing ring
    ctx.strokeStyle = tColor;
    ctx.lineWidth = 2 + pulse;
    ctx.globalAlpha = 0.4 + 0.6 * pulse;
    ctx.beginPath(); ctx.arc(tx, ty, 14 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    // Core dot
    ctx.fillStyle = targetType === "CONFIRMED" ? "rgba(0,230,118,0.7)" : "rgba(0,229,255,0.7)";
    ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tColor;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.stroke();

    // Survivor label (smart offset)
    const labelOffX = tx > W * 0.72 ? -18 : 18;
    const labelAlign = labelOffX < 0 ? "right" : "left";
    const tLabel = targetType === "CONFIRMED" ? "🎯 SURVIVOR" : "📍 POTENTIAL";
    ctx.fillStyle = tColor;
    ctx.font = "bold 10px monospace";
    ctx.textAlign = labelAlign;
    ctx.fillText(tLabel, tx + labelOffX, ty - 4);
    ctx.fillStyle = "rgba(255,255,255,0.80)";
    ctx.font = "9px monospace";
    ctx.fillText(`X:${targetCoords.x.toFixed(1)} Y:${targetCoords.y.toFixed(1)}m`, tx + labelOffX, ty + 7);
    ctx.textAlign = "left";

    // ── 10. Fixed Probe crosshair at canvas centre ────────────────────────────
    ctx.strokeStyle = "#ff9100";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy); ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14);
    ctx.stroke();
    // Inner dot
    ctx.fillStyle = "#ff9100";
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    // Probe label below
    ctx.fillStyle = "#ff9100";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("📡 DEVICE", cx, cy + 24);
    ctx.textAlign = "left";

    // ── 11. Live angle arc drawn from probe toward sweep + target ─────────────
    // Arc from North (top = -π/2) to current sweep angle, showing live degrees
    const northRad = -Math.PI / 2;
    const arcR = 32;
    ctx.strokeStyle = "rgba(0,255,120,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Arc goes clockwise from north to sweep
    const arcEnd = northRad + (sweepDegLive * Math.PI / 180);
    ctx.arc(cx, cy, arcR, northRad, arcEnd);
    ctx.stroke();
    // Live angle text near arc
    const arcLabelAngle = northRad + (sweepDegLive * Math.PI / 360); // midpoint
    ctx.fillStyle = "rgba(0,255,120,0.9)";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${sweepDegLive.toFixed(0)}°`, cx + 48 * Math.cos(arcLabelAngle), cy + 48 * Math.sin(arcLabelAngle));
    ctx.textAlign = "left";

    // ── 12. HUD info card (bottom-left of canvas) ─────────────────────────────
    const cardW = 218, cardH = 66;
    const cardX = 8, cardY = H - cardH - 8;
    ctx.fillStyle = "rgba(6,10,18,0.93)";
    ctx.strokeStyle = tColor;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, cardH, 6); ctx.fill(); ctx.stroke();

    ctx.fillStyle = tColor;
    ctx.font = "bold 10px monospace";
    ctx.fillText(targetType === "CONFIRMED" ? "● SURVIVOR LOCKED" : "● SCANNING FOR SURVIVOR", cardX + 8, cardY + 16);

    ctx.fillStyle = "#ffffff";
    ctx.font = "10px monospace";
    ctx.fillText(`Bearing: ${b.degrees}° ${b.cardinal}`, cardX + 8, cardY + 30);
    ctx.fillText(`Distance: ${distM.toFixed(1)} m`, cardX + 8, cardY + 43);
    ctx.fillText(`Scan Angle: ${sweepDegLive.toFixed(1)}°  ${cardinalFromDeg(sweepDegLive)}`, cardX + 8, cardY + 56);

    // ── 13. Push bearing to parent ────────────────────────────────────────────
    const sig = `${b.degrees}_${b.cardinal}_${distM.toFixed(1)}_${targetCoords.x.toFixed(1)}_${targetCoords.y.toFixed(1)}`;
    if (bearingCallbackRef.current && lastBearingRef.current !== sig) {
      lastBearingRef.current = sig;
      bearingCallbackRef.current({ degrees: b.degrees, cardinal: b.cardinal, distance: distM, target: targetCoords });
    }

    rafRef.current = requestAnimationFrame(draw);
  }, []); // stable — reads from refs

  useEffect(() => {
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 480, margin: "0 auto" }}>
      <canvas
        ref={ref}
        width={420}
        height={420}
        aria-label="20m × 20m live radar — device fixed at centre"
        style={{
          width: "100%",
          borderRadius: 10,
          border: "1px solid #1e3248",
          boxShadow: "0 4px 24px rgba(0,0,0,0.75)",
          cursor: tapMode === "survivor" ? "crosshair" : "default",
          touchAction: "none",
        }}
        onClick={(e) => {
          if (tapMode !== "survivor" || !onPlaceSurvivor) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width);
          const ny = ((e.clientY - rect.top) / rect.height);
          // Convert from canvas fraction → map metres (probe at centre = 10m,10m)
          const mapX = PROBE_X + (nx - 0.5) * EXTENT_M;
          const mapY = PROBE_Y + (ny - 0.5) * EXTENT_M;
          onPlaceSurvivor(
            Math.max(0.5, Math.min(EXTENT_M - 0.5, Math.round(mapX * 10) / 10)),
            Math.max(0.5, Math.min(EXTENT_M - 0.5, Math.round(mapY * 10) / 10)),
          );
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.7, marginTop: 5 }}>
        <span>📡 Device fixed at sector centre (10m, 10m)</span>
        <span>{tapMode === "survivor" ? "📍 Tap to reposition sound source" : "Live scan active"}</span>
      </div>
    </div>
  );
}
