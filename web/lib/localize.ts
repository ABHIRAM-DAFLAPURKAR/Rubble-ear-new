/** Honest localisation: one phone gives RANGE only. X/Y come from ring-intersection of readings taken
 * at several user-marked positions (multilateration heatmap). Units: metres. */
export interface Reading { x: number; y: number; d: number; w?: number }

export function ringHeatmap(readings: Reading[], size: number, extent: number, sigma = 1.0): Float64Array {
  const g = new Float64Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const px = ((i + 0.5) / size) * extent, py = ((j + 0.5) / size) * extent;
    let s = 0;
    for (const r of readings) {
      const dist = Math.hypot(px - r.x, py - r.y);
      s += (r.w ?? 1) * Math.exp(-((dist - r.d) ** 2) / (2 * sigma * sigma));
    }
    g[j * size + i] = s;
  }
  return g;
}
export function argmaxCell(g: Float64Array, size: number, extent: number) {
  let b = 0; for (let k = 1; k < g.length; k++) if (g[k] > g[b]) b = k;
  return { x: ((b % size) + 0.5) / size * extent, y: (Math.floor(b / size) + 0.5) / size * extent };
}

const CARDINALS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

export function cardinalFromBearing(deg: number): string {
  const norm = ((deg % 360) + 360) % 360;
  const idx = Math.round(norm / 22.5) % 16;
  return CARDINALS[idx];
}

/** Computes compass bearing in degrees (0 = North, 90 = East, 180 = South, 270 = West)
 * where in a 2D map: +X is East, and -Y is North. */
export function estimateBearing(origin: { x: number; y: number }, target: { x: number; y: number }): {
  degrees: number;
  cardinal: string;
  distance: number;
  rad: number;
} {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const distance = Math.hypot(dx, dy);
  // Math.atan2(dx, -dy): angle from North vector (0, -1) clockwise
  let rad = Math.atan2(dx, -dy);
  let degrees = (rad * 180) / Math.PI;
  if (degrees < 0) degrees += 360;
  return {
    degrees: Math.round(degrees),
    cardinal: cardinalFromBearing(degrees),
    distance,
    rad
  };
}

/** Predicts bearing towards survivor source based on readings history & multilateral epicenter */
export function predictSurvivorBearing(
  readings: Reading[],
  currentPos: { x: number; y: number } | null,
  size = 60,
  extent = 20
): { degrees: number; cardinal: string; distance: number; epicenter: { x: number; y: number } } | null {
  if (readings.length < 2) return null;
  const g = ringHeatmap(readings, size, extent);
  const epicenter = argmaxCell(g, size, extent);
  const origin = currentPos ?? readings[readings.length - 1];
  const b = estimateBearing(origin, epicenter);
  return {
    degrees: b.degrees,
    cardinal: b.cardinal,
    distance: b.distance,
    epicenter
  };
}

