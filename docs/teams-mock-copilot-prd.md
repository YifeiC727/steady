# Steady: Real-Time Answer Assistant for Teams Mock Interviews PRD

**Document status:** Ready for development handoff  
**Version:** v1.0  
**Date:** 2026-10-18  
**Scope:** Mock interviews with informed consent from all participants, personal practice, and demos

## 1. Product Overview

When the user runs a mock interview over Microsoft Teams, Steady takes the meeting audio that the user chooses to share. It transcribes the interviewer's questions in real time and finds the most relevant content among the Best Answers already selected in Steady. The system first shows answer points that are quick to scan. On request, it then combines them into a spoken-style sample answer.

The core of this feature is not having the model invent experiences. It is about letting the user quickly find, rearrange, and practice real content they have already reviewed and selected as a Best Answer, even when the question is new.

### Core Value

- Get a transcript of the interviewer's speech even when wearing headphones during a Teams mock interview.
- Match questions that are worded differently but have similar intent to existing Best Answers.
- Show high-confidence, traceable answer hints within a few seconds after the question ends.
- Keep the user's original facts, projects, metrics, and personal phrasing. Do not mix experiences that contradict each other.

## 2. Background and Existing Foundation

The existing project lives in `Interview_prep_ai`. The product is called Steady. The tech stack is Next.js 15, React 19, and TypeScript.

Already in place:

- A Behavioral Question Bank with 77 canonical questions.
- A Question Map that groups questions into mother themes such as motivation, leadership, conflict, ambiguity, data, and technical.
- Multiple answer attempts, manual answer entry, and Best Answer selection.
- An OpenAI Realtime WebRTC connection and the basics of real-time speech transcription.
- Local JSON session storage and a Library API.

How Best Answers are stored today:

- `data/preferences/best-answers.json` stores `questionId -> { sessionId, createdAt }`.
- The answer itself still lives in `answers[]` inside `data/{sessionId}.json`.
- `GET /api/library` resolves these references and returns `bestAttempt`.

So the first development step must be a stable layer for reading and indexing Best Answers. Do not treat the preferences file as the answer text.

## 3. Users and Use Cases

### Target Users

- Candidates preparing for behavioral interviews.
- Users doing Teams mock interviews with friends, mentors, or an AI interviewer.
- Users who already maintain Best Answers in the Steady Question Bank.

### Main Flow

1. The user opens the Live Mock Companion page in Steady.
2. The user picks a language and an audio source, then explicitly clicks "Start sharing audio".
3. Steady shows live captions.
4. The system detects that the interviewer has mostly finished a question.
5. The system uses the stabilized question text to search Best Answers.
6. The page immediately shows the most relevant answer cards and their sources.
7. The system streams a short answer outline. The user can expand a full spoken-style answer.
8. When a follow-up question comes, the system updates the question context and searches again.
9. After the mock ends, the user can review the questions, match results, and latency records. Raw meeting audio is not saved by default.

## 4. Product Boundaries

### MVP Includes

- System or tab audio capture that the user explicitly authorizes.
- English first, with support for Chinese and mixed Chinese-English transcription.
- Streaming captions and end-of-question detection.
- Search over selected Best Answers only.
- Top 3 matches, with confidence, the original question, and the answer source.
- Combined key points based on Best Answers, plus an optional full sample answer.
- A manual "Search now" button as a fallback when automatic segmentation fails.
- The user can pause, resume, or stop capture at any time.

### MVP Excludes

- Recording without consent, running hidden, or evading detection by the meeting platform.
- Speaking in Teams on the user's behalf.
- Inventing personal experiences, project data, or achievements.
- General internet search.
- Treating all past attempts as high-quality sources. The MVP uses Best Answers only.
- Covert help during real hiring interviews.

## 5. Functional Requirements

### FR-1: Best Answer Resolution and Normalization

Add a service function, for example `getResolvedBestAnswers()`, that does the following:

1. Read the Best Answer selections.
2. Load the session by `sessionId`.
3. Find the exact `InterviewAnswer` by `createdAt`.
4. Add the canonical prompt, category, and source from the Question Bank.
5. Add the mother theme and question twist from the Question Map.
6. Pick the answer text in this order of priority:
   - `polishedAnswer`
   - `repairedTranscript`
   - `transcript`
7. Skip dangling references, empty answers, and sessions that fail to load. Log a warning that helps diagnose the problem.

Suggested normalized structure:

```ts
type ResolvedBestAnswer = {
  questionId: string;
  canonicalQuestion: string;
  attemptedQuestion: string;
  category: string;
  motherId: string;
  twist: string;
  answerText: string;
  sessionId: string;
  answerCreatedAt: string;
  updatedAt: string;
};
```

### FR-2: Searchable Index

Each time a Best Answer is added, changed, or deselected, or its answer text changes, invalidate the index and rebuild the affected entries.

The MVP uses hybrid ranking:

- Canonical question text similarity.
- Attempted question text similarity.
- Mother theme match.
- Question twist match.
- Category match.
- Matches on key entities and skills in the answer text.

Recommended scoring logic:

```text
finalScore =
  0.55 * semanticSimilarity
  + 0.20 * canonicalQuestionSimilarity
  + 0.15 * motherThemeMatch
  + 0.10 * keywordEntityOverlap
```

If embeddings are not added yet, start with a deterministic baseline of BM25/term overlap plus `inferMotherId()`. The interface must allow swapping in embeddings later. Store the index only locally or on a controlled backend. Do not expose the full question bank in browser logs.

### FR-3: Meeting Audio Capture

Two implementation paths are supported:

#### Path A: Web MVP

- Use `getDisplayMedia()` so the user actively picks a shared source that includes audio.
- The UI must check that the returned MediaStream actually contains an audio track.
- If the current browser or OS cannot share audio from the Teams desktop app, show a clear message. Let the user switch to a Teams Web tab or fall back to the microphone.

#### Path B: Reliable Desktop Version

- Use Electron/Tauri with native audio APIs to capture a specific app or the system output.
- On macOS, use the screen and system audio capture provided by the OS, with user permission.
- On Windows, use WASAPI loopback.
- The desktop version is a later phase, after the Web MVP is validated. It should not block search or UI work.

Capture must be explicit, visible, and stoppable. Raw audio is not saved by default.

### FR-4: Streaming Transcription

- Reuse or extract the Realtime WebRTC logic in `useRealtimeInterview`.
- Add support for a "meeting input stream". Do not assume input always comes from a microphone track.
- Show the partial transcript and the final transcript.
- Keep the current utterance, the last 2–3 interviewer turns, and timestamps.
- On error, allow reconnecting and keep the most recent stable captions on screen.

### FR-5: End-of-Question Detection

Automatic triggering must combine:

- End-of-speech events from server-side or client-side VAD.
- A silence window of at least about 700–1200 ms, configurable.
- Whether the text reads like a complete question or instruction.
- A minimum valid text length.
- Lower end confidence for unfinished phrases such as “and…”, “also…”, “one more thing…”.

Interaction rules:

- The partial transcript can be used to prefetch search results, but must not replace the official results directly.
- The stable/final transcript triggers the official ranking.
- When new speech arrives, cancel any old generation request that is still running.
- Provide "Search now", "Search again", and "This is not a question" buttons.

### FR-6: Answer Search and Display

The first official search returns the Top 3, each with:

- The original canonical/attempted question.
- The mother theme/category.
- The match confidence.
- A preview of the first few lines of the answer.
- A "View original Best Answer" action.

Low-confidence behavior:

- If Top 1 is below the threshold, do not present it as a sure answer.
- Show "No high-confidence match found" and keep the Top 3 candidates for the user to pick from.
- After the user picks a candidate, combining can continue.

### FR-7: Constrained Answer Combining

The generator may only use the retrieved Best Answers. It receives the current question and explicit source IDs for the candidate answers.

Output has two layers:

1. **Quick Outline**: 4–6 short points. Aim to start showing them within 2 seconds after the question ends.
2. **Full Practice Answer**: An expandable, spoken-style sample answer of about 60–120 seconds.

Generation rules:

- Do not add numbers, companies, roles, tools, or results that are not in the sources.
- When answers have conflicting facts, do not merge them. Prefer Top 1, or explicitly ask the user to pick an experience.
- For behavioral questions, use a natural Situation → Action → Result → Learning structure by default, but do not show STAR labels mechanically.
- Shift the focus to fit the question twist instead of copying the original answer mechanically.
- List in the UI which Best Answers were used.

### FR-8: Session and Privacy

- Before starting, show the purpose, the audio source, and the storage policy.
- Audio is not saved by default. Captions and match records also live only for the lifetime of the current page by default.
- If the user chooses to save a mock review, save the questions, stable transcript, selected sources, generated output, and latency metrics.
- API logs must not print full Best Answers, audio content, or Realtime tokens.
- The page always shows the capture state: capturing, paused, or stopped.

## 6. Page Design

Suggested new route: `/live-companion`.

### Setup State

- Audio source selection and permission explanation.
- Language selection.
- Best Answer index status: count, last update time, and number of invalid references.
- "Test audio" with a live level meter.
- A "Start Mock Companion" button.

### Live State

Three-column layout, or a responsive two-column layout:

- Top: capture status, transcription status, total latency, pause/stop.
- Left: live captions and detected questions.
- Center: Quick Outline and the expandable full answer.
- Right: source cards for the Top 3 Best Answers.

Highlight the Quick Outline by default and collapse the full long answer, so long text does not dominate the screen.

### Error/Empty States

- No audio track.
- Realtime API not configured, or the connection failed.
- No Best Answer selected yet.
- No high-confidence match found.
- macOS or the browser does not support the current Teams audio source.

Every state must offer a next step. Do not show only an error code.

## 7. API Suggestions

### `GET /api/best-answers/index`

Returns an index summary and, optionally, the normalized entries. By default, do not send all full answers to the frontend.

```json
{
  "count": 42,
  "updatedAt": "2026-10-18T20:00:00.000Z",
  "warnings": []
}
```

### `POST /api/best-answers/search`

```json
{
  "query": "Tell me about a time you disagreed with a stakeholder",
  "language": "English",
  "limit": 3,
  "conversationContext": []
}
```

Returns the matches, each score component, and whether the confidence threshold was met.

### `POST /api/live-companion/compose`

Input is the current question and candidate IDs that the server can verify. The server resolves the original Best Answers again and must not trust answer text sent back by the browser. The response is streamed.

## 8. Non-Functional Requirements

### Latency Targets

Timing starts when the interviewer stops speaking:

- Stable question text: P50 ≤ 1.2 s, P95 ≤ 2.5 s.
- Top 3 search results: P50 ≤ 300 ms, P95 ≤ 800 ms after stable text is ready.
- First Quick Outline token: P50 ≤ 2.0 s, P95 ≤ 4.0 s after stable text is ready.
- After the user clicks "Search now", Top 3 P95 ≤ 1 s.

### Accuracy Targets

- On a set of at least 50 real or reworded behavioral prompts, Recall@3 for the correct mother theme ≥ 90%.
- For questions that have a matching Best Answer, Recall@3 for the human-labeled correct answer ≥ 85%.
- When no reliable match exists, show a low-confidence notice instead of forcing a generated answer.
- Fact-fidelity tests must show no hard facts from outside the sources.

### Reliability and Observability

Record these metrics, without sensitive text:

- ASR first-word latency and final latency.
- End-of-question detection latency.
- Search latency, Top 1 score, and how often users pick a different match.
- Compose time-to-first-token.
- Number of cancelled requests, number of reconnects, and error types.

## 9. Testing Requirements

### Unit Tests

- Best Answer references resolve correctly.
- Handling of a missing session, a createdAt mismatch, and empty text.
- Text priority `polishedAnswer > repairedTranscript > transcript`.
- Mother theme and twist metadata are filled in.
- Ranking is stable, limit works, and low confidence is detected.
- The fact-constraint prompt and server-side validation of candidate IDs.

### Integration Tests

- The index updates after a Best Answer is added or deselected.
- Streaming captions going from partial to final trigger only one official compose.
- A new question cancels the previous unfinished generation.
- Recovery works after Realtime disconnects.
- With no audio track, the app does not enter a fake listening state.

### Manual Acceptance

- Teams Web + headphones.
- Teams desktop app + a supported system audio path.
- Questions in English, Chinese, and mixed Chinese-English.
- Back-to-back follow-ups, long pauses, self-corrections, and pauses mid-sentence.
- Questions worded completely differently from the canonical question but with the same intent.

## 10. Implementation Order

### Phase 1: Search Core

- Implement `getResolvedBestAnswers()`.
- Build a deterministic search baseline and a test corpus.
- Add the search API.
- Verify Recall@3 with a CLI or a simple test page.

### Phase 2: Live Companion Web MVP

- Add `/live-companion`.
- Connect the shared audio stream that the user authorizes.
- Extract and reuse Realtime transcription.
- Implement captions, segmentation, Top 3, and manual triggering.

### Phase 3: Answer Combining

- Add the constrained streaming compose API.
- Implement Quick Outline, Full Answer, and source display.
- Add request cancellation, low-confidence handling, and fact-fidelity safeguards.

### Phase 4: Quality and Desktop Reliability

- Tune hybrid ranking and thresholds with the labeled set.
- Add an embedding index (if the baseline falls short).
- Validate Teams desktop audio on macOS/Windows. Build a desktop companion if needed.
- Complete acceptance for latency, privacy, and error recovery.

## 11. MVP Acceptance Criteria

The work is done only when all of the following are met:

1. When the user wears headphones and runs a Teams mock over a supported audio sharing path, the page shows live captions of the interviewer.
2. The system searches only selected Best Answers and does not mix regular attempts into the results.
3. On the test set, Recall@3 for the correct answer is 85% or higher.
4. After the question ends, Top 3 appears within 800 ms at P95, and the Quick Outline starts within 4 seconds at P95.
5. Every generated result can be traced back to one or more Best Answers.
6. The system never stitches contradicting experiences into one answer and never adds hard facts from outside the sources.
7. The user can pause or stop capture at any time, and raw audio is not saved by default.
8. Unsupported browsers or audio sources get a clear error message and a workable alternative.
9. The new feature passes the TypeScript build. Key resolution, search, and state transitions have automated tests.

## 12. Handoff Notes for Claude Development

Before writing code, read:

- `README.md`
- `lib/types.ts`
- `lib/store.ts`
- `lib/question-map.ts`
- `lib/interviewer.ts`
- `app/api/library/route.ts`
- `app/api/library/answers/route.ts`
- `hooks/useRealtimeInterview.ts`
- `data/preferences/best-answers.json`

The working tree may already have uncommitted changes. Do not overwrite or revert user changes unrelated to this feature. Follow Phase 1 → Phase 2 → Phase 3 strictly. At each phase, run the build and the related tests before moving on.

The top priority is not the full UI. It is a tested `ResolvedBestAnswer[]` data layer and a search API that reliably returns the Top 3 for reworded questions. The audio and generation layers both depend on this foundation.
