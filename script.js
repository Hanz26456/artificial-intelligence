const apiKey = "AIzaSyBIfEd0zBjuWPcjttE1kPcvylZqeII5NxE"; // Ganti dengan API key Anda
const model = "gemini-1.5-flash-latest";
const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const themeToggle = document.getElementById("theme-toggle");
const clearChatBtn = document.getElementById("clear-chat");
const voiceBtn = document.getElementById("voice-btn");
const fileBtn = document.getElementById("file-btn");
const fileInput = document.getElementById("file-input");
const voiceStatus = document.getElementById("voice-status");
const filePreview = document.getElementById("file-preview");
const fileName = document.getElementById("file-name");
const removeFileBtn = document.getElementById("remove-file");

// Memory System - Store conversation history
let conversationHistory = [];
let currentTheme = localStorage.getItem('theme') || 'dark';

// Voice Recognition
let recognition = null;
let isListening = false;
let speechSynthesis = window.speechSynthesis;

// File Upload
let selectedFile = null;

// Initialize theme
document.documentElement.setAttribute('data-theme', currentTheme);
updateThemeIcon();

// Initialize Speech Recognition
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'id-ID';
  
  recognition.onstart = () => {
    isListening = true;
    voiceBtn.classList.add('recording');
    voiceStatus.classList.remove('hidden');
  };
  
  recognition.onend = () => {
    isListening = false;
    voiceBtn.classList.remove('recording');
    voiceStatus.classList.add('hidden');
  };
  
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    userInput.value = transcript;
    if (transcript.trim()) {
      setTimeout(sendMessage, 500);
    }
  };
  
  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    isListening = false;
    voiceBtn.classList.remove('recording');
    voiceStatus.classList.add('hidden');
  };
} else {
  voiceBtn.style.display = 'none';
}

// Event Listeners
sendBtn.addEventListener("click", sendMessage);
userInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") sendMessage();
});
themeToggle.addEventListener("click", toggleTheme);
clearChatBtn.addEventListener("click", clearChat);
voiceBtn.addEventListener("click", toggleVoiceInput);
fileBtn.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", handleFileUpload);
removeFileBtn.addEventListener("click", removeFile);

// Remove welcome message when first message is sent
let isFirstMessage = true;

function addMessage(text, sender, saveToHistory = true) {
  // Remove welcome message on first user message
  if (isFirstMessage && sender === "user") {
    const welcomeMsg = chatBox.querySelector('.welcome-message');
    if (welcomeMsg) {
      welcomeMsg.style.animation = 'messageSlide 0.3s reverse';
      setTimeout(() => welcomeMsg.remove(), 300);
    }
    isFirstMessage = false;
  }

  const msg = document.createElement("div");
  msg.classList.add("message", sender);
  
  if (sender === "bot" && text === "typing") {
    msg.classList.add("typing");
    msg.innerHTML = `
      <span>AI sedang mengetik</span>
      <div class="typing-dots">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    `;
  } else {
    const timestamp = new Date().toLocaleTimeString('id-ID', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    const messageContent = document.createElement("div");
    messageContent.className = "message-content";
    
    if (sender === "bot") {
      const formattedText = formatAIResponse(text);
      messageContent.innerHTML = formattedText;
    } else {
      messageContent.textContent = text;
    }
    
    const messageFooter = document.createElement("div");
    messageFooter.className = "message-footer";
    messageFooter.innerHTML = `
      <span class="message-time">${timestamp}</span>
      <button class="copy-btn" onclick="copyMessage('${text.replace(/'/g, "\\'")}')">📋 Copy</button>
    `;
    
    msg.appendChild(messageContent);
    msg.appendChild(messageFooter);
    
    // Save to conversation history (excluding typing indicators)
    if (saveToHistory) {
      conversationHistory.push({
        role: sender === "user" ? "user" : "assistant",
        content: text,
        timestamp: new Date().toISOString()
      });
      
      // Keep only last 10 messages to prevent context overflow
      if (conversationHistory.length > 10) {
        conversationHistory = conversationHistory.slice(-10);
      }
    }
  }
  
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// Theme Toggle Function
function toggleTheme() {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  localStorage.setItem('theme', currentTheme);
  updateThemeIcon();
}

function updateThemeIcon() {
  themeToggle.textContent = currentTheme === 'dark' ? '☀️' : '🌙';
}

// Clear Chat Function
function clearChat() {
  if (confirm('Apakah Anda yakin ingin menghapus semua percakapan?')) {
    chatBox.innerHTML = `
      <div class="welcome-message">
        <h2>👋 Selamat datang!</h2>
        <p>Saya Farhan AI, siap membantu Anda dengan berbagai pertanyaan dan tugas. Silakan mulai percakapan!</p>
      </div>
    `;
    conversationHistory = [];
    isFirstMessage = true;
  }
}

// Voice Input Functions
function toggleVoiceInput() {
  if (!recognition) {
    alert('Browser Anda tidak mendukung voice recognition. Gunakan Chrome atau Edge terbaru.');
    return;
  }

  if (isListening) {
    recognition.stop();
  } else {
    try {
      recognition.start();
    } catch (error) {
      console.error('Error starting recognition:', error);
    }
  }
}

// Text to Speech Function
function speakText(text) {
  if (!speechSynthesis) return;

  // Cancel any ongoing speech
  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'id-ID';
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.volume = 0.8;

  utterance.onstart = () => {
    voiceBtn.classList.add('speaking');
  };

  utterance.onend = () => {
    voiceBtn.classList.remove('speaking');
  };

  utterance.onerror = () => {
    voiceBtn.classList.remove('speaking');
  };

  speechSynthesis.speak(utterance);
}

// File Upload Functions
function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  selectedFile = file;
  fileName.textContent = `📄 ${file.name} (${formatFileSize(file.size)})`;
  filePreview.classList.remove('hidden');

  // Auto-send file analysis prompt
  setTimeout(() => {
    userInput.value = `Analisis file ini: ${file.name}`;
    sendMessage();
  }, 1000);
}

function removeFile() {
  selectedFile = null;
  fileInput.value = '';
  filePreview.classList.add('hidden');
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function processFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    if (file.type.startsWith('image/')) {
      reader.onload = (e) => {
        resolve({
          type: 'image',
          data: e.target.result,
          name: file.name,
          size: file.size
        });
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      reader.onload = (e) => {
        resolve({
          type: 'text',
          data: e.target.result,
          name: file.name,
          size: file.size
        });
      };
      reader.readAsText(file);
    } else {
      resolve({
        type: 'file',
        data: null,
        name: file.name,
        size: file.size,
        fileType: file.type
      });
    }
    
    reader.onerror = () => reject(new Error('Error reading file'));
  });
}

function formatAIResponse(text) {
  // Split text into paragraphs
  let formatted = text
    // Replace line breaks dengan proper paragraphs
    .split('\n\n')
    .map(paragraph => {
      if (paragraph.trim() === '') return '';
      
      // Handle numbered lists
      if (paragraph.match(/^\d+\./)) {
        return `<div class="ai-list-item">${paragraph}</div>`;
      }
      
      // Handle bullet points
      if (paragraph.match(/^[•\-\*]/)) {
        return `<div class="ai-list-item">${paragraph}</div>`;
      }
      
      // Handle bold text **text** or *text*
      paragraph = paragraph.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      paragraph = paragraph.replace(/\*(.*?)\*/g, '<em>$1</em>');
      
      return `<p>${paragraph}</p>`;
    })
    .filter(p => p !== '')
    .join('');

  return formatted || `<p>${text}</p>`;
}

async function sendMessage() {
  const text = userInput.value.trim();
  if (!text && !selectedFile) return;

  // Handle file upload
  if (selectedFile) {
    try {
      const fileData = await processFile(selectedFile);
      addFileMessage(fileData);
      
      if (text) {
        addMessage(text, "user");
      }
      
      userInput.value = "";
      
      // Add typing indicator
      addMessage("typing", "bot", false);
      
      const response = await generateContentWithFile(text, fileData);
      
      // Remove typing indicator
      const typingMsg = chatBox.querySelector('.typing');
      if (typingMsg) {
        typingMsg.remove();
      }
      
      addMessage(response, "bot");
      
      // Speak the response if it's not too long
      if (response.length < 200) {
        setTimeout(() => speakText(response), 500);
      }
      
      removeFile();
      
    } catch (error) {
      console.error('File processing error:', error);
      addMessage("❌ Gagal memproses file. Silakan coba lagi.", "bot");
      removeFile();
    }
    
    return;
  }

  // Regular text message
  addMessage(text, "user");
  userInput.value = "";

  // Add typing indicator
  addMessage("typing", "bot", false);

  const response = await generateContent(text);

  // Remove typing indicator
  const typingMsg = chatBox.querySelector('.typing');
  if (typingMsg) {
    typingMsg.remove();
  }

  addMessage(response, "bot");
  
  // Speak the response if it's not too long
  if (response.length < 200) {
    setTimeout(() => speakText(response), 500);
  }
}

function addFileMessage(fileData) {
  const msg = document.createElement("div");
  msg.classList.add("message", "user");
  
  let fileIcon = '📄';
  if (fileData.type === 'image') fileIcon = '🖼️';
  else if (fileData.name.endsWith('.pdf')) fileIcon = '📕';
  else if (fileData.name.endsWith('.txt')) fileIcon = '📝';
  
  const timestamp = new Date().toLocaleTimeString('id-ID', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
  
  msg.innerHTML = `
    <div class="message-content">
      <div class="file-message">
        <div class="file-icon">${fileIcon}</div>
        <div><strong>${fileData.name}</strong></div>
        <div class="file-details">Size: ${formatFileSize(fileData.size)}</div>
        ${fileData.type === 'image' ? `<img src="${fileData.data}" alt="Uploaded image" style="max-width: 200px; max-height: 200px; border-radius: 8px; margin-top: 8px;">` : ''}
        ${fileData.type === 'text' ? `<div style="background: var(--bg-container); padding: 8px; border-radius: 6px; margin-top: 8px; font-size: 12px; max-height: 100px; overflow-y: auto;">${fileData.data.substring(0, 200)}${fileData.data.length > 200 ? '...' : ''}</div>` : ''}
      </div>
    </div>
    <div class="message-footer">
      <span class="message-time">${timestamp}</span>
      <button class="copy-btn" onclick="copyMessage('File: ${fileData.name}')">📋 Copy</button>
    </div>
  `;
  
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
}

async function generateContent(prompt) {
  try {
    // Build context from conversation history
    const contextMessages = conversationHistory.slice(-6).map(msg => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));
    
    // Add current prompt
    contextMessages.push({
      role: "user", 
      parts: [{ text: `Anda adalah Farhan AI, asisten AI yang ramah dan membantu. Selalu jawab dalam bahasa Indonesia yang natural dan informatif. Ingat konteks percakapan sebelumnya. Pertanyaan: ${prompt}` }]
    });

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: contextMessages
      })
    });

    if (!response.ok) throw new Error("Gagal menghubungi API");

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, saya tidak dapat memproses permintaan Anda saat ini. Silakan coba lagi! 😊";
  } catch (err) {
    console.error("Error:", err);
    return "⚠️ Terjadi kesalahan koneksi. Pastikan koneksi internet Anda stabil dan coba lagi.";
  }
}

async function generateContentWithFile(prompt, fileData) {
  try {
    let fileDescription = '';
    
    if (fileData.type === 'image') {
      fileDescription = `Gambar yang diupload: ${fileData.name}. Silakan analisis gambar ini.`;
    } else if (fileData.type === 'text') {
      fileDescription = `Isi file teks (${fileData.name}): ${fileData.data.substring(0, 1000)}${fileData.data.length > 1000 ? '... (dipotong)' : ''}`;
    } else {
      fileDescription = `File yang diupload: ${fileData.name} (${fileData.fileType || 'unknown type'}, ${formatFileSize(fileData.size)}). Ini adalah file yang tidak dapat saya baca langsung, tapi saya bisa memberikan informasi umum tentang jenis file ini.`;
    }

    const fullPrompt = `${prompt ? prompt + '\n\n' : ''}File context: ${fileDescription}`;
    
    // Build context from conversation history
    const contextMessages = conversationHistory.slice(-4).map(msg => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));
    
    // Add current prompt with file context
    contextMessages.push({
      role: "user", 
      parts: [{ text: `Anda adalah Farhan AI, asisten AI yang ramah dan membantu. Anda bisa menganalisis file yang diupload user. Selalu jawab dalam bahasa Indonesia. ${fullPrompt}` }]
    });

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: contextMessages
      })
    });

    if (!response.ok) throw new Error("Gagal menghubungi API");

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, saya tidak dapat memproses file ini. Silakan coba lagi! 😊";
  } catch (err) {
    console.error("Error:", err);
    return "⚠️ Terjadi kesalahan saat memproses file. Pastikan koneksi internet Anda stabil.";
  }
}

// Copy Message Function  
function copyMessage(text) {
  navigator.clipboard.writeText(text).then(() => {
    // Show temporary feedback
    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '✅ Copied!';
    setTimeout(() => {
      btn.innerHTML = originalText;
    }, 1500);
  }).catch(err => {
    console.error('Failed to copy: ', err);
  });
}