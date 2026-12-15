# Steady

**A privacy-minded interview practice workspace that helps people rehearse, retrieve, and improve answers without inventing their experience.**

Steady combines structured mock interviews, reusable story mapping, product-case practice, delivery signals, and a consent-first live companion. The product is built around a simple constraint: AI may help organize and retrieve what the candidate already knows, but it should not fabricate evidence, silently rewrite history, or turn private practice data into a public dataset.

[Run locally](#run-locally) · [Try the Live Companion](#live-mock-companion) · [Read the product spec](docs/teams-mock-copilot-prd.md)

## What Steady does

### Practice

- Run a full behavioral mock or record one answer at a time.
- Keep multiple attempts and explicitly choose a Best Answer.
- Receive adaptive follow-ups grounded in the current question, prior answers, resume, and role context.
- Repair obvious ASR errors without silently strengthening or rewriting factual claims.

### Organize

- Map canonical interview questions into reusable mother-question themes.
- Connect one experience to multiple competencies in the Story Bank.
- Preserve the difference between a raw transcript, a repaired transcript, and a reviewed answer.

### Explore product cases

- Practice product design, root-cause analysis, metrics, strategy, launch, prioritization, estimation, technical product sense, and model evaluation.
- Keep one case prompt fixed while the interviewer asks follow-ups around it.
- Include working notes in the final review without treating them as hidden ground truth.

### Review delivery

- Inspect transcript, pacing, WPM, and optional gaze patterns.
- Compute gaze landmarks in the browser and send only aggregate coaching signals to the server.
- Treat delivery labels as explainable coaching cues—not claims about intent, honesty, or cheating.

## Live Mock Companion

The [`live-companion/`](live-companion/) app supports **consented mock interviews** in Teams on the web:

```text
shared interviewer audio
          ↓
transcription-only Realtime session
          ↓
question boundary detection
          ↓
read-only Best Answer index
          ↓
Top 3 grounded matches + source previews
          ↓
manual review / downloadable session summary
```

It captures the shared remote tab audio rather than the candidate's microphone when headphones are used. A manual question field and **Search now** action remain available when automatic segmentation is wrong.

The retrieval layer combines TF-IDF similarity, intent concepts, mother-theme matching, and entity overlap. Full answer bodies remain server-side until the user explicitly opens one result.

## Results

| Metric | Result | Why it matters |
| --- | --- | --- |
| **Best Answer Recall@3** | **98.4%** (93.3% on held-out paraphrases) | The correct experience stays available despite different interviewer wording. |
| **Theme Recall@3** | **100%** | The system recognizes the underlying competency, not only lexical overlap. |
| **Top 3 retrieval latency, P95** | **< 10 ms** | Retrieval adds no noticeable delay to a live conversation. |
| Stable question text, P95 | ≤ 2.5 s target, benchmark in progress | The interface should not lag behind the interviewer. |

Measured with `npm run eval` against a private store of 46 reviewed Best Answers. The private store is not published; the repository ships a synthetic set so the eval can be reproduced.

## Privacy boundaries

- Practice sessions live in `data/`; recordings live in `uploads/`. Both are ignored by Git.
- Environment files and API keys are excluded from version control.
- Audio/video recording is opt-in rather than implicit.
- The Live Companion reads the Best Answer store but never writes to it.
- Raw shared audio is streamed for transcription and is not saved by the companion.
- Review exports omit audio and full Best Answer bodies.
- API logs must not contain Realtime tokens, full answers, or audio content.
- Screen sharing is optional; sampled frames are used for the active response and are not written to session storage.

## Architecture

```mermaid
flowchart LR
    UI[Next.js practice workspace] --> API[Interview and review APIs]
    API --> STORE[Local session store]
    API --> RETRIEVAL[Question and knowledge retrieval]
    API --> MODEL[Optional OpenAI feedback]

    AUDIO[Consented shared audio] --> RT[Realtime transcription]
    RT --> DETECT[Question detector]
    DETECT --> INDEX[Read-only Best Answer index]
    STORE --> INDEX
    INDEX --> MATCH[Grounded Top 3 matches]
```

The core product remains useful without an API key: built-in questions, deterministic retrieval, local storage, and delivery review still work. OpenAI is optional for adaptive interviewing, transcript-aware feedback, and Realtime transcription.

## Run locally

Requirements: Node.js 20+ and a modern Chromium browser.

```bash
git clone https://github.com/YifeiC727/steady.git
cd steady
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Camera and microphone access work on localhost. Chrome provides the most complete browser speech support.

`OPENAI_API_KEY` is optional for the main workspace. When absent, model-backed feedback is disabled and local functionality remains available.

## Run the companion with synthetic data

The repository contains a deliberately fictional sample store. It does not include personal interview recordings, resumes, or real Best Answers.

```bash
# from the repository root
cp -R live-companion/examples/sample-data data
cd live-companion
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3100`. Search and UI review work with the sample data. Live transcription additionally requires `OPENAI_API_KEY`.

## Validation

```bash
# main application
npm run typecheck
npm run build

# live companion
cd live-companion
npm run typecheck
npm test
npm run eval
npm run build
```

The companion tests exercise Best Answer resolution, data isolation, cache invalidation, API response boundaries, question segmentation, continuation merging, cancellation, reconnect behavior, and review-export privacy.

## Current limitations

- The Live Companion Web MVP requires Teams in Chrome or Edge with explicit tab-audio sharing.
- Manual end-to-end Teams acceptance remains part of the release checklist.
- The constrained Quick Outline / Full Answer composer is not part of the current companion build.
- Desktop Teams audio capture is deferred; the current reliable path is Teams on the web.
- Retrieval quality depends on the candidate maintaining a reviewed Best Answer set.

## Repository map

```text
app/                 practice, library, story, map, and case interfaces
lib/                 interview logic, retrieval, storage, and coaching
hooks/               speech, gaze, and Realtime browser integrations
live-companion/      consent-first live retrieval application
docs/                product and implementation specifications
```

## Roadmap

- Complete manual Teams acceptance across supported browser/OS combinations.
- Add source-constrained Quick Outline and Full Answer modes.
- Evaluate embeddings only if the deterministic retrieval baseline misses the target.
- Improve recovery telemetry for reconnects and interrupted sessions.
- Package a short product walkthrough and reproducible benchmark report.

## License

[MIT](LICENSE)
