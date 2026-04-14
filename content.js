// ImageBlur - content.js

let blurEnabled = false;
let tempSuspended = false;
let debounceTimer = null;

// --- Audio ---

let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playBell() {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    [1318, 2637].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(i === 0 ? 0.15 : 0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  } catch (e) {}
}

// --- Blur ---
// O blur agora é controlado por uma única classe no <body>.
// O CSS seleciona todas as imagens automaticamente — sem depender de classes por imagem.

function applyBlur(enabled) {
  blurEnabled = enabled;
  if (enabled) {
    document.body.classList.add('imageblur-on');
  } else {
    document.body.classList.remove('imageblur-on');
  }
}

// --- Observer — só para detectar imagens novas e tocar o sino ---

function countNewImages(nodes) {
  let found = 0;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.nodeType !== 1) continue;
    if (node.tagName === 'IMG') {
      found++;
    } else if (node.firstElementChild) {
      found += node.querySelectorAll('img').length;
    }
  }
  return found;
}

function startObserver() {
  const observer = new MutationObserver((mutations) => {
    if (!blurEnabled || tempSuspended) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const allAdded = [];
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          allAdded.push(added[j]);
        }
      }
      if (countNewImages(allAdded) > 0) playBell();
    }, 100);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: false,
    characterData: false
  });
}

// --- Init ---

function init() {
  chrome.storage.local.get(['enabledSites'], (result) => {
    const enabledSites = result.enabledSites || {};
    const enabled = !!enabledSites[window.location.hostname];
    if (enabled) applyBlur(true);
  });
  startObserver();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// --- Toast ---

function showToast(message) {
  const existing = document.getElementById('imageblur-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'imageblur-toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 28px;
    right: 28px;
    z-index: 2147483647;
    background: #1a1a1f;
    color: #f0eeff;
    border: 1px solid #7c6aff;
    border-radius: 10px;
    padding: 10px 18px;
    font-family: monospace, sans-serif;
    font-size: 13px;
    box-shadow: 0 0 20px rgba(124,106,255,0.3);
    opacity: 0;
    transition: opacity 0.25s ease;
    pointer-events: none;
  `;
  document.body.appendChild(toast);
  requestAnimationFrame(() => { toast.style.opacity = '1'; });
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

// --- Mensagens ---

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'toggleBlur') {
    tempSuspended = false;
    applyBlur(message.enabled);
    sendResponse({ success: true });
  }
  if (message.action === 'getStatus') {
    sendResponse({ enabled: blurEnabled });
  }
  if (message.action === 'tempToggle') {
    if (!blurEnabled) {
      showToast('⚠️ ImageBlur está desativado neste site');
      sendResponse({ success: false });
      return;
    }
    tempSuspended = !tempSuspended;
    document.body.classList.toggle('imageblur-on', !tempSuspended);
    showToast(tempSuspended ? '👁 Blur suspenso — Alt+B para retomar' : '🔒 Blur reativado');
    sendResponse({ success: true });
  }
});
