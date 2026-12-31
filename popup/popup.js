'use strict';

const STORAGE_KEY = 'cxDarkSettings';
const DEFAULTS = Object.freeze({
  enabled: true,
  brightness: 100,
  contrast: 100
});

const RANGE_BINDINGS = [
  { input: 'brightness', output: 'brightnessValue', key: 'brightness' },
  { input: 'contrast', output: 'contrastValue', key: 'contrast' }
];

const els = {
  enabled: document.getElementById('enabled'),
  status: document.getElementById('status'),
  statusText: document.getElementById('statusText'),
  statusAction: document.getElementById('statusAction'),
  controls: document.getElementById('controls'),
  brightness: document.getElementById('brightness'),
  brightnessValue: document.getElementById('brightnessValue'),
  contrast: document.getElementById('contrast'),
  contrastValue: document.getElementById('contrastValue'),
  reset: document.getElementById('reset'),
  version: document.getElementById('version')
};

let settings = { ...DEFAULTS };
let activeTab = null;
let saveTimer = null;
let statusTimer = null;
let statusToken = 0;
let currentAction = null;

function clampNumber(value, fallbackValue, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallbackValue;
  }
  return Math.min(max, Math.max(min, Math.round(number)));
}

function normalize(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled:
      typeof source.enabled === 'boolean'
        ? source.enabled
        : DEFAULTS.enabled,
    brightness: clampNumber(
      source.brightness,
      DEFAULTS.brightness,
      70,
      130
    ),
    contrast: clampNumber(source.contrast, DEFAULTS.contrast, 80, 130)
  };
}

function storageArea() {
  try {
    if (chrome.storage && chrome.storage.sync) {
      return chrome.storage.sync;
    }
    if (chrome.storage && chrome.storage.local) {
      return chrome.storage.local;
    }
  } catch (_error) {
    // 忽略不可用的 storage。
  }
  return null;
}

function loadSettings() {
  return new Promise((resolve) => {
    const area = storageArea();
    if (!area) {
      resolve({ ...DEFAULTS });
      return;
    }

    let settled = false;
    const finish = (value) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(value);
    };

    const timeoutId = setTimeout(() => finish({ ...DEFAULTS }), 1500);

    try {
      area.get({ [STORAGE_KEY]: DEFAULTS }, (result) => {
        clearTimeout(timeoutId);
        let value = { ...DEFAULTS };
        try {
          if (!chrome.runtime.lastError) {
            value = normalize(result && result[STORAGE_KEY]);
          }
        } catch (_error) {
          value = { ...DEFAULTS };
        }
        finish(value);
      });
    } catch (_error) {
      clearTimeout(timeoutId);
      finish({ ...DEFAULTS });
    }
  });
}

let dirty = false;
let saveId = 0;
const feedback = document.getElementById('feedback');

function commit() {
  clearTimeout(saveTimer);
  if (!dirty) return;
  dirty = false;
  const id = ++saveId;
  const done = failed => {
    if (id !== saveId || dirty) return;
    feedback.textContent = failed ? '保存失败，请重试' : '已自动保存';
    dirty = failed;
  };
  try {
    storageArea().set({ [STORAGE_KEY]: {...settings} }, () => done(!!chrome.runtime.lastError));
  } catch {
    done(true);
  }
}

function persist(immediate = false) {
  dirty = true;
  feedback.textContent = '实时预览中';
  if (activeTab?.id != null && isChaoxingUrl(activeTab.url || activeTab.pendingUrl)) {
    chrome.tabs.sendMessage(activeTab.id, {
      type: 'CX_DARK_PREVIEW', settings: {...settings}
    }, () => void chrome.runtime.lastError);
  }
  clearTimeout(saveTimer);
  if (immediate) commit();
  else saveTimer = setTimeout(commit, 400);
}

function setRangeFill(input) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const value = Number(input.value) || min;
  const percent = ((value - min) / (max - min)) * 100;
  input.style.setProperty('--pct', `${percent.toFixed(2)}%`);
}

function render() {
  els.enabled.checked = settings.enabled;

  const disabled = !settings.enabled;
  els.controls.classList.toggle('is-disabled', disabled);

  for (const binding of RANGE_BINDINGS) {
    const input = els[binding.input];
    const output = els[binding.output];
    input.value = String(settings[binding.key]);
    input.disabled = disabled;
    output.textContent = `${settings[binding.key]}%`;
    input.closest('.control').classList.toggle('is-disabled', disabled);
    setRangeFill(input);
  }
}

function setStatus(text, tone = 'idle', action = null) {
  els.status.className = `status tone-${tone}`;
  els.statusText.textContent = text;
  currentAction = action;

  if (action) {
    els.statusAction.hidden = false;
    els.statusAction.textContent = action.label;
  } else {
    els.statusAction.hidden = true;
    els.statusAction.textContent = '';
  }
}

function isChaoxingUrl(url) {
  try {
    const parsed = new URL(url);
    return /(^|\.)(chaoxing|xuexi365)\.com$/i.test(parsed.hostname);
  } catch (_error) {
    return false;
  }
}

function queryActiveTab() {
  return new Promise((resolve) => {
    try {
      chrome.tabs.query(
        { active: true, lastFocusedWindow: true },
        (tabs) => {
          let error = null;
          try {
            error = chrome.runtime.lastError;
          } catch (_error) {
            error = null;
          }
          resolve(error ? null : (tabs && tabs[0]) || null);
        }
      );
    } catch (_error) {
      resolve(null);
    }
  });
}

function pingTab(tabId) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timeoutId);
      resolve(value);
    };

    const timeoutId = setTimeout(() => finish(null), 900);

    try {
      chrome.tabs.sendMessage(
        tabId,
        { type: 'CX_DARK_PING' }, { frameId: 0 },
        (response) => {
          let error = null;
          try {
            error = chrome.runtime.lastError;
          } catch (_error) {
            error = null;
          }
          finish(error ? null : response || null);
        }
      );
    } catch (_error) {
      finish(null);
    }
  });
}

function openChaoxing() {
  try {
    chrome.tabs.create({ url: 'https://i.chaoxing.com/' }, () => {
      try {
        void chrome.runtime.lastError;
      } catch (_error) {
        // 忽略打开失败。
      }
      window.close();
    });
  } catch (_error) {
    window.close();
  }
}

function reloadCurrentTab() {
  if (!activeTab || typeof activeTab.id !== 'number') {
    return;
  }
  try {
    chrome.tabs.reload(activeTab.id, {}, () => {
      try {
        void chrome.runtime.lastError;
      } catch (_error) {
        // 忽略刷新失败。
      }
      window.close();
    });
  } catch (_error) {
    window.close();
  }
}

async function refreshStatus() {
  const token = ++statusToken;

  if (!activeTab || typeof activeTab.id !== 'number') {
    activeTab = await queryActiveTab();
    if (token !== statusToken) {
      return;
    }
  }

  if (!activeTab || typeof activeTab.id !== 'number') {
    setStatus('无法读取当前标签页', 'warn');
    return;
  }

  const url = activeTab.url || activeTab.pendingUrl || '';
  if (!isChaoxingUrl(url)) {
    setStatus(
      '当前不是学习通页面，设置会自动保存',
      'idle',
      { label: '打开学习通', run: openChaoxing }
    );
    return;
  }

  setStatus('正在检查深色模式状态…', 'idle');
  const response = await pingTab(activeTab.id);
  if (token !== statusToken) {
    return;
  }

  if (!response) {
    setStatus(
      '学习通页面尚未加载扩展，刷新后生效',
      'warn',
      { label: '刷新页面', run: reloadCurrentTab }
    );
    return;
  }

  if (!response.enabled) {
    setStatus('当前页面已关闭深色模式', 'idle');
    return;
  }

  if (response.engine === 'dynamic') {
    setStatus('深色模式已生效 · 智能渲染', 'ok');
    return;
  }

  if (response.engine === 'filter') {
    setStatus(
      response.fallback
        ? '已启用兼容渲染（页面样式受限）'
        : '已启用兼容渲染',
      'ok'
    );
    return;
  }

  setStatus('正在应用深色模式…', 'idle');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(refreshStatus, 600);
}

function markApplying(message) {
  setStatus(message, 'idle');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(refreshStatus, 280);
}

function bindEvents() {
  els.enabled.addEventListener('change', () => {
    settings.enabled = els.enabled.checked;
    render();
    persist(true);
    markApplying(
      settings.enabled ? '正在开启深色模式…' : '正在关闭深色模式…'
    );
  });

  for (const binding of RANGE_BINDINGS) {
    const input = els[binding.input];
    input.addEventListener('input', () => {
      settings[binding.key] = Number(input.value);
      els[binding.output].textContent = `${settings[binding.key]}%`;
      setRangeFill(input);
      persist();
    });
    input.addEventListener('change', commit);
  }

  els.reset.addEventListener('click', () => {
    settings = { ...DEFAULTS };
    render();
    persist(true);
    markApplying('已恢复默认设置，正在应用…');
  });

  els.statusAction.addEventListener('click', () => {
    if (currentAction && typeof currentAction.run === 'function') {
      currentAction.run();
    }
  });
}

function initUpdates() {
  const version = chrome.runtime.getManifest().version;
  els.version.textContent = 'v' + version;
  const toggle = document.getElementById('updatesToggle');
  const updates = document.getElementById('updates');
  function setOpen(open) {
    updates.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => setOpen(updates.hidden));

  // 仅记录在扩展弹窗所属的本机存储，不与网页或其他设备共享。
  try {
    if (localStorage.getItem('cxLastShownVersion') !== version) {
      localStorage.setItem('cxLastShownVersion', version);
      setOpen(true);
    }
  } catch {
    // 存储不可用时仍可手动展开。
  }
}

async function init() {
  initUpdates();
  [settings, activeTab] = await Promise.all([loadSettings(), queryActiveTab()]);
  render();
  bindEvents();
  window.addEventListener('pagehide', commit);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) commit();
  });
  for (const button of document.querySelectorAll('[data-theme]')) {
    button.addEventListener('click', () => {
      const [brightness, contrast] = button.dataset.theme.split(',').map(Number);
      settings = normalize({ enabled: true, brightness, contrast });
      render();
      persist(true);
      markApplying('正在应用预设…');
    });
  }
  const sponsor = document.getElementById('sponsor');
  if (/^https:\/\/[^/\s]+/i.test(SPONSOR_URL)) {
    sponsor.href = SPONSOR_URL;
    sponsor.hidden = false;
  }
  await refreshStatus();
}

init();
