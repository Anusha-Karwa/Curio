# How we built Curio with AI

Two people, working with Claude as a coding and content partner, built a working adaptive tutor in hackathon hours, then iterated on it for a week. This document covers how we split the work, where we overruled the AI, and how we checked what it produced.

| | |
|---|---|
| Concepts in the graph | 25 |
| Named misconceptions | 23 |
| Hand-written questions | 70 |
| Generated questions verified | 5,500 |
| Error Detective cases | 21 |
| Published versions | 16+ |

## How we split the work

**We decided**
- Which problem to pick, and the success metric (a student scoring 70% should reach 85–95%)
- The product vision: Imbibe-style structure plus Duolingo-style habit
- Every feature and its priority, including what to cut
- Design taste: rejected the editorial fonts, the loading screen and the clutter; asked for pastel, concise, no repetition
- Pedagogy: foundation gaps first, the same finish line (Hard) for everyone, credits only at 7/10
- Which AI outputs to trust and which to check

**AI did**
- Wrote and refactored the code (a single-file web app, no framework)
- Drafted lesson notes, question banks and misconception fixes for us to review
- Built the question generators and the automated checks around them
- Ran browser tests on desktop, phone, light and dark before every release
- Searched for and linked the Physics Wallah videos
- Deployed to Vercel and claude.ai

## Timeline

| When | What | Led by |
|---|---|---|
| 21 Nov · kickoff | **Chose the problem.** Agentic AI Hackathon by Product Space, 10 hours. Out of five briefs we picked "Adaptive exam-prep tutor with a learner model", framed it as Imbibe for structure plus Duolingo for habit, and set one success metric. | Human |
| 21 Nov · hours 1–3 | **Core learning loop.** Foundation diagnostic, 25-concept graph, Bayesian Knowledge Tracing learner model, AI misconception detection from students' written reasoning, personalised report, Hindi audio explanations, class battle, Pomodoro focus room and a teacher dashboard with cohorts. | AI |
| 21 Nov · hours 3–6 | **Papers, timers and the repair loop.** 5 practice and 5 test papers per chapter. To avoid writing 400 questions by hand, we built per-concept generators where every wrong option maps to a named misconception, and checked 5,500 generated questions automatically. Added "where it broke" reports, on-the-spot revision sheets and an "I'm good / need more practice" rating loop. | Human + AI |
| Days 2–3 | **Restructure around the student.** Left sidebar, light/dark mode, Imbibe-style chapter hubs (lesson → papers → difficulty → concepts → formulas), a working back button, teacher login and multi-concept groups that bundle students who share the same weak concepts. | Human |
| Days 3–4 | **Learn first, then practise.** NCERT-aligned lesson pages with step-by-step worked examples, Physics Wallah videos, bookmarks, sharing, a GitHub-style activity timeline and a mascot for nudges. | Human + AI |
| Days 4–5 | **A design detour, and a course correction.** Borrowed interactive patterns from a studio website (drag-to-reveal, hover cards, rolling numbers). The editorial fonts and loading screen felt wrong for students, so we rolled them back, kept only the interactions, renamed the product Curio, and moved every alert into a notification centre. | Human |
| Days 5–6 | **Calm, concise, no repetition.** Back to soft pastels, one theme button, a three-item Home, each feature in exactly one place, and today's checklist. Five maths games, all reporting through one `logAttempt()` into the learner model. | Human + AI |
| Day 7 | **Exam realism and motivation.** Time-aware greetings, Kuri as a chatbot guide to the platform, a question palette (jump, mark, submit) for papers, and a Rewards page where bolts convert to coupons via a scratch card. | Human + AI |
| Day 8 | **Auditing our own AI.** An audit agent that checks Curio's recommendation engine against outcomes: funnel by source, 6 diagnostic checks, counterfactual replays, and agreed fixes switched on in the live engine. | Human + AI |
| Day 8 | **Doubt-desk auto QA.** A pipeline that takes one unlabelled transcript stream, splits it into interactions, separates teacher and student with a small HMM, sets phone calls aside and audits each interaction, measured against a manual audit of 48 interactions with accuracy and Cohen's κ. | Human + AI |

## How we verified the AI's work

**Checks we ran**
- Every generated question checked for 4 distinct options and valid maths (5,500 samples, 0 invalid)
- Lesson worked examples and Error Detective cases checked step by step
- Automated browser click-throughs before each release: desktop, 400px phone, light and dark, no page errors, no sideways scroll
- `logAttempt()` output inspected to confirm the games really update mastery and misconception counts
- Audit findings recomputed from raw events; checks that find nothing are reported as "passed", never invented
- Desk QA scored against a manual audit. When tone agreement came out low (κ 0.19), we traced it to speaker mislabels and fixed it (κ 0.55), and left the remaining gaps visible

**Bugs we caught**
- A game timer that kept firing after switching games
- Mascot chat messages bobbing because they shared a style name with the mascot
- A hover card that stayed on screen after leaving the page
- Phone layouts 20px too wide on the paper palette
- The sidebar not hiding on the teacher page
- A redraw that wiped what students were typing to the mascot
- Vercel sub-pages returning 404 because of a routing setting

## Where we overruled the AI

| It proposed | We chose |
|---|---|
| Editorial fonts and a cinematic loading screen | Plain, readable Inter and no loader, because this is for students |
| A busy Home with every alert | Three things on Home; alerts in a notification centre |
| Formula sheets and flashcards on a separate Revise page | Inside each chapter, so nothing repeats |
| Several theme toggles | One button |
| Separate pages for every internal tool, including this case study | One app; the case study lives here, not on the product |

## Where Claude runs inside Curio, and the guardrails

| Job | Guardrail |
|---|---|
| Diagnosing why an answer was wrong | Must choose from a fixed library of 23 misconceptions and quote the student's words; falls back to the answer-choice mapping |
| Personal feedback after each paper | Built only from the paper's numbers; template fallback when offline |
| Writing fresh questions for weak concepts | JSON schema validation; invalid items dropped; deterministic generators as backup |
| Hindi audio explanations | Told to explain what's asked without revealing the answer |
| Kuri, the platform guide | Grounded in a written guide to Curio's real features; rule-based answers offline |
| Engine audit summary | Writes only from computed findings; every claim traceable to numbers |
| Desk QA disagreement review | Sees only the disagreements between rules and the reviewer, and must say who is right and propose a rule fix |

## What we learnt about working with AI
- **Give it a sharp brief and a metric.** The quality of the output tracked the quality of the brief.
- **Treat it like a fast junior.** Delegate the build, keep the judgement. Every rejection made the product better.
- **Verify by default.** Automated checks found real bugs that looked fine at a glance.
- **Ground the AI in data.** Wherever Claude makes a call (misconceptions, audit, guide), it reads structured evidence first.

## References
- Anthropic, *Building effective agents* (2024)
- Corbett & Anderson (1994), *Knowledge Tracing*
- Zheng et al. (2023), *Judging LLM-as-a-Judge*
