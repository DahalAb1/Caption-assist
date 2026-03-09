# Caption Assist

**A Chrome extension that turns your voice into text inside Google Docs — built for accessibility at Texas State University.**

---

## The Story

I work as a captionist at Texas State University. My job is to provide real-time captions for students who are Deaf or hard of hearing — I sit in on lectures, listen to the professor, and type out everything that's being said so students can follow along on screen. I can type fast. Really fast. It's what I do.

But even at full speed, there are moments where the words come quicker than my fingers. A professor goes on a tangent. Two people start talking at once. A guest speaker rattles off a long quote. In those bursts, I'm making split-second decisions about what to paraphrase and what to skip, and sometimes the students on the other end lose a sentence or two because of it. It's nobody's fault — it's just the nature of doing it all manually, in real time, with nothing but a keyboard.

I kept thinking: what if I had a safety net? Something that works alongside me. Something that listens to the same audio I'm hearing and offers up a suggestion I can accept with a single keystroke when I fall behind, or ignore when I'm already on top of it. A co-pilot, not an autopilot.

Caption Assist is a Chrome extension that lives inside Google Docs. You turn it on, and it starts listening through your microphone. As it picks up speech, it transcribes the words and shows them as a suggestion in a small bar at the bottom of the screen. If the suggestion is good, you press Tab and it drops right into your document. If it's off, you press Escape and it disappears. That's the whole interaction — one keystroke to accept, one to dismiss. It never types anything without your say-so.

For me, that changes the game. When the professor is going at full speed and I'm keeping up, I ignore the suggestions entirely and keep typing. But the moment I fall a beat behind — a long word, a name I didn't catch, a sentence that came out faster than expected — I glance down, see what the extension heard, and tap Tab. I'm caught up. The student never notices a gap.

---

## Installation

### Loading as an Unpacked Extension in Chrome

1. **Download the project** — Clone or download this repository to your computer:
   ```bash
   git clone https://github.com/YOUR_USERNAME/caption-assist.git
   ```

2. **Open Chrome's extension manager** — Navigate to `chrome://extensions/` in your address bar.

3. **Enable Developer Mode** — Toggle the **Developer mode** switch in the top-right corner.

4. **Load the extension** — Click **Load unpacked** and select the `caption-assist` folder (the one containing `manifest.json`).

5. **Pin the extension** — Click the puzzle piece icon in Chrome's toolbar, then click the pin icon next to **Caption Assist** so it's always visible.

That's it. No build step, no `npm install`, no compilation. The extension is ready to use.

---

## Usage

1. **Open a Google Doc** — Navigate to any document at `docs.google.com`.

2. **Start listening** — Click the Caption Assist icon in the toolbar and hit **Start Listening**. Your browser will ask for microphone permission the first time — allow it.

3. **Watch suggestions appear** — As speech is detected, a dark suggestion bar appears at the bottom of the screen showing the transcribed text.

4. **Accept or dismiss:**
   - Press **Tab** to insert the suggestion into your document at the cursor position.
   - Press **Esc** to dismiss the suggestion without inserting anything.

5. **Stop listening** — Click the extension icon again and hit **Stop Listening**, or close the tab.

### Status Indicators

| Indicator | Meaning |
|---|---|
| Pulsing green dot (bottom-right) | Microphone is active and listening |
| Static red dot | Microphone is inactive |
| Popup shows "Listening" in green | Extension is running |
| Popup shows "Inactive" in red | Extension is stopped |

### Tips

- The extension only works on Google Docs pages — it won't activate on other sites.
- If speech recognition stops unexpectedly, Caption Assist automatically restarts it.
- You stay in full control — nothing is ever typed into your document without you pressing Tab.
- All processing happens locally in your browser. No audio or text is sent to any external server.

---

## Under the Hood

### Architecture

Caption Assist is a Chrome Manifest V3 extension with three main pieces:

| Component | File | Role |
|---|---|---|
| Content Script | `content.js` | Injected into Google Docs pages. Runs speech recognition, renders the suggestion bar, and handles text insertion. |
| Popup | `popup.html` + `popup.js` | The small UI that appears when you click the extension icon. Toggles listening on/off and shows current status. |
| Styles | `style.css` | Styles for the suggestion bar and the listening indicator dot. |

### How It Works

1. **Speech Recognition** — Uses the browser's built-in [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) (`webkitSpeechRecognition`). Continuous mode is enabled so it keeps listening across pauses. Interim results stream in live so you see words forming before they finalize.

2. **Suggestion Bar** — A fixed-position bar slides up from the bottom of the viewport when a transcription comes in. It shows the recognized text alongside keyboard hints (Tab to accept, Esc to dismiss).

3. **Text Insertion** — Getting text into Google Docs is non-trivial because Docs doesn't use a standard `<textarea>`. Caption Assist targets the hidden `.docs-texteventtarget-iframe` that Google Docs uses for input and attempts three insertion strategies in order:
   - Synthetic `ClipboardEvent` (paste)
   - `document.execCommand('insertText')`
   - `InputEvent` with `beforeinput`

4. **Listening Indicator** — A small pulsing green dot in the corner of the screen tells you the mic is live. It turns red and static when inactive.

5. **Messaging** — The popup and content script communicate via `chrome.runtime.onMessage`. The popup sends `GET_STATE` and `TOGGLE` messages; the content script responds with the current listening state.

### Tech Stack

- **Language:** Vanilla JavaScript (no frameworks, no dependencies)
- **APIs:** Web Speech API, Chrome Extensions API (Manifest V3), Clipboard API
- **Target:** Google Docs (`docs.google.com/document/*`)
- **Permissions:** `activeTab` only — no background service worker, no network requests, no data collection

### Key Design Decisions

- **No external services.** All speech processing happens locally in the browser via the Web Speech API. Nothing is sent to a server I control.
- **No build tooling.** The extension is raw HTML, CSS, and JS. You can read every line. This was intentional — I want students at the workshop to be able to fork it and understand it without needing to learn Webpack or React first.
- **Suggestion model, not auto-insert.** The extension never types into your document without your explicit approval (pressing Tab). This keeps you in control and avoids the chaos of mistranscribed text appearing mid-sentence.
- **Auto-restart recognition.** The Web Speech API has a habit of silently stopping. Caption Assist hooks into the `onend` event and restarts recognition automatically as long as the user hasn't toggled it off.

---

*Built with care at Texas State University. Eat 'em up, Cats.*