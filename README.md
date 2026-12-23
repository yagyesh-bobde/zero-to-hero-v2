# Zero to Hero, interactive

A complete, independent web learning companion to [Andrej Karpathy’s Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html). All eight lectures become 48 original lessons, 96 knowledge checks, 48 executable Python challenges, and nine interactive visual experiments.

[**Start learning →**](https://zero-to-hero-v2.vercel.app) · [Original lectures](https://zero-to-hero-v2.vercel.app/#/resources/lectures) · [GitHub](https://github.com/yagyesh-bobde/zero-to-hero-v2)

## Why I built this

My way of learning is hands-on: change something, see what happens, explain it, then build it myself. I wanted a way to work through the ideas in Zero to Hero in smaller, interactive steps, alongside the original videos. This companion turns that approach into a learning path with visual experiments, runnable code, and questions that check understanding.

Andrej Karpathy created the original course and deserves the credit for its teaching and progression. This project offers another way to practice those ideas. Every chapter and lesson links back to its original YouTube lecture, and all eight videos are available in the app’s Resources page.

## Run

### React Native OTA course

The independent [React Native OTA module](https://zero-to-hero-v2.vercel.app/react-native-ota) lives at `/react-native-ota`. It contains 24 lessons in six chapters, seven interactive labs, 48 knowledge checks, six JavaScript exercises executed in disposable workers, a notebook, and a downloadable Markdown field guide. It studies Zepto's public Delta SDK, CLI, and server at pinned commits, distinguishing source-backed behavior from teaching models and engineering recommendations.

This is a separate Vite HTML entry (`react-native-ota/index.html`, `src/ota/`) with independent CSS, a theme key, and the `rn-ota-learning-v1` progress key. The original course, hash routes, and stored work are unchanged. `vercel.json` maps the exact `/react-native-ota` URL to its HTML entry. The Vite middleware provides the same URL in development. Use `#/lesson/two-parts` after the OTA path to link directly to a lesson.

### React Native networking course

The independent networking course lives at `/react-native-networking` (`#/lesson/mental-model` starts the path). It follows the OTA course’s sidebar, typography, themes, learning path, and **Understand → Explore → Build it (when assigned) → Check in** pattern. Its 28 lessons in six chapters cover HTTP/native transport, a typed request layer, caching, OAuth/session recovery, safe retries, offline/outbox recovery, background work, files, realtime connections, logs, metrics, distributed traces, debugging, testing, performance, API compatibility, and a production capstone.

It includes eight persistent simulations plus a JavaScript workshop with six runnable exercises, 84 lesson questions and a 16-question assessment, 55 glossary flashcards, bookmarks, notes, a production evidence checklist, an incident notebook, and JSON backup/import with a review step. Completion requires all three lesson answers and any assigned coding exercise. The notebook can migrate a backup from the original standalone field guide; new coding exercises still require completion. Local records that cannot be read are preserved for download before explicit replacement/reset.

The networking entry (`react-native-networking/index.html`, `src/networking/`) has its own CSS, worker, `rn-networking-learning-v1` progress key, and `rn-networking-theme-v1` theme key. Main and OTA source files and storage remain separate. Vite and Vercel route the exact path to its HTML entry; static hosts can use `/react-native-networking/`. No account or cloud sync. The portable standalone HTML has its own progress key; transfer work using JSON backups.

Research used 36 readable official references retrieved on 26 October 2026. Read [the research findings and limits](research/react-native-networking/RESEARCH.md); retained snapshots and the access manifest are alongside the authored curriculum. Lab timings and guarantees are controlled teaching models; the capstone asks for real native/server verification. To edit the curriculum, update `research/react-native-networking/course.py`, run `python3 research/react-native-networking/export-react.py`, then build and test. React integration checks live in `tests/networking.test.ts`; standalone browser checks are documented separately in the research folder. With Vite running, use `uv run --with playwright scripts/verify-networking.py` for the integrated browser checks (requires Chrome); use `--base http://localhost:4173` with a production preview.

### React Native reels

The independent [reels feed](https://zero-to-hero-v2.vercel.app/react-native-reels) lives at `/react-native-reels`. It is a vertical, swipeable feed of short animated explainers on React internals, React Native, Android, and iOS. Each reel is a list of narrated beats. Every beat shows an animated scene: kinetic titles, code that types in, diagrams, phone mockups, comparisons, trees, timelines, stats, quizzes, and a closing summary. Word-by-word captions follow a local Kokoro voiceover, and sound effects are synthesised with WebAudio at runtime. Use `#/reel/<id>` after the path to link to a reel. Watched (at 90% played), saved, and last-reel state is stored under `rn-reels-progress-v1`; sound and caption choices are stored under `rn-reels-prefs-v1`.

The entry is `react-native-reels/index.html` with source in `src/reels/`. Series files in `src/reels/series/*.ts` load automatically. Short-form sampler reels live in `src/reels/shorts/*.ts` and play at [`/shorts`](https://zero-to-hero-v2.vercel.app/shorts) (entry `shorts/index.html`) on the same engine, with their own progress key `shorts-progress-v1`. Read [the authoring guide](src/reels/AUTHORING.md) before writing a reel. `npm run reels:voice` (or `npm run reels:voice -- <reel-id>`) renders changed narration with Kokoro-82M through `uv` and ffmpeg into `public/react-native-reels/audio/`. Reels without audio play silently on an estimated timeline. Checks live in `tests/reels.test.ts`.

### React to Native

The independent [React to Native course](https://zero-to-hero-v2.vercel.app/react-to-native) lives at `/react-to-native`: 86 short interactive lessons on React, React Native, the Android and iOS basics a React Native developer needs, and what phones can do. Every lesson has the same flow: watch it happen, see the code run line by line, guess, fill the gap, write it yourself, and review a pull request. React and React Native exercises run the learner's code in a sandboxed iframe and check its behaviour. Native exercises (Kotlin, Swift, XML, Gradle) read the text and say on the page what is simulated. The [map](https://zero-to-hero-v2.vercel.app/react-to-native#/map) shows more than 140 things a React Native app can do, each with a small moving picture, versions, work and traps; its data is in `src/r2n/map/ideas/`.

The entry is `react-to-native/index.html` with source in `src/r2n/`, its own Tailwind styles, and storage keys that start with `react-to-native:v1:`. Read [the authoring guide](src/r2n/AUTHORING.md) before writing a lesson. `tests/r2n/` runs every exercise: the shown answer must pass, and the starter and a typical wrong answer must fail. `node scripts/r2n-play.mjs` plays every step in a real browser, and `node scripts/r2n-map.mjs` opens everything on the map.

### Django from zero

The independent [Django course](https://zero-to-hero-v2.vercel.app/django) lives at `/django`: 68 short interactive lessons in 11 parts, for someone who knows some JavaScript but no Python. It ends with one feature built from the URL to the database to a background task to a test. Exercises run real Python 3.12 and real Django 5.2 with SQLite in the browser (Pyodide in a worker), and show the SQL. What a browser can't run (Postgres locks, Celery, Redis, WebSockets) is a labelled simulation or stand-in.

The entry is `django/index.html` with source in `src/django/`, its own CSS, and the storage key `django-from-zero-v1`. Read [the authoring guide](src/django/AUTHORING.md) before writing a lesson. `tests/django-*` runs every exercise against real Django: the shown answer must pass, and the starter and typical wrong answers must fail. `node scripts/django-qa.mjs` plays every step in a real browser. `scripts/django-bundle.py` rebuilds the small Django zip in `public/django/`.

## Local development

```sh
npm install
npm run dev
```

Use Node.js 22.12+, 24, or 26+ (the test runner supports LTS releases). Open http://localhost:5173. Build for any static hosting provider with `npm run build`; serve `dist/`. Hash routes support direct lesson links without special server rewrites.

## The experience

- A structured learning path covering micrograd, bigram language modeling, MLPs, initialization and BatchNorm, manual tensor backpropagation, WaveNet, GPT, and BPE tokenization.
- Each lesson follows Understand → Explore → Build it → Check in. Completion requires passing the Python exercise and both knowledge checks.
- Real Python 3 execution through Pyodide in a dedicated, terminable Web Worker. Standard-library exercises need no accounts, API keys, Python installation, or backend. The first run downloads the runtime from jsDelivr and requires a network connection. Subsequent runs reuse the runtime while the editor stays mounted. Stop or timeouts terminate the worker.
- Nine original SVG/HTML visual labs, shaped with Claude Opus 5.5: derivatives and gradient descent, bigrams, embeddings/MLPs, activation health, backpropagation, hierarchical context, causal attention, byte pair encoding, and explicit tensor-level backpropagation. Graphics are interactive web animations rather than generated video files.
- A persistent Python sandbox, searchable course, per-lesson notebook, Markdown notes export, JSON progress backup, a glossary, and downloadable complete chapter projects.
- All eight original YouTube lectures, with Andrej Karpathy credited on each video card. Lessons and chapters include their matching source video; Resources collects the full series. Players load when you choose to watch, with direct YouTube links alongside them.
- Readable Inter typography, larger lesson text and code, and a light/dark switch in the top bar. Dark mode is the default; your choice is remembered on this device and applied before the page renders. The GitHub button links to this public repository if you want to explore the code or leave a star.
- A compact sidebar with a collapsible chapter list, a thin scrollbar, and progress pinned at the bottom. Use the sidebar icon or **⌘B / Ctrl+B** to show or hide navigation; sidebar and chapter-list preferences are remembered. The shortcut leaves code and note editing alone. **⌘K / Ctrl+K** opens course search, and **Esc** closes search or mobile navigation.
- Local progress, code, answers, and notes are saved in browser localStorage. Data stays on this browser/device; clearing site storage clears it. No account or cloud sync. Export a backup from My notebook. This release exports backups; it does not import them.

## Full projects

Download the chapter implementations from the Resources page or find them in `public/projects/`. Browser exercises deliberately expose small mechanisms using the standard library. Full tensor training projects use PyTorch locally and include installation instructions. The models use small illustrative datasets and are not production training or performance benchmarks.

## Checks

```sh
npm run build
npm test
# With PyTorch installed, also smoke-test every complete project:
npm run test:projects
```

Tests check complete lecture/lesson coverage, all challenge reference solutions in real Python, unfinished starter failures, and progress persistence/recovery. Tests require `python3` on PATH. Browser verification covers the actual Pyodide worker, lesson completion, navigation, visual labs, search, notes, and mobile layout.

## Structure

`src/data/modules/` contains the independently written curriculum and exercise checks. `src/components/VisualLab.tsx` contains the visual teaching tools. `public/python-worker.js` loads and executes Python. `src/storage.ts` manages local learning data. `src/theme.css` defines the shared color themes and readable typography; `src/dark.css` applies neutral charcoal surfaces, coral actions, and distinct feedback colors across the learning activities; `src/shell.css` handles the sidebar and header layout. The app uses React, TypeScript, Vite, and Lucide icons, with Inter and JetBrains Mono from Google Fonts (system font fallbacks included).

## Attribution

Created by [Yagyesh Bobde](https://github.com/yagyesh-bobde), inspired by [Andrej Karpathy’s Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html).

The teaching sequence and source lecture links come from Karpathy’s course. All lesson prose, exercises, interactive graphics, and interface in this project are original companion material, not video transcripts. The original videos belong to their creators and are embedded from YouTube. This project is independent and is not affiliated with or endorsed by Andrej Karpathy. Original implementation notebooks: [karpathy/nn-zero-to-hero](https://github.com/karpathy/nn-zero-to-hero).

| Chapter                          | Original lecture by Andrej Karpathy                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1 · micrograd                    | [Building micrograd](https://www.youtube.com/watch?v=VMj-3S1tku0)                                  |
| 2 · Bigram language model        | [Building makemore](https://www.youtube.com/watch?v=PaCmpygFfXo)                                   |
| 3 · Multilayer perceptron        | [makemore Part 2: MLP](https://www.youtube.com/watch?v=TCH_1BHY58I)                                |
| 4 · Initialization and BatchNorm | [makemore Part 3: Activations & Gradients, BatchNorm](https://www.youtube.com/watch?v=P6sfmUTpUmc) |
| 5 · Manual backpropagation       | [makemore Part 4: Becoming a Backprop Ninja](https://www.youtube.com/watch?v=q8SA3rM6ckI)          |
| 6 · WaveNet                      | [makemore Part 5: Building a WaveNet](https://www.youtube.com/watch?v=t3YJ5hKiMQ0)                 |
| 7 · GPT                          | [Let’s build GPT: from scratch, in code, spelled out](https://www.youtube.com/watch?v=kCc8FmEb1nY) |
| 8 · Tokenization                 | [Let’s build the GPT Tokenizer](https://www.youtube.com/watch?v=zduSFxRajkE)                       |
