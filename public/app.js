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
let currentTaskId = null;
let pollInterval = null;
let lastSeenStatus = null;

const STATUS_MAP = {
  order_created: { text: 'Заявка создана', type: 'info' },
  dispatched: { text: 'Отправлено в demo-сеть', type: 'info' },
  worker_accepted: { text: 'Worker принял задачу', type: 'success' },
  inference_running: { text: 'Inference выполняется', type: 'warning' },
  result_received: { text: 'Результат получен', type: 'success' },
  proof_verified: { text: 'Proof подтвержден', type: 'success' },
  reward_minted: { text: 'Награда начислена', type: 'success' },
  reward_skipped: { text: 'Награда пропущена', type: 'warning' },
  completed: { text: 'Цепочка завершена', type: 'info' },
  failed: { text: 'Выполнение провалено', type: 'error' }
};

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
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
    addLogEntry('error', 'MetaMask не найден. Для показа можно включить Demo ID.');
    updateIdentityState();
    return;
  }

  try {
    addLogEntry('info', 'Запрашиваю подключение MetaMask...');
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
    setIdentity(accounts[0], 'wallet');
    addLogEntry('success', 'MetaMask подключен.');
  } catch (error) {
    addLogEntry('error', 'Подключение кошелька отклонено.');
  }
}

function activateDemoIdentity() {
  const demoAddress = 'demo_operator.local';
  setIdentity(demoAddress, 'demo');
  addLogEntry('info', 'Активирован Demo ID. Реальная подпись не требуется.');
}

function setIdentity(address, mode, silent = false) {
  walletAddress = address;
  identityMode = mode;

  if (mode === 'wallet') {
    connectWalletBtn.textContent = shortenAddress(address);
    connectWalletBtn.classList.add('is-active');
    demoModeBtn.classList.remove('is-active');
  } else {
    connectWalletBtn.textContent = 'Подключить MetaMask';
    connectWalletBtn.classList.remove('is-active');
    demoModeBtn.textContent = 'Demo ID активен';
    demoModeBtn.classList.add('is-active');
  }

  updateIdentityState();
  if (!silent) {
    addLogEntry('system', `Identity: ${mode === 'wallet' ? address : 'demo_operator.local'}`);
  }
}

function updateIdentityState() {
  const identityReady = Boolean(identityMode);

  runBtn.disabled = !identityReady;
  if (!identityReady) {
    connectWalletBtn.textContent = 'Подключить MetaMask';
    connectWalletBtn.classList.remove('is-active');
    demoModeBtn.textContent = 'Активировать Demo ID';
    demoModeBtn.classList.remove('is-active');
    walletStatusEl.textContent = 'Не активирована';
    walletHintEl.textContent = 'Подключи MetaMask или запусти Demo ID для безопасной презентации.';
    return;
  }

  if (identityMode === 'wallet') {
    demoModeBtn.textContent = 'Активировать Demo ID';
    demoModeBtn.classList.remove('is-active');
    walletStatusEl.textContent = 'MetaMask connected';
    walletHintEl.textContent = `Активный адрес: ${shortenAddress(walletAddress)}`;
    return;
  }

  walletStatusEl.textContent = 'Demo ID active';
  walletHintEl.textContent = 'Сценарий презентации работает без MetaMask и без блокирующих pop-up.';
}

async function signMessage(message) {
  if (!walletAddress || !identityMode) {
    throw new Error('Identity is not active');
  }

  if (identityMode === 'demo') {
    await wait(250);
    return `demo-signature-${Date.now()}`;
  }

  addLogEntry('info', 'Ожидается подпись в MetaMask...');
  return window.ethereum.request({
    method: 'personal_sign',
    params: [message, walletAddress]
  });
}

async function submitInference() {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    addLogEntry('error', 'Prompt не должен быть пустым.');
    return;
  }

  if (!identityMode) {
    addLogEntry('error', 'Сначала активируй MetaMask или Demo ID.');
    return;
  }

  runBtn.disabled = true;
  runBtn.textContent = 'Подготовка подписи...';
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

    addLogEntry('success', identityMode === 'demo' ? 'Demo ID подтвержден.' : 'Подпись получена.');
    runBtn.textContent = 'Задача выполняется...';

    const response = await fetch('/api/infer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Не удалось запустить inference-задачу.');
    }

    currentTaskId = data.taskId;
    addLogEntry('system', `Task ID: ${data.taskId}`);
    startPolling(data.taskId);
  } catch (error) {
    addLogEntry('error', error.message);
    resetButton();
  }
}

function startPolling(taskId) {
  pollInterval = setInterval(async () => {
    try {
      const response = await fetch(`/api/task/${taskId}`);
      const task = await response.json();

      if (!response.ok) {
        throw new Error(task.error || 'Не удалось получить статус задачи.');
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
    addLogEntry('detail', `Назначен узел: ${task.workerId}`);
  }

  if (task.judgment?.score && task.status === 'result_received') {
    addLogEntry('detail', `Оценка результата: ${task.judgment.score}/10`);
  }

  if (task.status === 'reward_skipped' && task.reason) {
    addLogEntry('warning', `Причина пропуска награды: ${task.reason}`);
  }

  if (task.status === 'failed' && task.error) {
    addLogEntry('error', task.error);
  }
}

function showResult(task) {
  resultText.textContent = task.result || '';
  resultSection.classList.remove('hidden');

  if (task.proof) {
    proofBadge.textContent = `Proof: ${task.proof.slice(0, 16)}...`;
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
  runBtn.textContent = 'Запустить demo sequence';
}

function resetTaskTelemetry() {
  latestStatusEl.textContent = 'ожидание';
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
      throw new Error('Не удалось загрузить stats.');
    }

    totalTasksEl.textContent = stats.rewardedTasks ?? 0;
    activeTasksEl.textContent = stats.activeTasks ?? 0;
    uniqueWorkersEl.textContent = stats.uniqueWorkers ?? 0;
    balanceEl.textContent = stats.totalRewards ?? 0;
    engineModeEl.textContent = `Engine: ${formatEngineMode(stats.engineMode)}`;
  } catch (error) {
    console.error(error);
  }
}

async function updateTransactions() {
  try {
    const response = await fetch('/api/txs');
    const data = await response.json();
    if (!response.ok) {
      throw new Error('Не удалось загрузить ledger.');
    }

    if (!data.transactions.length) {
      txsContainer.innerHTML = '<div class="tx-empty">Пока нет зафиксированных reward-транзакций.</div>';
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

function shortenAddress(address) {
  if (!address || address.length < 12) {
    return address || 'unknown';
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
