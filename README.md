# Steady

![Steady: practice interviews with your own stories](docs/images/steady-overview.png)

Steady is an app for practicing job interviews. It solves three problems I had when I prepared for product manager interviews.

## The problems

![Three problems and how Steady solves each one](docs/images/steady-problems.png)

### 1. Practice questions are generic

Most question lists are the same for everyone. Real interviewers ask about your resume and the job you applied for. Practicing with a generic list does not prepare you for that. The help you need also changes over time. At first you need help structuring your answers. Later you need an interviewer who gives no hints at all. Most tools offer only one of these.

**What Steady does:** It writes behavioral questions from your resume and the job description. Some of them dig into specific projects on your resume. Case questions match the role and company you enter. You also choose how much help you get during the mock interview. Start with a lot of support. Then turn it down until it feels like the real thing.

### 2. Too many questions, too few stories

There are hundreds of behavioral questions. Most candidates have only a handful of strong experiences to answer them with. Each experience can answer many questions. A product launch can be a leadership story. It can also be a story about conflict or failure. It is hard to keep track of which story fits which question. It is also hard to see which question types none of your stories cover.

**What Steady does:** The Story Bank sorts every answer you practice under the experience it uses. It shows which question types each story already covers. It also shows your best answer for each one.

### 3. Nerves make you forget what you prepared

You can know a story well and still go blank when you are nervous. A mock interview with a friend can feel tense too. The question comes in different words. You do not connect it to the story you prepared.

**What Steady does:** The Live Companion runs during a mock interview. It listens to the question and shows the saved answers that fit it best. This helps you practice linking new questions to your own stories.

Steady does not write answers for you. It helps you prepare and organize your own answers.

## Tailored mock interviews

Before a mock interview, you enter the role and company. You paste your resume and, if you have it, the job description. Behavioral questions draw on both. Follow-up questions react to what you just said.

You can set how much help you get. **Answer support** works for both behavioral and case interviews:

| Level | What you see |
| --- | --- |
| Question only | Just the question |
| Key anchors | A few short reminders, such as "Lead with the answer" |
| Full map | A full answer structure to follow |

Case interviews have a second setting. It controls how the interviewer behaves:

| Interviewer style | What happens |
| --- | --- |
| Real interviewer | The interviewer stays restrained. It answers questions but does not guide you. |
| Silent until report | No feedback until the case ends |
| Feedback after each answer | A short check after every answer |
| Live structure + checkpoints | The case structure is shown as you go. You also get feedback after each answer. |

Case types: product design · metrics · root cause · strategy · prioritization · estimation · launch · model evaluation

## Story Bank

Open the Story Bank and click **Add story** for each core experience. You give it a title and a short summary. You also list the key facts and a few keywords you use when you tell it. Steady then sorts every behavioral answer you practice under the story it uses.

A new install shows two example stories. They disappear once you add your own.

For each experience, the Story Bank shows:

- which question types it already covers, such as leadership or conflict
- your best answer for each of those question types
- how many times you have practiced it

Questions like "Tell me about yourself" and "Why this company" have their own section. They are not tied to one experience.

## Other features

**Practice**

- Answer a single question instead of running a full mock interview.
- Answer the same question several times and mark the attempt you like best.
- Fix speech-recognition mistakes in your transcript. Steady does not change what you said.
- Take notes during a case. The notes are included in your review.

**Group similar questions**

- Steady groups questions that ask for the same thing. For example, "a conflict with a teammate" and "a disagreement with your manager" go in the same group.

**Review how you spoke**

- Read your transcript and see how fast you spoke.
- Optionally see where you were looking. Eye tracking runs in your browser. Only summary numbers go to the server.

## Live Companion

The `live-companion/` folder contains a separate app for mock interviews. A friend asks you questions on a video call. The app listens to the question. It then shows the three saved answers that fit best. You can open any of them to see the full answer.

If the app misses a question, you can type it in and click **Search now**. After the mock interview, you can see which questions none of your stories covered.

## Results

![Search results: 98.4% top-3 accuracy, 93.3% on reworded questions, under 10 ms](docs/images/steady-results.png)

| Metric | Result |
| --- | --- |
| The right saved answer is in the top 3 | **98.4%** of questions (93.3% for reworded questions not used in tuning) |
| The right question group is in the top 3 | **100%** |
| Search time, 95th percentile | **under 10 ms** |

These numbers come from `npm run eval`, run against 46 of my own saved answers. Those answers are private and not in this repository. The repository includes a small made-up set so you can run the same evaluation.

## Privacy

- Practice sessions are saved in `data/` and recordings in `uploads/`. Git ignores both folders.
- API keys and `.env` files are not committed.
- Steady only records audio or video if you turn recording on.
- The Live Companion can read your saved answers but cannot change them.
- The Live Companion does not save audio.
- The session summary you can download does not include audio or full answers.

## Architecture

```mermaid
flowchart LR
  subgraph Practice[Practice app · Next.js]
    COACH[Speech + gaze coaching<br/>in the browser]
    PAGES[Interview / Practice /<br/>Library / Story Bank pages]
    API[Session, Library and<br/>Story Bank APIs]
    GEN[Question generator<br/>built-in bank + your resume]
    STORY[Story Bank matcher]
    COACH --> PAGES
    PAGES <--> API
    API --> GEN
    API --> STORY
  end

  subgraph Data[Local data folder · the companion only reads it]
    SESS[(Sessions)]
    BEST[(Best answers)]
    STORIES[(Stories)]
  end

  subgraph Companion[Live Companion · Next.js · mock interviews]
    CAP[Shared audio capture]
    RTS[Realtime session<br/>WebRTC]
    QEND[Question-end detector]
    INDEX[Answer index<br/>keywords + themes, no AI model]
    PANEL[Top 3 saved answers]
    CAP --> RTS
    RTS --> QEND
    QEND --> INDEX
    INDEX --> PANEL
  end

  subgraph OpenAI[OpenAI · optional]
    RESP[Responses API<br/>questions + feedback]
    RT[Realtime transcription]
  end

  API <--> SESS
  API <--> BEST
  STORY <--> STORIES
  SESS --> INDEX
  BEST --> INDEX
  GEN -.-> RESP
  RTS <-.-> RT

  classDef app fill:#e4f1ea,stroke:#1f5c4a,color:#123a2d
  classDef key fill:#1f5c4a,stroke:#123a2d,color:#ffffff,font-weight:bold
  classDef data fill:#fdf1e3,stroke:#c07a35,color:#4a2c0c
  classDef comp fill:#e3ecff,stroke:#2f5bd3,color:#14204a
  classDef ext fill:#f4f4f4,stroke:#9a9a9a,color:#555555,stroke-dasharray:4 3

  class PAGES,COACH,API,GEN app
  class STORY,INDEX key
  class SESS,BEST,STORIES data
  class CAP,RTS,QEND,PANEL comp
  class RESP,RT ext

  style Practice fill:#f3faf6,stroke:#1f5c4a,color:#1f5c4a
  style Data fill:#fffaf3,stroke:#c07a35,color:#c07a35
  style Companion fill:#f5f8ff,stroke:#2f5bd3,color:#2f5bd3
  style OpenAI fill:#fafafa,stroke:#9a9a9a,color:#777777
```

The two dark green boxes are the core of the product. The **Story Bank matcher** sorts your answers under your stories. The **answer index** finds your saved answers during a mock interview. Both apps share one local data folder, and the Live Companion only reads it. Dashed boxes are optional OpenAI services.

Both apps are written in TypeScript with Next.js. Answer search does not use an AI model. It compares words and topics, so it is fast and gives the same result every time.

You can use most of Steady without an OpenAI key. Practice, search and saving work without one. You need a key for AI follow-up questions and feedback. Live transcription also needs a key.

## Run it

You need Node.js 20 or later and Chrome or Edge.

```bash
git clone https://github.com/YifeiC727/steady.git
cd steady
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. To use AI features, add your key to `OPENAI_API_KEY` in `.env.local`.

### Run the Live Companion with sample data

The sample data is made up. It contains no real answers or recordings.

```bash
# from the repository root
cp -R live-companion/examples/sample-data data
cd live-companion
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3100. Search works without a key. Live transcription needs `OPENAI_API_KEY`.

## Tests

```bash
# main app
npm run typecheck
npm run build

# Live Companion
cd live-companion
npm run typecheck
npm test
npm run eval
npm run build
```

The Live Companion has 81 tests. They cover answer search and question detection. They also check that the app reconnects after a dropped connection and that downloads leave out private content.

## Limitations

- Search is only as good as your saved answers. If you have not saved an answer for a topic, the app cannot find one.

## Next steps

- Add short answer outlines built only from your saved answers.
- Try embedding-based search if word-based search stops being accurate enough.
- Record a short demo video.

## Folders

```text
app/              pages of the practice app
lib/              interview logic and answer search
hooks/            browser code for speech and eye tracking
live-companion/   the Live Companion app
docs/             product spec and README images
```

## About the screenshots

All screenshots use made-up demo data: fictional companies, stories and answers.

## License

[MIT](LICENSE)
