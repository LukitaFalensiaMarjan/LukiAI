// Global variables
let messages = [];
let sessionStartTime = new Date().toISOString();
let isDarkMode = false; // Default to light mode
let currentSessionIndex = -1; // Track current session for renaming

// Initialize application when DOM is fully loaded
document.addEventListener("DOMContentLoaded", function () {
  // Apply light mode by default
  document.body.classList.add("light-mode");
  document.getElementById("theme-toggle").querySelector("span").textContent =
    "Mode gelap";
  document.getElementById("dark-icon").style.display = "none";
  document.getElementById("light-icon").style.display = "block";

  // Initialize history list
  loadHistoryList();

  // Initialize sidebar state for mobile
  if (window.innerWidth <= 768) {
    const sidebar = document.getElementById("sidebar");
    sidebar.classList.remove("active"); // Ensure sidebar is hidden by default on mobile
    document.getElementById("menu-icon").style.display = "block";
    document.getElementById("close-icon").style.display = "none";
  }

  // Add event listeners
  addEventListeners();

  // Handle window resize for sidebar
  window.addEventListener("resize", function () {
    if (window.innerWidth <= 768) {
      const sidebar = document.getElementById("sidebar");
      sidebar.classList.remove("active");
      document.getElementById("menu-icon").style.display = "block";
      document.getElementById("close-icon").style.display = "none";
    } else {
      const sidebar = document.getElementById("sidebar");
      sidebar.classList.add("active"); // Ensure sidebar is visible on desktop
    }
  });

  // Example prompt cards click event
  document.querySelectorAll(".example-card").forEach((card) => {
    card.addEventListener("click", function () {
      const promptText = this.querySelector("p").textContent.replace(
        /^"(.*)"$/,
        "$1"
      );
      document.getElementById("promptInput").value = promptText;
      document.getElementById("promptInput").focus();
    });
  });
});

// Add all event listeners
function addEventListeners() {
  // New chat button
  document
    .getElementById("startNewSessionBtn")
    .addEventListener("click", newConversation);

  // Theme toggle button
  document
    .getElementById("theme-toggle")
    .addEventListener("click", toggleTheme);

  // Home button
  document.getElementById("home-button").addEventListener("click", function () {
    window.location.href = "/LukiAI/index.html";
  });

  // About AI button
  document
    .getElementById("about-ai-button")
    .addEventListener("click", showAboutAI);

  // Sidebar toggle button
  document
    .getElementById("sidebar-toggle")
    .addEventListener("click", toggleSidebar);

  // Rename dialog buttons
  document
    .getElementById("rename-cancel")
    .addEventListener("click", closeRenameDialog);
  document
    .getElementById("rename-confirm")
    .addEventListener("click", saveNewSessionName);

  // Input field event listener
  const inputField = document.getElementById("promptInput");
  inputField.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      sendMessage();
    }
  });

  // Send button event listener
  document.getElementById("generateBtn").addEventListener("click", sendMessage);
}

// Toggle sidebar for mobile
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const menuIcon = document.getElementById("menu-icon");
  const closeIcon = document.getElementById("close-icon");

  sidebar.classList.toggle("active");
  menuIcon.style.display = sidebar.classList.contains("active")
    ? "none"
    : "block";
  closeIcon.style.display = sidebar.classList.contains("active")
    ? "block"
    : "none";
}

// Show About AI content
function showAboutAI() {
  document.getElementById("welcome-message").style.display = "none";
  document.getElementById("conversation-container").innerHTML = "";
  document.getElementById("about-ai-content").style.display = "block";
}

// Send message function
function sendMessage() {
  const input = document.getElementById("promptInput").value.trim();
  const loading = document.getElementById("loading");

  if (input === "") {
    return;
  }

  // Hide welcome message and about AI content
  document.getElementById("welcome-message").style.display = "none";
  document.getElementById("about-ai-content").style.display = "none";

  // Add user message to conversation
  messages.push({ role: "user", content: input });
  renderConversation();

  // Clear input field
  document.getElementById("promptInput").value = "";

  // Show loading indicator
  loading.style.display = "block";

  // API call
  const formData = new FormData();
  const messagesJson = JSON.stringify(messages);
  console.log("Sending messages:", messagesJson);
  console.log("Encoded messages:", encodeURIComponent(messagesJson)); // Log encoded JSON
  formData.append("messages", messagesJson);

  const url = "http://localhost/LukiAI/backend.php";
  console.log("Fetching URL:", url);
  fetch(url, {
    method: "POST",
    body: formData,
    headers: {
      Accept: "application/json",
    },
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      // Clone response to allow multiple reads
      return response
        .clone()
        .text()
        .then((text) => ({ response, text }));
    })
    .then(({ response, text }) => {
      console.log("Raw server response:", text); // Log raw response for debugging
      return response.json().catch((e) => {
        console.error("JSON parsing failed:", e.message, "Raw response:", text);
        throw new Error(`JSON parsing failed: ${e.message}`);
      });
    })
    .then((data) => {
      loading.style.display = "none";
      if (data.success) {
        const aiMessage = { role: "assistant", content: data.data.text };
        messages.push(aiMessage);
        renderConversation();
        saveSessionToLocalStorage();
      } else {
        console.error("API Error:", data.error);
        alert("Error: " + data.error);
      }
    })
    .catch((error) => {
      loading.style.display = "none";
      console.error("Fetch Error:", error.message);
      alert("Terjadi kesalahan: " + error.message);
    });
}

// Render conversation
function renderConversation() {
  const container = document.getElementById("conversation-container");

  if (messages.length === 0) {
    document.getElementById("welcome-message").style.display = "flex";
    document.getElementById("about-ai-content").style.display = "none";
    container.innerHTML = "";
    return;
  }

  document.getElementById("welcome-message").style.display = "none";
  document.getElementById("about-ai-content").style.display = "none";

  let html = "";

  try {
    messages.forEach((message, index) => {
      let formattedContent = message.content
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>")
        .replace(/```([^`]+)```/g, "<pre><code>$1</code></pre>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\n{2,}/g, "<br>")
        .replace(/\n/g, "<br>");

      const isUser = message.role === "user";
      const messageType = isUser ? "user-message" : "ai-message";
      const iconType = isUser ? "user-icon" : "ai-icon";
      const iconSvg = isUser
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4zm-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664h10z"/></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/><path d="M10.97 4.97a.235.235 0 0 0-.02.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-1.071-1.05z"/></svg>';

      console.log("Rendering SVG for", isUser ? "User" : "AI", iconSvg); // Debug SVG

      const copyButton = !isUser
        ? `<div class="message-actions">
                    <button class="copy-button" data-message-index="${index}" onclick="copyToClipboard(${index}, this)">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/>
                            <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/>
                        </svg>
                        Salin
                    </button>
                </div>`
        : "";

      html += `
                <div class="message-wrapper ${messageType}">
                    <div class="message">
                        <div class="message-header">
                            <div class="${iconType}">
                                ${iconSvg}
                            </div>
                            <span>${isUser ? "Anda" : "Luki AI"}</span>
                        </div>
                        <div class="message-content">
                            ${formattedContent}
                        </div>
                        ${copyButton}
                    </div>
                </div>
            `;
    });

    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
  } catch (e) {
    console.error("Error rendering conversation:", e.message);
    alert("Gagal merender percakapan: " + e.message);
  }
}

// Copy message to clipboard
function copyToClipboard(index, button) {
  console.log("Attempting to copy message at index:", index);
  if (!messages[index] || messages[index].role !== "assistant") {
    console.error("Invalid message index or not an AI message:", index);
    alert("Gagal menyalin: Pesan tidak valid.");
    return;
  }

  let rawText = messages[index].content;

  rawText = rawText
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/```([^`]+)```/g, "$1")
    .replace(/`([^`]+)`/g, "$1");

  console.log("Text to copy:", rawText);

  navigator.clipboard
    .writeText(rawText)
    .then(() => {
      console.log("Text copied successfully");
      const originalText = button.innerHTML;

      button.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 0 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
            </svg>
            Tersalin!
        `;

      setTimeout(() => {
        button.innerHTML = originalText;
      }, 2000);
    })
    .catch((err) => {
      console.error("Clipboard copy failed:", err.message);
      alert("Gagal menyalin teks: " + err.message);
    });
}

// Save session to localStorage
function saveSessionToLocalStorage() {
  if (messages.length > 0) {
    let history = JSON.parse(localStorage.getItem("chat_history") || "[]");

    const existingIndex = history.findIndex(
      (session) => session.timestamp === sessionStartTime
    );

    if (existingIndex >= 0) {
      history[existingIndex].messages = messages;
      if (!history[existingIndex].name) {
        history[existingIndex].name =
          messages[0].content.slice(0, 30) +
          (messages[0].content.length > 30 ? "..." : "");
      }
    } else {
      history.push({
        timestamp: sessionStartTime,
        messages: messages,
        name:
          messages[0].content.slice(0, 30) +
          (messages[0].content.length > 30 ? "..." : ""),
      });
    }

    localStorage.setItem("chat_history", JSON.stringify(history));
    loadHistoryList();
  }
}

// Load history list
function loadHistoryList() {
  const listContainer = document.getElementById("sessionList");
  const history = JSON.parse(localStorage.getItem("chat_history") || "[]");

  if (history.length === 0) {
    listContainer.innerHTML =
      "<p style='padding: 10px; color: rgba(255,255,255,0.5); font-size: 14px;'>Tidak ada riwayat percakapan.</p>";
    return;
  }

  history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  listContainer.innerHTML = "";

  history.forEach((session, index) => {
    const label =
      session.name ||
      session.messages[0]?.content.slice(0, 25) +
        (session.messages[0]?.content.length > 25 ? "..." : "") ||
      `Sesi ${index + 1}`;

    const date = new Date(session.timestamp);
    const formattedDate = `${date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    })}`;

    const historyItem = document.createElement("div");
    historyItem.className = "history-item";
    historyItem.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"/>
            </svg>
            <span style="flex-grow: 1; overflow: hidden; text-overflow: ellipsis;">${label}</span>
            <small style="color: rgba(255,255,255,0.5); font-size: 12px; margin-right: 8px;">${formattedDate}</small>
            <svg class="edit-session" onclick="showRenameDialog(${index})" style="cursor: pointer;" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l10-10zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325z"/>
            </svg>
            <svg class="delete-session" onclick="deleteSession(${index})" style="cursor: pointer;" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                <path d="M2.5 1a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1H3v9a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V4h.5a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1H2.5zm3 4a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-1 0v-7a.5.5 0 0 1 .5-.5zM8 5a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-1 0v-7A.5.5 0 0 1 8 5zm3 .5v7a.5.5 0 0 1-1 0v-7a.5.5 0 0 1 1 0z"/>
            </svg>
        `;
    historyItem.querySelector("span").onclick = () => loadConversation(index);

    listContainer.appendChild(historyItem);
  });
}

// Load conversation from history
function loadConversation(index) {
  const history = JSON.parse(localStorage.getItem("chat_history") || "[]");
  history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (history[index]) {
    messages = [...history[index].messages];
    sessionStartTime = history[index].timestamp;
    currentSessionIndex = index;
    renderConversation();

    if (window.innerWidth <= 768) {
      toggleSidebar();
    }
  }
}

// Create new conversation
function newConversation() {
  if (messages.length > 0) {
    saveSessionToLocalStorage();
  }

  messages = [];
  sessionStartTime = new Date().toISOString();
  currentSessionIndex = -1;
  renderConversation();

  if (window.innerWidth <= 768) {
    toggleSidebar();
  }

  document.getElementById("promptInput").focus();
}

// Delete session
function deleteSession(index) {
  if (confirm("Yakin ingin menghapus percakapan ini?")) {
    let history = JSON.parse(localStorage.getItem("chat_history") || "[]");
    history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    history.splice(index, 1);
    localStorage.setItem("chat_history", JSON.stringify(history));

    if (currentSessionIndex === index) {
      messages = [];
      sessionStartTime = new Date().toISOString();
      currentSessionIndex = -1;
      renderConversation();
    }

    loadHistoryList();
  }
}

// Show rename dialog
function showRenameDialog(index) {
  currentSessionIndex = index;
  const history = JSON.parse(localStorage.getItem("chat_history") || "[]");
  history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const currentName = history[index]?.name || "";
  document.getElementById("rename-input").value = currentName;
  document.getElementById("rename-dialog").style.display = "flex";
}

// Close rename dialog
function closeRenameDialog() {
  document.getElementById("rename-dialog").style.display = "none";
  document.getElementById("rename-input").value = "";
}

// Save new session name
function saveNewSessionName() {
  const newName = document.getElementById("rename-input").value.trim();
  if (newName && currentSessionIndex >= 0) {
    let history = JSON.parse(localStorage.getItem("chat_history") || "[]");
    history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (history[currentSessionIndex]) {
      history[currentSessionIndex].name = newName;
      localStorage.setItem("chat_history", JSON.stringify(history));
      loadHistoryList();
    }
  }
  closeRenameDialog();
}

// Toggle between light and dark theme
function toggleTheme() {
  isDarkMode = !isDarkMode;

  if (isDarkMode) {
    document.body.classList.add("dark-mode");
    document.body.classList.remove("light-mode");
    document.getElementById("theme-toggle").querySelector("span").textContent =
      "Mode terang";
    document.getElementById("dark-icon").style.display = "block";
    document.getElementById("light-icon").style.display = "none";
  } else {
    document.body.classList.add("light-mode");
    document.body.classList.remove("dark-mode");
    document.getElementById("theme-toggle").querySelector("span").textContent =
      "Mode gelap";
    document.getElementById("dark-icon").style.display = "none";
    document.getElementById("light-icon").style.display = "block";
  }
}

// Save session before page unload
window.addEventListener("beforeunload", function () {
  if (messages.length > 0) {
    saveSessionToLocalStorage();
  }
});

// Make copyToClipboard function globally available
window.copyToClipboard = copyToClipboard;
