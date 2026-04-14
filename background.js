// ImageBlur - background.js
// Gerencia estado da extensão por aba/site

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'saveState') {
    chrome.storage.local.get(['enabledSites'], (result) => {
      const enabledSites = result.enabledSites || {};
      if (message.enabled) {
        enabledSites[message.hostname] = true;
      } else {
        delete enabledSites[message.hostname];
      }
      chrome.storage.local.set({ enabledSites });
    });
  }
});

// Escuta o atalho de teclado e envia para a aba ativa
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-blur-temp') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'tempToggle' });
      }
    });
  }
});
