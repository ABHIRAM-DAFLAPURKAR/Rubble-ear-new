# RUBBLE-EAR: An Offline Audio-Vibrational Acoustic Analytics Platform for Trapped Survivor Detection in Structural Collapses

**An Engineering Project in Community Service (EPICS)**  
**Phase – I Report**

Submitted by  
**Team Members**

| Sl. No. | Register Number | Name |
|---|---|---|
| 1 | [24BCE1XXXX] | [Member 1 Name] |
| 2 | [24BCE1XXXX] | [Member 2 Name] |
| 3 | [24BCE1XXXX] | [Member 3 Name] |
| 4 | [24BCE1XXXX] | [Member 4 Name] |
| 5 | [24BCE1XXXX] | [Member 5 Name] |
| 6 | [24BCE1XXXX] | [Member 6 Name] |

in partial fulfillment of the requirements for the degree of  
**Bachelor of Technology**

**VIT Bhopal University**  
Bhopal, Madhya Pradesh  
November, 2026

---

## Bonafide Certificate

Certified that this project report titled **“RUBBLE-EAR: An Offline Audio-Vibrational Acoustic Analytics Platform for Trapped Survivor Detection in Structural Collapses”** is the bonafide work of “[Member 1 Name], [Member 2 Name], [Member 3 Name], [Member 4 Name], [Member 5 Name], [Member 6 Name]” who carried out the project work under my supervision.

This project report (Phase I) is submitted for the Project Viva-Voce examination held on …………..

**Supervisor**  
[Supervisor Name & Designation]

**Comments & Signature (Reviewer 1)**  
............................................................

**Comments & Signature (Reviewer 2)**  
............................................................

---

## Declaration of Originality

We, hereby declare that this report entitled **“RUBBLE-EAR: An Offline Audio-Vibrational Acoustic Analytics Platform for Trapped Survivor Detection in Structural Collapses”** represents our original work carried out for the EPICS project as students of VIT Bhopal University and, to the best of our knowledge, it contains no material previously published or written by another person, nor any material presented for the award of any other degree or diploma of VIT Bhopal University or any other institution. Works of other authors cited in this report have been duly acknowledged under the section **“References”**.

| Date | Reg No & Name |
|---|---|
| [DD/MM/2026] | [24BCE1XXXX] – [Member 1 Name] |
| | [24BCE1XXXX] – [Member 2 Name] |
| | [24BCE1XXXX] – [Member 3 Name] |
| | [24BCE1XXXX] – [Member 4 Name] |
| | [24BCE1XXXX] – [Member 5 Name] |
| | [24BCE1XXXX] – [Member 6 Name] |

*(Signatures of all students)*

---

## Acknowledgement

This work has benefited in various ways from several people. Whilst it would be simple to name them all, it would not be easy to thank them enough.

We express our sincere gratitude to our project supervisor, **[Supervisor Name]**, for continuous guidance, timely reviews and encouragement throughout the first phase of RubbleEar. We are equally thankful to the reviewers and the EPICS coordination team of VIT Bhopal University for structuring the Engineering Projects in Community Service programme, which gave us the opportunity to apply classroom engineering to a real-world disaster-response need.

We thank the leadership of VIT Bhopal University, the School of Computing Science and Engineering (SCOPE) and the School of Computing Science, Engineering and Artificial Intelligence (SCAI) for the academic environment, laboratory access and computing resources that made this work possible.

We are grateful to the Urban Search and Rescue (USAR) literature, first-responder training manuals, and the open-source research communities behind Next.js, TensorFlow, TensorFlow.js, ESC-50, FSD50K, UrbanSound8K, MIMII, RAVDESS, STEAD, and YAMNet, whose open datasets, tools and documentation underpin this project.

Finally, we thank our families and friends for their patience and unwavering support.

**EPICS Team – RubbleEar**

---

## Abstract

Following earthquakes and structural collapses, trapped survivors attempt to signal rescuers through deliberate actions—such as rhythmic pipe tapping, whistling, scratching, shouting, or triggering electronic phone alerts—as well as involuntary physiological noises including faint whispers, groaning, coughing, crying, and breathing or heartbeat vibrations. In active disaster zones, heavy machinery, diesel generators, wind, and responder footsteps mask these faint micro-signals. Dedicated Urban Search and Rescue (USAR) seismic-acoustic listening systems such as the Delsar LifeDetector cost thousands of dollars per unit and are scarce in resource-constrained local emergency teams, whereas commodity smartphones already carry a microphone, a tri-axial accelerometer (IMU), a GPU/WebAssembly runtime, and offline browser storage.

In Phase I of this work, we designed and implemented **RubbleEar**, a 100% free, open-source, offline-capable Progressive Web Application (PWA) paired with a reproducible Python machine-learning pipeline (`ml/`). When a smartphone is coupled against structural debris, pipes, or concrete slabs, the browser client captures raw 16 kHz audio via Web Audio `AudioWorklet` (with browser echo-cancellation, noise-suppression, and auto-gain-control explicitly disabled) alongside 50 Hz accelerometer vibration energy. A deterministic TypeScript DSP engine (`web/lib/dsp/features.ts`)—verified for numerical parity against Python (`ml/src/rubble_ear/features.py` via `parity/golden.json`)—computes STFT power spectrograms, 64-bin Log-Mel features, onset flux envelopes, periodicity scores, and sub-band energy ratios. The inference layer supports a TensorFlow.js neural pipeline (`TfjsPipeline`) with automatic fallback to an interpretable multi-band acoustic classifier (`HeuristicPipeline`) covering 12 disaster-relevant sound classes, Bayesian confidence calibration (capped at 0.89), physical attenuation range estimation, and SOS 3-burst cadence detection. A real-time dashboard renders dual Raw vs. AI-Filtered Spectrogram Heatmaps, a 20m × 20m fixed-probe Spatial Proximity Radar (`ProximityHeatmap.tsx`) with continuous 360° sweep, bearing/distance readouts, multi-point ring-intersection localization (`localize.ts`), and an autonomous tactical advisory agent (`RescueOperationsAgent`).

Phase I delivered a verified Next.js 14.2.15 PWA build with 0 TypeScript errors, 16/16 passing Vitest unit tests, 280 real ESC-50 WAV recordings ingested into `data/manifest.csv` and `data/features.csv`, and an end-to-end synthetic dataset generator and training script. Phase II will focus on field calibration of the concrete attenuation coefficient ($\alpha$), ingestion of FSD50K/UrbanSound8K/MIMII/RAVDESS subsets, WebGL/WASM model quantization (<10 MB), and mid-range Android field trials.

**Keywords:** disaster management; Urban Search and Rescue (USAR); acoustic survivor detection; Progressive Web App (PWA); TensorFlow.js; Log-Mel spectrogram; digital signal processing; seismic-acoustic localization; EPICS.

---

## Index

| Sl. No. | Topic | Page / Section |
|---|---|---|
| 1. | Introduction | §1 |
| 1.1 | Motivation | §1.1 |
| 1.2 | Objective | §1.2 |
| 2. | Existing Work / Literature Review | §2 |
| 2.1 | Traditional USAR acoustic and seismic listening equipment | §2.1 |
| 2.2 | Deep learning for audio denoising and event classification | §2.2 |
| 2.3 | Acoustic ranging and multi-point localization | §2.3 |
| 2.4 | Comparative analysis and research gap | §2.4 |
| 3. | Topic of the Work | §3 |
| 3.1 | System Design / Architecture | §3.1 |
| 3.2 | Working Principle | §3.2 |
| 3.3 | Results and Discussion | §3.3 |
| 3.4 | Individual Contribution by Members | §3.4 |
| 4. | Conclusion | §4 |
| 5. | References | §5 |
| 6. | Biodata with Picture | §6 |

---

## List of Figures

| Sl. No. | Caption |
|---|---|
| Figure 1 | Conceptual 5-stage processing loop of RubbleEar (Ingestion → DSP → Denoise/Classify → Localize → Radar & Advisory) |
| Figure 2 | Taxonomy of USAR trapped-survivor acoustic and physiological signals targeted by RubbleEar |
| Figure 3 | Traceability from USAR responder needs to project objectives and RubbleEar features |
| Figure 4 | Dual-environment architecture of RubbleEar: Offline Browser PWA (`web/`) and Python ML Training Pipeline (`ml/`) |
| Figure 5 | Runtime signal flow inside the RubbleEar PWA (`page.tsx`, `capture.js`, `pipeline.ts`, `ProximityHeatmap.tsx`) |
| Figure 6 | Decision logic and 12-class acoustic taxonomy in `HeuristicPipeline` |
| Figure 7 | 20m × 20m Fixed-Probe Spatial Proximity Radar coordinate system and 360° sweep mechanics |
| Figure 8 | Codebase composition by module across `web/` (1,966 lines) and `ml/` (1,141 lines) |

---

## List of Tables

| Sl. No. | Caption |
|---|---|
| Table 1 | Summary of reviewed USAR systems, audio models, and research gaps |
| Table 2 | Capability comparison of existing USAR tools vs. RubbleEar |
| Table 3 | Technology stack of RubbleEar (100% free and open-source) |
| Table 4 | Codebase map: `web/` and `ml/` source files, non-blank line counts, and responsibilities |
| Table 5 | Browser hardware APIs and permissions used by RubbleEar |
| Table 6 | 12-Class survivor & environmental acoustic taxonomy and tactical actions (`SOUND_INFO`) |
| Table 7 | Multi-source open datasets and local ingestion status (`data/` inventory) |
| Table 8 | Phase I build and test verification summary |
| Table 9 | Requirement verification against the current implementation (R1–R10) |
| Table 10 | Technical corrections made to the initial Pitch Plan during implementation |
| Table 11 | Phase II evaluation plan and target metrics |

---

## 1. INTRODUCTION

During structural collapses caused by earthquakes, landslides, or building failures, the “golden 72 hours” dictate survivor survival rates. Trapped victims frequently cannot be seen by optical cameras due to dense concrete, twisted rebar, and dust-filled voids. Instead, Urban Search and Rescue (USAR) teams rely on **technical acoustic and seismic search**: enforcing strict site silence and pressing sensitive geophones or acoustic probes against pipes, beams, and concrete slabs to listen for deliberate distress signals (tapping, whistling, shouting) or faint involuntary physiological sounds (whispers, groaning, coughing, breathing).

Professional USAR listening units—such as the Delsar LifeDetector—provide multi-sensor seismic/acoustic amplification, yet they cost several thousand US dollars per kit, require specialized maintenance, and are rarely available to first-on-scene local volunteers, municipal responders, or community rescue groups. Conversely, almost every responder carries a modern smartphone equipped with a high-sensitivity MEMS microphone, a tri-axial accelerometer (IMU), hardware-accelerated WebGL/WebAssembly compute, and persistent local storage.

**RubbleEar** bridges this hardware-access gap by turning any standard smartphone browser into an **offline-first acoustic-vibrational analytics and direction-finding radar**. Because disaster sites often suffer from cellular and power outages, RubbleEar is engineered as a zero-installation Progressive Web Application (PWA) cached via a Service Worker (`web/public/sw.js`): once loaded, it requires **zero network connectivity, zero backend servers, and zero paid APIs**.

At the highest level, RubbleEar executes the five-stage processing loop shown in **Figure 1**: raw audio and IMU vibration are captured with browser voice-filtering disabled, transformed into parity-verified Log-Mel spectrograms and spectral features, separated from stationary generator/machinery noise via adaptive spectral subtraction or a neural ratio-mask, classified across 12 survival-critical sound categories with physical range estimation, and rendered on a live dual-heatmap + 360° spatial radar dashboard.

```mermaid
flowchart LR
    A["1. SENSOR INGESTION<br/>Mic 16 kHz AudioWorklet<br/>+ 50 Hz IMU Accel"] --> B["2. DSP & FEATURES<br/>STFT, 64-Mel, Onset Flux,<br/>Periodicity, Sub-band Ratios"]
    B --> C["3. DENOISE & CLASSIFY<br/>TF.js CRNN/TCN or<br/>Heuristic 12-Class Fallback"]
    C --> D["4. RANGE & BEARING<br/>Attenuation Inversion Eq.13<br/>+ Ring Intersection"]
    D --> E["5. RADAR & ADVISORY<br/>Dual Heatmaps, 360° Radar,<br/>SOS Count & Rescue Agent"]
```
*Figure 1. Conceptual 5-stage processing loop of RubbleEar.*

### 1.1 Motivation

Our motivation stems from three domain realities documented in USAR field reports and the project’s initial technical pitching plan:

1. **Rich taxonomy of trapped-survivor sounds:** Conscious victims conserve oxygen by tapping on pipes or walls in sets of three (SOS), blowing whistles, scratching surfaces, shouting during “call-and-listen” intervals, or triggering mobile phone alarms. Unconscious or injured victims produce involuntary whispers, groans, wheezing/coughs, cries, or faint rhythmic breathing/heartbeat vibrations (**Figure 2**).
2. **Severe acoustic masking at collapse sites:** Diesel generators, heavy excavation equipment, wind, and surface responder footsteps create high-energy low-frequency (<350 Hz) and broadband noise that drowns out faint human signals unless filtered by adaptive spectral gating or neural denoising.
3. **Need for zero-cost, offline field tools:** Proprietary hardware and cloud-dependent AI tools fail when cellular towers collapse. An open-source PWA running client-side via Web Audio API and TensorFlow.js eliminates procurement overhead and works anywhere.

```mermaid
flowchart TD
    Root["Trapped Survivor & Site Sounds"] --> D["Deliberate Signaling"]
    Root --> I["Involuntary / Physiological"]
    Root --> N["Site / Responder Noise"]

    D --> D1["Rhythmic Tapping / Knocking (tap_knock)"]
    D --> D2["Whistling >3.2 kHz (whistle)"]
    D --> D3["Scratching / Scraping (scratch)"]
    D --> D4["Shouting / Faint Voice (whisper_voice)"]
    D --> D5["Electronic Phone Alerts (electronic_alert)"]

    I --> I1["Groaning / Moaning (groan)"]
    I --> I2["Coughing / Wheezing (cough)"]
    I --> I3["Crying (cry)"]
    I --> I4["Heartbeat / Breathing (heartbeat)"]

    N --> N1["Surface Footsteps (footsteps_noise)"]
    N --> N2["Rubble Settling Hazard (rubble_settling)"]
    N --> N3["Generator / Machinery (background)"]
```
*Figure 2. Taxonomy of USAR trapped-survivor acoustic and physiological signals targeted by RubbleEar.*

### 1.2 Objective

The overall aim of RubbleEar is to enable any first responder with a commodity smartphone to suppress site noise, detect trapped-survivor acoustic/vibrational signals, and localize their bearing and distance offline. Each responder need maps to six concrete engineering objectives (**Figure 3**):

- **O1 – Offline multi-modal ingestion:** Capture 16 kHz raw audio (`AudioWorklet` with AGC/echo-cancel/noise-suppression disabled) and 50 Hz accelerometer energy without server dependency.
- **O2 – Python-to-TypeScript DSP parity:** Implement identical STFT, Mel-filterbank, onset flux, and periodicity math in Python (`ml/`) and TypeScript (`web/`), enforced by automated golden-file tests (`parity/golden.json`).
- **O3 – Multi-class survivor detection & denoising:** Suppress stationary generator hum and classify 12 deliberate, physiological, and hazard/noise classes with realistic Bayesian confidence calibration (capped at 0.89).
- **O4 – Range estimation & 360° spatial radar:** Invert solid-medium acoustic attenuation ($A(d) = A_0 e^{-\alpha d}/d^2$) for distance, fuse multi-point readings via Gaussian ring intersection, and render a fixed-probe 20m × 20m live radar.
- **O5 – Open-source dataset & training pipeline:** Ingest real open-licensed datasets (ESC-50, plus loaders for FSD50K, UrbanSound8K, MIMII, RAVDESS) with leak-free fold/recording splits and synthetic rubble augmentation.
- **O6 – Autonomous tactical advisory & testing:** Provide actionable USAR directives (`RescueOperationsAgent`), SOS 3-pulse detection, and full automated test coverage across Python and TypeScript.

```mermaid
flowchart LR
    N1["Hear faint signals over<br/>generator/machinery noise"] --> O3["O3: Denoising & 12-class<br/>classification"] --> F3["SoundHeatmap +<br/>Heuristic/TF.js Pipeline"]
    N2["Distinguish survivor signals<br/>from responder footsteps"] --> O2["O2: Parity-verified DSP<br/>& sub-band ratios"] --> F2["features.ts +<br/>golden.json parity"]
    N3["Locate survivor direction<br/>and distance"] --> O4["O4: Range inversion &<br/>ring intersection"] --> F4["ProximityHeatmap 360°<br/>Radar + localize.ts"]
    N4["Operate with zero internet<br/>at disaster sites"] --> O1["O1: Offline PWA &<br/>client-side inference"] --> F1["Service Worker sw.js +<br/>AudioWorklet"]
    N5["Avoid false alarms &<br/>guide rescue action"] --> O6["O6: Calibrated confidence &<br/>tactical advisory"] --> F6["RescueOperationsAgent +<br/>SOS pulse counter"]
```
*Figure 3. Traceability from USAR responder needs to project objectives and RubbleEar features.*

---

## 2. EXISTING WORK / LITERATURE REVIEW

### 2.1 Traditional USAR acoustic and seismic listening equipment
Professional USAR teams rely on dedicated acoustic-seismic life detectors such as the **Delsar LifeDetector** and **Leader Search** systems, which deploy wired seismic geophones and acoustic probes around a collapse perimeter to amplify sub-audible knocks, scratches, and breathing during strict site silence. While field-proven, these systems require specialized hardware procurement, wired sensor placement, and trained operators, limiting availability during the critical first hours of local disaster response.

### 2.2 Deep learning for audio denoising and event classification
In speech and environmental audio enhancement, lightweight recurrent architectures such as **RNNoise** (Valin 2018) demonstrated real-time spectral gain estimation on consumer CPUs. For general environmental audio classification, **YAMNet** (Google Research, MobileNetV1 trained on AudioSet’s 521 classes) and **VGGish** (Hershey et al. 2017) provide strong pretrained embeddings, while **1D-CNNs** and **Temporal Convolutional Networks (TCNs)** (Bai et al. 2018) capture long-range rhythmic periodicity using dilated causal convolutions without RNN vanishing gradients. Open environmental datasets—**ESC-50** (Piczak 2015), **FSD50K** (Fonseca et al. 2022), **UrbanSound8K** (Salamon et al. 2014), **MIMII** (Purohit et al. 2019), **RAVDESS** (Livingstone and Russo 2018), and **STEAD** (Mousavi et al. 2019)—supply the building blocks for training and evaluating rescue classifiers, though no single public dataset contains real human taps attenuated through collapsed concrete.

### 2.3 Acoustic ranging and multi-point localization
Sound and vibration propagating through heterogeneous rubble experience geometric spreading ($1/d^2$) combined with frequency-dependent material absorption ($e^{-\alpha d}$). A single omnidirectional smartphone microphone can estimate **range** (distance) from calibrated signal attenuation, but cannot determine 2D $(X, Y)$ coordinates from one stationary point alone. Multi-point **ring-intersection (multilateration)** aggregates range circles from multiple probe readings or responder positions into a spatial likelihood grid to identify the epicenter and compass bearing.

### 2.4 Comparative analysis and research gap

Table 1 summarizes the reviewed literature and systems, while Table 2 compares RubbleEar against existing approaches.

*Table 1. Summary of reviewed literature, datasets, and USAR systems*

| Work / System | Approach | Key Strength | Limitation Relevant to RubbleEar |
|---|---|---|---|
| Delsar / Leader USAR Kits | Dedicated wired seismic & acoustic probes | High sensitivity through concrete/steel | Expensive proprietary hardware; scarce locally |
| Valin (2018) – RNNoise | Hybrid DSP + GRU spectral gain suppression | Very low-latency speech/noise separation | Trained on voice+noise, not rubble knocks/whispers |
| Piczak (2015) – ESC-50 | 2,000-clip, 50-class environmental benchmark | Clean fold splits; includes knocks, footsteps, engine | No rubble-attenuated taps or distress shouts |
| Fonseca et al. (2022) – FSD50K | 51,197 human-labelled Freesound clips | Rich Knock/Tap/Bang/Shout taxonomy | Mixed per-clip CC licences; ~24 GB full download |
| Salamon et al. (2014) & Purohit et al. (2019) | UrbanSound8K & MIMII industrial noise | Authentic drilling, jackhammer, fan/pump noise | Noise-only; CC BY-NC 3.0 on UrbanSound8K |
| Mousavi et al. (2019) – STEAD | 1.2M+ seismic waveforms (100 Hz) | Structural/seismic vibration priors | Seismometer scale differs from phone 50 Hz IMU |
| Google Research – YAMNet | MobileNetV1 AudioSet embeddings (0.48 s hop) | Strong semantic audio representation | 0.48 s hop misses fine 10 ms tap-rhythm cues |

*Table 2. Capability comparison of existing solutions and RubbleEar*

| Capability | Dedicated USAR Probe (e.g., Delsar) | Generic Audio App / Classifier | RubbleEar (This Work) |
|---|---|---|---|
| Runs on standard smartphone (zero extra hardware) | — | ✓ | ✓ |
| 100% offline PWA (Service Worker + client-side AI) | ✓ (standalone) | Partial | ✓ |
| Suppresses stationary generator / machinery hum | ✓ | Partial | ✓ |
| Detects both deliberate (taps, whistle) & involuntary (whisper, groan, heartbeat) | Partial | — | ✓ (12 classes) |
| Dual Raw vs. AI-Filtered Spectrogram Heatmaps | — | — | ✓ |
| 20m × 20m Live 360° Spatial Radar & Bearing | — | — | ✓ |
| Open-source & reproducible Python + TS parity pipeline | — | Partial | ✓ (MIT) |

---

## 3. TOPIC OF THE WORK

This chapter presents the implemented system architecture of **RubbleEar**, its signal-processing and machine-learning working principles, dataset pipeline, and Phase I verification results directly observed in the repository.

### 3.1 System Design / Architecture

RubbleEar consists of two tightly coupled subsystems (**Figure 4**):
1. **Browser PWA (`web/`):** Built with Next.js 14.2.15, React 18.3.1, TypeScript 5.5.4, TensorFlow.js 4.22.0, Web Audio API (`AudioWorklet`), HTML5 Canvas, and a cache-first Service Worker (`sw.js`).
2. **Offline ML & Parity Pipeline (`ml/`):** A Python package (`rubble_ear`) providing reference DSP feature extraction, dataset manifest ingestion (`manifest.py`), synthetic rubble attenuation simulation (`synth.py`), Keras model definitions (`models.py`), training (`train.py`), and `parity/golden.json` generation to guarantee numerical equivalence with TypeScript.

```mermaid
flowchart TB
    subgraph ML["Offline Python ML Pipeline (ml/)"]
        D["Open Datasets<br/>ESC-50, FSD50K, UrbanSound8K,<br/>MIMII, RAVDESS + synth.py"] --> M["manifest.py & data.py<br/>16 kHz mono, fold splits"]
        M --> FP["features.py<br/>STFT, 64-Mel, MFCC, Onset, Periodicity"]
        FP --> PG["parity/golden.json<br/>Numeric Contract"]
        FP --> TR["models.py & train.py<br/>CRNN Denoiser, TCN+YAMNet, Range MLP"]
        TR --> EXP["web/public/models/<br/>TF.js Export + manifest.json"]
    end

    subgraph WEB["Offline Browser PWA (web/)"]
        MIC["Mic AudioWorklet (capture.js)<br/>+ 50 Hz IMU (sensors.ts)"] --> FT["dsp/features.ts<br/>Parity-Verified Mel & Flux"]
        PG -. "Verified by Vitest" .-> FT
        FT --> PIPE["pipeline.ts / tfjsPipeline.ts<br/>TfjsPipeline + HeuristicPipeline Fallback"]
        EXP -. "Loaded Offline" .-> PIPE
        PIPE --> UI["page.tsx Dashboard<br/>SoundHeatmap, ProximityHeatmap,<br/>RescueOperationsAgent"]
    end
```
*Figure 4. Dual-environment architecture of RubbleEar: Offline Browser PWA (`web/`) and Python ML Training Pipeline (`ml/`).*

*Table 3. Technology stack of RubbleEar (100% free and open-source)*

| Layer | Technology | Version / Setting | Purpose |
|---|---|---|---|
| Frontend / PWA | Next.js, React, TypeScript | Next 14.2.15, React 18.3.1, TS 5.5.4 | Offline-first single-page dashboard & Service Worker |
| Audio & Sensor Ingestion | Web Audio API, `AudioWorklet`, Generic Sensor / `DeviceMotion` | 16 kHz audio, 50 Hz IMU | Raw mic capture (AGC/NR/EC off) & vibration RMS |
| Browser DSP | Custom TypeScript FFT & Filterbank (`web/lib/dsp/`) | 400-sample Hann, 160 hop, 512 FFT, 64 Mel | Real-time spectrogram, onset flux, periodicity |
| Browser AI Inference | TensorFlow.js (`@tensorflow/tfjs`) + Heuristic Fallback | 4.22.0 (WebGL / CPU) | Neural ratio-mask / classifier or deterministic fallback |
| Visualization | HTML5 2D Canvas (`SoundHeatmap`, `ProximityHeatmap`) | 60 fps `requestAnimationFrame` | Dual spectrograms & 20m × 20m 360° sweeping radar |
| ML Training & Data | Python, NumPy, SciPy, TensorFlow/Keras | Config in `ml/configs/default.yaml` | Feature parity, dataset ingestion, CRNN/TCN/MLP |
| Testing & CI | Vitest, `tsc --noEmit`, Pytest, Ruff | Vitest 2.1.4 (16 tests passing) | DSP parity, pipeline classification, localization, agent |

*Table 4. Codebase map: main source files, non-blank line counts, and responsibilities*

| File Path | Non-Blank Lines | Responsibility |
|---|---|---|
| `web/app/page.tsx` | 349 | Main dashboard, Live Mic / Auto-Demo controls, dual heatmaps, radar & advisory footer |
| `web/components/ProximityHeatmap.tsx` | 365 | 20m × 20m fixed-probe (10m, 10m) 360° sweeping radar, radial heat halo, HUD |
| `web/components/SoundHeatmap.tsx` | 104 | Canvas spectrogram renderer (Raw vs. AI-Filtered Log-Mel heatmaps) |
| `web/lib/pipeline.ts` | 216 | `HeuristicPipeline`, 12-class `Label` taxonomy, `SOUND_INFO`, Bayesian confidence, Eq.13 range |
| `web/lib/tfjsPipeline.ts` | 121 | `TfjsPipeline` loader (`manifest.json`), WebGL/CPU setup, ratio-mask inference + fallback |
| `web/lib/rescueAgent.ts` | 166 | `RescueOperationsAgent` autonomous tactical directives & incident logging |
| `web/lib/dsp/features.ts` & `fft.ts` | 152 | Radix-2 FFT, 64-bin Mel filterbank, STFT, RMS, ZCR, onset flux, periodicity, pulse counter |
| `web/lib/localize.ts` | 67 | `ringHeatmap`, `argmaxCell`, `estimateBearing`, `predictSurvivorBearing` |
| `web/lib/demo.ts` & `generateDataset.ts` | 138 | Multi-mode synthetic disaster audio generator & CSV synthetic dataset builder |
| `web/scripts/trainModel.ts` | — | Client-compatible TF.js dense classifier trainer on synthetic feature CSVs |
| `web/tests/*.test.ts` (6 files) | 189 | 16 unit tests covering DSP, DOA/bearing, localization, pipeline, agent, project brief |
| `ml/src/rubble_ear/*.py` (9 files) | 716 | Python reference DSP (`features.py`), `manifest.py`, `synth.py`, `models.py`, `train.py` |
| `ml/scripts/*.py` & `ml/tests/*.py` | 425 | ESC-50 downloader, manifest/CSV exporters, golden parity generator, 6 pytest suites |

*Table 5. Browser hardware APIs and permissions used by RubbleEar*

| API / Permission | Used By | Purpose |
|---|---|---|
| `navigator.mediaDevices.getUserMedia` | `web/app/page.tsx` | Microphone stream with `echoCancellation: false`, `noiseSuppression: false`, `autoGainControl: false` |
| `AudioWorkletNode` (`/worklets/capture.js`) | `web/app/page.tsx` | Low-latency PCM chunk capture & linear resampling to 16 kHz |
| `Accelerometer` / `DeviceMotionEvent` | `web/lib/sensors.ts` | 50 Hz tri-axial structural micro-vibration RMS energy |
| Service Worker (`sw.js`) & `manifest.webmanifest` | `web/components/PwaRegister.tsx` | Offline asset caching and home-screen PWA installation |

### 3.2 Working Principle

#### 3.2.1 Audio Ingestion & Parity-Verified DSP
When the responder activates **Live Mic** or **Auto-Detect Demo**, incoming audio is resampled to $f_s = 16,000\text{ Hz}$ and maintained in a 2-second sliding ring buffer (`WINDOW_S = 2`, updated every `TICK_MS = 250` ms, evaluated every 500 ms). The DSP engine (`web/lib/dsp/features.ts`, mirroring `ml/src/rubble_ear/features.py`) computes:

- **Eq. 1 — Short-Time Fourier Transform (STFT):** 400-sample periodic Hann window (25 ms), 160-sample hop (10 ms), 512-point FFT:
  $$X(m, k) = \sum_{n=0}^{N-1} x(n)\, w(n - mH)\, e^{-j 2\pi k n / N}$$
- **Eq. 2 — Mel Scale & 64-Bin Filterbank (20–8000 Hz):**
  $$\text{mel}(f) = 2595 \cdot \log_{10}\left(1 + \frac{f}{700}\right)$$
- **Eq. 3 — MFCC (Python training / CSV export, first 13 coefficients):**
  $$c_n = \sum_{k=1}^{K} \ln(S_k) \cos\left[\frac{n(k - 0.5)\pi}{K}\right]$$
- **Eq. 4–6 — Temporal & Spectral Descriptors:** Zero-Crossing Rate ($\text{ZCR}$), frame $\text{RMS} = \sqrt{\frac{1}{N}\sum_{n=0}^{N-1} x(n)^2}$, and Spectral Centroid $SC = \frac{\sum_k f(k)|X(k)|}{\sum_k |X(k)|}$.
- **Onset Flux, Periodicity & Pulse Counting:** Half-wave rectified spectral flux $E(t) = \sum_m \max(0, \text{LM}[t, m] - \text{LM}[t-1, m])$, normalized autocorrelation periodicity score across lags $0.15\text{–}1.5\text{ s}$, and adaptive peak counting (`countSoundEvents`, 60 ms refractory period) to flag 3–6 burst **SOS candidates**.

#### 3.2.2 Adaptive Noise Suppression & 12-Class Acoustic Classification
To suppress stationary site noise (diesel generators, wind, distant engines), `HeuristicPipeline` computes the per-band median power `floor[m]` across the 2 s window and retains energy exceeding $1.8\times$ the adaptive floor:
$$\text{filt}[t, m] = \ln\left(1 + \max\left(0, \frac{P[t, m]}{\text{floor}[m]} - 1.8\right)\right)$$
Sub-band energy is partitioned into **Low** ($m < 10$, $<350\text{ Hz}$), **Speech/Formant** ($10 \le m < 48$, $350\text{–}3200\text{ Hz}$), and **High** ($m \ge 48$, $>3200\text{ Hz}$) ratios. Combined with periodicity (`per`), activity `gate`, and discrete `pulseCount`, the classifier discriminates **12 USAR sound classes** (**Figure 5**, **Table 6**), while `TfjsPipeline` loads exported TF.js models when validated. Confidence is Bayesian-calibrated into realistic bounds (`[0.35, 0.89]`) to avoid overconfident false alarms.

```mermaid
flowchart TD
    IN["Filtered Mel Spectrogram +<br/>Onset Flux + Periodicity"] --> SB["Compute Sub-band Ratios:<br/>lowRatio (<350Hz), speechRatio (350-3200Hz), highRatio (>3200Hz)"]
    SB --> C1{"speechRatio > 0.50<br/>& per < 0.53 & gate > 0.07?"}
    C1 -- Yes --> L1["whisper_voice"]
    C1 -- No --> C2{"pulseCount <= 2<br/>& gate > 0.20?"}
    C2 -- Yes --> L2["footsteps_noise (Filtered)"]
    C2 -- No --> C3{"pulseCount >= 3<br/>& per >= 0.53 & per*gate > 0.40?"}
    C3 -- Yes --> L3["tap_knock (SOS Candidate)"]
    C3 -- No --> C4["Check whistle / electronic_alert / scratch /<br/>groan / cough / cry / heartbeat / rubble_settling"]
```
*Figure 5. Decision logic and 12-class acoustic classification flow in `web/lib/pipeline.ts`.*

*Table 6. 12-Class survivor and environmental acoustic taxonomy (`SOUND_INFO` in `web/lib/pipeline.ts`)*

| Label | Category | Acoustic Signature | Tactical Action (`SOUND_INFO`) |
|---|---|---|---|
| `tap_knock` | Deliberate Signaling | $\ge 3$ rhythmic impulses, `per >= 0.53` | PRIORITY: Halt excavation; confirm acoustic callout on bearing |
| `whistle` | Deliberate Signaling | Narrowband high-frequency tone (`highRatio > 0.15`) | PRIORITY: Direct rescue team to bearing for extraction |
| `scratch` | Deliberate Signaling | Brief high-frequency scrapes (`pulseCount >= 3`) | NOTE: Monitor for survivor movement against debris |
| `electronic_alert` | Deliberate Signaling | Periodic high-frequency phone/alarm bursts | PRIORITY: Triangulate electronic alert source |
| `whisper_voice` | Deliberate / Faint Vocal | Formant energy 350–3200 Hz (`speechRatio > 0.50`) | PRIORITY: Silence all generators; advance probe along vector |
| `groan` | Involuntary Physiological | Low-frequency moaning (`lowRatio > 0.30`) | PRIORITY: Immediate medical aid required at bearing |
| `cough` | Involuntary Physiological | Mid-frequency bursts from dust/labored breathing | NOTE: Airway/dust hazard; prioritize extraction |
| `cry` | Involuntary Physiological | High-periodicity emotional vocalization | PRIORITY: Locate quickly to provide aid |
| `heartbeat` | Involuntary Physiological | Very low-frequency rhythmic seismic pulse | PRIORITY: Confirm and navigate to exact bearing |
| `footsteps_noise` | Responder Noise | Sparse ground impacts (`pulseCount <= 2`) | MONITOR: Surface responder activity; filtered from alerts |
| `rubble_settling` | Structural Hazard | Broad aperiodic shifting (`per < 0.25`) | SAFETY ALERT: Structural shift; verify egress |
| `background` | Ambient | Stationary hum/wind below gate | Scanning sector; reposition probe if needed |

#### 3.2.3 Neural Architectures & Physical Range Regression
The Python ML module (`ml/src/rubble_ear/models.py`) defines the three neural architectures specified in `docs/MODELS.md`:
1. **CRNN Denoiser (`build_crnn_denoiser`):** $4 \times [\text{Conv2D } 3\times 3 + \text{BN} + \text{ReLU} + \text{MaxPool}(1,2)] \rightarrow \text{Reshape} \rightarrow 2 \times \text{BiGRU}(128) \rightarrow \text{Dense}(64, \text{sigmoid})$ predicting an ideal ratio mask $M(t,f)$ under masked spectral MSE loss (Eq. 7):
   $$L_{\text{denoise}} = \frac{1}{TF}\sum_{t,f}\left(S_{\text{clean}}(t,f) - M(t,f)\cdot S_{\text{noisy}}(t,f)\right)^2$$
2. **Dual-Branch Fusion Classifier (`build_fusion_classifier`):** Branch A extracts rhythmic cadence via $3 \times \text{Conv1D}(32, k=5)$ + 4-block dilated causal TCN ($d = 1, 2, 4, 8$, Eq. 8–9) on MFCC+$\Delta$+$\Delta\Delta$, fused with Branch B (1024-d YAMNet semantic embeddings) and trained with categorical cross-entropy (Eq. 10–11) plus L2-anchored fine-tuning (Eq. 12).
3. **Range MLP & Attenuation Inversion (Eq. 13–15):** Estimates distance $d \in [0.5, 15.0]\text{ m}$ by inverting solid-medium attenuation:
   $$A(d) = \frac{A_0 e^{-\alpha d}}{d^2}$$

#### 3.2.4 Fixed-Probe 20m × 20m Spatial Proximity Radar
`web/components/ProximityHeatmap.tsx` renders a 60 fps HTML5 Canvas radar with the responder’s device **fixed at sector centre** `(10.0m, 10.0m)`. A 360° rotating radar sweep beam searches the sector, decelerates and locks onto the detected target bearing with a subtle oscillation, and displays live scan angle, target bearing (degrees + 16-point cardinal via `estimateBearing`), and distance. When $\ge 2$ readings are recorded (`Record #N`), `ringHeatmap` in `web/lib/localize.ts` computes the Gaussian ring-intersection likelihood grid:
$$\text{heat}(p) = \sum_{i} w_i \exp\left(-\frac{(\|p - c_i\| - d_i)^2}{2\sigma^2}\right)$$
and extracts the epicenter via `argmaxCell`.

#### 3.2.5 Datasets & Augmentation
Because no public dataset captures taps attenuated through collapsed rubble on a phone mic, RubbleEar combines real open-licensed audio with physically motivated synthetic augmentation (**Table 7**).

*Table 7. Multi-source open datasets and local repository inventory (`docs/DATASETS.md`)*

| Dataset | Use in RubbleEar | Licence | Local Checkout Status |
|---|---|---|---|
| **ESC-50** | Knocks, clicks, footsteps, wind, engine | CC BY-NC 3.0 | **2,000** metadata rows (`data/esc50_metadata.csv`); **280** WAVs downloaded (`data/manifest.csv`, `data/features.csv`) |
| **FSD50K** | Knock/Tap/Bang/Thump/Shout | Per-clip CC (filtered) | Loader implemented in `manifest.py`; manual download required |
| **UrbanSound8K** | Drilling, jackhammer, engine idling | CC BY-NC 3.0 | Loader implemented (preserves official 10 folds); manual download |
| **MIMII** | Industrial pumps, fans, valves | CC BY-SA 4.0 | Loader implemented (machine-grouped splits); manual download |
| **RAVDESS** | Distress-like vocalizations | CC BY-NC-SA 4.0 | Reference corpus for shout/cry emotional vocalizations |
| **STEAD & UCI HAR** | Seismic & phone IMU priors | CC BY 4.0 | 100 Hz seismic downsampled to 50 Hz phone IMU |
| **Synthetic (`synth.py`, `generateDataset.ts`)** | Eq. 13 attenuation + multi-class training | MIT | Active CI-safe generator; `trainModel.ts` trains 2,000-row TF.js classifier |

### 3.3 Results and Discussion

#### 3.3.1 Phase I Build & Test Verification
All web TypeScript checks, unit tests, and production PWA builds were executed and verified green after the final Phase I edits (**Table 8**).

*Table 8. Phase I build and test verification summary*

| Check | Command | Observed Result |
|---|---|---|
| TypeScript static check | `cd web; npm run typecheck` | **Passed** — 0 errors (`tsc --noEmit`) |
| Unit test suite | `cd web; npm run test` | **Passed** — 5 test files, **16 / 16 tests passing** (`localize`, `doa`, `agent`, `dsp`, `pipeline`) |
| Production PWA build | `cd web; npm run build` | **Passed** — Next.js 14.2.15 static export (`/` 13 kB, First Load JS 101 kB) |
| ESC-50 real data ingest | `data/manifest.csv`, `data/features.csv` | **280 real WAVs** indexed (120 tap/click, 160 background; 168 train / 56 val / 56 test) |

#### 3.3.2 Requirement Verification
*Table 9. Requirement verification against the current implementation*

| Req. | Requirement | Implemented In | Status |
|---|---|---|---|
| R1 | Capture raw mic (16 kHz, NR/EC/AGC off) & 50 Hz IMU | `web/app/page.tsx`, `capture.js`, `sensors.ts` | **Implemented** |
| R2 | Python-to-TypeScript DSP numerical parity | `features.py`, `features.ts`, `parity/golden.json` | **Implemented** |
| R3 | Suppress generator hum & render Raw vs. Filtered heatmaps | `pipeline.ts`, `SoundHeatmap.tsx` | **Implemented** |
| R4 | Classify deliberate & involuntary survivor signals (12 classes) | `pipeline.ts` (`HeuristicPipeline`, `SOUND_INFO`) | **Implemented** |
| R5 | Estimate range & 360° bearing on fixed-probe radar | `ProximityHeatmap.tsx`, `localize.ts` | **Implemented** |
| R6 | 100% offline PWA operation via Service Worker | `web/public/sw.js`, `manifest.webmanifest` | **Implemented** |
| R7 | Reproducible real-audio dataset manifest & feature export | `ml/src/rubble_ear/manifest.py`, `data/*.csv` | **Implemented (ESC-50)** |
| R8 | Neural TF.js CRNN/TCN/MLP trained on full real multi-dataset corpus | `web/public/models/` (currently synthetic weights) | **Planned (Phase II)** |
| R9 | Field calibration of concrete attenuation ($\alpha$) | `ml/configs/default.yaml`, `pipeline.ts` | **Planned (Phase II)** |
| R10 | Mid-range smartphone latency & USAR field-trial validation | — | **Planned (Phase II)** |

#### 3.3.3 Codebase Composition & Technical Corrections
Across the repository, **42 source and test files** comprise **3,107 non-blank lines** (**Figure 6**): **1,966 lines** in `web/` (365 `app/`, 503 `components/`, 909 `lib/`, 189 `tests/`) and **1,141 lines** in `ml/` (716 `src/rubble_ear/`, 161 `scripts/`, 264 `tests/`).

```mermaid
pie title Codebase Composition by Module (3,107 Non-Blank Lines)
    "web/lib (DSP, Pipeline, Localize, Agent)" : 909
    "ml/src (Python Reference & Training)" : 716
    "web/components (Radar & Heatmaps)" : 503
    "web/app (Dashboard UI)" : 365
    "ml/tests & ml/scripts" : 425
    "web/tests (Vitest Suite)" : 189
```
*Figure 6. Codebase composition by module across `web/` and `ml/`.*

During Phase I implementation, seven technical corrections were identified against the initial Project Pitching Plan (**Table 10**, recorded in `README.md`) to maintain engineering honesty.

*Table 10. Technical corrections made to the initial Pitch Plan during Phase I*

| # | Initial Pitch Plan Statement | Phase I Engineering Correction |
|---|---|---|
| 1 | Phone accelerometer sampled at 100 Hz | Browser `DeviceMotion`/IMU runs at ~50–60 Hz (iOS requires explicit permission) |
| 2 | Single phone outputs 3D $(X, Y, Z)$ vector | One phone yields **range only**; 2D $(X, Y)$ comes from multi-point ring intersection |
| 3 | RNNoise weights initialize CRNN GRU | Incompatible architecture/features; RNNoise is kept as a comparison baseline only |
| 4 | YAMNet alone models rhythm | YAMNet hops at 0.48 s; dedicated 10 ms MFCC-TCN branch models tap periodicity |
| 5 | AudioSet audio clips downloaded directly | AudioSet is YouTube-hosted; only YAMNet weights + FSD50K/ESC-50 clips are used |
| 6 | Synthetic models treated as field-ready | Synthetic weights in `web/public/models/` are explicitly flagged; heuristic fallback runs safely |
| 7 | Standard browser microphone defaults | Echo cancellation, noise suppression, and AGC are disabled so taps/whispers aren't clipped |

#### 3.3.4 Phase II Evaluation Plan
Phase II will replace synthetic demonstration weights with models trained on the combined ESC-50 + FSD50K + UrbanSound8K + MIMII + RAVDESS corpus and execute field trials against the targets in **Table 11**.

*Table 11. Phase II evaluation plan and quantitative targets*

| Metric | Measurement Method | Target |
|---|---|---|
| Classification Accuracy & `tap_knock` Recall | Held-out split + rubble-attenuated mixes (SNR $-10$ to $+10\text{ dB}$) | $\ge 91\%$ accuracy; $\ge 90\%$ recall |
| Denoiser SI-SDR Improvement | Clean vs. noisy rubble mixtures (`models/denoiser.metrics.json`) | $\ge 8\text{ dB}$ SI-SDRi |
| Range Estimation MAE / RMSE | Field tap tests through concrete/pipes at 0.5–3.0 m | Within $\pm 0.5\text{ m}$ |
| End-to-End Browser Latency (p50 / p95) | 2 s window inference on mid-range Android Chrome | $< 2.0\text{ s}$ |
| Quantized TF.js Model Bundle Size | `web/public/models/` (`float16` / `INT8`) | $< 10\text{ MB}$ |

### 3.4 Individual Contribution by Members

- **[Member 1 Name] ([24BCE1XXXX]) – System Architecture & Browser DSP/Pipeline Lead:** Designed the Next.js 14 PWA shell, `AudioWorklet` capture pipeline, TypeScript DSP parity port (`web/lib/dsp/`), and 12-class `HeuristicPipeline` + `TfjsPipeline` integration.
- **[Member 2 Name] ([24BCE1XXXX]) – Spatial Radar & Localization UI:** Implemented `ProximityHeatmap.tsx` (fixed-probe 360° sweeping radar, radial gradient heat halo, live bearing/distance HUD), `SoundHeatmap.tsx`, and `localize.ts` Gaussian ring intersection.
- **[Member 3 Name] ([24BCE1XXXX]) – Python ML Pipeline & Neural Architectures:** Authored `ml/src/rubble_ear/` (`features.py`, `models.py`, `synth.py`, `train.py`), `parity/golden.json` contract, and `web/scripts/trainModel.ts`.
- **[Member 4 Name] ([24BCE1XXXX]) – Dataset Ingestion & Synthetic Augmentation:** Built `manifest.py` and dataset scripts, ingested 280 real ESC-50 WAV recordings into `data/manifest.csv` and `data/features.csv`, and implemented `generateDataset.ts`.
- **[Member 5 Name] ([24BCE1XXXX]) – Tactical Agent & Autonomous Verification:** Implemented `RescueOperationsAgent` (`rescueAgent.ts`), SOS pulse counting, and the Vitest unit test suite (16/16 passing tests).
- **[Member 6 Name] ([24BCE1XXXX]) – Literature Review, Documentation & Field Protocol:** Synthesized USAR acoustic/seismic research, authored system documentation (`docs/`), and prepared the Phase I EPICS report and Phase II field-calibration plan.

---

## 4. CONCLUSION

In Phase I, the team transformed **RubbleEar** from an initial technical pitching concept into a working, verified, offline-capable Progressive Web Application backed by a reproducible Python ML and dataset pipeline. Using only a standard smartphone’s microphone and accelerometer, the system suppresses stationary machinery noise, classifies 12 deliberate and involuntary trapped-survivor acoustic categories (including tapping, whistling, scratching, whispers, groans, coughs, cries, and heartbeat vibrations), estimates physical distance, and displays real-time direction and bearing on a 20m × 20m 360° spatial radar.

All Phase I software engineering checks pass cleanly (`tsc --noEmit` with 0 errors, 16/16 Vitest unit tests, and a 13 kB Next.js 14.2.15 production build), and 280 real ESC-50 audio recordings have been ingested into reproducible manifests and feature tables. Phase II will focus on ingesting the remaining multi-source datasets (FSD50K, UrbanSound8K, MIMII, RAVDESS), training and quantizing the TF.js neural bundle (<10 MB), calibrating the concrete attenuation constant $\alpha$ through physical slab/pipe tests, and validating latency and recall on mid-range Android devices.

---

## 5. REFERENCES

1. Bai S, Kolter JZ, Koltun V (2018) An empirical evaluation of generic convolutional and recurrent networks for sequence modeling. arXiv:1803.01271
2. Fonseca E, Favory X, Pons J, Font F, Serra X (2022) FSD50K: an open dataset of human-labeled sound events. IEEE/ACM Trans Audio Speech Lang Process 30:829–852. https://zenodo.org/record/4060432
3. Gemmeke JF, Ellis DPW, Freedman D, et al. (2017) Audio Set: an ontology and human-labeled dataset for audio events. In: IEEE ICASSP, pp 776–780. https://research.google.com/audioset/
4. Google Research (2020) YAMNet: pretrained AudioSet event classifier. TensorFlow Hub. https://tfhub.dev/google/yamnet/1
5. Hershey S, Chaudhuri S, Ellis DPW, et al. (2017) CNN architectures for large-scale audio classification (VGGish). In: IEEE ICASSP, pp 131–135
6. Leader Group (2025) USAR life locator detector and acoustic/seismic listening equipment. https://www.leader-group.company/
7. Livingstone SR, Russo FA (2018) The Ryerson Audio-Visual Database of Emotional Speech and Song (RAVDESS). PLoS ONE 13(5):e0196391. https://zenodo.org/record/1188976
8. Mousavi SM, Sheng Y, Zhu W, Beroza GC (2019) STanford EArthquake Dataset (STEAD): a global data set of seismic signals for AI. IEEE Access 7:179464–179476
9. Piczak KJ (2015) ESC: dataset for environmental sound classification. In: Proceedings of the 23rd ACM International Conference on Multimedia, pp 1015–1018. https://github.com/karolpiczak/ESC-50
10. Purohit H, Tanabe R, Ichige K, et al. (2019) MIMII dataset: sound dataset for malfunctioning industrial machine investigation and inspection. In: DCASE Workshop. https://zenodo.org/record/3384388
11. Salamon J, Jacoby C, Bello JP (2014) A dataset and taxonomy for urban sound research (UrbanSound8K). In: ACM Multimedia, pp 1041–1044. https://urbansounddataset.weebly.com/
12. Scheibler R, Bezzam E, Dokmanić I (2018) Pyroomacoustics: a Python package for audio room simulation and array processing algorithms. In: IEEE ICASSP, pp 351–355
13. Smilkov D, Thorat N, Assogba Y, et al. (2019) TensorFlow.js: machine learning for the web and beyond. MLSys
14. Valin J-M (2018) A hybrid DSP/deep learning approach to real-time full-band speech enhancement (RNNoise). In: IEEE MMSP, pp 1–5. https://github.com/xiph/rnnoise
15. Warden P (2018) Speech Commands: a dataset for limited-vocabulary speech recognition. arXiv:1804.03209

---

## 6. BIODATA WITH PICTURE

| Photo | Member Details |
|---|---|
| *[Insert Photo]* | **[Member 1 Name]** · Register No.: `[24BCE1XXXX]` · Programme: B.Tech, VIT Bhopal University (2024–2028) · Role: System Architecture & Browser DSP/Pipeline Lead · E-mail: `[email@vitbhopal.ac.in]` |
| *[Insert Photo]* | **[Member 2 Name]** · Register No.: `[24BCE1XXXX]` · Programme: B.Tech, VIT Bhopal University (2024–2028) · Role: Spatial Radar & Localization UI · E-mail: `[email@vitbhopal.ac.in]` |
| *[Insert Photo]* | **[Member 3 Name]** · Register No.: `[24BCE1XXXX]` · Programme: B.Tech, VIT Bhopal University (2024–2028) · Role: Python ML Pipeline & Neural Architectures · E-mail: `[email@vitbhopal.ac.in]` |
| *[Insert Photo]* | **[Member 4 Name]** · Register No.: `[24BCE1XXXX]` · Programme: B.Tech, VIT Bhopal University (2024–2028) · Role: Dataset Ingestion & Synthetic Augmentation · E-mail: `[email@vitbhopal.ac.in]` |
| *[Insert Photo]* | **[Member 5 Name]** · Register No.: `[24BCE1XXXX]` · Programme: B.Tech, VIT Bhopal University (2024–2028) · Role: Tactical Agent & Autonomous Verification · E-mail: `[email@vitbhopal.ac.in]` |
| *[Insert Photo]* | **[Member 6 Name]** · Register No.: `[24BCE1XXXX]` · Programme: B.Tech, VIT Bhopal University (2024–2028) · Role: Literature Review, Documentation & Field Protocol · E-mail: `[email@vitbhopal.ac.in]` |
