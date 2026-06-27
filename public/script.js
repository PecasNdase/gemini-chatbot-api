const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Settings Dialog Elements
const settingsToggle = document.getElementById('settings-toggle');
const settingsDialog = document.getElementById('settings-dialog');
const settingsCancel = document.getElementById('settings-cancel');
const settingsSave = document.getElementById('settings-save');
const inputAgentName = document.getElementById('input-agent-name');
const inputAvatarFile = document.getElementById('input-avatar-file');
const inputAvatarUrl = document.getElementById('input-avatar-url');
const uploadTriggerBtn = document.getElementById('upload-trigger-btn');
const fileNameDisplay = document.getElementById('file-name-display');
const agentNameEl = document.getElementById('agent-name');
const agentAvatarEl = document.getElementById('agent-avatar');

// Store the history of messages matching the backend API requirement
const welcomeMessageText = 'Hai! 👋 Selamat datang di toko kami. Apa yang bisa kami bantu hari ini?';
let conversation = [
  { role: 'model', text: welcomeMessageText }
];

// Append the initial welcome message to the UI
appendMessage('bot', welcomeMessageText);

// Load custom settings from localStorage on startup
function initSettings() {
  const savedName = localStorage.getItem('chat_agent_name');
  const savedAvatar = localStorage.getItem('chat_agent_avatar');
  
  if (savedName) {
    agentNameEl.textContent = savedName;
    inputAgentName.value = savedName;
  } else {
    inputAgentName.value = 'Jessica Smith';
  }
  
  if (savedAvatar) {
    agentAvatarEl.src = savedAvatar;
    if (savedAvatar.startsWith('http')) {
      inputAvatarUrl.value = savedAvatar;
    }
  }
}

initSettings();

// Settings Toggle Events
settingsToggle.addEventListener('click', () => {
  settingsDialog.classList.remove('hidden');
});

settingsCancel.addEventListener('click', () => {
  settingsDialog.classList.add('hidden');
});

// File upload handling
uploadTriggerBtn.addEventListener('click', () => {
  inputAvatarFile.click();
});

inputAvatarFile.addEventListener('change', () => {
  if (inputAvatarFile.files && inputAvatarFile.files[0]) {
    fileNameDisplay.textContent = inputAvatarFile.files[0].name;
    inputAvatarUrl.value = ''; // clear url input if file is chosen
  } else {
    fileNameDisplay.textContent = 'No file chosen';
  }
});

inputAvatarUrl.addEventListener('input', () => {
  if (inputAvatarUrl.value.trim() !== '') {
    inputAvatarFile.value = ''; // clear file selection if URL is typed
    fileNameDisplay.textContent = 'No file chosen';
  }
});

// Save Settings
settingsSave.addEventListener('click', () => {
  const newName = inputAgentName.value.trim() || 'Jessica Smith';
  
  // Save Name
  agentNameEl.textContent = newName;
  localStorage.setItem('chat_agent_name', newName);

  // Save Avatar
  const file = inputAvatarFile.files[0];
  const urlValue = inputAvatarUrl.value.trim();

  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const base64Data = e.target.result;
      agentAvatarEl.src = base64Data;
      localStorage.setItem('chat_agent_avatar', base64Data);
    };
    reader.readAsDataURL(file);
  } else if (urlValue) {
    agentAvatarEl.src = urlValue;
    localStorage.setItem('chat_agent_avatar', urlValue);
  }

  settingsDialog.classList.add('hidden');
});

// Chat submit handler
form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add the user's message to the chat box
  appendMessage('user', userMessage);

  // Clear input
  input.value = '';

  // 2. Add the user's message to the conversation array
  conversation.push({ role: 'user', text: userMessage });

  // 3. Show a temporary "Thinking..." bot message
  const thinkingMessage = appendMessage('bot', 'Thinking...');

  // Disable UI inputs while waiting for the response
  const submitButton = form.querySelector('button[type="submit"]');
  input.disabled = true;
  if (submitButton) submitButton.disabled = true;

  try {
    // 4. Send the user's message as a POST request to /api/chat
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ conversation })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    // 5. Replace "Thinking..." with the AI's reply
    if (data && data.result) {
      thinkingMessage.textContent = data.result;
      // Add the model's response to the conversation array
      conversation.push({ role: 'model', text: data.result });
    } else {
      throw new Error('Invalid or empty response format');
    }
  } catch (error) {
    console.error('Error fetching chat response:', error);
    // 6. If error occurs, show error message
    thinkingMessage.textContent = 'Failed to get response from server.';
    thinkingMessage.classList.add('error');
  } finally {
    // Re-enable inputs
    input.disabled = false;
    if (submitButton) submitButton.disabled = false;
    input.focus();
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);

  // Clear float to keep layout clean (since user and bot bubbles float left/right)
  const clearDiv = document.createElement('div');
  clearDiv.style.clear = 'both';
  chatBox.appendChild(clearDiv);

  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

