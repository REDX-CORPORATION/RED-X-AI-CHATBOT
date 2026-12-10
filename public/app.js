const chatContainer = document.getElementById('chatContainer');
const welcomeCard = document.getElementById('welcomeCard');
const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const newChatBtn = document.getElementById('newChatBtn');
const agentBtn = document.getElementById('agentBtn');
const settingsDrawer = document.getElementById('settingsDrawer');
const thinkingSelect = document.getElementById('thinkingSelect');
const cooldownBanner = document.getElementById('cooldownBanner');

// agent.md Editor Elements
const agentEditor = document.getElementById('agentEditor');
const agentTokenBadge = document.getElementById('agentTokenBadge');
const reloadAgentBtn = document.getElementById('reloadAgentBtn');
const saveAgentBtn = document.getElementById('saveAgentBtn');
const saveStatus = document.getElementById('saveStatus');

// Image Upload Elements
const attachBtn = document.getElementById('attachBtn');
const imageInput = document.getElementById('imageInput');
const imagePreviewBar = document.getElementById('imagePreviewBar');
const imagePreviewImg = document.getElementById('imagePreviewImg');
const imageFileName = document.getElementById('imageFileName');
const removeImageBtn = document.getElementById('removeImageBtn');

// Quota Meter Elements
const rpmVal = document.getElementById('rpmVal');
const rpmFill = document.getElementById('rpmFill');
const tpmVal = document.getElementById('tpmVal');
const tpmFill = document.getElementById('tpmFill');
const rpdVal = document.getElementById('rpdVal');
const rpdFill = document.getElementById('rpdFill');

let sessionId = localStorage.getItem('gemini_session_id');
if (!sessionId) {
  sessionId = 'sess_' + Math.random().toString(36).slice(2, 11);
  localStorage.setItem('gemini_session_id', sessionId);
}

let isStreaming = false;
let cooldownTimer = null;
let pendingImage = null;

function formatCompact(num) {
  if (num >= 1000) return (num / 1000).toFixed(num % 1000 === 0 ? 0 : 1) + 'K';
  return String(num);
}

function setMeter(valEl, fillEl, used, limit, compact = false) {
  const pct = Math.min(100, Math.round((used / limit) * 100));
  valEl.textContent = compact
    ? `${formatCompact(used)} / ${formatCompact(limit)}`
    : `${used} / ${limit}`;
  fillEl.style.width = `${pct}%`;

  if (pct >= 85) {
    fillEl.style.backgroundColor = 'var(--danger)';
  } else if (pct >= 60) {
    fillEl.style.backgroundColor = 'var(--warn)';
  } else {
    fillEl.style.backgroundColor = 'var(--ok)';
  }
}

function updateQuotaUI(quota) {
  if (!quota) return;
  setMeter(rpmVal, rpmFill, quota.rpm.used, quota.rpm.limit, false);
  setMeter(tpmVal, tpmFill, quota.tpm.used, quota.tpm.limit, true);
  setMeter(rpdVal, rpdFill, quota.rpd.used, quota.rpd.limit, false);
}

async function fetchQuota() {
  try {
    const res = await fetch('/api/quota');
    if (res.ok) {
      const data = await res.json();
      updateQuotaUI(data);
    }
  } catch (e) {}
}

// Load agent.md from server
async function loadAgentMd(showNotice = false) {
  try {
    const res = await fetch('/api/agent');
    if (res.ok) {
      const data = await res.json();
      agentEditor.value = data.content;
      agentTokenBadge.textContent = `~${data.estimatedTokens} tokens / request • Auto-reloads on save`;
      if (showNotice) {
        saveStatus.textContent = '✓ Reloaded latest agent.md from disk.';
        setTimeout(() => (saveStatus.textContent = ''), 2500);
      }
    }
  } catch (err) {
    saveStatus.textContent = '⚠️ Could not load agent.md';
  }
}

// Save agent.md to server
async function saveAgentMd() {
  try {
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: agentEditor.value }),
    });
    const data = await res.json();
    if (res.ok) {
      agentTokenBadge.textContent = `~${data.estimatedTokens} tokens / request • Auto-reloads on save`;
      saveStatus.textContent = '✓ Saved to agent.md! Active immediately on next message.';
      setTimeout(() => (saveStatus.textContent = ''), 3000);
    } else {
      saveStatus.textContent = '⚠️ ' + (data.error || 'Save failed');
    }
  } catch (err) {
    saveStatus.textContent = '⚠️ Network error while saving agent.md';
  }
}

agentEditor.addEventListener('input', () => {
  const est = Math.ceil(agentEditor.value.length / 4);
  agentTokenBadge.textContent = `~${est} tokens / request (unsaved changes)`;
});

reloadAgentBtn.addEventListener('click', () => loadAgentMd(true));
saveAgentBtn.addEventListener('click', saveAgentMd);

agentBtn.addEventListener('click', () => {
  const willOpen = settingsDrawer.classList.contains('hidden');
  settingsDrawer.classList.toggle('hidden');
  if (willOpen) loadAgentMd(false);
});

function startCooldown(seconds, message) {
  if (cooldownTimer) clearInterval(cooldownTimer);
  let remaining = seconds;
  cooldownBanner.classList.remove('hidden');
  sendBtn.disabled = true;

  const renderBanner = () => {
    cooldownBanner.textContent = `${message} (Auto-unlocking in ${remaining}s)`;
  };
  renderBanner();

  cooldownTimer = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      clearInterval(cooldownTimer);
      cooldownBanner.classList.add('hidden');
      if (!isStreaming) sendBtn.disabled = false;
      fetchQuota();
    } else {
      renderBanner();
    }
  }, 1000);
}

// Image Handling (File Picker, Drag & Drop, Clipboard Paste)
function handleImageFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    alert('Please select a valid image file (PNG, JPG, WEBP).');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    alert('Image must be under 10 MB.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = reader.result;
    const base64Data = dataUrl.split(',')[1];
    pendingImage = {
      mimeType: file.type,
      data: base64Data,
      dataUrl,
      name: file.name || 'pasted-image.png',
    };
    imagePreviewImg.src = dataUrl;
    imageFileName.textContent = `${pendingImage.name} (${(file.size / 1024).toFixed(0)} KB)`;
    imagePreviewBar.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

function clearPendingImage() {
  pendingImage = null;
  imageInput.value = '';
  imagePreviewImg.src = '';
  imagePreviewBar.classList.add('hidden');
}

attachBtn.addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', (e) => handleImageFile(e.target.files[0]));
removeImageBtn.addEventListener('click', clearPendingImage);

messageInput.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items || [];
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      e.preventDefault();
      handleImageFile(item.getAsFile());
      break;
    }
  }
});

chatContainer.addEventListener('dragover', (e) => {
  e.preventDefault();
  chatContainer.classList.add('drag-over');
});
chatContainer.addEventListener('dragleave', () => {
  chatContainer.classList.remove('drag-over');
});
chatContainer.addEventListener('drop', (e) => {
  e.preventDefault();
  chatContainer.classList.remove('drag-over');
  if (e.dataTransfer?.files?.[0]) {
    handleImageFile(e.dataTransfer.files[0]);
  }
});

function appendMessage(role, initialText = '', imageDataUrl = null) {
  if (welcomeCard) welcomeCard.style.display = 'none';

  const row = document.createElement('div');
  row.className = `msg-row ${role}`;

  const meta = document.createElement('div');
  meta.className = 'msg-meta';
  meta.textContent = role === 'user' ? 'You' : 'Gemini 3.5 Flash-Lite';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';

  if (role === 'user') {
    if (imageDataUrl) {
      const img = document.createElement('img');
      img.src = imageDataUrl;
      img.className = 'msg-image';
      bubble.appendChild(img);
    }
    const textNode = document.createElement('div');
    textNode.textContent = initialText || (imageDataUrl ? 'Analyze this image.' : '');
    bubble.appendChild(textNode);
  } else {
    bubble.innerHTML = initialText
      ? marked.parse(initialText)
      : '<span style="color:var(--muted)">Thinking...</span>';
  }

  row.appendChild(meta);
  row.appendChild(bubble);
  chatContainer.appendChild(row);
  chatContainer.scrollTop = chatContainer.scrollHeight;

  return { row, meta, bubble };
}

async function sendMessage(text) {
  const trimmed = text.trim();
  if ((!trimmed && !pendingImage) || isStreaming) return;

  isStreaming = true;
  sendBtn.disabled = true;
  messageInput.value = '';
  messageInput.style.height = 'auto';

  const imageToSend = pendingImage
    ? { mimeType: pendingImage.mimeType, data: pendingImage.data }
    : null;
  const previewUrl = pendingImage ? pendingImage.dataUrl : null;
  clearPendingImage();

  appendMessage('user', trimmed, previewUrl);
  const botMsg = appendMessage('model', '');

  let accumulatedText = '';

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: trimmed,
        image: imageToSend,
        sessionId,
        thinkingLevel: thinkingSelect.value,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      if (errData.quota) updateQuotaUI(errData.quota);
      if (response.status === 429 && errData.retryAfterSec) {
        startCooldown(errData.retryAfterSec, errData.error);
      }
      botMsg.bubble.innerHTML = `<span style="color:#fca5a5">⚠️ ${errData.error || 'Request failed'}</span>`;
      isStreaming = false;
      if (!cooldownTimer) sendBtn.disabled = false;
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6);
        let event;
        try {
          event = JSON.parse(jsonStr);
        } catch {
          continue;
        }

        if (event.type === 'chunk') {
          accumulatedText += event.text;
          botMsg.bubble.innerHTML = marked.parse(accumulatedText);
          chatContainer.scrollTop = chatContainer.scrollHeight;
        } else if (event.type === 'done') {
          if (event.quota) updateQuotaUI(event.quota);
          if (event.tokensUsed) {
            botMsg.meta.textContent = `Gemini 3.5 Flash-Lite • ~${event.tokensUsed.toLocaleString()} tokens`;
          }
        } else if (event.type === 'error') {
          if (event.quota) updateQuotaUI(event.quota);
          botMsg.bubble.innerHTML += `<p style="color:#fca5a5;margin-top:8px;">⚠️ ${event.error}</p>`;
        }
      }
    }
  } catch (err) {
    botMsg.bubble.innerHTML = `<span style="color:#fca5a5">⚠️ Network error: ${err.message}</span>`;
  } finally {
    isStreaming = false;
    sendBtn.disabled = false;
    messageInput.focus();
  }
}

messageInput.addEventListener('input', () => {
  messageInput.style.height = 'auto';
  messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + 'px';
});

messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatForm.dispatchEvent(new Event('submit'));
  }
});

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendMessage(messageInput.value);
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const prompt = chip.getAttribute('data-prompt');
    sendMessage(prompt);
  });
});

newChatBtn.addEventListener('click', async () => {
  await fetch('/api/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  });
  clearPendingImage();
  chatContainer.innerHTML = '';
  if (welcomeCard) {
    welcomeCard.style.display = 'block';
    chatContainer.appendChild(welcomeCard);
  }
});

loadAgentMd(false);
fetchQuota();
setInterval(fetchQuota, 5000);
