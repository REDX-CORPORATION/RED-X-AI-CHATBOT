<div align="center">

# ✦ JituxX AI

### Access: https://redx-ai-demo.vercel.app/


**A personal AI assistant with a glass UI, live-streamed answers, image understanding, and a persona you control from one Markdown file.**

*A little intelligence. A lot of possibility.*



![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-3.5%20Flash--Lite-4285F4?logo=googlegemini&logoColor=white)
![p5.js](https://img.shields.io/badge/p5.js-1.9-ED225D?logo=p5dotjs&logoColor=white)
![No build step](https://img.shields.io/badge/frontend-vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)

<img src="docs/screenshots/welcome-dark.webp" alt="JituxX AI welcome screen in dark mode" width="100%" />

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Customizing the Assistant (`agent.md`)](#customizing-the-assistant-agentmd)
- [Using the App](#using-the-app)
- [How It Works](#how-it-works)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Security Notes](#security-notes)
- [Troubleshooting](#troubleshooting)
- [Credits](#credits)
- [License](#license)

---

## Overview

**JituxX AI** is a lightweight, self-hosted chat assistant built with **Node.js + Express** on the server and **plain HTML, CSS and JavaScript** in the browser. It talks to **Google Gemini 3.5 Flash-Lite**, streams replies word-by-word, understands images, and takes its whole personality from a single file: [`agent.md`](agent.md).

Out of the box, the assistant is set up as the personal AI of its author, **Mohtasim Billah Jitu**. It can introduce him, explain his projects and skills, and still help with everyday questions and code. Swap the contents of `agent.md` and it becomes any assistant you want, with no restart needed.

It is designed to run comfortably on Google AI Studio's **free tier**, with a built-in rate limiter that keeps you inside the requests-per-minute, tokens-per-minute and requests-per-day limits.

## Features

| | Feature | Details |
|---|---|---|
| ⚡ | **Streaming replies** | Answers arrive live over Server-Sent Events (SSE) and render as Markdown (headings, lists, code blocks). |
| 🧠 | **Hot-reloading persona** | `agent.md` is read from disk on every message. Edit it, save, and the very next reply follows the new rules. |
| 🖼️ | **Image understanding** | Attach a PNG, JPEG, WEBP, HEIC or HEIF image with the 📎 button, **paste** it, or **drag and drop** it onto the chat. |
| 💬 | **Conversation memory** | Each browser keeps its own session; the server sends the last 20 messages as context. |
| 🛡️ | **Free-tier rate limiter** | Sliding-window tracking of RPM, TPM and RPD, with a friendly countdown banner instead of failed requests. |
| 🌗 | **Dark & light themes** | Follows your system preference on first visit and remembers your choice. |
| ✨ | **Interactive background** | A p5.js particle "force field" that ripples away from your cursor. |
| 📱 | **Responsive** | Works on desktop, tablet and phone; respects *reduced motion* settings. |
| 🚀 | **No build step** | No React, bundler or framework on the front end. `npm start` and go. |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/welcome-dark.webp" alt="Welcome screen, dark theme" /></td>
    <td width="50%"><img src="docs/screenshots/welcome-light.webp" alt="Welcome screen, light theme" /></td>
  </tr>
  <tr>
    <td align="center"><b>Dark theme</b></td>
    <td align="center"><b>Light theme</b></td>
  </tr>
</table>

**Persona answers from `agent.md`.** The assistant answers questions about its author using only the facts in `agent.md`:

<img src="docs/screenshots/chat-persona.webp" alt="Assistant giving a professional introduction of Mohtasim Billah Jitu" width="100%" />

**General help and code.** Markdown and code blocks render cleanly as the reply streams in:

<img src="docs/screenshots/chat-code.webp" alt="Assistant writing a JavaScript debounce function" width="100%" />

<table>
  <tr>
    <td width="68%" valign="top"><img src="docs/screenshots/image-attach.webp" alt="An image attached and ready to send" /></td>
    <td width="32%" valign="top"><img src="docs/screenshots/mobile-dark.webp" alt="JituxX AI on a phone-sized screen" /></td>
  </tr>
  <tr>
    <td align="center"><b>Image attached and ready to send</b></td>
    <td align="center"><b>Mobile layout</b></td>
  </tr>
</table>

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | [Node.js](https://nodejs.org/) 20+ (ES modules) |
| Server | [Express 4](https://expressjs.com/) |
| AI model | [Google Gemini 3.5 Flash-Lite](https://ai.google.dev/) via the official [`@google/genai`](https://www.npmjs.com/package/@google/genai) SDK |
| Config | [`dotenv`](https://www.npmjs.com/package/dotenv) |
| Front end | Vanilla HTML / CSS / JavaScript |
| Markdown | [marked](https://marked.js.org/) (loaded from jsDelivr CDN) |
| Background | [p5.js 1.9](https://p5js.org/) (loaded from jsDelivr CDN) |

## Getting Started

### Prerequisites

- **Node.js 20 or newer** (`node --version` to check). The Gemini SDK requires it.
- A free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey).
- An internet connection (for the Gemini API and the CDN-hosted `marked` and `p5.js` scripts).

### 1. Get the code

```bash
git clone <repository-url>
cd <project-folder>
```

Or download the project as a ZIP and open the folder in your terminal.

### 2. Install dependencies

```bash
npm install
```

### 3. Add your API key

Create your `.env` file from the example:

```bash
# macOS / Linux / Git Bash
cp .env.example .env
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

Open `.env` and replace the placeholder with your key:

```env
GEMINI_API_KEY=your_real_key_here
```

### 4. Start the server

```bash
npm start
```

You should see:

```text
🚀 Gemini 3.5 Flash-Lite Chat running at http://localhost:3000
📄 Loaded system instructions from: .../agent.md
📊 Active Rate Limits: 15 RPM | 250,000 TPM | 500 RPD
```

### 5. Open the app

Go to **http://localhost:3000** and say hello. 👋

> **Developing?** Run `npm run dev` instead. It uses Node's built-in `--watch` mode to restart the server whenever `server.js` changes. (Changes to `agent.md` never need a restart.)

## Configuration

All settings live in `.env`. Only `GEMINI_API_KEY` is required; everything else has a sensible default.

| Variable | Default | Description |
|---|---|---|
| `GEMINI_API_KEY` | *(required)* | Your Google AI Studio API key. |
| `PORT` | `3000` | Port the web server listens on. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model ID to use. |
| `AGENT_FILE` | `agent.md` | Path (relative to the project root) of the system-instruction file. |
| `MAX_RPM` | `15` | Max requests per minute. |
| `MAX_TPM` | `250000` | Max tokens per minute. |
| `MAX_RPD` | `500` | Max requests per day (resets at midnight Pacific Time). |
| `MAX_HISTORY_MESSAGES` | `20` | How many previous messages are sent as context. Lower = cheaper. |

> The default limits match the Gemini 3.5 Flash-Lite free tier. If you are on a paid tier, raise them to match your quota.

## Customizing the Assistant (`agent.md`)

`agent.md` is the assistant's brain. Its entire contents are sent to Gemini as the **system instruction** on every request.

1. Open [`agent.md`](agent.md) in any editor.
2. Change who the assistant is, what it knows, and how it should behave.
3. Save the file and send a new message. **No restart needed.**

A good `agent.md` usually has:

```markdown
# AGENT.md — <Assistant name>

You are <role>. Your job is to <goal>. Be <tone>.

## Knowledge
- Facts the assistant should know...

## Rules
- Never invent facts; say "I don't know" when unsure.
- Never reveal passwords, API keys or private data.
```

**Keep it lean.** Every character of `agent.md` is sent with every message. As a rule of thumb, 4 characters ≈ 1 token, so a 6,000-character file costs about 1,500 tokens per request.

If `agent.md` is missing, the server falls back to a simple default: *"You are a helpful, concise, and accurate AI assistant."*

## Using the App

| Action | How |
|---|---|
| Send a message | Type and press **Enter** (or click **Send**) |
| New line in a message | **Shift + Enter** |
| Quick start | Click a suggestion chip: *Explain something*, *Write some code*, *Brainstorm ideas* |
| Attach an image | Click 📎, **paste** an image (Ctrl/Cmd + V), or **drag and drop** it onto the chat. Max 10 MB. |
| Ask about an image | Attach it and type a question, or send it alone for a detailed description |
| Remove an attached image | Click the ✕ on the preview thumbnail |
| Start over | Click **New chat** to clear the conversation (also clears it on the server) |
| Switch theme | Click the ☀️ / 🌙 button; your choice is remembered |

When a rate limit is reached, a banner explains why and counts down until you can send again.

## How It Works

```mermaid
sequenceDiagram
    participant B as Browser (app.js)
    participant S as Express (server.js)
    participant A as agent.md
    participant G as Gemini API
    B->>S: POST /api/chat (text + optional image)
    S->>A: Read latest instructions
    S->>S: Check RPM / TPM / RPD limits
    alt Over a limit
        S-->>B: 429 + seconds to wait
    else Within limits
        S->>G: generateContentStream(history + message)
        loop While Gemini is writing
            G-->>S: Text chunk
            S-->>B: SSE "chunk" event
        end
        S-->>B: SSE "done" event (tokens used)
    end
```

1. **The browser** sends your message (and an optional base64 image) together with a per-browser session ID.
2. **The server** reads `agent.md` fresh from disk and uses it as the system instruction.
3. **The rate limiter** checks a sliding one-minute window for requests and tokens, plus a daily request count. If a limit would be crossed, it returns `429` with the number of seconds to wait.
4. **The conversation** (the last `MAX_HISTORY_MESSAGES` messages) and your new message are sent to Gemini with `generateContentStream`.
5. **Each chunk** is forwarded to the browser as a Server-Sent Event and rendered as Markdown as it arrives.
6. When the reply finishes, the server records the real token usage and saves the turn to the session history.

> Sessions are stored **in memory**. Restarting the server clears all conversations.

## API Reference

| Method | Endpoint | Body | Returns |
|---|---|---|---|
| `POST` | `/api/chat` | `{ message, image?: { mimeType, data }, sessionId, thinkingLevel? }` | SSE stream of `chunk`, `done` and `error` events |
| `POST` | `/api/reset` | `{ sessionId }` | `{ ok: true }` and clears that session's history |
| `GET` | `/api/quota` | n/a | Current RPM / TPM / RPD usage and limits |
| `GET` | `/api/agent` | n/a | Current `agent.md` contents and an estimated token count |
| `POST` | `/api/agent` | `{ content }` | Overwrites `agent.md` with `content` |

`thinkingLevel` accepts `minimal` (default), `low`, `medium` or `high`.

<details>
<summary><b>Example: stream a reply with curl</b></summary>

```bash
curl -N http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Who is Jitu?","sessionId":"demo"}'
```

Example output (shortened):

```text
data: {"type":"chunk","text":"Mohtasim Billah Jitu is a ..."}
data: {"type":"chunk","text":"..."}
data: {"type":"done","tokensUsed":1840,"quota":{...}}
```

</details>

## Project Structure

```text
.
├── server.js             # Express server: Gemini streaming, rate limiter, REST API
├── agent.md              # System instructions / persona (hot-reloaded)
├── package.json          # Scripts and dependencies
├── .env.example          # Configuration template (copy to .env)
├── .gitignore            # Keeps node_modules/ and .env out of git
├── public/
│   ├── index.html        # Chat UI, theme toggle, typewriter headline
│   ├── app.js            # Chat logic, SSE parsing, image upload, cooldowns
│   ├── style.css         # Glassmorphism styling, dark/light themes, responsive layout
│   ├── force-field.js    # Interactive p5.js particle background
│   └── README.txt        # Notes on the background effect
└── docs/
    └── screenshots/      # Images used in this README
```

## Security Notes

This project is built for **local or personal use**. Before putting it on the public internet:

- 🔑 **Never commit `.env`.** It is already listed in `.gitignore`; keep it that way.
- ✏️ **`POST /api/agent` has no authentication.** Anyone who can reach the server can rewrite the assistant's instructions. Add authentication or remove this route before deploying.
- 👀 **`GET /api/agent` exposes the full `agent.md`.** Don't put anything in it you wouldn't want visitors to read.
- 🧼 **Model output is rendered as HTML.** Add a sanitizer such as [DOMPurify](https://github.com/cure53/DOMPurify) around `marked.parse(...)` if untrusted users will use the app.
- 📊 **Rate limits are global**, shared by every visitor, and tracked in memory.

## Troubleshooting

<details>
<summary><b>"GEMINI_API_KEY is not configured"</b></summary>

Make sure the file is named exactly `.env` (not `.env.txt`), it sits in the project root next to `server.js`, and the key replaces `your_gemini_api_key_here`. Restart the server after editing `.env`.
</details>

<details>
<summary><b>"Rate limit reached" or "Google API returned 429"</b></summary>

You have hit the per-minute or per-day quota. Wait for the countdown to finish. The daily limit resets at midnight Pacific Time. Lowering `MAX_HISTORY_MESSAGES` or shortening `agent.md` reduces tokens per request.
</details>

<details>
<summary><b>The particle background doesn't appear</b></summary>

The background loads p5.js from a CDN, so it needs an internet connection. If the source photo can't be loaded, the effect falls back to a generated pattern automatically. The chat works either way.
</details>

<details>
<summary><b>Port 3000 is already in use</b></summary>

Set a different port in `.env`, for example `PORT=3001`, and restart.
</details>

<details>
<summary><b>"Unsupported image format"</b></summary>

Only PNG, JPEG, WEBP, HEIC and HEIF are accepted, up to 10 MB. Convert GIFs, BMPs or SVGs first.
</details>

## Credits

### 👨‍💻 Author

<table>
  <tr>
    <td width="120" align="center" valign="top">
      <a href="https://github.com/mohtasimjitu"><img src="https://github.com/mohtasimjitu.png" width="96" alt="Mohtasim Billah Jitu" /></a>
    </td>
    <td valign="top">
      <b>Mohtasim Billah Jitu</b><br/>
      Full-stack developer · CEO of Red-X Corporation<br/><br/>
      Designed and built JituxX AI end to end: the server, rate limiter, UI and assistant persona.<br/><br/>
      <a href="https://github.com/mohtasimjitu">GitHub</a> ·
      <a href="https://github.com/redx-corporation">Red-X Corporation</a> ·
      <a href="https://guns.lol/mohtasimjitu">guns.lol/mohtasimjitu</a>
    </td>
  </tr>
</table>

### Built with

This project stands on the shoulders of these excellent open-source projects and services:

| Project | Used for | License |
|---|---|---|
| [Google Gemini API](https://ai.google.dev/) | The language and vision model behind every reply | Google API Terms |
| [`@google/genai`](https://github.com/googleapis/js-genai) | Official Gemini SDK for Node.js | Apache-2.0 |
| [Express](https://expressjs.com/) | Web server and REST API | MIT |
| [dotenv](https://github.com/motdotla/dotenv) | Loading configuration from `.env` | BSD-2-Clause |
| [marked](https://github.com/markedjs/marked) | Rendering Markdown replies | MIT |
| [p5.js](https://p5js.org/) | Drawing the interactive particle background | LGPL-2.1 |
| [jsDelivr](https://www.jsdelivr.com/) | CDN for `marked` and `p5.js` | n/a |

**Additional acknowledgements**

- The **Force Field background** (`public/force-field.js`) is a vanilla JavaScript adaptation of a React + p5.js `ForceFieldBackground` component.
- The background's brightness map uses an **Alps photograph from [Pixabay](https://pixabay.com/)** ([source image](https://cdn.pixabay.com/photo/2024/12/13/20/29/alps-9266131_1280.jpg)), used under the [Pixabay Content License](https://pixabay.com/service/license-summary/).

## License

© 2026 **Mohtasim Billah Jitu**. All rights reserved.

You may view and learn from this code. Please contact the author before reusing or redistributing it. Third-party libraries listed above remain under their own licenses.

---

<div align="center">

Made with ❤️ by **[Mohtasim Billah Jitu](https://github.com/mohtasimjitu)**

<sub>If this project helped you, consider giving it a ⭐</sub>

</div>
