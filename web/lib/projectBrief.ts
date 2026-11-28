export const FIELD_WORKFLOW = [
  {
    title: "Couple phone to structure",
    detail: "Press the phone firmly against a beam, pipe, or slab, then start the microphone. Motion sensing is used when the browser allows it.",
  },
  {
    title: "Listen and classify",
    detail: "The on-device pipeline compares raw and filtered sound energy to identify taps, voices, machinery, or structural settling.",
  },
  {
    title: "Record multiple positions",
    detail: "Move to another contact point and record again. The heatmap combines readings to show the most likely source area.",
  },
] as const;

export const PROJECT_TARGETS = [
  { label: "Classification accuracy", value: "~91% through up to 3 m simulated rubble", status: "Development target" },
  { label: "Human-tap recall", value: "≥90%", status: "Development target" },
  { label: "Decision latency", value: "<2 seconds", status: "Development target" },
] as const;

export const PROJECT_LIMITATIONS = [
  "This prototype is a decision-support tool, not proof of life or a replacement for rescue protocols.",
  "A single phone estimates relative range; two or more readings are required to localize a likely source.",
  "Current models and distances require field validation with rubble, slabs, or pipes before operational use.",
] as const;
