import { describe, expect, it } from "vitest";
import { RescueOperationsAgent } from "../lib/rescueAgent";
import type { Result } from "../lib/pipeline";

describe("Survivor-Sense RescueOperationsAgent", () => {
  it("triggers CRITICAL_SURVIVOR on rhythmic distress taps", () => {
    const agent = new RescueOperationsAgent("TEST-SECTOR");
    const mockResult: Result = {
      rawLogMel: [],
      filteredLogMel: [],
      label: "tap_knock",
      confidence: 0.85,
      rangeM: 1.4,
      periodicity: 0.9,
      rms: 0.05,
      soundCount: 3,
      isSosCandidate: true,
      snrDb: 18.2
    };

    const directive = agent.evaluate(mockResult, 0.01, [], null);
    expect(directive.triage).toBe("CRITICAL_SURVIVOR");
    expect(directive.pulseCountSummary).toContain("3 pulses");
  });

  it("triggers STRUCTURAL_HAZARD on excessive accelerometer vibration", () => {
    const agent = new RescueOperationsAgent("TEST-SECTOR");
    const mockResult: Result = {
      rawLogMel: [],
      filteredLogMel: [],
      label: "rubble_settling",
      confidence: 0.4,
      rangeM: null,
      periodicity: 0.1,
      rms: 0.12,
      soundCount: 0,
      isSosCandidate: false,
      snrDb: -2.0
    };

    const directive = agent.evaluate(mockResult, 0.09, [], null);
    expect(directive.triage).toBe("STRUCTURAL_HAZARD");
    expect(directive.actionRequired).toContain("Debris movement detected");
  });

  it("exports valid INSARAG format incident log", () => {
    const agent = new RescueOperationsAgent("SECTOR-OMEGA");
    const mockResult: Result = {
      rawLogMel: [],
      filteredLogMel: [],
      label: "tap_knock",
      confidence: 0.9,
      rangeM: 1.2,
      periodicity: 0.88,
      rms: 0.04,
      soundCount: 3,
      isSosCandidate: true,
      snrDb: 22.5
    };

    const directive = agent.evaluate(mockResult, 0.01, [], null);
    agent.logIncident(mockResult, 0.01, directive);

    const report = agent.exportInsaragReport();
    expect(report).toContain("INSARAG / FEMA");
    expect(report).toContain("SECTOR-OMEGA");
    expect(report).toContain("CRITICAL_SURVIVOR");
    expect(report).toContain("TAP_KNOCK");
  });
});
