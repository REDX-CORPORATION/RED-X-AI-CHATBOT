import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL_ID = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const AGENT_FILE_PATH = path.resolve(__dirname, process.env.AGENT_FILE || 'agent.md');

// Free Tier Quota Configuration
const LIMITS = {
  RPM: parseInt(process.env.MAX_RPM || '15', 10),
  TPM: parseInt(process.env.MAX_TPM || '250000', 10),
  RPD: parseInt(process.env.MAX_RPD || '500', 10),
};
const MAX_HISTORY_MESSAGES = parseInt(process.env.MAX_HISTORY_MESSAGES || '20', 10);

const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/heic',
  'image/heif',
]);

if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
  console.warn('\n⚠️  WARNING: GEMINI_API_KEY is missing or using placeholder in .env!');
  console.warn('   Copy .env.example to .env and set your Google AI Studio API key.\n');
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Helper: Read agent.md live from disk (hot-reloads whenever you edit agent.md!)
function readAgentInstructions() {
  try {
    if (fs.existsSync(AGENT_FILE_PATH)) {
      return fs.readFileSync(AGENT_FILE_PATH, 'utf-8');
    }
  } catch (err) {
    console.error('Failed to read agent.md:', err);
  }
  return 'You are a helpful, concise, and accurate AI assistant.';
}

// In-memory conversation store: Map<sessionId, Array<{ role: 'user'|'model', parts: Array<object> }>>
const sessions = new Map();

// Sliding window rate-limit tracker
const usageTracker = {
  minuteTimestamps: [],
  minuteTokens: [],
  dayCount: 0,
  dayStart: getPacificDayKey(),
};

function getPacificDayKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function pruneUsage() {
  const now = Date.now();
  const oneMinuteAgo = now - 60_000;

  usageTracker.minuteTimestamps = usageTracker.minuteTimestamps.filter((t) => t > oneMinuteAgo);
  usageTracker.minuteTokens = usageTracker.minuteTokens.filter((entry) => entry.timestamp > oneMinuteAgo);

  const currentDay = getPacificDayKey();
  if (currentDay !== usageTracker.dayStart) {
    usageTracker.dayStart = currentDay;
    usageTracker.dayCount = 0;
  }
}

function getQuotaStatus() {
  pruneUsage();
  const currentRpm = usageTracker.minuteTimestamps.length;
  const currentTpm = usageTracker.minuteTokens.reduce((sum, item) => sum + item.tokens, 0);
  const currentRpd = usageTracker.dayCount;

  const oldestMinuteTimestamp = usageTracker.minuteTimestamps[0];
  const retryAfterSec = oldestMinuteTimestamp
    ? Math.max(1, Math.ceil((oldestMinuteTimestamp + 60_000 - Date.now()) / 1000))
    : 0;

  return {
    model: MODEL_ID,
    rpm: { used: currentRpm, limit: LIMITS.RPM },
    tpm: { used: currentTpm, limit: LIMITS.TPM },
    rpd: { used: currentRpd, limit: LIMITS.RPD },
    retryAfterSec,
  };
}

function estimateTokens(contents, systemInstruction = '') {
  let textChars = systemInstruction.length;
  let imageCount = 0;

  for (const turn of contents) {
    for (const part of turn.parts || []) {
      if (part.text) textChars += part.text.length;
      if (part.inlineData) imageCount += 1;
    }
  }

  return Math.ceil(textChars / 4) + imageCount * 1120;
}

// Endpoint: Read current agent.md contents
app.get('/api/agent', (req, res) => {
  const content = readAgentInstructions();
  res.json({
    file: path.basename(AGENT_FILE_PATH),
    content,
    estimatedTokens: Math.ceil(content.length / 4),
  });
});

// Endpoint: Save edits directly back to agent.md
app.post('/api/agent', (req, res) => {
  const { content } = req.body || {};
  if (typeof content !== 'string') {
    return res.status(400).json({ error: 'Invalid agent.md content.' });
  }
  try {
    fs.writeFileSync(AGENT_FILE_PATH, content, 'utf-8');
    res.json({
      ok: true,
      file: path.basename(AGENT_FILE_PATH),
      estimatedTokens: Math.ceil(content.length / 4),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save agent.md: ' + err.message });
  }
});

// Endpoint: Check real-time rate-limit status
app.get('/api/quota', (req, res) => {
  res.json(getQuotaStatus());
});

// Endpoint: Clear chat session history
app.post('/api/reset', (req, res) => {
  const { sessionId = 'default' } = req.body || {};
  sessions.delete(sessionId);
  res.json({ ok: true, sessionId });
});

// Endpoint: Streaming Multimodal Chat via Server-Sent Events (SSE)
app.post('/api/chat', async (req, res) => {
  const {
    message = '',
    image = null,
    sessionId = 'default',
    thinkingLevel = 'minimal',
  } = req.body || {};

  const trimmedMessage = typeof message === 'string' ? message.trim() : '';

  if (!trimmedMessage && !image) {
    return res.status(400).json({ error: 'Please enter a message or attach an image.' });
  }

  if (image) {
    if (!image.mimeType || !ALLOWED_IMAGE_TYPES.has(image.mimeType)) {
      return res.status(400).json({
        error: 'Unsupported image format. Use PNG, JPEG, WEBP, HEIC, or HEIF.',
      });
    }
    if (!image.data || typeof image.data !== 'string') {
      return res.status(400).json({ error: 'Invalid image payload.' });
    }
  }

  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured. Please add your key in the .env file.',
    });
  }

  // Always read the latest agent.md from disk
  const systemInstruction = readAgentInstructions().trim();

  // 1. Pre-flight Rate Limit Check
  const status = getQuotaStatus();

  if (status.rpd.used >= LIMITS.RPD) {
    return res.status(429).json({
      error: `Daily limit reached (${LIMITS.RPD}/${LIMITS.RPD} RPD). Resets at midnight Pacific Time.`,
      quota: status,
    });
  }

  if (status.rpm.used >= LIMITS.RPM) {
    return res.status(429).json({
      error: `Rate limit reached (${LIMITS.RPM}/${LIMITS.RPM} RPM). Please wait ${status.retryAfterSec}s before sending.`,
      retryAfterSec: status.retryAfterSec,
      quota: status,
    });
  }

  // 2. Build User Turn Parts (Image + Text)
  const userParts = [];
  if (image) {
    userParts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data,
      },
    });
  }
  userParts.push({
    text: trimmedMessage || 'Describe and analyze this image in detail.',
  });

  // 3. Prepare Conversation History (trimmed to protect 250K TPM ceiling)
  const history = sessions.get(sessionId) || [];
  const trimmedHistory = history.slice(-MAX_HISTORY_MESSAGES);

  const contents = [
    ...trimmedHistory,
    { role: 'user', parts: userParts },
  ];

  const estimatedInputTokens = estimateTokens(contents, systemInstruction);
  if (status.tpm.used + estimatedInputTokens > LIMITS.TPM) {
    return res.status(429).json({
      error: `Token-per-minute budget near limit (${status.tpm.used.toLocaleString()} / ${LIMITS.TPM.toLocaleString()} TPM). Wait ${status.retryAfterSec || 15}s or start a New Chat.`,
      retryAfterSec: status.retryAfterSec || 15,
      quota: status,
    });
  }

  // Record request immediately to prevent burst race conditions
  const reqTimestamp = Date.now();
  usageTracker.minuteTimestamps.push(reqTimestamp);
  usageTracker.dayCount += 1;

  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (payload) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const validThinking = ['minimal', 'low', 'medium', 'high'].includes(thinkingLevel)
      ? thinkingLevel
      : 'minimal';

    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents,
      config: {
        systemInstruction: systemInstruction || undefined,
        thinkingConfig: {
          thinkingLevel: validThinking,
        },
      },
    });

    let fullReply = '';
    let totalTokensUsed = estimatedInputTokens;

    for await (const chunk of responseStream) {
      const chunkText = chunk.text || '';
      if (chunkText) {
        fullReply += chunkText;
        sendEvent({ type: 'chunk', text: chunkText });
      }

      if (chunk.usageMetadata?.totalTokenCount) {
        totalTokensUsed = chunk.usageMetadata.totalTokenCount;
      }
    }

    usageTracker.minuteTokens.push({
      timestamp: Date.now(),
      tokens: totalTokensUsed,
    });

    const updatedHistory = [
      ...trimmedHistory,
      { role: 'user', parts: userParts },
      { role: 'model', parts: [{ text: fullReply }] },
    ];
    sessions.set(sessionId, updatedHistory);

    sendEvent({
      type: 'done',
      tokensUsed: totalTokensUsed,
      quota: getQuotaStatus(),
    });
    res.end();
  } catch (err) {
    console.error('Gemini API Error:', err);

    const errMsg = err?.message || 'Failed to generate response from Gemini API.';
    const isQuotaError = err?.status === 429 || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED');

    sendEvent({
      type: 'error',
      error: isQuotaError
        ? 'Google API returned 429 Rate Limit Exceeded. Wait a few seconds and try again.'
        : errMsg,
      quota: getQuotaStatus(),
    });
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`\n🚀 Gemini 3.5 Flash-Lite Chat running at http://localhost:${PORT}`);
  console.log(`📄 Loaded system instructions from: ${AGENT_FILE_PATH}`);
  console.log(`📊 Active Rate Limits: ${LIMITS.RPM} RPM | ${LIMITS.TPM.toLocaleString()} TPM | ${LIMITS.RPD} RPD\n`);
});
