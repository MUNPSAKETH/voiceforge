(() => {
  const API = (window.VOICEFORGE_API || "").replace(/\/+$/, "");
  const $ = (id) => document.getElementById(id);
  const messagesEl = $("messages");
  const history = [];
  let recognition = null;
  let listening = false;
  let voiceSession = false;
  let speaking = false;
  let busy = false;

  const configured = API.startsWith("https://") && !API.includes("YOUR-WORKER");
  $("connectionLabel").textContent = configured ? "Cloud backend configured" : "Backend URL required";
  $("connectionLabel").previousElementSibling.style.background = configured ? "#48d7a0" : "#f0b45c";

  function setState(main, hint, pill) {
    $("voiceState").textContent = main;
    $("voiceHint").textContent = hint;
    $("sessionStatus").textContent = pill;
  }
  function addMessage(role, text) {
    $("emptyState")?.remove();
    const item = document.createElement("div");
    item.className = `message ${role}`;
    const who = document.createElement("div");
    who.className = "message-role";
    who.textContent = role === "user" ? "YOU" : "VOICEFORGE";
    const body = document.createElement("div");
    body.className = "message-body";
    body.textContent = text;
    item.append(who, body);
    messagesEl.appendChild(item);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function getRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const r = new SR();
    r.lang = $("language").value;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onstart = () => {
      listening = true;
      setState("Listening…", "Speak now. The assistant will respond when you pause.", "LISTENING");
      $("micButton").classList.add("active");
    };
    r.onresult = (event) => {
      let finalText = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += t;
        else interim += t;
      }
      if (interim) $("voiceHint").textContent = `Hearing: ${interim}`;
      if (finalText.trim()) handleUser(finalText.trim(), true);
    };
    r.onerror = (event) => {
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setState("Microphone issue", `Speech recognition: ${event.error}`, "ERROR");
      }
    };
    r.onend = () => {
      listening = false;
      $("micButton").classList.remove("active");
      if (voiceSession && !busy && !speaking) restartListening();
    };
    return r;
  }
  function restartListening() {
    if (!voiceSession || busy || speaking || listening) return;
    try {
      recognition = getRecognition();
      if (!recognition) {
        setState("Voice unavailable", "Use Chrome or Edge, or type in the message box.", "UNAVAILABLE");
        return;
      }
      recognition.start();
    } catch (_) {
      setTimeout(() => {
        if (voiceSession && !listening && !busy && !speaking) restartListening();
      }, 700);
    }
  }
  async function handleUser(text, fromVoice = false) {
    if (!text || busy) return;
    if (!configured) {
      addMessage("user", text);
      addMessage("assistant", "Backend is not configured yet. Add your Vercel backend URL in config.js.");
      return;
    }
    addMessage("user", text);
    history.push({ role: "user", content: text });
    if (history.length > 16) history.splice(0, history.length - 16);
    busy = true;
    setState("Thinking…", "Sending your message to the AI.", "PROCESSING");
    try {
      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
      const answer = (data.reply || "").trim();
      if (!answer) throw new Error("The AI returned an empty response.");
      history.push({ role: "assistant", content: answer });
      addMessage("assistant", answer);
      if (fromVoice || voiceSession) speak(answer);
      else setState("Response ready", "Send another message or start a voice session.", "READY");
    } catch (err) {
      addMessage("assistant", `Error: ${err.message}`);
      history.pop();
      setState("Request failed", "Check your Vercel backend URL, Groq key and service limits.", "ERROR");
    } finally {
      busy = false;
      if (voiceSession && !speaking) restartListening();
    }
  }
  function speak(text) {
    if (!("speechSynthesis" in window)) {
      setState("Reply ready", "Speech playback is not supported by this browser.", "READY");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const selected = $("voiceSelect").value;
    const voice = speechSynthesis.getVoices().find(v => v.name === selected);
    if (voice) utterance.voice = voice;
    utterance.lang = $("language").value;
    utterance.rate = 1;
    utterance.onstart = () => {
      speaking = true;
      setState("Speaking…", "The assistant is replying. Listening resumes afterwards.", "SPEAKING");
    };
    utterance.onend = () => {
      speaking = false;
      if (voiceSession) restartListening();
      else setState("Response ready", "You can continue by typing or starting voice.", "READY");
    };
    utterance.onerror = () => {
      speaking = false;
      if (voiceSession) restartListening();
    };
    speechSynthesis.speak(utterance);
  }
  function startSession() {
    if (!configured) {
      setState("Backend not configured", "Set the Vercel backend URL in config.js first.", "SETUP");
      return;
    }
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) {
      setState("Voice unavailable", "Open this Space in current Chrome or Edge. You can still type.", "UNAVAILABLE");
      return;
    }
    voiceSession = true;
    $("startButton").disabled = true;
    $("stopButton").disabled = false;
    restartListening();
  }
  function stopSession() {
    voiceSession = false;
    listening = false;
    if (recognition) { try { recognition.stop(); } catch (_) {} }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    speaking = false;
    $("startButton").disabled = false;
    $("stopButton").disabled = true;
    $("micButton").classList.remove("active");
    setState("Session ended", "Press start conversation whenever you're ready.", "STANDBY");
  }
  $("startButton").addEventListener("click", startSession);
  $("micButton").addEventListener("click", () => voiceSession ? stopSession() : startSession());
  $("stopButton").addEventListener("click", stopSession);
  $("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("messageInput");
    const value = input.value.trim();
    if (!value || busy) return;
    input.value = "";
    handleUser(value, false);
  });
  $("clearButton").addEventListener("click", () => {
    history.length = 0;
    messagesEl.innerHTML = '<div class="empty-state" id="emptyState"><div class="empty-icon">✳</div><b>Your conversation starts here</b><span>Type a message or start a voice session.</span></div>';
  });
  $("language").addEventListener("change", () => {
    if (voiceSession) { stopSession(); startSession(); }
  });
  function populateVoices() {
    const select = $("voiceSelect");
    const current = select.value;
    select.innerHTML = '<option value="">System default</option>';
    speechSynthesis.getVoices().forEach(v => {
      const o = document.createElement("option");
      o.value = v.name; o.textContent = `${v.name} (${v.lang})`;
      select.appendChild(o);
    });
    select.value = current;
  }
  if ("speechSynthesis" in window) {
    populateVoices();
    speechSynthesis.onvoiceschanged = populateVoices;
  }
})();