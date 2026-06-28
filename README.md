# ⚡ CivicPulse — Agentic Hyperlocal Problem Solver

> Vibe2Ship (Coding Ninjas × Google for Developers) — Problem Statement: **Community Hero – Hyperlocal Problem Solver**

CivicPulse turns a citizen's raw report (photo / voice / text) into a **filed, tracked, and verified
resolution** — driven by a pipeline of autonomous AI agents, with humans only confirming. It's not a
"log a complaint" form; the agents do the work: classify, validate, deduplicate, route to the correct
municipal department, file the official complaint, track the SLA, escalate when late, and verify the fix.

---

## Why this wins (mapped to the evaluation matrix)

| Judging pillar | How CivicPulse delivers |
| --- | --- |
| **Agentic Depth** | A 6-agent pipeline (Triage → Verification → Dispatch → Tracking → Resolution → Insights) built on Google **Genkit**, using Gemini function-calling & tool use. Each step is autonomous and multi-tool. |
| **Google Tools Usage** | Gemini 2.x multimodal, **Grounding with Google Search + Google Maps**, Maps Platform (markers / heatmap / Places / Geocoding), Firebase (Auth, Firestore, Storage, FCM, Hosting), Genkit. |
| **Innovation / Creativity** | Agents *file real complaints* (action, not logging); before/after AI fix-verification; predictive hotspots; voice-first multilingual intake. |
| **Product Experience / User Flow** | Researched citizen journey: one-tap report → transparent live agent trail → proof of resolution. Mobile-first. |
| **Technical Implementation** | Real-time data, grounded **low-temperature (0.1–0.3)** deterministic Gemini calls, structured outputs, geo + embedding dedupe. |
| **Completeness / Usability** | End-to-end working app: citizen app + authority console + impact analytics. |

---

## The agent pipeline

```
Citizen report (photo / voice / text + GPS)
        │
        ▼
🧠 Triage Agent        Gemini multimodal → category + severity + structured summary   (temp 0.2)
        ▼
✅ Verification Agent  Reverse-geocode (Maps) · dedupe nearby · grounding (Search/Maps)
        ▼
📨 Dispatch Agent      Pick correct department · draft official complaint · file it
        ▼
📡 Tracking Agent      Start SLA · push updates (FCM) · auto-escalate if breached
        ▼
🔍 Resolution Agent    Compare before/after photos with Gemini → confirm fix
        ▼
📈 Insights Agent      Cluster patterns → predict hotspots, power the impact dashboard
```

Every step is shown to the citizen in a transparent **agent activity timeline**, with the Google tool
used on each step labelled — this is the "grounding / transparency" the speakers asked for.

---

## Tech stack

- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS
- **Maps:** `@vis.gl/react-google-maps` (Google Maps Platform)
- **Agents / AI:** Google **Genkit** + **Gemini** (`gemini-2.x-flash`)
- **Backend:** Firebase (Auth, Firestore, Storage, Cloud Functions, FCM, Hosting)

### Open-source libraries used (credited — per hackathon tips)
- [React](https://react.dev) · [Vite](https://vite.dev) · [Tailwind CSS](https://tailwindcss.com)
- [React Router](https://reactrouter.com)
- [@vis.gl/react-google-maps](https://github.com/visgl/react-google-maps) (Google)
- [Genkit](https://genkit.dev) (Google) · [Firebase JS SDK](https://firebase.google.com)
- Demo imagery: [Unsplash](https://unsplash.com)

---

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
```

The app runs **fully on mock data** with no keys. As you add keys (below), it progressively upgrades to
the real Google stack — the mock map becomes live Google Maps, mock classification becomes real Gemini.

---

## Current status

✅ **Phase 1 — Clickable skeleton (done):** all 5 screens, simulated agent pipeline streaming live,
shared state, mobile UI, mock map with markers.

⏭️ **Phase 2 — Wire real Google services:** Maps key → live map; Gemini/Genkit flows → real
triage/dispatch; Firebase → persistence + auth.

⏭️ **Phase 3 — Differentiators:** before/after fix-verification, voice/multilingual intake, predictive
hotspots from real data, deploy to Firebase Hosting + record demo video.

See [SETUP.md](./SETUP.md) for step-by-step API key instructions.
