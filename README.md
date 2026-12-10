# Gemini 3.5 Flash-Lite Multimodal Chat App + `agent.md` (v3)

A streaming Node.js + Express chat application powered by **Gemini 3.5 Flash-Lite** (`15 RPM`, `250,000 TPM`, `500 RPD`) with **live-reloading `agent.md` system instructions** and **image upload/paste/drag-and-drop**.

## How `agent.md` Works
- Everything inside `agent.md` in the project root is sent to Gemini as its `systemInstruction` on every turn.
- **Zero-Restart Hot Reload:** Edit `agent.md` directly in VS Code—or click **📄 agent.md** in the top bar of the web app to edit and save it in your browser. Your next message immediately uses the updated rules.
- **Token Awareness:** The editor shows the estimated token cost of `agent.md` so you can keep your 250K TPM budget fast and lean.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Add your API key:**
   ```bash
   cp .env.example .env
   ```
   Paste your Google AI Studio key into `GEMINI_API_KEY`.
3. **Run the server:**
   ```bash
   npm start
   ```
4. Open **http://localhost:3000** and customize `agent.md`.
