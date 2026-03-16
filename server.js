/**
 * AI Inference Grid + Rewards Demo Server
 * Simulates a decentralized inference workflow with a local ledger.
 */

require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 3000;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
const HMAC_SECRET = process.env.HMAC_SECRET || 'demo-secret-key-change-me';

if (!GEMINI_API_KEY) {
  console.error('Warning: GEMINI_API_KEY is not set in .env');
  console.error('Falling back to the built-in demo inference engine.');
}

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const tasks = new Map();

const DATA_DIR = path.join(__dirname, 'data');
const LEDGER_PATH = path.join(DATA_DIR, 'ledger.json');

function initLedger() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(LEDGER_PATH)) {
    fs.writeFileSync(
      LEDGER_PATH,
      JSON.stringify({ transactions: [], balance: 0 }, null, 2)
    );
  }
}

function readLedger() {
  try {
    return JSON.parse(fs.readFileSync(LEDGER_PATH, 'utf8'));
  } catch (error) {
    return { transactions: [], balance: 0 };
  }
}

function writeLedger(ledger) {
  fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2));
}

function generateTaskId() {
  return `task_${crypto.randomBytes(8).toString('hex')}`;
}

function generateWorkerId() {
  return `worker_${crypto.randomBytes(4).toString('hex')}`;
}

function generateTxHash(data) {
  const payload = JSON.stringify(data) + Date.now() + HMAC_SECRET;
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function hashPrompt(prompt) {
  return crypto.createHash('sha256').update(prompt).digest('hex').substring(0, 16);
}

function verifyResult(taskId, result) {
  const hmac = crypto.createHmac('sha256', HMAC_SECRET);
  hmac.update(taskId + result);
  return hmac.digest('hex');
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function tokenize(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter(Boolean);
}

function analyzePrompt(prompt) {
  const words = tokenize(prompt);
  const uniqueWords = new Set(words);
  const keywordPool = [
    'ai',
    'model',
    'prompt',
    'p2p',
    'node',
    'worker',
    'proof',
    'reward',
    'staking',
    'validator',
    'blockchain',
    'contract',
    'distributed',
    'network',
    'inference',
    'gpu',
    'latency',
    'ledger'
  ];

  const keywordHits = keywordPool.filter(keyword => prompt.toLowerCase().includes(keyword)).length;
  return {
    wordCount: words.length,
    uniqueCount: uniqueWords.size,
    keywordHits,
    promptLength: prompt.length
  };
}

function calculateReward(prompt, content, judgment, engineMode) {
  if (!judgment.reward) {
    return 0;
  }

  const promptStats = analyzePrompt(prompt);
  const responseWords = tokenize(content);
  const responseUniqueCount = new Set(responseWords).size;
  const score = clamp(Number(judgment.score) || 5, 1, 10);

  const scorePoints = score;
  const promptDepthPoints = Math.min(6, Math.floor(promptStats.wordCount / 7));
  const promptVarietyPoints = Math.min(4, Math.floor(promptStats.uniqueCount / 6));
  const keywordPoints = Math.min(5, promptStats.keywordHits);
  const responseDepthPoints = Math.min(5, Math.floor(content.length / 180));
  const responseVarietyPoints = Math.min(4, Math.floor(responseUniqueCount / 20));
  const enginePoints = engineMode === 'gemini' ? 2 : 0;

  return clamp(
    3 +
      scorePoints +
      promptDepthPoints +
      promptVarietyPoints +
      keywordPoints +
      responseDepthPoints +
      responseVarietyPoints +
      enginePoints,
    4,
    32
  );
}

function updateTaskStatus(taskId, status, extraData = {}) {
  const task = tasks.get(taskId);
  if (!task) {
    return;
  }

  task.status = status;
  task.statusHistory.push({ status, timestamp: Date.now() });
  Object.assign(task, extraData);
  tasks.set(taskId, task);
}

async function runGeminiInference(prompt) {
  if (!genAI) {
    throw new Error('Gemini API key not configured');
  }

  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
  const wrappedPrompt = `
You are an AI worker node in a decentralized inference network.
Task 1: Answer the user prompt clearly and concisely.
Task 2: Evaluate whether the prompt deserves a demo reward.

User Prompt: "${prompt}"

Output format:
[answer]
---JUDGMENT---
{
  "score": <1-10>,
  "reward": <boolean>,
  "reason": "<short reason>"
}
`;

  const result = await model.generateContent(wrappedPrompt);
  const response = await result.response;
  return response.text();
}

function runLocalDemoInference(prompt) {
  const preview = prompt.length > 220 ? `${prompt.slice(0, 220)}...` : prompt;
  const promptStats = analyzePrompt(prompt);
  const reward = promptStats.wordCount >= 5 && promptStats.uniqueCount >= 4;
  const scoreBase = 3 + Math.floor(promptStats.wordCount / 5) + promptStats.keywordHits;
  const score = clamp(scoreBase, 2, 10);
  const reason = reward
    ? `Signal looks solid: ${promptStats.wordCount} words, ${promptStats.uniqueCount} unique terms, ${promptStats.keywordHits} protocol keywords.`
    : 'Prompt signal is too weak. Use a more specific request to earn a reward.';

  const content = [
    'Local demo inference engine response',
    '',
    `Request summary: ${preview}`,
    '',
    'Prototype execution path:',
    '1. Client submits an inference request.',
    '2. A simulated worker node accepts the task.',
    '3. The verification layer signs the result using HMAC proof.',
    '4. The ledger records the reward as a local transaction.',
    '',
    'Project note:',
    'This build demonstrates the product narrative of a decentralized AI inference grid.',
    'Real P2P node discovery and real on-chain settlement are planned as the next stage.',
    '',
    `Prompt analytics: ${promptStats.wordCount} words / ${promptStats.uniqueCount} unique / ${promptStats.keywordHits} keyword matches.`
  ].join('\n');

  return `${content}\n---JUDGMENT---\n${JSON.stringify({ score, reward, reason }, null, 2)}`;
}

async function runInference(prompt) {
  if (!genAI) {
    return {
      rawText: runLocalDemoInference(prompt),
      engineMode: 'local_demo'
    };
  }

  try {
    return {
      rawText: await runGeminiInference(prompt),
      engineMode: 'gemini'
    };
  } catch (error) {
    console.error(`Gemini inference failed, switching to local demo mode: ${error.message}`);
    return {
      rawText: runLocalDemoInference(prompt),
      engineMode: 'local_demo'
    };
  }
}

function parseInferenceResponse(fullText) {
  const parts = fullText.split('---JUDGMENT---');
  if (parts.length < 2) {
    return {
      content: fullText.trim().replace(/^\[answer\]\s*/i, ''),
      judgment: { score: 5, reward: true, reason: 'Model returned an unexpected format.' }
    };
  }

  const content = parts[0].trim().replace(/^\[answer\]\s*/i, '');
  const jsonStr = parts[1].replace(/```json/g, '').replace(/```/g, '').trim();

  try {
    return {
      content,
      judgment: JSON.parse(jsonStr)
    };
  } catch (error) {
    return {
      content,
      judgment: { score: 5, reward: true, reason: 'Judgment parsing failed.' }
    };
  }
}

async function processTask(taskId, prompt) {
  const workerId = generateWorkerId();

  try {
    await delay(300);
    updateTaskStatus(taskId, 'dispatched');

    await delay(400);
    updateTaskStatus(taskId, 'worker_accepted', { workerId });

    await delay(200);
    updateTaskStatus(taskId, 'inference_running');

    const { rawText, engineMode } = await runInference(prompt);
    const { content, judgment } = parseInferenceResponse(rawText);

    await delay(300);
    updateTaskStatus(taskId, 'result_received', { result: content, judgment, engineMode });

    await delay(400);
    const proof = verifyResult(taskId, content);
    updateTaskStatus(taskId, 'proof_verified', { proof });

    await delay(300);
    if (judgment.reward) {
      const rewardAmount = calculateReward(prompt, content, judgment, engineMode);
      const ledger = readLedger();
      const tx = {
        txHash: generateTxHash({ taskId, result: content.substring(0, 100), workerId }),
        timestamp: Date.now(),
        promptHash: hashPrompt(prompt),
        reward: rewardAmount,
        status: 'confirmed',
        workerId,
        taskId,
        engineMode
      };

      ledger.transactions.push(tx);
      ledger.balance += rewardAmount;
      writeLedger(ledger);

      updateTaskStatus(taskId, 'reward_minted', { tx });
    } else {
      updateTaskStatus(taskId, 'reward_skipped', { reason: judgment.reason });
    }

    await delay(200);
    updateTaskStatus(taskId, 'completed');
  } catch (error) {
    console.error(`Task ${taskId} failed: ${error.message}`);
    updateTaskStatus(taskId, 'failed', { error: error.message });
  }
}

app.post('/api/infer', (req, res) => {
  const { prompt } = req.body;

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt) {
    return res.status(400).json({ error: 'Prompt cannot be empty' });
  }

  if (trimmedPrompt.length > 2000) {
    return res.status(400).json({ error: 'Prompt exceeds the 2000 character limit' });
  }

  const taskId = generateTaskId();
  tasks.set(taskId, {
    taskId,
    prompt: trimmedPrompt,
    status: 'order_created',
    statusHistory: [{ status: 'order_created', timestamp: Date.now() }],
    createdAt: Date.now()
  });

  processTask(taskId, trimmedPrompt);
  return res.json({ taskId });
});

app.get('/api/task/:taskId', (req, res) => {
  const task = tasks.get(req.params.taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  return res.json({
    taskId: task.taskId,
    status: task.status,
    statusHistory: task.statusHistory,
    workerId: task.workerId,
    createdAt: task.createdAt,
    result: task.result,
    tx: task.tx,
    error: task.error,
    proof: task.proof,
    reason: task.reason,
    judgment: task.judgment,
    engineMode: task.engineMode
  });
});

app.get('/api/balance', (req, res) => {
  const ledger = readLedger();
  res.json({ balance: ledger.balance });
});

app.get('/api/txs', (req, res) => {
  const ledger = readLedger();
  const transactions = ledger.transactions
    .slice(-50)
    .reverse()
    .map(tx => ({
      txHash: tx.txHash,
      timestamp: tx.timestamp,
      promptHash: tx.promptHash,
      reward: tx.reward,
      status: tx.status,
      workerId: tx.workerId,
      engineMode: tx.engineMode || 'local_demo'
    }));

  res.json({ transactions });
});

app.get('/api/stats', (req, res) => {
  const ledger = readLedger();
  const allTasks = [...tasks.values()];
  const completedTasks = allTasks.filter(task => task.status === 'completed').length;
  const failedTasks = allTasks.filter(task => task.status === 'failed').length;
  const activeTasks = allTasks.filter(task => !['completed', 'failed'].includes(task.status)).length;
  const uniqueWorkers = new Set([
    ...ledger.transactions.map(tx => tx.workerId),
    ...allTasks.map(task => task.workerId).filter(Boolean)
  ]).size;

  res.json({
    totalTasks: allTasks.length,
    rewardedTasks: ledger.transactions.length,
    totalRewards: ledger.balance,
    completedTasks,
    failedTasks,
    activeTasks,
    uniqueWorkers,
    engineMode: genAI ? 'gemini' : 'local_demo'
  });
});

initLedger();

app.listen(PORT, () => {
  console.log(`\nAI Inference Grid Demo running at http://localhost:${PORT}`);
  console.log(`Ledger: ${LEDGER_PATH}`);
  console.log(`Model: ${GEMINI_MODEL}`);
  console.log(`Inference engine: ${GEMINI_API_KEY ? 'Gemini API' : 'local demo fallback'}\n`);
});
