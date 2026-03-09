const statusEl = document.getElementById('status');
const toggleBtn = document.getElementById('toggleBtn');

// Get current tab and check state
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs[0];
  if (!tab.url?.includes('docs.google.com/document')) {
    statusEl.textContent = 'Open a Google Doc first';
    statusEl.className = 'status inactive';
    toggleBtn.disabled = true;
    toggleBtn.style.opacity = '0.5';
    return;
  }

  // Ask content script for current state
  chrome.tabs.sendMessage(tab.id, { type: 'GET_STATE' }, (response) => {
    if (chrome.runtime.lastError || !response) {
      updateUI(false);
      return;
    }
    updateUI(response.listening);
  });
});

toggleBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE' }, (response) => {
      if (chrome.runtime.lastError) {
        statusEl.textContent = 'Refresh the Google Doc page first';
        statusEl.className = 'status inactive';
        return;
      }
      if (response) {
        updateUI(response.listening);
      }
    });
  });
});

function updateUI(listening) {
  if (listening) {
    statusEl.textContent = 'Listening - speak now';
    statusEl.className = 'status active';
    toggleBtn.textContent = 'Stop Listening';
    toggleBtn.className = 'stop';
  } else {
    statusEl.textContent = 'Inactive - not listening';
    statusEl.className = 'status inactive';
    toggleBtn.textContent = 'Start Listening';
    toggleBtn.className = 'start';
  }
}
