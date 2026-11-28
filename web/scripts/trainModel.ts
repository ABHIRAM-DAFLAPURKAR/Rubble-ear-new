import * as tf from '@tensorflow/tfjs';
import { join, dirname } from 'path';
import { writeFileSync, mkdirSync, readFileSync } from 'fs';
import { generateDataset } from '../lib/generateDataset';

// Simple training pipeline for the classifier model.
// Generates a synthetic dataset, trains a small dense network, and saves it.

async function main() {
  const outCsv = join('datasets', 'synthetic.csv');
  await generateDataset(2000, outCsv);

  const csv = readFileSync(outCsv, 'utf8');
  const lines = csv.trim().split(/\r?\n/);
  const header = lines[0].split(',');
  const rows = lines.slice(1).map(l => l.split(','));

  const labelSet = Array.from(new Set(rows.map(r => r[0])));
  const labelIndex: Record<string, number> = {};
  labelSet.forEach((l, i) => (labelIndex[l] = i));

  const xs: number[][] = [];
  const ys: number[][] = [];
  for (const r of rows) {
    // columns: label,rangeM,snrDb,periodicity,lowRatio,speechRatio,highRatio,pulseCount
    const [label, , , periodicity, lowRatio, speechRatio, highRatio, pulseCount] = r;
    xs.push([
      parseFloat(lowRatio),
      parseFloat(speechRatio),
      parseFloat(highRatio),
      parseFloat(periodicity),
      parseInt(pulseCount, 10)
    ]);
    const y = new Array(labelSet.length).fill(0);
    y[labelIndex[label]] = 1;
    ys.push(y);
  }

  const xTensor = tf.tensor2d(xs);
  const yTensor = tf.tensor2d(ys);

  const model = tf.sequential();
  model.add(tf.layers.dense({ inputShape: [5], units: 32, activation: 'relu' }));
  model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
  model.add(tf.layers.dense({ units: labelSet.length, activation: 'softmax' }));
  model.compile({ optimizer: tf.train.adam(0.01), loss: 'categoricalCrossentropy', metrics: ['accuracy'] });

  console.log('Training classifier on synthetic data...');
  await model.fit(xTensor, yTensor, { epochs: 25, batchSize: 32, validationSplit: 0.1, shuffle: true });

  // Save model to public folder for client loading
  const savePath = join(__dirname, '..', '..', 'public', 'models');
  mkdirSync(savePath, { recursive: true });
  await model.save(`file://${savePath}`);
  console.log('Model saved to', savePath);
}

main().catch(e => console.error('Training error:', e));
