// === Basic Password System (client-side) ===
const INITIAL_PASSWORD = "y@sir1w66";
const loginScreen = document.getElementById("login-screen");
const appScreen = document.getElementById("app-screen");
const passwordInput = document.getElementById("password-input");
const loginBtn = document.getElementById("login-btn");
const loginError = document.getElementById("login-error");
const logoutBtn = document.getElementById("logout-btn");

const currentPassInput = document.getElementById("current-password");
const newPassInput = document.getElementById("new-password");
const changePassBtn = document.getElementById("change-password-btn");
const passwordChangeMsg = document.getElementById("password-change-msg");

const textInput = document.getElementById("text-input");
const langSelect = document.getElementById("lang-select");
const voiceStyle = document.getElementById("voice-style");
const generateBtn = document.getElementById("generate-btn");
const downloadBtn = document.getElementById("download-btn");
const audioPlayer = document.getElementById("audio-player");

const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history-btn");
const exportHistoryBtn = document.getElementById("export-history");

const emailPassBtn = document.getElementById("email-pass-btn");
const emailHistoryBtn = document.getElementById("email-history-btn");
const mailtoPass = document.getElementById("mailto-pass");
const mailtoHistory = document.getElementById("mailto-history");

const emailToInput = document.getElementById("email-to");
const emailServiceInput = document.getElementById("emailjs-service");
const emailTemplateInput = document.getElementById("emailjs-template");
const emailKeyInput = document.getElementById("emailjs-key");

let currentPassword = localStorage.getItem("tts_password") || INITIAL_PASSWORD;

// init EmailJS if configured
function initEmailJS() {
  const pubKey = emailKeyInput.value.trim();
  if (pubKey && window.emailjs) {
    try { emailjs.init(pubKey); } catch(e) {}
  }
}

function showLogin() {
  loginScreen.classList.remove("hidden");
  appScreen.classList.add("hidden");
  passwordInput.value = "";
  loginError.textContent = "";
}
function showApp() {
  loginScreen.classList.add("hidden");
  appScreen.classList.remove("hidden");
  renderHistory();
  initEmailJS();
}

function checkPassword(pass) { return pass === currentPassword; }

loginBtn.addEventListener("click", () => {
  if (checkPassword(passwordInput.value.trim())) {
    showApp();
  } else {
    loginError.textContent = "غلط پاس ورڈ!";
  }
});

logoutBtn.addEventListener("click", () => {
  showLogin();
});

changePassBtn.addEventListener("click", () => {
  const curr = currentPassInput.value.trim();
  const next = newPassInput.value.trim();
  passwordChangeMsg.textContent = "";
  if (!checkPassword(curr)) {
    passwordChangeMsg.textContent = "موجودہ پاس ورڈ درست نہیں";
    return;
  }
  if (next.length < 4) {
    passwordChangeMsg.textContent = "نیا پاس ورڈ کم از کم 4 حرف کا ہونا چاہیے";
    return;
  }
  currentPassword = next;
  localStorage.setItem("tts_password", next);
  passwordChangeMsg.textContent = "پاس ورڈ تبدیل ہوگیا ✅";
  currentPassInput.value = "";
  newPassInput.value = "";
});

// === History ===
function getHistory() {
  return JSON.parse(localStorage.getItem("tts_history") || "[]");
}
function setHistory(arr) {
  localStorage.setItem("tts_history", JSON.stringify(arr));
}
function addToHistory(text) {
  let history = getHistory();
  if (!history.includes(text)) {
    history.unshift(text);
    if (history.length > 50) history.pop();
    setHistory(history);
  }
  renderHistory();
}
function renderHistory() {
  const history = getHistory();
  historyList.innerHTML = "";
  history.forEach((t) => {
    const li = document.createElement("li");
    li.textContent = t;
    li.addEventListener("click", () => (textInput.value = t));
    historyList.appendChild(li);
  });
}
clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem("tts_history");
  renderHistory();
});
exportHistoryBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(getHistory(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "tts_history.json"; a.click();
  URL.revokeObjectURL(url);
});

// === TTS via Google Translate (unofficial) + WebAudio effects ===
function translateTTSUrl(text, lang) {
  const base = "https://translate.google.com/translate_tts";
  const params = new URLSearchParams({
    ie: "UTF-8",
    q: text,
    tl: lang || "en",
    client: "tw-ob"
  });
  return `${base}?${params.toString()}`;
}

// Apply effects once audio element loads (playbackRate, echo via delay, robot via detune-like trick)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let sourceNode = null, gainNode = null, delayNode = null;

function stopNodes() {
  try {
    if (sourceNode) sourceNode.disconnect();
    if (gainNode) gainNode.disconnect();
    if (delayNode) delayNode.disconnect();
  } catch (e) {}
  sourceNode = null; gainNode = null; delayNode = null;
}

function applyEffects(mediaElement, style) {
  stopNodes();
  const track = audioCtx.createMediaElementSource(mediaElement);
  gainNode = audioCtx.createGain();
  delayNode = audioCtx.createDelay(5.0);

  // defaults
  mediaElement.playbackRate = 1.0;
  delayNode.delayTime.value = 0.0;
  gainNode.gain.value = 1.0;

  switch(style) {
    case "deep":
      mediaElement.playbackRate = 0.88; // deeper
      break;
    case "female":
      mediaElement.playbackRate = 1.05;
      break;
    case "tom":
      mediaElement.playbackRate = 1.25;
      break;
    case "chipmunk":
      mediaElement.playbackRate = 1.35;
      break;
    case "robot":
      // crude 'robot' via very short echo
      delayNode.delayTime.value = 0.04;
      break;
    case "echo":
      delayNode.delayTime.value = 0.22;
      break;
    default: // male normal
      mediaElement.playbackRate = 1.0;
  }

  track.connect(delayNode);
  delayNode.connect(gainNode);
  gainNode.connect(audioCtx.destination);
}

// Generate and play
generateBtn.addEventListener("click", async () => {
  const text = textInput.value.trim();
  if (!text) { alert("براہ کرم ٹیکسٹ لکھیں"); return; }

  const lang = langSelect.value || "ur";
  const url = translateTTSUrl(text, lang);

  // Set up audio
  audioPlayer.src = url;
  audioPlayer.classList.remove("hidden");
  applyEffects(audioPlayer, voiceStyle.value);

  try {
    await audioPlayer.play();
  } catch (e) {
    // some browsers need user interaction; ignore
  }
  addToHistory(text);

  // Enable download (may be blocked by CORS on some networks)
  downloadBtn.disabled = false;
  downloadBtn.onclick = async () => {
    try {
      const resp = await fetch(url);
      const blob = await resp.blob(); // may fail due to CORS
      const a = document.createElement("a");
      const dlUrl = URL.createObjectURL(blob);
      a.href = dlUrl;
      a.download = "voice.mp3";
      document.body.appendChild(a);
      a.click(); a.remove();
      URL.revokeObjectURL(dlUrl);
    } catch (e) {
      // Fallback: open audio in new tab so user can save
      window.open(url, "_blank");
    }
  };
});

// === Email backup helpers ===
function sendEmail(subject, message) {
  const to = (emailToInput.value || "").trim();
  if (!to) { alert("ای میل ایڈریس درج کریں"); return; }

  const service = emailServiceInput.value.trim();
  const template = emailTemplateInput.value.trim();
  const pubKey = emailKeyInput.value.trim();

  // If EmailJS configured, send via API
  if (service && template && pubKey && window.emailjs) {
    initEmailJS();
    return emailjs.send(service, template, { to_email: to, subject, message })
      .then(() => alert("ای میل بھیج دی گئی ✅"))
      .catch(() => alert("EmailJS سے ای میل نہیں بھیج سکا — MailTo استعمال کریں"));
  }

  // Fallback: mailto
  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  window.location.href = mailto;
}

emailPassBtn.addEventListener("click", () => {
  const subject = "Voice Studio Password Backup";
  const message = `Current password: ${currentPassword}`;
  sendEmail(subject, message);
});

emailHistoryBtn?.addEventListener("click", () => {
  const subject = "Voice Studio Lyrics History Backup";
  const message = JSON.stringify(getHistory(), null, 2);
  sendEmail(subject, message);
});

// Setup mailto links (visible as fallback)
function refreshMailtoLinks() {
  const to = (emailToInput.value || "").trim();
  mailtoPass.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent("Password Backup")}&body=${encodeURIComponent("Password: " + currentPassword)}`;
  mailtoHistory.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent("Lyrics History Backup")}&body=${encodeURIComponent(JSON.stringify(getHistory(), null, 2))}`;
}
emailToInput.addEventListener("input", refreshMailtoLinks);
refreshMailtoLinks();

// Start
showLogin();
