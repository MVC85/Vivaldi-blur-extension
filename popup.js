// ImageBlur - popup.js

const toggle = document.getElementById('blurToggle');
const statusBadge = document.getElementById('statusBadge');
const statusText = document.getElementById('statusText');
const siteHostname = document.getElementById('siteHostname');

let currentHostname = '';

function updateStatus(enabled) {
  if (enabled) {
    statusBadge.classList.add('active');
    statusText.textContent = 'Ativo neste site';
  } else {
    statusBadge.classList.remove('active');
    statusText.textContent = 'Desativado';
  }
}

function isInjectablePage(url) {
  return url && (url.startsWith('http://') || url.startsWith('https://'));
}

// Pega a aba atual e carrega o estado
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs[0];

  if (!tab || !tab.url || !isInjectablePage(tab.url)) {
    siteHostname.textContent = 'página do navegador';
    toggle.disabled = true;
    updateStatus(false);
    return;
  }

  try {
    const url = new URL(tab.url);
    currentHostname = url.hostname;
    siteHostname.textContent = currentHostname || 'desconhecido';
  } catch {
    siteHostname.textContent = 'inválido';
    toggle.disabled = true;
    return;
  }

  chrome.storage.local.get(['enabledSites'], (result) => {
    const enabledSites = result.enabledSites || {};
    const enabled = !!enabledSites[currentHostname];
    toggle.checked = enabled;
    updateStatus(enabled);
  });
});

// Quando o usuário alterna o switch
toggle.addEventListener('change', () => {
  const enabled = toggle.checked;
  updateStatus(enabled);

  chrome.storage.local.get(['enabledSites'], (result) => {
    const enabledSites = result.enabledSites || {};
    if (enabled) {
      enabledSites[currentHostname] = true;
    } else {
      delete enabledSites[currentHostname];
    }
    chrome.storage.local.set({ enabledSites });
  });

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0] || !isInjectablePage(tabs[0].url)) return;
    chrome.tabs.sendMessage(tabs[0].id, { action: 'toggleBlur', enabled }, () => {
      // Suprime erro caso o content script ainda não esteja pronto
      void chrome.runtime.lastError;
    });
  });
});
