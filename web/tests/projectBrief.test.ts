import { describe, expect, it } from "vitest";
import { FIELD_WORKFLOW, PROJECT_LIMITATIONS, PROJECT_TARGETS } from "../lib/projectBrief";

describe("project brief", () => {
  it("keeps the operational workflow in the right field order", () => {
    expect(FIELD_WORKFLOW.map((step) => step.title)).toEqual([
      "Couple phone to structure",
      "Listen and classify",
      "Record multiple positions",
    ]);
  });

  it("labels goals and prototype limitations honestly", () => {
    expect(PROJECT_TARGETS.every((target) => target.status === "Development target")).toBe(true);
    expect(PROJECT_LIMITATIONS).toContain("A single phone estimates relative range; two or more readings are required to localize a likely source.");
  });
});
