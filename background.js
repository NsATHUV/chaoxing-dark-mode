/*
 * 学习通深色模式 — 后台服务
 *
 * Dark Reader 在分析页面资源时会遇到跨域 CSS / 图片。内容脚本
 * 把 URL 发到这里，由拥有 chaoxing.com 主机权限的 Service Worker
 * 读取后返回 base64，再在内容脚本里构造成 Response。
 */
'use strict';

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode.apply(
      null,
      bytes.subarray(index, index + chunkSize)
    );
  }
  return btoa(binary);
}

async function readResource(url) {
  const parsed = new URL(url);
  if (!['https:', 'http:'].includes(parsed.protocol) || !/(^|\.)(chaoxing|xuexi365)\.com$/i.test(parsed.hostname) || parsed.username || parsed.password || parsed.port) {
    throw new Error('不支持的资源地址');
  }

  const response = await fetch(url, {
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    cache: 'force-cache'
  });
  if (!response.ok) {
    throw new Error(`资源请求失败（HTTP ${response.status}）`);
  }

  const type = response.headers.get('content-type') || '';
  if (!/^(text\/css(?:;|$)|image\/)/i.test(type) ||
      Number(response.headers.get('content-length')) > 8388608) {
    throw new Error('资源类型或大小不支持');
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > 8388608) throw new Error('资源过大');
  return {
    ok: true,
    contentType:
      response.headers.get('content-type') || 'application/octet-stream',
    base64: arrayBufferToBase64(buffer)
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message) {
    return;
  }

  // Dark Reader 还会额外发一条它自己的 fetch 消息；实际读取已经由
  // 内容脚本的 setFetchMethod 完成，这里只回一个空响应避免报错。
  if (message.type === 'fetch') {
    sendResponse({ ok: true });
    return;
  }

  if (message.type !== 'CX_DARK_FETCH') {
    return;
  }

  readResource(message.url)
    .then(sendResponse)
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : String(error)
      });
    });

  return true;
});
