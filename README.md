# ToolGate

Assume the AI will be fooled. Lock the exit.

**UI mockup for idea screening. This is a simulation, not the working product.**

## The problem

AI assistants now read outside documents and can use files, tools, and email.
Attackers can hide instructions inside a PDF, email, or web page.
One hidden line can trick the AI into sending out passwords, keys, and customer IDs.

## How it works

ToolGate sits between the AI assistant and its tools and tracks two checks per session:
1. **Did outside content come in?** (web page, PDF, email)
2. **Is private data involved?** (passwords, API keys, Aadhaar, PAN, UPI)

If both are **yes**, ToolGate cuts the tools' internet and blocks email **before** the AI gets the data. A person must approve any override.

## Preview

![ToolGate mockup showing both checks triggered, internet switch turned off, email and upload blocked, and 0 bytes leaked](docs/screenshot.png)

- **Demo video (1 min 53 s):** https://drive.google.com/file/d/1GRRZqbBiMFVjEO597GoUFqnJ661jLruC/view?usp=sharing

## What is real and what is simulated

- **Real (computed live in your browser):**
  - The SHA-256 hash chain (`src/sha256.js`) using the Web Crypto API (`crypto.subtle.digest`). Editing any Activity Record entry recomputes the chain and flags the edited row plus every row after it.
  - Interactive UI physics (draggable internet switch, timeline scrubber, Ghost Diff overlay, keyboard shortcuts, and optional Web Audio API mechanical sounds).
  - Fully offline execution with zero outbound network requests (no `fetch`, `XMLHttpRequest`, or `WebSocket` calls).
- **Simulated:**
  - The AI assistant, AI model connection, tools, Docker sandbox, mount table inspector, internet cut-off, email/upload attempts, leaked byte counts (`412 B` / `824 B`), and incident report.
  - Event timestamps are generated from the session start time and the animation timeline. They are included in the hash, but are not logged from real events.
  - The simulated AI uses keyword rules to decide how to react to a typed invoice. ToolGate itself does not detect attacks: it treats every outside file as untrusted.
  - All names, keys, Aadhaar/PAN/UPI values, and `.example` addresses are fake demo placeholders.

## Planned for the hackathon

- Python proxy (MCP) sitting between the AI assistant and its tools
- Docker sandbox with an internet cut-off switch
- Private data detection (including Aadhaar, PAN, and UPI patterns)
- Tamper-evident record (SQLite, SHA-256 chained)
- Draft incident report for human review

## Not covered

- The AI repeating private data in its chat reply
- The AI provider seeing the data sent in the model context

## Run locally

Requires Node.js and npm. Commands match `package.json`:

```bash
npm install
npm run dev
```

To create a production build and preview it locally:

```bash
npm run build
npm run preview
```

## Credits

- **Related work:** CaMeL (arXiv:2503.18813), Microsoft FIDES, tracewall, Databricks agent sandboxing.
- **Libraries (`package.json`):** `react`, `react-dom`, `vite`, `@vitejs/plugin-react`.
- **Fonts imported in `src/main.jsx`:** `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-sans-condensed`, `@fontsource/ibm-plex-mono`, `@fontsource/instrument-sans`, `@fontsource/newsreader`, `@fontsource/archivo`, `@fontsource/dm-mono` *(plus `@fontsource/jetbrains-mono` is listed in `package.json` but not imported)*.
- **Browser APIs:** Web Crypto API (SHA-256) and Web Audio API (optional sound effects).
- **AI tools used:** Built with Google Antigravity (AI coding assistant) for the mockup code, UI, and demo captions. Voiceover: recorded by the team.

## Team

**Vector Wing** — Y D Nimal, R D Kiritin Kumar, S Hammad Rehan, Aakaash Prasanth  
**AndroForge** · Cybersecurity and Digital Forensics
