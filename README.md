<p align="center">
  <img src="./public/lemur-mark.svg" alt="Project Lemur logo" width="276">
</p>

<h1 align="center">PROJECT LEMUR / NeuralP2P</h1>

<p align="center">
  Presentation-ready prototype of a decentralized AI inference grid with dynamic rewards,
  wallet or demo identity flow, and a local proof ledger.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-prototype-11213d?style=for-the-badge" alt="status prototype">
  <img src="https://img.shields.io/badge/node.js-20+-2f63ff?style=for-the-badge&logo=node.js&logoColor=white" alt="node">
  <img src="https://img.shields.io/badge/express-4.x-1f9d99?style=for-the-badge&logo=express&logoColor=white" alt="express">
  <img src="https://img.shields.io/badge/inference-gemini%20or%20local%20demo-ffb85c?style=for-the-badge" alt="inference">
  <img src="https://img.shields.io/badge/rewards-dynamic-1e9f65?style=for-the-badge" alt="dynamic rewards">
</p>

## Overview

PROJECT LEMUR frames a diploma-scale idea as a real product concept:

- the client submits a prompt
- a worker node executes inference
- the result is verified
- a reward is minted into the ledger
- the UI visualizes the full sequence end-to-end

This repository is still a prototype. It does **not** claim to implement full peer discovery or real blockchain settlement yet. The current value is a strong demo, clean narrative, and a clear path toward a future DePIN / DeAI system.

In the intended next-stage architecture, stronger PCs run local AI models as worker nodes, while weaker PCs or game clients offload heavy inference requests to them and receive the finished result back.

Коротко українською: потужні ПК у мережі можуть виконувати AI-обчислення для слабших пристроїв, щоб доступ до ШІ був у всіх, а власники таких вузлів отримували токени як винагороду за надані ресурси.

## Quick links

- Live app entry: `http://localhost:3000`
- Ukrainian concept note: [`docs/poyasnyuvalna-zapyska-uk.md`](./docs/poyasnyuvalna-zapyska-uk.md)
- Frontend shell: [`public/index.html`](./public/index.html)
- Styling: [`public/styles.css`](./public/styles.css)
- Frontend logic: [`public/app.js`](./public/app.js)
- Backend pipeline: [`server.js`](./server.js)

## What the demo shows

| Layer | What it does now |
| --- | --- |
| Client UI | Submits prompts, shows telemetry, logs, result, and reward activity |
| Worker simulation | Accepts tasks and runs inference via Gemini or a local fallback |
| Verification | Generates an HMAC proof as a simplified proof layer |
| Rewards | Mints dynamic token rewards instead of a fixed payout |
| Ledger | Stores recent reward transactions in a local JSON ledger |
| Identity | Supports MetaMask or a safe built-in demo identity |

## Why this repo is useful

- It is much easier to present than a raw code prototype.
- It demonstrates both product thinking and system architecture.
- It can run even without Gemini API because a local demo engine exists.
- It does not depend on MetaMask for a presentation because demo identity is built in.
- It already supports variable rewards, so token logic looks more believable.

## Dynamic reward logic

Rewards are no longer fixed per request.

The backend now adjusts payout from:

- prompt complexity
- keyword relevance
- prompt length and variety
- model score
- response depth
- engine mode

That means a weak prompt may receive no reward, while a rich technical prompt can mint a significantly higher amount.

## Project structure

```text
PROJECTLEMUR/
├── public/
│   ├── app.js
│   ├── index.html
│   ├── lemur-mark.svg
│   └── styles.css
├── docs/
│   └── poyasnyuvalna-zapyska-uk.md
├── server.js
├── package.json
└── README.md
```

## Run locally

### 1. Install dependencies

```bash
npm install
```

### 2. Create `.env`

```bash
copy .env.example .env
```

Example:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-flash-lite-latest
HMAC_SECRET=change-me
PORT=3000
```

If `GEMINI_API_KEY` is missing, the project still runs in local demo mode.

### 3. Start the app

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Demo flow

1. Activate `Demo identity` or connect `MetaMask`.
2. Enter a prompt or use a preset.
3. Run live inference.
4. Watch the telemetry move through worker, proof, and reward states.
5. Read the reward amount in the ledger panel.

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/infer` | Start a new inference task |
| `GET` | `/api/task/:taskId` | Poll task state and result |
| `GET` | `/api/txs` | Read recent reward transactions |
| `GET` | `/api/stats` | Read dashboard metrics |
| `GET` | `/api/balance` | Read total reward balance |

## Next stage roadmap

- real peer discovery with libp2p or DHT
- distributed worker execution
- validator logic and staking
- blockchain bridge and settlement
- proof-of-inference model

## Notes

- `data/ledger.json` is local-only demo storage.
- `node_modules/` and `.env` should not be committed.
- The repo is designed to look good on GitHub and to be easy to present live.
