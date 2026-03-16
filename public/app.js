const connectWalletBtn = document.getElementById('connectWalletBtn');
const demoModeBtn = document.getElementById('demoModeBtn');
const scrollToDemoBtn = document.getElementById('scrollToDemoBtn');
const promptInput = document.getElementById('prompt');
const charCount = document.getElementById('charCount');
const runBtn = document.getElementById('runBtn');
const logContainer = document.getElementById('logContainer');
const resultSection = document.getElementById('resultSection');
const resultText = document.getElementById('resultText');
const proofBadge = document.getElementById('proofBadge');
const balanceEl = document.getElementById('balance');
const totalTasksEl = document.getElementById('totalTasks');
const activeTasksEl = document.getElementById('activeTasks');
const uniqueWorkersEl = document.getElementById('uniqueWorkers');
const txsContainer = document.getElementById('txsContainer');
const walletStatusEl = document.getElementById('walletStatus');
const walletHintEl = document.getElementById('walletHint');
const engineModeEl = document.getElementById('engineMode');
const latestStatusEl = document.getElementById('latestStatus');
const workerIdValueEl = document.getElementById('workerIdValue');
const qualityScoreEl = document.getElementById('qualityScore');
const rewardDecisionEl = document.getElementById('rewardDecision');
const taskEngineModeEl = document.getElementById('taskEngineMode');

let walletAddress = null;
let identityMode = null;
let pollInterval = null;
let lastSeenStatus = null;

const METAMASK_DOWNLOAD_URL = 'https://metamask.io/download/';

const STATUS_MAP = {
  order_created: { text: 'Order created', type: 'info' },
  dispatched: { text: 'Sent into the grid', type: 'info' },
  worker_accepted: { text: 'Worker accepted the task', type: 'success' },
  inference_running: { text: 'Inference is running', type: 'warning' },
  result_received: { text: 'Result returned', type: 'success' },
  proof_verified: { text: 'Proof verified', type: 'success' },
  reward_minted: { text: 'Dynamic reward minted', type: 'success' },
  reward_skipped: { text: 'Reward skipped', type: 'warning' },
  completed: { text: 'Sequence completed', type: 'info' },
  failed: { text: 'Execution failed', type: 'error' }
};

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  bindWalletEvents();
  resetTaskTelemetry();
  refreshDashboard();
  checkWalletConnection();

  setInterval(refreshDashboard, 5000);
});

function initEventListeners() {
  promptInput.addEventListener('input', () => {
    charCount.textContent = promptInput.value.length;
  });

  promptInput.addEventListener('keydown', event => {
    if (event.ctrlKey && event.key === 'Enter' && !runBtn.disabled) {
      submitInference();
    }
  });

  connectWalletBtn.addEventListener('click', connectWallet);
  demoModeBtn.addEventListener('click', activateDemoIdentity);
  runBtn.addEventListener('click', submitInference);

  if (scrollToDemoBtn) {
    scrollToDemoBtn.addEventListener('click', () => {
      document.getElementById('demoSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  document.querySelectorAll('.prompt-chip').forEach(button => {
    button.addEventListener('click', () => {
      promptInput.value = button.dataset.prompt || '';
      charCount.textContent = promptInput.value.length;
      promptInput.focus();
    });
  });
}

function bindWalletEvents() {
  if (typeof window.ethereum === 'undefined') {
    return;
  }

  window.ethereum.on('accountsChanged', accounts => {
    if (!accounts.length) {
      if (identityMode === 'wallet') {
        clearIdentity();
        addLogEntry('warning', 'Wallet disconnected. Pick Demo ID or reconnect MetaMask.');
      }
      return;
    }

    setIdentity(accounts[0], 'wallet', true);
    addLogEntry('system', `Wallet switched to ${shortenAddress(accounts[0])}`);
  });

  window.ethereum.on('chainChanged', chainId => {
    addLogEntry('detail', `Network changed: ${chainId}`);
  });
}

async function checkWalletConnection() {
  if (typeof window.ethereum === 'undefined') {
    updateIdentityState();
    return;
  }

  try {
    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
    if (accounts.length > 0) {
      setIdentity(accounts[0], 'wallet', true);
      return;
    }
  } catch (error) {
    console.error(error);
  }

  updateIdentityState();
}

async function connectWallet() {
  if (typeof window.ethereum === 'undefined') {
    addLogEntry('warning', 'MetaMask was not detected. Opening the install page.');
    window.open(METAMASK_DOWNLOAD_URL, '_blank', 'noopener,noreferrer');
    updateIdentityState();
    return;
  }

  try {
    addLogEntry('info', 'Requesting MetaMask connection...');
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });

    if (!accounts.length) {
      throw new Error('No wallet account was returned by MetaMask.');
    }

    setIdentity(accounts[0], 'wallet');
    addLogEntry('success', 'MetaMask connected.');
  } catch (error) {
    addLogEntry('error', error.message || 'MetaMask connection was rejected.');
  }
}

function activateDemoIdentity() {
  setIdentity('demo_operator.local', 'demo');
  addLogEntry('info', 'Demo identity is active. No wallet signature is required.');
}

function setIdentity(address, mode, silent = false) {
  walletAddress = address;
  identityMode = mode;

  if (mode === 'wallet') {
    connectWalletBtn.textContent = shortenAddress(address);
    connectWalletBtn.classList.add('is-active');
    demoModeBtn.classList.remove('is-active');
    demoModeBtn.textContent = 'Use demo identity';
  } else {
    connectWalletBtn.textContent = walletAvailable() ? 'Connect MetaMask' : 'Install MetaMask';
    connectWalletBtn.classList.remove('is-active');
    demoModeBtn.textContent = 'Demo identity active';
    demoModeBtn.classList.add('is-active');
  }

  updateIdentityState();
  if (!silent) {
    addLogEntry('system', `Identity mode: ${mode === 'wallet' ? address : 'demo_operator.local'}`);
  }
}

function clearIdentity() {
  walletAddress = null;
  identityMode = null;
  updateIdentityState();
}

function updateIdentityState() {
  const identityReady = Boolean(identityMode);
  runBtn.disabled = !identityReady;

  if (!identityReady) {
    connectWalletBtn.textContent = walletAvailable() ? 'Connect MetaMask' : 'Install MetaMask';
    connectWalletBtn.classList.remove('is-active');
    demoModeBtn.textContent = 'Activate demo identity';
    demoModeBtn.classList.remove('is-active');
    walletStatusEl.textContent = walletAvailable() ? 'No active wallet' : 'MetaMask missing';
    walletHintEl.textContent = walletAvailable()
      ? 'Connect MetaMask or use the built-in demo identity for a presentation-safe flow.'
      : 'MetaMask is not installed in this browser. The button now opens the install page.';
    return;
  }

  if (identityMode === 'wallet') {
    demoModeBtn.textContent = 'Use demo identity';
    demoModeBtn.classList.remove('is-active');
    walletStatusEl.textContent = 'MetaMask connected';
    walletHintEl.textContent = `Active address: ${shortenAddress(walletAddress)}`;
    return;
  }

  walletStatusEl.textContent = 'Demo identity active';
  walletHintEl.textContent = 'Presentation mode is enabled. The flow runs without wallet popups.';
}

async function signMessage(message) {
  if (!walletAddress || !identityMode) {
    throw new Error('Identity is not active.');
  }

  if (identityMode === 'demo') {
    await wait(250);
    return `demo-signature-${Date.now()}`;
  }

  addLogEntry('info', 'Waiting for a MetaMask signature...');
  return window.ethereum.request({
    method: 'personal_sign',
    params: [message, walletAddress]
  });
}

async function submitInference() {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    addLogEntry('error', 'Prompt cannot be empty.');
    return;
  }

  if (!identityMode) {
    addLogEntry('error', 'Activate MetaMask or the demo identity first.');
    return;
  }

  runBtn.disabled = true;
  runBtn.textContent = 'Authorizing request...';
  resultSection.classList.add('hidden');
  resultText.textContent = '';
  proofBadge.classList.add('hidden');
  proofBadge.textContent = '';
  resetTaskTelemetry();
  lastSeenStatus = null;

  if (pollInterval) {
    clearInterval(pollInterval);
  }

  try {
    const timestamp = Date.now();
    const message = `Authorize Inference Task\nPreview: ${prompt.slice(0, 40)}\nTimestamp: ${timestamp}`;
    await signMessage(message);

    addLogEntry('success', identityMode === 'demo' ? 'Demo identity confirmed.' : 'Wallet signature confirmed.');
    runBtn.textContent = 'Running sequence...';

    const response = await fetch('/api/infer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to start the inference task.');
    }

    addLogEntry('system', `Task ID: ${data.taskId}`);
    startPolling(data.taskId);
  } catch (error) {
    addLogEntry('error', error.message || 'The task could not be started.');
    resetButton();
  }
}

function startPolling(taskId) {
  pollInterval = setInterval(async () => {
    try {
      const response = await fetch(`/api/task/${taskId}`);
      const task = await response.json();

      if (!response.ok) {
        throw new Error(task.error || 'Failed to fetch task status.');
      }

      updateTelemetry(task);

      if (task.status !== lastSeenStatus) {
        updateStatusLog(task);
        lastSeenStatus = task.status;
      }

      if (['completed', 'failed'].includes(task.status)) {
        clearInterval(pollInterval);
        pollInterval = null;
        resetButton();

        if (task.result) {
          showResult(task);
        }

        refreshDashboard();
      }
    } catch (error) {
      console.error(error);
    }
  }, 800);
}

function updateTelemetry(task) {
  const config = STATUS_MAP[task.status] || { text: task.status, type: 'info' };
  latestStatusEl.textContent = config.text;
  latestStatusEl.dataset.type = config.type;
  workerIdValueEl.textContent = task.workerId || 'not assigned';
  qualityScoreEl.textContent = task.judgment?.score ? `${task.judgment.score}/10` : 'pending';

  if (task.tx?.reward) {
    rewardDecisionEl.textContent = `+${task.tx.reward} LMR`;
  } else if (task.status === 'reward_skipped') {
    rewardDecisionEl.textContent = 'skipped';
  } else {
    rewardDecisionEl.textContent = 'pending';
  }

  taskEngineModeEl.textContent = formatEngineMode(task.engineMode);
}

function updateStatusLog(task) {
  const config = STATUS_MAP[task.status] || { text: task.status, type: 'info' };
  addLogEntry(config.type, config.text);

  if (task.workerId && task.status === 'worker_accepted') {
    addLogEntry('detail', `Assigned worker: ${task.workerId}`);
  }

  if (task.judgment?.score && task.status === 'result_received') {
    addLogEntry('detail', `Quality score: ${task.judgment.score}/10`);
  }

  if (task.tx?.reward && task.status === 'reward_minted') {
    addLogEntry('success', `Reward minted: +${task.tx.reward} LMR`);
  }

  if (task.status === 'reward_skipped' && task.reason) {
    addLogEntry('warning', `Reward skipped: ${task.reason}`);
  }

  if (task.status === 'failed' && task.error) {
    addLogEntry('error', task.error);
  }
}

function showResult(task) {
  resultText.textContent = task.result || '';
  resultSection.classList.remove('hidden');

  if (task.proof) {
    proofBadge.textContent = `Proof ${task.proof.slice(0, 16)}...`;
    proofBadge.classList.remove('hidden');
  }
}

function addLogEntry(type, message) {
  const line = document.createElement('div');
  line.className = 'log-line';

  const timestamp = document.createElement('span');
  timestamp.className = 'ts';
  timestamp.textContent = `[${new Date().toLocaleTimeString()}]`;

  const content = document.createElement('span');
  content.className = `log-${type}`;
  content.textContent = message;

  line.appendChild(timestamp);
  line.appendChild(content);
  logContainer.appendChild(line);
  logContainer.scrollTop = logContainer.scrollHeight;
}

function resetButton() {
  runBtn.disabled = !identityMode;
  runBtn.textContent = 'Run live inference';
}

function resetTaskTelemetry() {
  latestStatusEl.textContent = 'standby';
  latestStatusEl.dataset.type = 'info';
  workerIdValueEl.textContent = 'not assigned';
  qualityScoreEl.textContent = 'pending';
  rewardDecisionEl.textContent = 'pending';
  taskEngineModeEl.textContent = 'pending';
}

async function refreshDashboard() {
  await Promise.all([updateStats(), updateTransactions()]);
}

async function updateStats() {
  try {
    const response = await fetch('/api/stats');
    const stats = await response.json();
    if (!response.ok) {
      throw new Error('Failed to load stats.');
    }

    totalTasksEl.textContent = stats.rewardedTasks ?? 0;
    activeTasksEl.textContent = stats.activeTasks ?? 0;
    uniqueWorkersEl.textContent = stats.uniqueWorkers ?? 0;
    balanceEl.textContent = stats.totalRewards ?? 0;
    engineModeEl.textContent = `Engine ${formatEngineMode(stats.engineMode)}`;
  } catch (error) {
    console.error(error);
  }
}

async function updateTransactions() {
  try {
    const response = await fetch('/api/txs');
    const data = await response.json();
    if (!response.ok) {
      throw new Error('Failed to load ledger.');
    }

    if (!data.transactions.length) {
      txsContainer.innerHTML = '<div class="tx-empty">No reward transactions have been minted yet.</div>';
      return;
    }

    txsContainer.innerHTML = data.transactions.map(tx => `
      <article class="tx-row">
        <div class="tx-copy">
          <div class="tx-hash">${tx.txHash.slice(0, 14)}...</div>
          <div class="tx-meta">${new Date(tx.timestamp).toLocaleString()}</div>
          <div class="tx-meta">${tx.workerId} / ${formatEngineMode(tx.engineMode)}</div>
        </div>
        <div class="tx-amount">+${tx.reward} LMR</div>
      </article>
    `).join('');
  } catch (error) {
    console.error(error);
  }
}

function formatEngineMode(mode) {
  if (mode === 'gemini') {
    return 'Gemini API';
  }

  if (mode === 'local_demo') {
    return 'Local demo';
  }

  return 'pending';
}

function walletAvailable() {
  return typeof window.ethereum !== 'undefined';
}

function shortenAddress(address) {
  if (!address || address.length < 12) {
    return address || 'unknown';
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
