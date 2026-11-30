# Curio

**Mistakes are data. Curio reads them.**

Curio is an adaptive exam-prep companion for Class 10 Maths (CBSE). It keeps a model of what each student actually understands, finds *why* they get questions wrong, and decides what they should study next. Built at the **Agentic AI Hackathon by Product Space**, then iterated on for a week.

**Live:** https://curio-edu.vercel.app (everything is in one app)

- **Students:** tap **"Load a sample student"** on the welcome screen to explore instantly.
- **AI Lab** (in the menu, or **"Explore the AI Lab"** on the welcome screen, with no sign-up needed) has three tabs:
  - **Engine audit**: an AI agent that audits Curio's own recommendation engine
  - **Desk QA**: transcript → interactions → speakers → audit → scorecard
  - **How we built it**: the case study on building Curio with AI
- **Teachers:** "Teacher login" at the bottom of the menu (demo: `teacher@curio.school` / `class10`).

---|---|
| `/` | The student app (tap **"Load a sample student"** on the welcome screen to explore instantly) |
| `/admin` | Teacher dashboard (demo login: `teacher@curio.school` / `class10`) |
| `/audit` | **Engine Audit**: an AI agent that audits Curio's own recommendation engine |
| `/qa` | **Doubt-desk Auto QA**: transcript → interactions → speakers → audit → scorecard |
| `/build` | **How we built Curio with AI**: the case study |

---

## What's inside

### For students
- **Foundation Check** on earlier-class concepts, which sets each student's starting track
- **Learner model**: Bayesian Knowledge Tracing over a 25-concept prerequisite graph, updated after every answer and adjusted for difficulty and self-reported confidence (sure / unsure / guessing)
- **Lessons first**: NCERT-aligned notes, step-by-step worked examples (drag to reveal) and linked Physics Wallah videos
- **Papers**: 5 practice + 5 test papers per chapter, timed, with a question palette (jump, mark for review, submit)
- **Misconception detection** from the student's written reasoning, not just the wrong option, against a library of 23 named misconceptions
- **Reports**: where the understanding broke, root causes traced through the concept graph, and an instant revision questionnaire with an "I'm good / need more practice" loop
- **Spaced repetition** daily review across every chapter
- **Games**: Root Catcher, Error Detective, Trig Memory Match, Line Meet, Shadow Height, Class Battle and a 30-second Mental Maths Sprint, all reporting through one `logAttempt()` into the learner model
- **Habit**: streaks, today's checklist, a notification centre, time-aware greetings, and **Kuri**, a mascot that doubles as a chatbot guide to the platform
- **Rewards**: ⚡ bolts (1,000 ⚡ = ₹10) redeemable for coupons via a scratch card

### For teachers
- Class heatmap, biggest gaps and common misconceptions
- **Multi-concept groups**: students who share the same set of weak concepts, with a suggested session plan
- Booking doubt classes that appear on students' home screens

### Two AI systems built to audit and measure
**Engine Audit (AI Lab → Engine audit)**: an evaluator agent over Curio's prescriptive recommendation engine.
- Every recommendation is logged with mastery before and after
- Funnel per recommendation source: recommended → started → completed → improved
- 6 diagnostic checks (prerequisite blind spots, stuck loops, difficulty mismatch, forgetting, guess-inflated mastery, late-night drop-off), each with evidence and a root cause
- Counterfactual replays estimate each fix's impact. **Agree & implement** switches the fix on in the live engine, with an approver and a change log
- Includes a data-warehouse orchestration proposal (events → BigQuery → dbt → audit agent)

**Doubt-desk Auto QA (AI Lab → Desk QA)**: a speech-to-insight pipeline.
- Splits one unlabelled transcript stream into separate interactions
- Separates teacher and student with a 2-state hidden Markov model (word cues plus a turn-taking prior, Viterbi decoding)
- Sets phone calls aside
- Audits each interaction on wait time, new-student welcome, whether a check was suggested, and tone
- Scorecard with real verbatims, plus agreement against a manual audit of 48 interactions (accuracy, Cohen's κ, every disagreement shown)

> **Honest caveat:** the class dataset behind the Engine audit (a 28-day replay of the engine's own rules) and the recording behind Desk QA are synthetic, built so every result has a known ground truth. The audit's live recommendation log shows the real pipeline working on a student's own account.

---

## How it's built

A single-page app in plain HTML, CSS and JavaScript. No framework, no build tooling beyond one script.

```
src/
  head.html      styles (light + dark pastel theme) and page shell
  data.js        concept graph, misconceptions, hand-written questions, formulas, flashcards
  lessons.js     lesson notes and video links
  gen.js         question generators (every wrong option maps to a misconception)
  app1.js        state, learner model, spaced repetition, AI helpers, quiz engine
  app2a.js       shell, routing, home, learn, chapter pages
  app2b.js       paper view, reports, battle, sprint, focus room, plan
  app4.js        lessons, bookmarks, sharing, activity timeline
  app5.js        icons and small interactive components
  app6.js        notifications, settings, Kuri (mascot + chatbot)
  games.js       the five games and logAttempt()
  rewards.js     bolts wallet, coupon shop, scratch cards
  app3.js        teacher login and dashboard
  audit.js       Engine Audit agent
  qa.js          Doubt-desk Auto QA pipeline
  casestudy.js   "How we built Curio with AI"
  app3b.js       demo data and app boot
scripts/build.py builds index.html (standalone) and dist/artifact.html
```

### Where AI is used
On claude.ai, Curio calls Claude for:
- diagnosing misconceptions from students' reasoning
- personal feedback after each paper
- fresh questions for weak concepts
- Hindi audio explanations
- Kuri's answers
- the audit's executive summary
- reviewing QA disagreements

Every AI call has a guardrail (a fixed misconception library, schema validation, grounding in computed numbers) and an **offline fallback**. On a plain static host like Vercel, the app runs fully on its rule-based paths.

---

## Run, build, deploy

```bash
# edit files in src/, then rebuild
python3 scripts/build.py

# open locally
open index.html        # or: python3 -m http.server and visit http://localhost:8000
```

**Deploy on Vercel:** import this repo with **Framework preset: Other**, no build command, and output directory `.` (the root). `vercel.json` routes `/admin` to the app, and sends older `/audit`, `/qa` and `/build` links to the matching AI Lab tab.

---

## References
- Anthropic, *Building effective agents* (2024): the evaluator–optimizer pattern behind the Engine Audit
- Corbett & Anderson (1994), *Knowledge Tracing*: the learner model
- Zheng et al. (2023), *Judging LLM-as-a-Judge*: when AI verdicts can be trusted
- Cohen's κ for human–AI agreement in the QA pipeline
