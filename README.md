# PROJECT LEMUR / NeuralP2P Demo

Presentation-oriented prototype of a decentralized AI inference grid with:

- client-side task submission
- simulated worker-node execution
- proof verification via HMAC
- local reward ledger
- MetaMask or safe demo identity flow

Important: this is still a prototype. The current version does **not** implement real P2P networking or a real blockchain. Those layers are represented as a demo workflow so the architecture and product idea can be shown clearly.

## What the project demonstrates

1. A user submits an AI inference request from the web UI.
2. A simulated worker node accepts the task.
3. The backend performs inference using Gemini if configured.
4. If Gemini is not configured or fails, the server switches to a local demo inference engine.
5. The result is verified with an HMAC proof and written to a local ledger.
6. The frontend visualizes the pipeline, status changes, and reward events.

## Tech stack

- Node.js
- Express
- Vanilla HTML/CSS/JS
- Google Gemini API (optional runtime engine)

## Quick start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example file:

```bash
copy .env.example .env
```

Then edit `.env` if you want real Gemini responses:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-flash-lite-latest
HMAC_SECRET=change-me
PORT=3000
```

If `GEMINI_API_KEY` is missing, the app still runs in local demo mode.

### 3. Run the app

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Demo flow

- Activate `Demo ID` if you do not want to use MetaMask during a presentation.
- Or connect MetaMask if you want a wallet-based interaction flow.
- Enter a prompt and run the demo sequence.
- Watch the pipeline status, worker assignment, proof generation, and reward transaction log.

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/infer` | Start a new inference task |
| `GET` | `/api/task/:taskId` | Poll task state and result |
| `GET` | `/api/txs` | Read recent reward transactions |
| `GET` | `/api/stats` | Read dashboard metrics |
| `GET` | `/api/balance` | Read total reward balance |

## Architecture status

### Implemented in this repo

- Presentation UI
- Task pipeline simulation
- AI inference integration
- Reward ledger
- Verification proof

### Planned next stage

- Real P2P node discovery
- Distributed worker execution
- Staking and reputation
- Blockchain settlement
- Proof-of-inference validators

## Notes

- `data/ledger.json` is local-only storage for the demo.
- `node_modules/` and `.env` should not be committed.
- This project is suitable for a diploma presentation, landing-style showcase, or product concept demo.
