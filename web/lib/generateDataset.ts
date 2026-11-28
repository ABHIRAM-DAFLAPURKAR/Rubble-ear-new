import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { HeuristicPipeline } from './pipeline';
import { demoSeconds } from './demo';
import { AUDIO as A } from './dsp/config';

/** Synthetic dataset generator for training the TF.js classifier.
 * Generates `numSamples` rows with realistic‑looking feature values.
 * CSV columns: label,rangeM,snrDb,periodicity,lowRatio,speechRatio,highRatio,pulseCount
 */
export async function generateDataset(numSamples: number, outPath: string) {
  const pipeline = new HeuristicPipeline();
  const rows: string[] = [];
  rows.push('label,rangeM,snrDb,periodicity,lowRatio,speechRatio,highRatio,pulseCount');
  const modes = ['taps', 'whisper', 'footsteps', 'settling', 'machinery'];
  const labelChoices = [
    'tap_knock',
    'whisper_voice',
    'footsteps_noise',
    'rubble_settling',
    'background',
    'whistle',
    'electronic_alert',
    'scratch',
    'groan',
    'cough',
    'cry',
    'heartbeat'
  ];

  for (let i = 0; i < numSamples; i++) {
    const mode = modes[Math.floor(Math.random() * modes.length)] as any;
    const depthM = Math.random() * 14 + 0.5; // 0.5‑15 m
    const x = demoSeconds(0, 2, A.sr, {
      depthM,
      mode: mode as any,
      taps: mode === 'taps'
    });
    // Run heuristic to get a plausible label
    const res = await pipeline.process(x as unknown as Float32Array);
    const label = res.label;
    const rangeM = (res.rangeM ?? (Math.random() * 14 + 0.5)).toFixed(1);
    const snrDb = (res.snrDb ?? (Math.random() * 50 - 15)).toFixed(1);
    const periodicity = (res.periodicity ?? Math.random()).toFixed(2);
    const lowRatio = (Math.random() * 0.5).toFixed(2);
    const speechRatio = (Math.random() * 0.5).toFixed(2);
    const highRatio = (Math.random() * 0.5).toFixed(2);
    const pulseCount = res.soundCount ?? Math.floor(Math.random() * 5);
    rows.push(`${label},${rangeM},${snrDb},${periodicity},${lowRatio},${speechRatio},${highRatio},${pulseCount}`);
  }

  // Ensure directory exists
  const dir = dirname(outPath);
  mkdirSync(dir, { recursive: true });
  writeFileSync(outPath, rows.join('\n'));
  console.log(`Dataset written to ${outPath}`);
}

// When invoked via `node generateDataset.js <output.csv> <count>`
if (require.main === module) {
  const out = process.argv[2] || join('datasets', 'synthetic.csv');
  const count = parseInt(process.argv[3] || '1000', 10);
  generateDataset(count, out).catch((e) => console.error(e));
}
