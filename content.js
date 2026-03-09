(() => {
  console.log('Caption Assist: content script loaded');

  let listening = false;
  let recognition = null;
  let currentSuggestion = '';
  let bar = null;
  let indicator = null;
  let textEl = null;

  // --- UI Setup ---

  function createUI() {
    // Suggestion bar
    bar = document.createElement('div');
    bar.id = 'caption-assist-bar';
    bar.innerHTML = `
      <span class="ca-label">Suggestion</span>
      <span class="ca-text" id="caption-assist-text"></span>
      <span class="ca-hint"><kbd>Tab</kbd> accept · <kbd>Esc</kbd> dismiss</span>
    `;
    document.body.appendChild(bar);
    textEl = document.getElementById('caption-assist-text');

    // Listening indicator dot
    indicator = document.createElement('div');
    indicator.id = 'caption-assist-indicator';
    indicator.className = 'inactive';
    document.body.appendChild(indicator);
  }

  function showSuggestion(text) {
    if (!text.trim()) return;
    currentSuggestion = text.trim();
    textEl.textContent = currentSuggestion;
    bar.classList.add('visible');
  }

  function hideSuggestion() {
    currentSuggestion = '';
    bar.classList.remove('visible');
    textEl.textContent = '';
  }

  // --- Text Insertion into Google Docs ---

  function getDocsTarget() {
    // Google Docs uses a hidden iframe to capture text input
    const iframe = document.querySelector('.docs-texteventtarget-iframe');
    if (iframe && iframe.contentDocument) {
      return iframe.contentDocument.querySelector('[contenteditable="true"]')
        || iframe.contentDocument.body;
    }
    return null;
  }

  function insertTextIntoDoc(text) {
    const textToPaste = text + ' ';
    const target = getDocsTarget();

    if (!target) {
      console.warn('Caption Assist: Could not find Google Docs input target');
      return;
    }

    // Strategy 1: Dispatch a synthetic paste ClipboardEvent
    // Google Docs listens for paste events and reads clipboardData
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', textToPaste);
      const pasteEvent = new ClipboardEvent('paste', {
        clipboardData: dt,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(pasteEvent);
      return;
    } catch (e) {
      console.log('Caption Assist: ClipboardEvent strategy failed, trying fallback');
    }

    // Strategy 2: execCommand insertText on the iframe document
    try {
      const iframe = document.querySelector('.docs-texteventtarget-iframe');
      if (iframe && iframe.contentDocument) {
        iframe.contentDocument.execCommand('insertText', false, textToPaste);
        return;
      }
    } catch (e) {
      console.log('Caption Assist: execCommand strategy failed, trying fallback');
    }

    // Strategy 3: InputEvent
    try {
      const inputEvent = new InputEvent('beforeinput', {
        inputType: 'insertText',
        data: textToPaste,
        bubbles: true,
        cancelable: true,
        composed: true,
      });
      target.dispatchEvent(inputEvent);
    } catch (e) {
      console.warn('Caption Assist: All insertion strategies failed');
    }
  }

  // --- Keyboard Handling ---

  function handleKeydown(e) {
    if (!currentSuggestion) return;

    if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      insertTextIntoDoc(currentSuggestion);
      hideSuggestion();
      return false;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      hideSuggestion();
      return false;
    }
  }

  function attachKeyListener() {
    // Listen on the Google Docs iframe where keystrokes go
    const iframe = document.querySelector('.docs-texteventtarget-iframe');
    if (iframe && iframe.contentDocument) {
      iframe.contentDocument.addEventListener('keydown', handleKeydown, true);
    }
    // Also listen on main document as fallback
    document.addEventListener('keydown', handleKeydown, true);
  }

  function detachKeyListener() {
    const iframe = document.querySelector('.docs-texteventtarget-iframe');
    if (iframe && iframe.contentDocument) {
      iframe.contentDocument.removeEventListener('keydown', handleKeydown, true);
    }
    document.removeEventListener('keydown', handleKeydown, true);
  }

  // --- Speech Recognition ---

  function startRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Caption Assist: Speech Recognition is not supported in this browser. Please use Chrome.');
      return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      // Get the latest result
      const lastResult = event.results[event.results.length - 1];
      const transcript = lastResult[0].transcript;

      if (lastResult.isFinal) {
        // Final result — show as solid suggestion
        showSuggestion(transcript);
      } else {
        // Interim result — show as updating suggestion
        showSuggestion(transcript);
      }
    };

    recognition.onerror = (event) => {
      console.log('Caption Assist: Speech error:', event.error);
      if (event.error === 'not-allowed') {
        alert('Caption Assist: Microphone access denied. Please allow mic access and try again.');
        stopListening();
      }
      // For other errors (network, no-speech), recognition will auto-restart
    };

    recognition.onend = () => {
      // Auto-restart if still supposed to be listening
      if (listening) {
        try {
          recognition.start();
        } catch (e) {
          // Already started, ignore
        }
      }
    };

    recognition.start();
  }

  // --- Start / Stop ---

  function startListening() {
    console.log('Caption Assist: startListening called');
    if (listening) return;
    listening = true;

    createUI();
    attachKeyListener();
    startRecognition();

    indicator.className = '';
    console.log('Caption Assist: now listening');
  }

  function stopListening() {
    if (!listening) return;
    listening = false;

    if (recognition) {
      recognition.onend = null; // Prevent auto-restart
      recognition.stop();
      recognition = null;
    }

    hideSuggestion();
    detachKeyListener();

    if (indicator) indicator.className = 'inactive';
    if (bar) {
      bar.remove();
      bar = null;
    }
    if (indicator) {
      indicator.remove();
      indicator = null;
    }
  }

  // --- Message Handling from Popup ---

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'GET_STATE') {
      sendResponse({ listening });
    } else if (msg.type === 'TOGGLE') {
      if (listening) {
        stopListening();
      } else {
        startListening();
      }
      sendResponse({ listening });
    }
    return true;
  });
})();
