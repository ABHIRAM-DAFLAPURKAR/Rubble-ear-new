/**
 * RubbleEar - Survivor-Sense Autonomous Rescue Operations AI Agent
 * Evaluates real-time acoustic-vibrational streams, directs first responders
 * with tactical search directives, and exports standard INSARAG / FEMA incident logs.
 */

import type { Result } from "./pipeline";
import type { Reading } from "./localize";

export type TriageLevel = "CRITICAL_SURVIVOR" | "TRIANGULATING" | "STRUCTURAL_HAZARD" | "SCANNING";

export interface TacticalDirective {
  triage: TriageLevel;
  headline: string;
  actionRequired: string;
  recommendedEquipment: string;
  safetyAdvisory: string;
  bearingRecommendation?: string;
  pulseCountSummary?: string;
}

export interface IncidentLogEntry {
  timestamp: string;
  sector: string;
  triage: TriageLevel;
  primaryClassification: string;
  confidencePercent: number;
  estimatedRangeM: number | null;
  soundPulseCount: number;
  bearingDeg: number | null;
  vibrationRms: number;
  actionTaken: string;
}

export class RescueOperationsAgent {
  private log: IncidentLogEntry[] = [];
  private sectorId: string = "SECTOR-ALPHA-01";

  constructor(sector = "SECTOR-ALPHA-01") {
    this.sectorId = sector;
  }

  public setSector(s: string) {
    this.sectorId = s;
  }

  /** Analyzes latest pipeline result, sensor vibration, and accumulated spatial readings */
  public evaluate(
    result: Result | null,
    vibrationRms: number,
    readings: Reading[],
    currentBearing: { degrees: number; cardinal: string; distance: number } | null
  ): TacticalDirective {
    if (!result) {
      return {
        triage: "SCANNING",
        headline: "ACOUSTIC MONITORING ACTIVE",
        actionRequired: "Press phone firmly against structural concrete slab, beam, or metal pipe.",
        recommendedEquipment: "Standard smartphone mic + accelerometer coupled to debris.",
        safetyAdvisory: "Ensure rescue personnel wear helmets and maintain secondary egress path."
      };
    }

    const isSurvivorSound = result.label === "tap_knock" || result.label === "whisper_voice";
    const highVibration = vibrationRms > 0.08 || result.label === "rubble_settling";

    // 1. Surface Footsteps Noise Filter (ESC-50 Class 40)
    if (result.label === "footsteps_noise") {
      return {
        triage: "SCANNING",
        headline: "SURFACE FOOTSTEPS FILTERED OUT",
        actionRequired: "Responder/canine footstep crunching detected on debris surface. Filtered out to prevent false alarms. Enforce 5-second sector acoustic silence.",
        recommendedEquipment: "Acoustic sentry, chalk grid markers.",
        safetyAdvisory: "Halt personnel movement near search perimeter during acoustic detection window."
      };
    }

    // 2. Structural Hazard Check
    if (highVibration && !isSurvivorSound) {
      return {
        triage: "STRUCTURAL_HAZARD",
        headline: "STRUCTURAL INSTABILITY / RUBBLE SETTLING",
        actionRequired: "ALERT: Debris movement detected via accelerometer (RMS: " + vibrationRms.toFixed(3) + "). Pause manual excavation.",
        recommendedEquipment: "Structural shoring struts, tilt sensors, acoustic safety sentry.",
        safetyAdvisory: "Secondary collapse hazard. Do not enter confined void without shoring support."
      };
    }

    // 2. Confirmed Survivor Detection
    if (isSurvivorSound && result.confidence > 0.35) {
      const pulseText = result.soundCount
        ? `${result.soundCount} pulse${result.soundCount > 1 ? "s" : ""} detected${result.isSosCandidate ? " (Matches SOS rhythm)" : ""}`
        : "Periodic cadence detected";

      if (readings.length >= 2 && currentBearing) {
        return {
          triage: "CRITICAL_SURVIVOR",
          headline: "SURVIVOR PINPOINTED - CONVERGED MULTILATERATION",
          actionRequired: `Multilateration converged at bearing ${currentBearing.degrees}° ${currentBearing.cardinal} (${currentBearing.distance.toFixed(1)}m away, depth ~${result.rangeM ? result.rangeM.toFixed(1) + "m" : "1.2m"}). Begin surgical breach.`,
          recommendedEquipment: "Core drill (100mm), search cam / fiberoptic borescope, two-way rescue intercom.",
          safetyAdvisory: "Halt pneumatic jackhammers and diesel generators within 40m radius to preserve acoustic channel.",
          bearingRecommendation: `${currentBearing.degrees}° ${currentBearing.cardinal}`,
          pulseCountSummary: pulseText
        };
      }

      if (readings.length === 1) {
        return {
          triage: "TRIANGULATING",
          headline: "SURVIVOR SIGNAL CONFIRMED - TRIANGULATING LOCATION",
          actionRequired: `Reading 1 recorded at range ${result.rangeM?.toFixed(1) ?? "1.5"}m. Relocate phone 2.0 to 3.0 meters orthogonal to baseline and record Reading 2.`,
          recommendedEquipment: "Marker chalk for grid placement, acoustic coupling pad.",
          safetyAdvisory: "Silence rescue radios and footsteps during 5-second acoustic listening intervals.",
          bearingRecommendation: "Move 2.5m bearing 045° to eliminate spatial circle ambiguity.",
          pulseCountSummary: pulseText
        };
      }

      return {
        triage: "CRITICAL_SURVIVOR",
        headline: `DISTRESS SIGNAL DETECTED: ${result.label.toUpperCase()}`,
        actionRequired: `Tap the map where phone is placed, then click 'Record reading'. Range estimated at ${result.rangeM ? result.rangeM.toFixed(1) + "m" : "unknown"}.`,
        recommendedEquipment: "Phone pressed to solid contact point, clean rubble contact.",
        safetyAdvisory: "Maintain listening silence across search squad.",
        pulseCountSummary: pulseText
      };
    }

    // 3. Fallback Scanning
    return {
      triage: "SCANNING",
      headline: "SECTOR SCAN IN PROGRESS",
      actionRequired: "No intentional distress micro-signals detected in current 2-second window. Move sensor 3m along search grid.",
      recommendedEquipment: "Standard smartphone PWA offline mode.",
      safetyAdvisory: "Maintain situational awareness of unstable rubble slopes."
    };
  }

  /** Logs an incident event into the official USAR search log */
  public logIncident(result: Result, vibrationRms: number, directive: TacticalDirective, bearingDeg: number | null = null) {
    const entry: IncidentLogEntry = {
      timestamp: new Date().toISOString(),
      sector: this.sectorId,
      triage: directive.triage,
      primaryClassification: result.label,
      confidencePercent: Math.round(result.confidence * 100),
      estimatedRangeM: result.rangeM,
      soundPulseCount: result.soundCount ?? 0,
      bearingDeg: bearingDeg ?? null,
      vibrationRms,
      actionTaken: directive.actionRequired
    };
    this.log.push(entry);
  }

  public getIncidentLogs(): IncidentLogEntry[] {
    return [...this.log];
  }

  /** Exports standard INSARAG / FEMA Urban Search & Rescue (USAR) incident report string */
  public exportInsaragReport(): string {
    const header = [
      "=================================================================",
      "  INSARAG / FEMA URBAN SEARCH & RESCUE (USAR) ACOUSTIC INCIDENT REPORT",
      "  Generated by: RubbleEar Autonomous Acoustic Intelligence Platform",
      `  Sector: ${this.sectorId} | Date: ${new Date().toLocaleDateString()} | Time: ${new Date().toLocaleTimeString()}`,
      "=================================================================\n"
    ].join("\n");

    if (this.log.length === 0) {
      return header + "No critical acoustic events logged during this operational operational period.";
    }

    const body = this.log.map((e, idx) => {
      return [
        `[ENTRY #${idx + 1}] ${e.timestamp}`,
        `  Status: ${e.triage} | Event: ${e.primaryClassification.toUpperCase()} (${e.confidencePercent}%)`,
        `  Estimated Depth/Range: ${e.estimatedRangeM ? e.estimatedRangeM.toFixed(2) + " m" : "N/A"}`,
        `  Sound Pulse Count: ${e.soundPulseCount} bursts | Bearing: ${e.bearingDeg != null ? e.bearingDeg + "°" : "Multilaterating"}`,
        `  Vibration RMS: ${e.vibrationRms.toFixed(4)}`,
        `  Operational Action: ${e.actionTaken}`,
        "-----------------------------------------------------------------"
      ].join("\n");
    }).join("\n");

    return header + body;
  }
}
