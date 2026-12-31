/*
 * 学习通深色模式 — 内容脚本
 *
 * 默认使用内置的 Dark Reader 引擎（MIT）逐元素生成深色主题，
 * 图片、视频和背景图会尽量保持原色；如果引擎不可用，则自动
 * 退化到 CSS 反色滤镜，保证页面仍然可用。
 */
(() => {
  'use strict';

  if (globalThis.__cxDarkLoaded) {
    return;
  }
  globalThis.__cxDarkLoaded = true;

  const STORAGE_KEY = 'cxDarkSettings';
  const CACHE_KEY = '__cx_dark_settings_v1__';
  const FILTER_CLASS = 'cx-dark-filter';
  // Dark Reader 4.9.135 在上次的 fixes 为 null 时会跳过调色板更新。
  // 从首次启用起就传入空对象，让滑块能实时更新已注册的颜色。
  const DYNAMIC_FIXES = Object.freeze({});

  const DEFAULTS = Object.freeze({
    enabled: true,
    brightness: 100,
    contrast: 100
  });

  const FILTER_CSS = `
    html.${FILTER_CLASS} {
      background-color: #17191f !important;
    }

    html.${FILTER_CLASS} body {
      background-color: #17191f !important;
      background-image: none !important;
      color: #e6e8ee !important;
    }

    /* 不能把滤镜加在 html / body 上：Chromium 不会把根元素滤镜
       应用到 iframe 内容。改为过滤 body 的直接子元素，子框架内的
       内容脚本也会做同样的事，因此课程 iframe 同样能变暗。 */
    html.${FILTER_CLASS} body > * {
      filter: invert(1) hue-rotate(180deg)
              brightness(var(--cx-dark-brightness, 1))
              contrast(var(--cx-dark-contrast, 1)) !important;
    }

    html.${FILTER_CLASS} img,
    html.${FILTER_CLASS} video,
    html.${FILTER_CLASS} canvas {
      filter: invert(1) hue-rotate(180deg) !important;
    }
  `;

  let settings = { ...DEFAULTS };
  let engine = null; // 'dynamic' | 'filter' | null
  let autoFilter = false;
  let styleElement = null;
  let frame = null;
  let revision = 0;
  let themeCheckTimer = null;
  let rootObserver = null;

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

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? normalize(JSON.parse(raw)) : null;
    } catch (_error) {
      return null;
    }
  }

  function writeCache(value) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(value));
    } catch (_error) {
      // 页面禁用存储时忽略即可，设置仍会从 chrome.storage 读取。
    }
  }

  function storageArea() {
    try {
      return (
        (globalThis.chrome &&
          chrome.storage &&
          (chrome.storage.sync || chrome.storage.local)) ||
        null
      );
    } catch (_error) {
      return null;
    }
  }

  function ensureFilterStyle() {
    if (styleElement && styleElement.isConnected) {
      return;
    }
    const root = document.documentElement;
    if (!root) {
      return;
    }
    styleElement = document.createElement('style');
    styleElement.id = 'cx-dark-filter-style';
    styleElement.textContent = FILTER_CSS;
    (document.head || root).appendChild(styleElement);
  }

  function setFilterVariables() {
    const root = document.documentElement;
    if (!root) {
      return;
    }
    root.style.setProperty(
      '--cx-dark-brightness',
      String(settings.brightness / 100)
    );
    root.style.setProperty(
      '--cx-dark-contrast',
      String(settings.contrast / 100)
    );
  }

  function parseCssColor(value) {
    const match = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i.exec(
      value
    );
    if (!match) {
      return null;
    }
    return [
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
      match[4] === undefined ? 1 : Number(match[4])
    ];
  }

  function bodyBackgroundIsLight() {
    if (!document.body) {
      return false;
    }
    let color;
    try {
      color = getComputedStyle(document.body).backgroundColor;
    } catch (_error) {
      return false;
    }
    const parsed = parseCssColor(color);
    if (!parsed) {
      return false;
    }
    const [red, green, blue, alpha] = parsed;
    if (alpha < 0.1) {
      return false;
    }
    const luminance =
      (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
    return luminance > 0.62;
  }

  function scheduleThemeCheck() {
    clearTimeout(themeCheckTimer);
    themeCheckTimer = setTimeout(() => {
      if (
        !settings.enabled ||
        engine !== 'dynamic' ||
        !bodyBackgroundIsLight()
      ) {
        return;
      }
      console.info(
        '[学习通深色模式] 页面背景未被智能渲染覆盖，已自动切换兼容滤镜。'
      );
      applyFilter();
    }, 1600);
  }

  function applyFilter() {
    clearTimeout(themeCheckTimer);
    autoFilter = true;
    try {
      if (globalThis.DarkReader && DarkReader.isEnabled()) {
        DarkReader.disable();
      }
    } catch (_error) {
      // 引擎可能尚未初始化，忽略即可。
    }

    ensureFilterStyle();
    const root = document.documentElement;
    if (!root) {
      return;
    }
    setFilterVariables();
    root.classList.add(FILTER_CLASS);
    engine = 'filter';
  }

  function requestResource(url) {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage(
          { type: 'CX_DARK_FETCH', url },
          (result) => {
            let error = null;
            try {
              error = chrome.runtime.lastError;
            } catch (_lastError) {
              error = null;
            }
            if (error) {
              reject(new Error(error.message));
              return;
            }
            if (!result || !result.ok || !result.base64) {
              reject(new Error((result && result.error) || '资源读取失败'));
              return;
            }
            resolve(result);
          }
        );
      } catch (error) {
        reject(error);
      }
    });
  }

  async function proxiedFetch(url) {
    const result = await requestResource(url);
    const binary = atob(result.base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return new Response(bytes, {
      headers: {
        'content-type': result.contentType || 'application/octet-stream'
      }
    });
  }

  function applyDynamic() {
    const darkReader = globalThis.DarkReader;
    if (!darkReader || typeof darkReader.enable !== 'function') {
      throw new Error('Dark Reader 引擎未加载');
    }

    const root = document.documentElement;
    if (!root) {
      throw new Error('页面根节点尚未创建');
    }

    if (typeof darkReader.setFetchMethod === 'function') {
      darkReader.setFetchMethod(proxiedFetch);
    }

    root.classList.remove(FILTER_CLASS);
    darkReader.enable({
      mode: 1,
      brightness: settings.brightness,
      contrast: settings.contrast,
      sepia: 0,
      grayscale: 0,
      useFont: false,
      textStroke: 0,
      darkSchemeBackgroundColor: '#17191f',
      darkSchemeTextColor: '#e6e8ee',
      lightSchemeBackgroundColor: '#dcdad7',
      lightSchemeTextColor: '#181a1b',
      scrollbarColor: '#3a3f4b',
      selectionColor: '#3b4a7a',
      styleSystemControls: true
    }, DYNAMIC_FIXES);
    engine = 'dynamic';
    autoFilter = false;
    scheduleThemeCheck();
  }

  function disable() {
    clearTimeout(themeCheckTimer);
    const root = document.documentElement;
    if (root) {
      root.classList.remove(FILTER_CLASS);
    }
    try {
      if (globalThis.DarkReader && DarkReader.isEnabled()) {
        DarkReader.disable();
      }
    } catch (_error) {
      // 忽略引擎未初始化时的异常。
    }
    engine = null;
    autoFilter = false;
    root?.style.removeProperty('--cx-dark-brightness');
    root?.style.removeProperty('--cx-dark-contrast');
    styleElement?.remove();
  }

  function waitForRoot() {
    if (rootObserver) {
      return;
    }
    rootObserver = new MutationObserver(() => {
      if (!document.documentElement) {
        return;
      }
      rootObserver.disconnect();
      rootObserver = null;
      apply();
    });
    rootObserver.observe(document, { childList: true, subtree: true });
  }

  function apply() {
    if (!document.documentElement) {
      waitForRoot();
      return;
    }

    if (!settings.enabled) {
      disable();
      return;
    }

    if (autoFilter) {
      applyFilter();
      return;
    }

    try {
      applyDynamic();
    } catch (error) {
      console.warn(
        '[学习通深色模式] 智能渲染启动失败，已自动切换到兼容滤镜模式。',
        error
      );
      applyFilter();
    }
  }

  function update(raw, saveCache = false) {
    revision++;
    const next = normalize(raw);
    if (saveCache) writeCache(next);
    if (Object.keys(next).every(key => settings[key] === next[key])) return;
    settings = next;
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      apply();
    });
  }

  function loadStoredSettings() {
    return new Promise((resolve) => {
      const area = storageArea();
      if (!area) {
        resolve(null);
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

      const timeoutId = setTimeout(() => finish(null), 1500);

      try {
        area.get({ [STORAGE_KEY]: DEFAULTS }, (result) => {
          clearTimeout(timeoutId);
          let value = null;
          try {
            if (!chrome.runtime.lastError) {
              value = normalize(result && result[STORAGE_KEY]);
            }
          } catch (_error) {
            value = null;
          }
          finish(value);
        });
      } catch (_error) {
        clearTimeout(timeoutId);
        finish(null);
      }
    });
  }

  function listenForStorageChanges() {
    try {
      if (!chrome.storage || !chrome.storage.onChanged) {
        return;
      }
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (
          areaName !== 'sync' &&
          areaName !== 'local'
        ) {
          return;
        }
        if (!Object.prototype.hasOwnProperty.call(changes, STORAGE_KEY)) {
          return;
        }
        update(changes[STORAGE_KEY].newValue, true);
      });
    } catch (_error) {
      // 某些受限框架中无法访问 storage，保持当前设置即可。
    }
  }

  function listenForPopupMessages() {
    try {
      if (!chrome.runtime || !chrome.runtime.onMessage) {
        return;
      }
      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (message?.type === 'CX_DARK_PREVIEW') {
          update(message.settings);
          sendResponse({ok: true});
          return;
        }
        if (!message || message.type !== 'CX_DARK_PING') {
          return;
        }
        sendResponse({
          ok: true,
          enabled: settings.enabled,
          engine,
          fallback: engine === 'filter'
        });
      });
    } catch (_error) {
      // 忽略消息通道不可用的情况。
    }
  }

  // 先用本地缓存渲染，避免页面加载时出现明显的白色闪烁；
  // 随后再与 chrome.storage 中的最新设置同步。
  const cached = readCache();
  settings = cached || { ...DEFAULTS };

  listenForStorageChanges();
  listenForPopupMessages();
  apply();

  async function syncStored() {
    const before = revision;
    const stored = await loadStoredSettings();
    if (stored && before === revision) update(stored, true);
  }
  syncStored();
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncStored();
  });
})();
