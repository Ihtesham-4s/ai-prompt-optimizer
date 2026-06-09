/* ============================================================
   PromptForge — Frontend App Logic
   ============================================================ */

'use strict';

// ─── State ────────────────────────────────────────────────────────────────
const state = {
  history: JSON.parse(localStorage.getItem('pf_history') || '[]'),
  lastResult: null,
  lastOriginal: '',
  totalOptimized: parseInt(localStorage.getItem('pf_total') || '0', 10),
  isLoading: false,
  currentTab: 'optimized',
};

// ─── DOM refs ─────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

const promptInput      = $('promptInput');
const categorySelect   = $('categorySelect');
const optimizeBtn      = $('optimizeBtn');
const optimizeBtnText  = $('optimizeBtnText');
const clearBtn         = $('clearBtn');
const inputMeta        = $('inputMeta');
const resultPanel      = $('resultPanel');
const emptyState       = $('emptyState');
const loadingState     = $('loadingState');
const loaderSubtext    = $('loaderSubtext');
const results          = $('results');
const exampleChips     = $('exampleChips');
const examplesGrid     = $('examplesGrid');
const historyGrid      = $('historyGrid');
const historyEmpty     = $('historyEmpty');
const clearHistoryBtn  = $('clearHistoryBtn');
const apiStatus        = $('apiStatus');
const apiLabel         = apiStatus.querySelector('.api-label');
const gaugeFill        = $('gaugeFill');
const gaugeValue       = $('gaugeValue');
const scoreTier        = $('scoreTier');
const scoreDesc        = $('scoreDesc');
const resultStats      = $('resultStats');
const optimizedText    = $('optimizedText');
const optimizedFooter  = $('optimizedFooter');
const explanationList  = $('explanationList');
const suggestionList   = $('suggestionList');
const compareOriginal  = $('compareOriginal');
const compareOptimized = $('compareOptimized');
const copyBtn          = $('copyBtn');
const downloadBtn      = $('downloadBtn');
const totalOptStat     = $('totalOptimizedStat');
const toastContainer   = $('toastContainer');
const navbar           = $('navbar');
const navHamburger     = $('navHamburger');
const navMobile        = $('navMobile');

// ─── Examples data ────────────────────────────────────────────────────────
const EXAMPLES = [
  { icon: '✍️', cat: 'Content Writing', text: 'Write about climate change.' },
  { icon: '💻', cat: 'Coding',          text: 'Make a Python function to sort a list.' },
  { icon: '📣', cat: 'Marketing',       text: 'Write a product description for my app.' },
  { icon: '🔬', cat: 'Research',        text: 'Summarize recent AI news.' },
  { icon: '📱', cat: 'Social Media',    text: 'Write a tweet about my new product launch.' },
  { icon: '💼', cat: 'Business',        text: 'Write an email to my team about the new project.' },
];

// ─── Loading messages ─────────────────────────────────────────────────────
const LOADING_MSGS = [
  'Applying 7 engineering principles…',
  'Clarifying your objective…',
  'Enhancing specificity…',
  'Removing ambiguity…',
  'Crafting your optimized prompt…',
  'Almost done…',
];

// ─── Gauge circumference ──────────────────────────────────────────────────
const CIRC = 2 * Math.PI * 48; // 301.6

// ═════════════════════════════════════════════════════════════════════════
// INIT
// ═════════════════════════════════════════════════════════════════════════

async function init() {
  await loadCategories();
  buildExampleChips();
  buildExamplesGrid();
  renderHistory();
  animateCounters();
  updateTotalStat();
  checkApiHealth();
  setupEventListeners();
  updateInputMeta();
}

// ─── Load categories from API ─────────────────────────────────────────────
async function loadCategories() {
  try {
    const res = await fetch('/api/categories');
    const cats = await res.json();
    categorySelect.innerHTML = '';
    cats.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
  } catch {
    ['General', 'Content Writing', 'Marketing', 'Coding', 'Research', 'Business', 'Social Media']
      .forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        categorySelect.appendChild(opt);
      });
  }
}

// ─── Check API health ─────────────────────────────────────────────────────
async function checkApiHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (data.api_key_loaded) {
      apiStatus.className = 'api-status online';
      apiLabel.textContent = 'Connected';
    } else {
      apiStatus.className = 'api-status offline';
      apiLabel.textContent = 'No API Key';
    }
  } catch {
    apiStatus.className = 'api-status offline';
    apiLabel.textContent = 'Offline';
  }
}

// ─── Build example chips (in input panel strip) ───────────────────────────
function buildExampleChips() {
  exampleChips.innerHTML = '';
  EXAMPLES.forEach(ex => {
    const chip = document.createElement('button');
    chip.className = 'example-chip';
    chip.textContent = ex.icon + ' ' + ex.cat;
    chip.title = ex.text;
    chip.addEventListener('click', () => loadExample(ex));
    exampleChips.appendChild(chip);
  });
}

// ─── Build examples grid (in examples section) ────────────────────────────
function buildExamplesGrid() {
  examplesGrid.innerHTML = '';
  EXAMPLES.forEach(ex => {
    const card = document.createElement('div');
    card.className = 'example-card-full';
    card.innerHTML = `
      <span class="example-card-icon">${ex.icon}</span>
      <div class="example-card-cat">${ex.cat}</div>
      <div class="example-card-text">${ex.text}</div>
      <div class="example-card-hint">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
        Click to try
      </div>`;
    card.addEventListener('click', () => {
      loadExample(ex);
      document.getElementById('optimizer').scrollIntoView({ behavior: 'smooth' });
    });
    examplesGrid.appendChild(card);
  });
}

function loadExample(ex) {
  promptInput.value = ex.text;
  // Set matching category
  const opts = Array.from(categorySelect.options);
  const match = opts.find(o => o.value === ex.cat);
  if (match) categorySelect.value = ex.cat;
  updateInputMeta();
  updateOptimizeBtn();
  promptInput.focus();
}

// ─── Animated counters ────────────────────────────────────────────────────
function animateCounters() {
  document.querySelectorAll('.stat-value[data-target]').forEach(el => {
    const target = parseInt(el.dataset.target, 10);
    if (isNaN(target) || target === 0) return;
    let cur = 0;
    const step = Math.ceil(target / 30);
    const timer = setInterval(() => {
      cur = Math.min(cur + step, target);
      el.textContent = cur;
      if (cur >= target) clearInterval(timer);
    }, 40);
  });
}

function updateTotalStat() {
  if (totalOptStat) totalOptStat.textContent = state.totalOptimized;
}

// ═════════════════════════════════════════════════════════════════════════
// EVENT LISTENERS
// ═════════════════════════════════════════════════════════════════════════

function setupEventListeners() {
  // Prompt textarea
  promptInput.addEventListener('input', () => {
    updateInputMeta();
    updateOptimizeBtn();
  });

  // Optimize button
  optimizeBtn.addEventListener('click', handleOptimize);

  // Clear button
  clearBtn.addEventListener('click', handleClear);

  // Tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Copy button
  copyBtn.addEventListener('click', handleCopy);

  // Download button
  downloadBtn.addEventListener('click', handleDownload);

  // Clear history
  clearHistoryBtn.addEventListener('click', () => {
    state.history = [];
    saveHistory();
    renderHistory();
    toast('History cleared', 'info');
  });

  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });

  // Mobile hamburger
  navHamburger.addEventListener('click', () => {
    navMobile.classList.toggle('open');
  });

  // Close mobile menu on link click
  navMobile.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => navMobile.classList.remove('open'));
  });

  // Enter key shortcut (Ctrl+Enter or Cmd+Enter to optimize)
  promptInput.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!optimizeBtn.disabled) handleOptimize();
    }
  });
}

// ─── Update word/char meta ────────────────────────────────────────────────
function updateInputMeta() {
  const text = promptInput.value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  inputMeta.textContent = `${words} word${words !== 1 ? 's' : ''} · ${chars} chars`;
}

// ─── Enable/disable optimize button ──────────────────────────────────────
function updateOptimizeBtn() {
  const hasText = promptInput.value.trim().length >= 5;
  optimizeBtn.disabled = !hasText || state.isLoading;
}

// ─── Clear handler ────────────────────────────────────────────────────────
function handleClear() {
  promptInput.value = '';
  updateInputMeta();
  updateOptimizeBtn();
  showEmpty();
  state.lastResult = null;
  state.lastOriginal = '';
  promptInput.focus();
}

// ═════════════════════════════════════════════════════════════════════════
// OPTIMIZATION
// ═════════════════════════════════════════════════════════════════════════

async function handleOptimize() {
  const prompt = promptInput.value.trim();
  const category = categorySelect.value;

  if (!prompt || prompt.length < 5) {
    toast('Please enter a longer prompt (at least 5 characters)', 'error');
    return;
  }

  state.isLoading = true;
  state.lastOriginal = prompt;
  updateOptimizeBtn();
  optimizeBtnText.textContent = 'Optimizing…';
  showLoading();

  // Cycle loading messages
  let msgIdx = 0;
  const msgTimer = setInterval(() => {
    msgIdx = (msgIdx + 1) % LOADING_MSGS.length;
    loaderSubtext.textContent = LOADING_MSGS[msgIdx];
  }, 1800);

  try {
    const res = await fetch('/api/optimize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, category }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || `Server error ${res.status}`);
    }

    state.lastResult = data;
    state.totalOptimized++;
    localStorage.setItem('pf_total', state.totalOptimized);
    if (totalOptStat) totalOptStat.textContent = state.totalOptimized;

    addToHistory(prompt, category, data);
    showResults(data, prompt);
    toast('Prompt optimized successfully!', 'success');

    // Scroll result panel into view on mobile
    if (window.innerWidth <= 900) {
      resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

  } catch (err) {
    showEmpty();
    toast(`Error: ${err.message}`, 'error');
    console.error(err);

  } finally {
    clearInterval(msgTimer);
    state.isLoading = false;
    optimizeBtnText.textContent = 'Optimize Prompt';
    updateOptimizeBtn();
  }
}

// ═════════════════════════════════════════════════════════════════════════
// PANEL STATES
// ═════════════════════════════════════════════════════════════════════════

function showEmpty() {
  emptyState.classList.remove('hidden');
  loadingState.classList.add('hidden');
  results.classList.add('hidden');
}

function showLoading() {
  emptyState.classList.add('hidden');
  loadingState.classList.remove('hidden');
  results.classList.add('hidden');
  loaderSubtext.textContent = LOADING_MSGS[0];
}

function showResults(data, original) {
  emptyState.classList.add('hidden');
  loadingState.classList.add('hidden');
  results.classList.remove('hidden');
  renderResults(data, original);
}

// ═════════════════════════════════════════════════════════════════════════
// RENDER RESULTS
// ═════════════════════════════════════════════════════════════════════════

function renderResults(data, original) {
  const { score, optimized_prompt, explanation = [], suggestions = [] } = data;

  // ─── Score gauge ───
  const offset = CIRC - (score / 100) * CIRC;
  const color = scoreTierColor(score);

  gaugeFill.style.stroke = color;
  gaugeFill.style.strokeDashoffset = offset;
  gaugeValue.textContent = score;

  // Tier label
  const { label, cls } = scoreTierInfo(score);
  scoreTier.textContent = label;
  scoreTier.className = 'score-tier ' + cls;
  scoreDesc.textContent = 'Original prompt quality score';

  // Stats pills
  const origWords = countWords(original);
  const optWords  = countWords(optimized_prompt);
  const delta     = optWords - origWords;
  const deltaStr  = (delta >= 0 ? '+' : '') + delta;
  const deltaClass = delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral';

  resultStats.innerHTML = `
    <span class="result-pill neutral">📝 ${origWords}→${optWords} words</span>
    <span class="result-pill ${deltaClass}">${deltaStr} words</span>
    <span class="result-pill neutral">🔡 ${optimized_prompt.length} chars</span>
  `;

  // ─── Optimized prompt tab ───
  optimizedText.textContent = optimized_prompt;

  const now = new Date();
  const ts  = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  optimizedFooter.innerHTML = `
    <span class="result-pill neutral">⏱ ${ts}</span>
    <span class="result-pill neutral">📐 ${categorySelect.value}</span>
  `;

  // ─── Analysis tab ───
  renderBulletList(explanationList, explanation, '⚠', 'warning-list');
  renderBulletList(suggestionList,  suggestions,  '💎', 'tip-list');

  // ─── Compare tab ───
  compareOriginal.textContent  = original;
  compareOptimized.textContent = optimized_prompt;

  // Reset to first tab
  switchTab('optimized');
}

function renderBulletList(el, items, icon, listClass) {
  el.className = 'bullet-list ' + listClass;
  el.innerHTML = items.map(item =>
    `<li data-icon="${icon}">${escapeHtml(item)}</li>`
  ).join('');
}

// ─── Tab switching ────────────────────────────────────────────────────────
function switchTab(name) {
  state.currentTab = name;
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.toggle('active', t.dataset.tab === name);
  });
  document.querySelectorAll('.tab-content').forEach(c => {
    c.classList.toggle('active', c.id === 'tab-' + name);
  });
}

// ─── Copy handler ─────────────────────────────────────────────────────────
async function handleCopy() {
  if (!state.lastResult) return;
  try {
    await navigator.clipboard.writeText(state.lastResult.optimized_prompt);
    copyBtn.classList.add('copied');
    setTimeout(() => copyBtn.classList.remove('copied'), 2000);
    toast('Copied to clipboard!', 'success');
  } catch {
    toast('Copy failed — please select manually', 'error');
  }
}

// ─── Download handler ─────────────────────────────────────────────────────
function handleDownload() {
  if (!state.lastResult) return;
  const blob = new Blob([state.lastResult.optimized_prompt], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'optimized_prompt.txt';
  a.click();
  URL.revokeObjectURL(url);
  toast('Downloaded!', 'success');
}

// ═════════════════════════════════════════════════════════════════════════
// HISTORY
// ═════════════════════════════════════════════════════════════════════════

function addToHistory(original, category, result) {
  const entry = {
    id: Date.now(),
    ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    date: new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
    category,
    original: original.length > 100 ? original.slice(0, 100) + '…' : original,
    originalFull: original,
    score: result.score,
    result,
  };
  state.history.unshift(entry);
  if (state.history.length > 10) state.history.pop();
  saveHistory();
  renderHistory();
}

function saveHistory() {
  localStorage.setItem('pf_history', JSON.stringify(state.history));
}

function renderHistory() {
  const hasItems = state.history.length > 0;
  historyEmpty.style.display    = hasItems ? 'none' : 'flex';
  clearHistoryBtn.style.display = hasItems ? 'inline-flex' : 'none';
  historyGrid.innerHTML         = '';

  state.history.forEach(entry => {
    const { cls } = scoreTierInfo(entry.score);
    const badgeCls = cls.replace('tier-', '');

    const card = document.createElement('div');
    card.className = 'history-card';
    card.innerHTML = `
      <div class="history-card-top">
        <div class="history-card-text">${escapeHtml(entry.original)}</div>
        <span class="history-score-badge ${badgeCls}">${entry.score}/100</span>
      </div>
      <div class="history-card-meta">
        <span class="history-meta-pill">🏷 ${entry.category}</span>
        <span class="history-meta-pill">🕐 ${entry.ts}</span>
        <span class="history-meta-pill">📅 ${entry.date}</span>
      </div>
      <div class="history-card-load">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
        Load result
      </div>`;

    card.addEventListener('click', () => {
      state.lastResult   = entry.result;
      state.lastOriginal = entry.originalFull;
      promptInput.value  = entry.originalFull;
      // Set matching category
      const opts  = Array.from(categorySelect.options);
      const match = opts.find(o => o.value === entry.category);
      if (match) categorySelect.value = entry.category;
      updateInputMeta();
      updateOptimizeBtn();
      showResults(entry.result, entry.originalFull);
      document.getElementById('optimizer').scrollIntoView({ behavior: 'smooth' });
      toast(`Loaded history entry (score ${entry.score}/100)`, 'info');
    });

    historyGrid.appendChild(card);
  });
}

// ═════════════════════════════════════════════════════════════════════════
// TOAST NOTIFICATIONS
// ═════════════════════════════════════════════════════════════════════════

function toast(msg, type = 'info', duration = 3500) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span class="toast-msg">${msg}</span>`;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'none';
    el.style.opacity = '0';
    el.style.transform = 'translateX(120%)';
    el.style.transition = 'all 0.3s ease';
    setTimeout(() => el.remove(), 300);
  }, duration);
}

// ═════════════════════════════════════════════════════════════════════════
// HELPERS
// ═════════════════════════════════════════════════════════════════════════

function countWords(text) {
  return (text || '').trim() ? (text || '').trim().split(/\s+/).length : 0;
}

function escapeHtml(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function scoreTierColor(score) {
  if (score < 40) return '#ef4444';
  if (score < 70) return '#f59e0b';
  return '#10b981';
}

function scoreTierInfo(score) {
  if (score < 40) return { label: '🔴 Needs Work',  cls: 'tier-low' };
  if (score < 70) return { label: '🟡 Average',     cls: 'tier-mid' };
  return               { label: '🟢 Good Quality', cls: 'tier-high' };
}

// ═════════════════════════════════════════════════════════════════════════
// BOOTSTRAP
// ═════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', init);
