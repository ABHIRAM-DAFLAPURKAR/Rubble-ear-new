import { describe, expect, it } from "vitest";
import { cardinalFromBearing, estimateBearing, predictSurvivorBearing } from "../lib/localize";

describe("Direction of Arrival & Bearing Estimation", () => {
  it("computes accurate compass bearings and cardinal headings", () => {
    // Directly North: origin (2, 2), target (2, 0)
    const north = estimateBearing({ x: 2, y: 2 }, { x: 2, y: 0 });
    expect(north.degrees).toBe(0);
    expect(north.cardinal).toBe("N");

    // Directly East: origin (2, 2), target (4, 2)
    const east = estimateBearing({ x: 2, y: 2 }, { x: 4, y: 2 });
    expect(east.degrees).toBe(90);
    expect(east.cardinal).toBe("E");

    // Directly South: origin (2, 2), target (2, 4)
    const south = estimateBearing({ x: 2, y: 2 }, { x: 2, y: 4 });
    expect(south.degrees).toBe(180);
    expect(south.cardinal).toBe("S");

    // North-East: origin (0, 2), target (2, 0)
    const ne = estimateBearing({ x: 0, y: 2 }, { x: 2, y: 0 });
    expect(ne.degrees).toBe(45);
    expect(ne.cardinal).toBe("NE");
  });

  it("predicts survivor bearing from disambiguated probe readings", () => {
    // True source at (3.0, 3.0).
    // Readings at (1.5, 3.0), (3.0, 1.5), and (4.5, 3.0) all at distance 1.5m
    const readings = [
      { x: 1.5, y: 3.0, d: 1.5, w: 1 },
      { x: 3.0, y: 1.5, d: 1.5, w: 1 },
      { x: 4.5, y: 3.0, d: 1.5, w: 1 }
    ];

    const bearing = predictSurvivorBearing(readings, { x: 1.5, y: 3.0 }, 60, 6);
    expect(bearing).not.toBeNull();
    // From (1.5, 3.0) to (3.0, 3.0) is due East (90°)
    expect(bearing!.cardinal).toBe("E");
    expect(bearing!.distance).toBeCloseTo(1.5, 1);
  });

  it("predicts survivor bearing in 20m sector", () => {
    // True source at (10.0, 10.0). Readings at (6.0, 10.0), (10.0, 6.0), (14.0, 10.0) with distance 4.0m
    const readings = [
      { x: 6.0, y: 10.0, d: 4.0, w: 1 },
      { x: 10.0, y: 6.0, d: 4.0, w: 1 },
      { x: 14.0, y: 10.0, d: 4.0, w: 1 }
    ];
    const bearing = predictSurvivorBearing(readings, { x: 6.0, y: 10.0 }, 60, 20);
    expect(bearing).not.toBeNull();
    expect(bearing!.cardinal).toBe("E");
    expect(bearing!.distance).toBeCloseTo(4.0, 0);
  });
});
