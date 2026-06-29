(function () {
  "use strict";

  function initAiChat() {
    const chatRoot = document.getElementById("ai-chat");
    const backdrop = document.getElementById("ai-chat-backdrop");
    const panel = document.getElementById("ai-chat-panel");
    const toggle = document.getElementById("ai-chat-toggle");
    const closeBtn = document.getElementById("ai-chat-close");
    const form = document.getElementById("ai-chat-form");
    const input = document.getElementById("ai-chat-input");
    const sendBtn = document.getElementById("ai-chat-send");
    const messagesEl = document.getElementById("ai-chat-messages");
    const optionsEl = document.getElementById("ai-chat-options");
    const modeHintEl = document.getElementById("ai-chat-mode-hint");

    if (!chatRoot || !panel || !toggle || !form || !input || !messagesEl) return;

    if (chatRoot.parentElement !== document.body) {
      document.body.appendChild(chatRoot);
    }
    if (toggle.parentElement !== document.body) {
      document.body.appendChild(toggle);
    }

    const API_URL = "pegie-ai/ask.php";
    const PLACEHOLDERS = {
      portfolio: "Ask about Pegie's experience, skills, or contact info…",
      general: "Ask a general question (accounting, bookkeeping, tools…)…",
    };
    const MODE_HINTS = {
      portfolio: "About Pegie — ask about Pegie's background, work, education, skills, or how to reach her.",
      general: "General Questions — ask about accounting, bookkeeping, BIR, Xero, QuickBooks, or related topics.",
    };

    const history = [];
    let currentMode = "portfolio";
    let isOpen = false;
    let isLoading = false;

    function setBackdrop(visible) {
      if (!backdrop) return;
      backdrop.hidden = !visible;
      backdrop.setAttribute("aria-hidden", String(!visible));
    }

    function openChat() {
      isOpen = true;
      panel.hidden = false;
      panel.removeAttribute("hidden");
      panel.setAttribute("aria-hidden", "false");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close PEGIE AI");
      chatRoot.classList.add("is-open");
      document.body.classList.add("has-ai-chat-open");
      if (isMobileChat()) setBackdrop(true);
      syncMobileViewport();
      window.setTimeout(() => input.focus(), 300);
    }

    function closeChat() {
      isOpen = false;
      panel.hidden = true;
      panel.setAttribute("hidden", "");
      panel.setAttribute("aria-hidden", "true");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open PEGIE AI");
      chatRoot.classList.remove("is-open");
      document.body.classList.remove("has-ai-chat-open");
      setBackdrop(false);
      panel.style.height = "";
      panel.style.top = "";
    }

    function isMobileChat() {
      return window.matchMedia("(max-width: 720px)").matches;
    }

    function syncMobileViewport() {
      if (!isOpen || !isMobileChat()) {
        panel.style.height = "";
        panel.style.top = "";
        return;
      }

      const vv = window.visualViewport;
      if (!vv) return;

      panel.style.height = `${vv.height}px`;
      panel.style.top = `${vv.offsetTop}px`;
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncMobileViewport);
      window.visualViewport.addEventListener("scroll", syncMobileViewport);
    }

    window.addEventListener("resize", syncMobileViewport);

    function handleToggle() {
      if (isOpen) closeChat();
      else openChat();
    }

    toggle.addEventListener("click", handleToggle);

    if (closeBtn) {
      closeBtn.addEventListener("click", closeChat);
    }

    if (backdrop) {
      backdrop.addEventListener("click", closeChat);
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen) closeChat();
    });

    function escapeHtml(text) {
      return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function formatMessage(text) {
      return escapeHtml(text)
        .replace(/\n/g, "<br>")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    }

    function appendMessage(role, text) {
      const wrap = document.createElement("div");
      wrap.className = `ai-chat__message ai-chat__message--${role === "user" ? "user" : "bot"}`;
      wrap.innerHTML = `<p>${formatMessage(text)}</p>`;
      messagesEl.appendChild(wrap);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return wrap;
    }

    function setMode(mode) {
      if (!PLACEHOLDERS[mode] || mode === currentMode) return;

      currentMode = mode;
      input.placeholder = PLACEHOLDERS[mode];

      if (modeHintEl) {
        modeHintEl.textContent = MODE_HINTS[mode];
      }

      if (optionsEl) {
        optionsEl.querySelectorAll(".ai-chat__option").forEach((btn) => {
          const active = btn.dataset.mode === mode;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        });
      }
    }

    if (optionsEl) {
      optionsEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".ai-chat__option");
        if (!btn || isLoading) return;
        setMode(btn.dataset.mode);
        input.focus();
      });
    }

    function setLoading(active) {
      isLoading = active;
      sendBtn.disabled = active;
      input.disabled = active;
      chatRoot.classList.toggle("is-loading", active);
      if (optionsEl) {
        optionsEl.querySelectorAll(".ai-chat__option").forEach((btn) => {
          btn.disabled = active;
        });
      }
    }

    function autoResizeInput() {
      const maxHeight = 120;
      input.style.height = "auto";
      const nextHeight = Math.min(input.scrollHeight, maxHeight);
      input.style.height = `${nextHeight}px`;
      input.style.overflowY = input.scrollHeight > maxHeight ? "auto" : "hidden";
    }

    input.addEventListener("input", autoResizeInput);
    autoResizeInput();

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
      }
    });

    async function sendMessage(message) {
      appendMessage("user", message);
      setLoading(true);

      const typingEl = document.createElement("div");
      typingEl.className = "ai-chat__message ai-chat__message--bot ai-chat__message--typing";
      typingEl.innerHTML = "<p><span></span><span></span><span></span></p>";
      messagesEl.appendChild(typingEl);
      messagesEl.scrollTop = messagesEl.scrollHeight;

      try {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, history, mode: currentMode }),
        });

        const data = await res.json().catch(() => ({}));

        typingEl.remove();

        if (!res.ok) {
          throw new Error(data.error || "Something went wrong. Please try again.");
        }

        const reply = (data.reply || "").trim();
        if (!reply) throw new Error("Empty response from assistant.");

        history.push({ role: "user", content: message });
        history.push({ role: "assistant", content: reply });
        if (history.length > 20) history.splice(0, history.length - 20);

        appendMessage("bot", reply);
      } catch (err) {
        typingEl.remove();
        appendMessage(
          "bot",
          err.message || "Sorry, I could not respond right now. Please email pegieperez@gmail.com instead."
        );
      } finally {
        setLoading(false);
        input.focus();
      }
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isLoading) return;

      const message = input.value.trim();
      if (!message) return;

      input.value = "";
      autoResizeInput();
      await sendMessage(message);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAiChat);
  } else {
    initAiChat();
  }
})();
