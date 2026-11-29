import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  set,
  update,
  remove,
  onValue,
  runTransaction
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-database.js";

// --- Firebase Config ---
const firebaseConfig = {
  apiKey: "AIzaSyDRa539Q0SpL5REPOU-Go8P1fceRMWG3bs",
  authDomain: "farewell-9f4d8.firebaseapp.com",
  databaseURL: "https://farewell-9f4d8-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "farewell-9f4d8",
  storageBucket: "farewell-9f4d8.firebasestorage.app",
  messagingSenderId: "1099311861946",
  appId: "1:1099311861946:web:539754e6012c1a8f27b283",
  measurementId: "G-C02XYHKP61"
};

const CLASS_11_GENERIC_KEY = "HOLA-ARMY";
const VC_ACCESS_KEY = "VC-DESK-2026";
const LOGO_ASSET_PATH = "./assets/logo.jpg?v=6";
const HOME_BANNER_PATH = "./assets/kvs-banner.jpg?v=6";

// --- HTML Escape Helper ---
function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// --- WhatsApp-Style IST Day Label & Copy Helper ---
function getIstDayKey(ms) {
  return new Date(ms || Date.now()).toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata"
  });
}

function formatWhatsAppDateLabel(ms) {
  const targetKey = getIstDayKey(ms);
  const todayKey = getIstDayKey(Date.now());
  const yesterdayKey = getIstDayKey(Date.now() - 86400000);

  if (targetKey === todayKey) return "Today";
  if (targetKey === yesterdayKey) return "Yesterday";

  return new Date(ms || Date.now()).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

async function copyTextToClipboard(text) {
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast("Message copied.");
  } catch (_) {
    showToast("Could not copy message.");
  }
}

// --- Shared Low-Storage Image Compression Helper ---
function compressClipboardImage(file, maxSide = 520, quality = 0.62) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// --- Real-Time IST Analog Watch & Digital Clock ---
function tickIstAnalogWatch() {
  try {
    const now = new Date();
    const istDate = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

    const hours = istDate.getHours();
    const minutes = istDate.getMinutes();
    const seconds = istDate.getSeconds();

    const hourHand = document.getElementById("hourHand");
    const minuteHand = document.getElementById("minuteHand");
    const secondHand = document.getElementById("secondHand");
    const istDigitalTime = document.getElementById("istDigitalTime");
    const istDateText = document.getElementById("istDateText");

    if (secondHand) secondHand.style.transform = `rotate(${seconds * 6}deg)`;
    if (minuteHand) minuteHand.style.transform = `rotate(${minutes * 6 + seconds * 0.1}deg)`;
    if (hourHand) hourHand.style.transform = `rotate(${((hours % 12) + minutes / 60) * 30}deg)`;

    if (istDigitalTime) {
      const hStr = String(hours).padStart(2, "0");
      const mStr = String(minutes).padStart(2, "0");
      const sStr = String(seconds).padStart(2, "0");
      istDigitalTime.textContent = `${hStr}:${mStr}:${sStr} IST`;
    }

    if (istDateText) {
      istDateText.textContent = now.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    }
  } catch (err) {
    console.error("IST clock error:", err);
  }
}

tickIstAnalogWatch();
setInterval(tickIstAnalogWatch, 1000);

// --- Sync Logo, Brand Title & Home Banner ---
const tabIconEl = document.getElementById("tabIcon");
const headerLogoImg = document.getElementById("headerLogoImg");
const headerBrandTitle = document.getElementById("headerBrandTitle");
const secHomeEl = document.getElementById("sec-home");

if (tabIconEl) tabIconEl.href = LOGO_ASSET_PATH;
if (headerLogoImg) {
  headerLogoImg.src = LOGO_ASSET_PATH;
  headerLogoImg.addEventListener("error", () => {
    headerLogoImg.classList.add("is-hidden");
  });
}
if (headerBrandTitle) {
  headerBrandTitle.textContent = "SenDo";
  headerBrandTitle.classList.remove("is-hidden");
}
if (secHomeEl) {
  secHomeEl.style.backgroundImage = `linear-gradient(rgba(15, 23, 42, 0.16), rgba(15, 23, 42, 0.24)), url("${HOME_BANNER_PATH}")`;
  secHomeEl.style.backgroundPosition = "center";
  secHomeEl.style.backgroundSize = "cover";
  secHomeEl.style.backgroundRepeat = "no-repeat";
}

// --- Device Push Notifications + Toast Helper ---
const enableNotifyBtn = document.getElementById("enableNotifyBtn");
const toastBanner = document.getElementById("toastBanner");
let toastTimer = null;

function showToast(text) {
  if (!toastBanner) return;
  toastBanner.textContent = text;
  toastBanner.classList.remove("is-hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBanner.classList.add("is-hidden"), 4000);
}

function updateNotifyButtonLabel() {
  if (!enableNotifyBtn) return;
  if (!("Notification" in window)) {
    enableNotifyBtn.textContent = "Alerts: In-App";
    return;
  }
  if (Notification.permission === "granted") {
    enableNotifyBtn.textContent = "Alerts: On";
    enableNotifyBtn.classList.add("is-active");
  } else if (Notification.permission === "denied") {
    enableNotifyBtn.textContent = "Alerts: Blocked";
    enableNotifyBtn.classList.remove("is-active");
  } else {
    enableNotifyBtn.textContent = "Enable Alerts";
    enableNotifyBtn.classList.remove("is-active");
  }
}

async function requestDeviceAlerts() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    await Notification.requestPermission();
  }
  updateNotifyButtonLabel();
}

enableNotifyBtn?.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    showToast("Device notifications unsupported here; using in-app alerts.");
    return;
  }
  if (Notification.permission === "granted") {
    showToast("Device notifications are already enabled.");
    return;
  }
  const perm = await Notification.requestPermission();
  updateNotifyButtonLabel();
  showToast(perm === "granted" ? "Device notifications enabled." : "Notifications not allowed.");
});

updateNotifyButtonLabel();

function pushDeviceAlert(title, body, tag) {
  showToast(`${title}: ${body}`);
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, {
        body,
        icon: LOGO_ASSET_PATH,
        tag: tag || undefined
      });
    } catch (_) {}
  }
}

// --- Auto-Upgrade #sec-chat into SenDo Messenger Shell ---
function ensureSenDoChatShell() {
  const secChat = document.getElementById("sec-chat");
  if (!secChat || secChat.querySelector(".sd-chat-shell")) return;

  secChat.innerHTML = `
    <div class="sd-chat-shell">
      <header class="sd-chat-topbar">
        <div>
          <h2 class="ig-h2">SenDo Class 11 Room</h2>
          <span class="sd-chat-sub">Live coordination • Replies, photo pins &amp; instant sync</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span id="chatLockBadge" class="ig-tag ig-tag--grad">Room Open</span>
          <button id="quickRoomToggleBtn" class="ig-pill-btn is-hidden" type="button">Close Room</button>
        </div>
      </header>

      <div id="pinnedImagesBar" class="sd-pinned-strip is-hidden"></div>
      <div id="chatStream" class="sd-canvas" aria-live="polite"></div>

      <div id="chatReplyPreview" class="sd-dock-bar is-hidden">
        <span id="chatReplyLabel" class="ig-muted"></span>
        <button id="clearReplyBtn" class="ig-del-btn" type="button">Cancel</button>
      </div>

      <div id="chatAttachPreview" class="sd-dock-bar is-hidden">
        <span id="chatAttachLabel" class="ig-muted"></span>
        <button id="clearAttachBtn" class="ig-del-btn" type="button">Remove</button>
      </div>

      <form id="chatSendForm" class="sd-composer">
        <input
          id="chatMessageInput"
          type="text"
          maxlength="500"
          placeholder="Message Class 11 or paste a photo (Ctrl/Cmd+V)..."
          autocomplete="off"
        />
        <select id="chatPinDuration" class="ig-pin-select" aria-label="Pin photo timer on send">
          <option value="">No pin</option>
          <option value="3600000">Pin 1h</option>
          <option value="21600000">Pin 6h</option>
          <option value="86400000">Pin 24h</option>
          <option value="604800000">Pin 7d</option>
        </select>
        <button type="submit">Send</button>
      </form>
    </div>
  `;
}

ensureSenDoChatShell();

// --- Session, One-Time Generic Student Lock, Device Log, Boy/Girl Desk Slots & State ---
const STUDENT_STORAGE_KEY = "sendo_student_pass_v1";
const GENERIC_LOCKED_KEY = "sendo_generic_key_used_v1";
const DEVICE_ID_KEY = "sendo_device_id_v1";
const SIDEBAR_STORAGE_KEY = "sendo_sidebar_collapsed_v1";
const VC_BOY_KEY = "sendo_vc_boy_v1";
const VC_GIRL_KEY = "sendo_vc_girl_v1";
const VC_ACTIVE_KIND_KEY = "sendo_vc_active_kind_v1";

let studentPass = JSON.parse(localStorage.getItem(STUDENT_STORAGE_KEY) || "null");
let genericKeyLockedOut = localStorage.getItem(GENERIC_LOCKED_KEY) === "1";

let deviceId = localStorage.getItem(DEVICE_ID_KEY);
if (!deviceId) {
  deviceId = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem(DEVICE_ID_KEY, deviceId);
}

let latestStudentLogins = [];
let myRemoteLoginRecord = null;

let vcProfiles = {
  boy: JSON.parse(localStorage.getItem(VC_BOY_KEY) || "null"),
  girl: JSON.parse(localStorage.getItem(VC_GIRL_KEY) || "null")
};
let activeVcKind = localStorage.getItem(VC_ACTIVE_KIND_KEY) || "";

let activeCategory = "All";
let latestPitches = [];
let latestPolls = [];
let latestMessages = [];
let pendingChatImage = "";
let pendingPollImage = "";
let pendingReplyTo = null;
let seenMessageIds = null;
let lastNotifiedClockKey = "";
let lastNotifiedNotice = "";

let latestState = {
  practiceClock: {
    title: "No practice session scheduled yet",
    meta: "Set by Desk",
    targetIso: ""
  },
  pinnedNotice:
    "No pinned notice yet. Enter the Class 11 generic key with your name and class/section to pitch acts, vote, and chat.",
  chatLocked: false
};

function isClass11Verified() {
  return Boolean(studentPass?.verified && studentPass?.name && studentPass?.classSection);
}

function hasVcPowers() {
  return Boolean(activeVcKind && vcProfiles[activeVcKind]?.name);
}

function canParticipate() {
  return Boolean(isClass11Verified() || hasVcPowers());
}

function getCurrentActor() {
  if (hasVcPowers()) {
    return {
      name: vcProfiles[activeVcKind].name,
      classSection: studentPass?.classSection || "XI",
      roleKind: activeVcKind
    };
  }
  return {
    name: studentPass?.name || "Class 11",
    classSection: studentPass?.classSection || "XI",
    roleKind: "student"
  };
}

function renderColoredName(name, roleKind = "student") {
  const safeName = escapeHtml(name || "Class 11");
  if (roleKind === "boy") {
    return `<span class="ig-name-tag ig-name-tag--boy">${safeName}</span>`;
  }
  if (roleKind === "girl") {
    return `<span class="ig-name-tag ig-name-tag--girl">${safeName}</span>`;
  }
  return `<span class="ig-name-tag ig-name-tag--student">${safeName}</span>`;
}

// --- Navigation & Sidebar ---
const sidebarToggle = document.getElementById("sidebarToggle");
const views = document.querySelectorAll(".view");
const navItems = document.querySelectorAll(".ig-nav-item");
const mobItems = document.querySelectorAll(".ig-mob-btn");
const sectionTriggers = document.querySelectorAll("[data-section]");

function switchSection(name) {
  views.forEach((v) => v.classList.toggle("is-active", v.id === `sec-${name}`));
  navItems.forEach((n) => n.classList.toggle("is-active", n.dataset.section === name));
  mobItems.forEach((m) => m.classList.toggle("is-active", m.dataset.section === name));
  document.body.classList.toggle("on-home", name === "home");
  if (history.replaceState) {
    history.replaceState(null, "", `#${name}`);
  }
}

sectionTriggers.forEach((el) => {
  el.addEventListener("click", (e) => {
    if (el.tagName === "A") e.preventDefault();
    switchSection(el.dataset.section);
  });
});

function applySidebarState(collapsed) {
  document.body.classList.toggle("sidebar-collapsed", collapsed);
  if (sidebarToggle) {
    sidebarToggle.textContent = collapsed ? "Show Nav" : "Hide Nav";
    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
  }
  localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
}

sidebarToggle?.addEventListener("click", () => {
  applySidebarState(!document.body.classList.contains("sidebar-collapsed"));
});

applySidebarState(localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1");

const startHash = location.hash.replace("#", "");
if (startHash && document.getElementById(`sec-${startHash}`)) {
  switchSection(startHash);
} else {
  switchSection("home");
}

// --- Pass Modal, One-Time Generic Login Lock, Room Lock & Flexible VC Login/Logout ---
const passStatusBadge = document.getElementById("passStatusBadge");
const openPassBtn = document.getElementById("openPassBtn");
const logoutStudentBtn = document.getElementById("logoutStudentBtn");
const passDialog = document.getElementById("passDialog");
const passForm = document.getElementById("passForm");
const studentNameInput = document.getElementById("studentNameInput");
const studentClassInput = document.getElementById("studentClassInput");
const genericKeyInput = document.getElementById("genericKeyInput");
const quickRoomToggleBtn = document.getElementById("quickRoomToggleBtn");

function openPassModalBlank() {
  if (genericKeyLockedOut && !hasVcPowers() && myRemoteLoginRecord?.allowRelogin !== true) {
    alert("You already used your generic key login and logged out on this device. Ask the Desk to enable re-login.");
    return;
  }
  if (studentNameInput) studentNameInput.value = "";
  if (studentClassInput) studentClassInput.value = "";
  if (genericKeyInput) genericKeyInput.value = "";
  if (typeof passDialog?.showModal === "function") {
    passDialog.showModal();
  } else {
    passDialog?.classList.remove("is-hidden");
  }
}

function closePassModal() {
  if (typeof passDialog?.close === "function" && passDialog.open) {
    passDialog.close();
  } else {
    passDialog?.classList.add("is-hidden");
  }
}

function syncRoomLockUI() {
  const lockBadge = document.getElementById("chatLockBadge");
  const chatInput = document.getElementById("chatMessageInput");
  const isVc = hasVcPowers();

  if (lockBadge) {
    lockBadge.textContent = latestState.chatLocked ? "Room Closed" : "Room Open";
    lockBadge.classList.toggle("ig-tag--grad", !latestState.chatLocked);
  }

  if (quickRoomToggleBtn) {
    quickRoomToggleBtn.classList.toggle("is-hidden", !isVc);
    quickRoomToggleBtn.textContent = latestState.chatLocked ? "Open Room" : "Close Room";
  }

  if (chatInput) {
    chatInput.disabled = Boolean(latestState.chatLocked && !isVc);
  }

  const vcCheck = document.getElementById("vcChatLockedCheck");
  if (vcCheck) vcCheck.checked = Boolean(latestState.chatLocked);
}

function syncPollFormVisibility() {
  const pollForm = document.getElementById("pollForm");
  if (!pollForm) return;
  pollForm.classList.toggle("is-hidden", !hasVcPowers());
}

function ensureVcLogoutButton() {
  const controlsPanel = document.getElementById("vcControlsPanel");
  if (!controlsPanel) return null;
  let btn = document.getElementById("vcLogoutBtn");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "vcLogoutBtn";
    btn.type = "button";
    btn.className = "ig-pill-btn";
    btn.textContent = "VC Log Out";
    btn.style.marginBottom = "12px";
    btn.addEventListener("click", () => {
      activeVcKind = "";
      localStorage.removeItem(VC_ACTIVE_KIND_KEY);
      const keyEl = document.getElementById("vcSecretKeyInput");
      if (keyEl) keyEl.value = "";
      refreshPassUI();
      showToast("Logged out of VC Desk. You can sign back in anytime.");
    });
    controlsPanel.prepend(btn);
  }
  return btn;
}

function syncVcDeskVisibility() {
  const unlockForm = document.getElementById("vcUnlockForm");
  const controlsPanel = document.getElementById("vcControlsPanel");
  const vcLogoutBtn = ensureVcLogoutButton();
  const isVc = hasVcPowers();

  unlockForm?.classList.toggle("is-hidden", isVc);
  controlsPanel?.classList.toggle("is-hidden", !isVc);
  vcLogoutBtn?.classList.toggle("is-hidden", !isVc);

  if (isVc) {
    const titleEl = document.getElementById("vcPracticeTitle");
    const metaEl = document.getElementById("vcPracticeMeta");
    const noticeEl = document.getElementById("vcNoticeText");
    const lockCheck = document.getElementById("vcChatLockedCheck");
    if (titleEl) titleEl.value = latestState.practiceClock.title || "";
    if (metaEl) metaEl.value = latestState.practiceClock.meta || "";
    if (noticeEl) noticeEl.value = latestState.pinnedNotice || "";
    if (lockCheck) lockCheck.checked = Boolean(latestState.chatLocked);
  }
}

function refreshPassUI() {
  const verified = isClass11Verified();
  const isVc = hasVcPowers();
  const actor = getCurrentActor();
  const lockedByDevice = genericKeyLockedOut && myRemoteLoginRecord?.allowRelogin !== true;

  if (passStatusBadge) {
    if (isVc) {
      passStatusBadge.innerHTML = `${renderColoredName(actor.name, actor.roleKind)} <span class="ig-muted">(${escapeHtml(actor.classSection)})</span>`;
      passStatusBadge.classList.add("is-verified");
    } else if (verified) {
      passStatusBadge.textContent = `${studentPass.name} (${studentPass.classSection})`;
      passStatusBadge.classList.add("is-verified");
    } else if (lockedByDevice) {
      passStatusBadge.textContent = "Logged Out (Locked)";
      passStatusBadge.classList.remove("is-verified");
    } else {
      passStatusBadge.textContent = "Guest";
      passStatusBadge.classList.remove("is-verified");
    }
  }

  if (logoutStudentBtn) {
    logoutStudentBtn.classList.toggle("is-hidden", !verified || isVc);
  }

  if (openPassBtn) {
    if (isVc || verified) {
      openPassBtn.classList.add("is-hidden");
    } else if (lockedByDevice) {
      openPassBtn.classList.remove("is-hidden");
      openPassBtn.textContent = "Pass Locked";
      openPassBtn.disabled = true;
    } else {
      openPassBtn.classList.remove("is-hidden");
      openPassBtn.textContent = "Class 11 Pass";
      openPassBtn.disabled = false;
    }
  }

  syncVcDeskVisibility();
  syncPollFormVisibility();
  syncRoomLockUI();
  renderLineup();
  renderPolls();
  renderChat();
  renderVcModeration();
  renderStudentLoginLog();
}

openPassBtn?.addEventListener("click", openPassModalBlank);
document.getElementById("cancelPassBtn")?.addEventListener("click", closePassModal);

logoutStudentBtn?.addEventListener("click", async () => {
  if (!isClass11Verified()) return;
  studentPass = null;
  genericKeyLockedOut = true;
  localStorage.removeItem(STUDENT_STORAGE_KEY);
  localStorage.setItem(GENERIC_LOCKED_KEY, "1");

  if (db) {
    await update(ref(db, `farewell/studentLogins/${deviceId}`), {
      status: "logged_out",
      allowRelogin: false,
      lastLogoutAt: Date.now()
    }).catch(() => {});
  }

  refreshPassUI();
  showToast("Logged out. Generic key login is now locked on this device.");
});

passForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (genericKeyLockedOut && !hasVcPowers() && myRemoteLoginRecord?.allowRelogin !== true) {
    alert("Generic key login was already used and logged out on this device.");
    closePassModal();
    return;
  }

  const name = studentNameInput?.value.trim() || "";
  const classSection = studentClassInput?.value.trim() || "";
  const key = (genericKeyInput?.value.trim() || "").toUpperCase();

  if (!name || !classSection) return;
  if (key !== CLASS_11_GENERIC_KEY.toUpperCase()) {
    alert("Invalid Class 11 generic key.");
    return;
  }

  if (db) {
    await set(ref(db, `farewell/studentLogins/${deviceId}`), {
      name,
      classSection,
      deviceId,
      status: "active",
      allowRelogin: false,
      loginCount: Number(myRemoteLoginRecord?.loginCount || 0) + 1,
      lastLoginAt: Date.now()
    }).catch(() => {});
  }

  genericKeyLockedOut = false;
  localStorage.removeItem(GENERIC_LOCKED_KEY);
  studentPass = { name, classSection, verified: true };
  localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentPass));
  closePassModal();
  refreshPassUI();
  await requestDeviceAlerts();
});

document.getElementById("vcUnlockForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("vcNameInput")?.value.trim() || "";
  const kind = document.getElementById("vcKindSelect")?.value === "girl" ? "girl" : "boy";
  const key = document.getElementById("vcSecretKeyInput")?.value.trim() || "";

  if (!name) return;
  if (key !== VC_ACCESS_KEY) {
    alert("Invalid key.");
    return;
  }

  vcProfiles[kind] = { name };
  activeVcKind = kind;
  localStorage.setItem(kind === "girl" ? VC_GIRL_KEY : VC_BOY_KEY, JSON.stringify(vcProfiles[kind]));
  localStorage.setItem(VC_ACTIVE_KIND_KEY, kind);

  const keyEl = document.getElementById("vcSecretKeyInput");
  if (keyEl) keyEl.value = "";
  refreshPassUI();
  showToast(`Signed in as ${name}.`);
  await requestDeviceAlerts();
});

// --- Practice Countdown Clock ---
function tickVcCountdown() {
  try {
    const countdownEl = document.getElementById("practiceCountdown");
    const practiceTitleEl = document.getElementById("practiceTitle");
    const practiceMetaEl = document.getElementById("practiceMeta");
    const practiceTargetEl = document.getElementById("practiceTargetText");

    const pc = latestState.practiceClock || {};
    if (practiceTitleEl) practiceTitleEl.textContent = pc.title || "No practice session scheduled yet";
    if (practiceMetaEl) practiceMetaEl.textContent = pc.meta || "";

    const targetMs = pc.targetIso ? new Date(pc.targetIso).getTime() : NaN;
    if (!Number.isFinite(targetMs)) {
      if (countdownEl) countdownEl.textContent = "--:--:--";
      if (practiceTargetEl) practiceTargetEl.textContent = "No target time set yet";
      return;
    }

    if (practiceTargetEl) {
      practiceTargetEl.textContent = `Target: ${new Date(targetMs).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`;
    }

    const diff = Math.max(0, targetMs - Date.now());
    const hrs = String(Math.floor(diff / 3600000)).padStart(2, "0");
    const mins = String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0");
    const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");
    if (countdownEl) countdownEl.textContent = `${hrs}:${mins}:${secs}`;
  } catch (err) {
    console.error("Countdown tick error:", err);
  }
}

tickVcCountdown();
setInterval(tickVcCountdown, 1000);

// --- Firebase Setup & Realtime Listeners ---
function createFirebaseDb() {
  const hasRealUrl =
    firebaseConfig.databaseURL &&
    !firebaseConfig.databaseURL.includes("YOUR_PROJECT_ID");

  if (!hasRealUrl) {
    showToast("Add your real Firebase databaseURL in sendo.js so others see updates.");
    return null;
  }

  try {
    const app = initializeApp(firebaseConfig);
    return getDatabase(app);
  } catch (err) {
    console.error("Firebase init failed:", err);
    showToast(`Firebase init error: ${err.message}`);
    return null;
  }
}

const db = createFirebaseDb();

if (db) {
  onValue(ref(db, "farewell"), (snap) => {
    const data = snap.val();
    if (!data) return;

    if (data.practiceClock) {
      const clockKey = `${data.practiceClock.title || ""}|${data.practiceClock.meta || ""}|${data.practiceClock.targetIso || ""}`;
      if (lastNotifiedClockKey && clockKey !== lastNotifiedClockKey && data.practiceClock.title) {
        pushDeviceAlert(
          "Practice Confirmed",
          `${data.practiceClock.title} — ${data.practiceClock.meta || ""}`.trim(),
          "sendo-practice"
        );
      }
      lastNotifiedClockKey = clockKey;
      latestState.practiceClock = data.practiceClock;
      syncVcDeskVisibility();
      tickVcCountdown();
    }

    if (typeof data.pinnedNotice === "string") {
      if (lastNotifiedNotice && data.pinnedNotice !== lastNotifiedNotice) {
        pushDeviceAlert("SenDo Notice", data.pinnedNotice, "sendo-notice");
      }
      lastNotifiedNotice = data.pinnedNotice;
      latestState.pinnedNotice = data.pinnedNotice;
      const noticeEl = document.getElementById("pinnedNoticeDisplay");
      if (noticeEl) noticeEl.textContent = data.pinnedNotice;
      syncVcDeskVisibility();
    }

    latestState.chatLocked = Boolean(data.chatLocked);
    syncRoomLockUI();
  });

  onValue(ref(db, "farewell/pitches"), (snap) => {
    const val = snap.val() || {};
    latestPitches = Object.entries(val).map(([id, item]) => ({ id, ...item }));
    renderLineup();
    renderVcModeration();
  });

  onValue(ref(db, "farewell/polls"), (snap) => {
    const val = snap.val() || {};
    latestPolls = Object.entries(val).map(([id, item]) => ({ id, ...item }));
    renderPolls();
    renderVcModeration();
  });

  onValue(ref(db, "farewell/messages"), (snap) => {
    const val = snap.val() || {};
    const entries = Object.entries(val).map(([id, m]) => ({ id, ...m }));

    if (seenMessageIds === null) {
      seenMessageIds = new Set(entries.map((m) => m.id));
    } else {
      for (const m of entries) {
        if (!seenMessageIds.has(m.id)) {
          seenMessageIds.add(m.id);
          pushDeviceAlert(
            `Class 11 Chat • ${m.authorName || "Member"}`,
            m.text || (m.imageData ? "Sent an image" : "New message"),
            `msg-${m.id}`
          );
        }
      }
    }

    latestMessages = entries;
    renderChat();
  });

  onValue(ref(db, "farewell/studentLogins"), (snap) => {
    const val = snap.val() || {};
    latestStudentLogins = Object.entries(val).map(([id, rec]) => ({ id, ...rec }));
    myRemoteLoginRecord = latestStudentLogins.find((r) => r.id === deviceId) || null;

    if (myRemoteLoginRecord?.allowRelogin === true) {
      genericKeyLockedOut = false;
      localStorage.removeItem(GENERIC_LOCKED_KEY);
      refreshPassUI();
    }

    renderStudentLoginLog();
  });
}

// --- Songs, Dances, Skits & Multi-Option Polls ---
document.querySelectorAll(".ig-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".ig-chip").forEach((c) => c.classList.remove("is-active"));
    chip.classList.add("is-active");
    activeCategory = chip.dataset.filter;
    renderLineup();
  });
});

function sortPinnedFirst(items) {
  return [...items].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
}

function renderLineup() {
  const lineupGrid = document.getElementById("lineupGrid");
  if (!lineupGrid) return;

  const sorted = sortPinnedFirst(latestPitches);
  const filtered = activeCategory === "All"
    ? sorted
    : sorted.filter((item) => item.category === activeCategory);

  lineupGrid.innerHTML = filtered.length
    ? filtered
        .map(
          (item) => `
        <article class="ig-post ${item.pinned ? "is-pinned" : ""}">
          <div>
            <div class="ig-badges">
              <span class="ig-tag">${escapeHtml(item.category)}</span>
              ${item.pinned ? `<span class="ig-tag ig-tag--grad">Pinned</span>` : ""}
              ${item.locked ? `<span class="ig-tag">Locked</span>` : ""}
            </div>
            <h3 class="ig-h3" style="margin-top:10px;">${escapeHtml(item.title)}</h3>
            <p class="ig-muted">${escapeHtml(item.notes || "")}</p>
          </div>
          <div class="ig-mono-note">
            ${renderColoredName(item.authorName, item.authorKind)} (${escapeHtml(item.authorClass || "XI")}) • ${item.votes || 0} votes
          </div>
        </article>
      `
        )
        .join("")
    : `<div class="ig-card ig-muted">No pitches yet.</div>`;
}

// Poll image paste + auto-compression
const pollPasteLabel = document.getElementById("pollPasteLabel");
const pollImagePreview = document.getElementById("pollImagePreview");
const clearPollImageBtn = document.getElementById("clearPollImageBtn");

function clearPendingPollImage() {
  pendingPollImage = "";
  if (pollImagePreview) {
    pollImagePreview.src = "";
    pollImagePreview.classList.add("is-hidden");
  }
  if (clearPollImageBtn) clearPollImageBtn.classList.add("is-hidden");
  if (pollPasteLabel) {
    pollPasteLabel.textContent = "Click here or Details and paste an image (Ctrl/Cmd+V) — auto-compressed";
  }
}

clearPollImageBtn?.addEventListener("click", clearPendingPollImage);

async function handlePollImagePasteEvent(e) {
  const items = e.clipboardData?.items || [];
  for (const item of items) {
    if (item.type.startsWith("image/")) {
      e.preventDefault();
      const file = item.getAsFile();
      if (!file) return;
      try {
        pendingPollImage = await compressClipboardImage(file, 480, 0.58);
        if (pollImagePreview) {
          pollImagePreview.src = pendingPollImage;
          pollImagePreview.classList.remove("is-hidden");
        }
        clearPollImageBtn?.classList.remove("is-hidden");
        if (pollPasteLabel) pollPasteLabel.textContent = "Compressed image ready for poll";
      } catch (err) {
        alert(`Could not compress poll image: ${err.message}`);
      }
      break;
    }
  }
}

document.getElementById("pollDetails")?.addEventListener("paste", handlePollImagePasteEvent);
document.getElementById("pollPasteZone")?.addEventListener("paste", handlePollImagePasteEvent);

document.getElementById("addPollOptionBtn")?.addEventListener("click", () => {
  const builder = document.getElementById("pollOptionsBuilder");
  if (!builder) return;
  const count = builder.querySelectorAll(".ig-poll-opt-input").length + 1;
  const input = document.createElement("input");
  input.className = "ig-poll-opt-input";
  input.type = "text";
  input.maxLength = 80;
  input.placeholder = `Option ${count}`;
  input.autocomplete = "off";
  builder.appendChild(input);
});

async function setPollClosedState(pollId, closed) {
  if (!hasVcPowers()) {
    alert("Only desk moderators can close or reopen polls.");
    return;
  }
  if (!db) {
    alert("Firebase DB is not initialized. Check databaseURL in sendo.js.");
    return;
  }
  try {
    await update(ref(db, `farewell/polls/${pollId}`), { locked: Boolean(closed) });
    showToast(closed ? "Poll closed." : "Poll reopened.");
  } catch (err) {
    alert(`Failed to update poll status: ${err.message}`);
  }
}

function renderPolls() {
  const pollsList = document.getElementById("pollsList");
  if (!pollsList) return;

  const sorted = sortPinnedFirst(latestPolls);
  pollsList.innerHTML = sorted.length
    ? sorted
        .map((poll) => {
          const optEntries = Object.entries(poll.options || {});
          const totalVotes = optEntries.reduce((sum, [, o]) => sum + Number(o.votes || 0), 0);
          const selectedOptKey = localStorage.getItem(`sendo_voted_${poll.id}`) || "";

          return `
            <article class="ig-post ${poll.pinned ? "is-pinned" : ""}">
              <div>
                <div class="ig-badges">
                  <span class="ig-tag">${escapeHtml(poll.category)}</span>
                  ${poll.pinned ? `<span class="ig-tag ig-tag--grad">Pinned</span>` : ""}
                  ${poll.locked ? `<span class="ig-tag">Closed</span>` : `<span class="ig-tag">Open</span>`}
                </div>
                <h3 class="ig-h3" style="margin-top:10px;">${escapeHtml(poll.title)}</h3>
                ${poll.notes ? `<p class="ig-muted">${escapeHtml(poll.notes)}</p>` : ""}
                ${
                  poll.imageData
                    ? `<img src="${poll.imageData}" alt="Poll attachment" style="max-width:240px; border-radius:10px; margin-top:8px; display:block;" />`
                    : ""
                }
                <div class="ig-muted" style="margin-top:8px;">
                  ${renderColoredName(poll.authorName, poll.authorKind)} (${escapeHtml(poll.authorClass || "XI")}) • ${totalVotes} total votes
                </div>

                <div style="display:grid; gap:6px; margin-top:10px;">
                  ${optEntries
                    .map(([optKey, optVal]) => {
                      const isSelected = selectedOptKey === optKey;
                      const btnLabel = poll.locked
                        ? "Closed"
                        : isSelected
                          ? "Remove Vote"
                          : selectedOptKey
                            ? "Switch Here"
                            : "Vote";

                      return `
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                          <span>${escapeHtml(optVal.label)}${isSelected ? " <em>(Selected)</em>" : ""} — <strong>${optVal.votes || 0}</strong></span>
                          <button
                            class="ig-pill-btn ${isSelected ? "is-active" : ""}"
                            type="button"
                            ${poll.locked ? "disabled" : ""}
                            data-vote-poll="${poll.id}"
                            data-vote-opt="${optKey}"
                          >
                            ${btnLabel}
                          </button>
                        </div>
                      `;
                    })
                    .join("")}
                </div>

                ${
                  hasVcPowers()
                    ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:12px; align-items:center;">
                         ${
                           !poll.locked
                             ? `<input type="text" maxlength="80" placeholder="New option..." autocomplete="off" data-add-opt-input="${poll.id}" />
                                <button class="ig-pill-btn" type="button" data-add-opt-btn="${poll.id}">Add Option</button>`
                             : ""
                         }
                         <button class="ig-pill-btn" type="button" data-toggle-poll-close="${poll.id}" data-close-val="${!poll.locked}">
                           ${poll.locked ? "Reopen Poll" : "Close Poll Now"}
                         </button>
                       </div>`
                    : ""
                }
              </div>
            </article>
          `;
        })
        .join("")
    : `<div class="ig-card ig-muted">No polls yet.</div>`;

  pollsList.querySelectorAll("[data-vote-poll]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!canParticipate()) {
        openPassModalBlank();
        return;
      }
      if (!db) {
        alert("Firebase DB is not initialized. Check databaseURL in sendo.js.");
        return;
      }

      const pollId = btn.dataset.votePoll;
      const newOptKey = btn.dataset.voteOpt;
      const votedKey = `sendo_voted_${pollId}`;
      const prevOptKey = localStorage.getItem(votedKey) || "";

      try {
        if (prevOptKey === newOptKey) {
          await runTransaction(
            ref(db, `farewell/polls/${pollId}/options/${newOptKey}/votes`),
            (cur) => Math.max(0, Number(cur || 0) - 1)
          );
          localStorage.removeItem(votedKey);
          showToast("Vote removed.");
          renderPolls();
          return;
        }

        if (prevOptKey) {
          await runTransaction(
            ref(db, `farewell/polls/${pollId}/options/${prevOptKey}/votes`),
            (cur) => Math.max(0, Number(cur || 0) - 1)
          );
        }

        await runTransaction(
          ref(db, `farewell/polls/${pollId}/options/${newOptKey}/votes`),
          (cur) => Number(cur || 0) + 1
        );
        localStorage.setItem(votedKey, newOptKey);
        showToast(prevOptKey ? "Switched your vote." : "Vote recorded.");
        renderPolls();
      } catch (err) {
        alert(`Vote update failed: ${err.message}`);
      }
    });
  });

  pollsList.querySelectorAll("[data-add-opt-btn]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!hasVcPowers() || !db) return;
      const pollId = btn.dataset.addOptBtn;
      const input = pollsList.querySelector(`[data-add-opt-input="${pollId}"]`);
      const label = input?.value.trim() || "";
      if (!label) return;
      const newKey = `opt_${Date.now()}`;
      await set(ref(db, `farewell/polls/${pollId}/options/${newKey}`), { label, votes: 0 });
      if (input) input.value = "";
    });
  });

  pollsList.querySelectorAll("[data-toggle-poll-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setPollClosedState(btn.dataset.togglePollClose, btn.dataset.closeVal === "true");
    });
  });
}

const pitchFormEl = document.getElementById("pitchForm");
pitchFormEl?.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!canParticipate()) {
    openPassModalBlank();
    return;
  }

  if (!db) {
    alert("Firebase DB is not connected. Check databaseURL in sendo.js.");
    return;
  }

  const category = document.getElementById("pitchCategory")?.value || "Song";
  const title = document.getElementById("pitchTitle")?.value.trim() || "";
  const notes = document.getElementById("pitchNotes")?.value.trim() || "";

  if (!title) {
    alert("Enter a pitch title first.");
    return;
  }

  const actor = getCurrentActor();

  try {
    await push(ref(db, "farewell/pitches"), {
      category,
      title,
      notes,
      authorName: actor.name,
      authorClass: actor.classSection,
      authorKind: actor.roleKind,
      votes: 0,
      pinned: false,
      locked: false,
      createdAt: Date.now()
    });
    pitchFormEl.reset();
    showToast("Pitch published.");
  } catch (err) {
    alert(`Failed to publish pitch: ${err.message}`);
  }
});

document.getElementById("pollForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!hasVcPowers()) {
    alert("Only desk moderators can create polls.");
    return;
  }
  if (!db) {
    alert("Firebase DB is not initialized. Check databaseURL in sendo.js.");
    return;
  }

  const category = document.getElementById("pollCategory")?.value || "Song";
  const title = document.getElementById("pollQuestion")?.value.trim() || "";
  const notes = document.getElementById("pollDetails")?.value.trim() || "";
  const rawOpts = Array.from(document.querySelectorAll("#pollOptionsBuilder .ig-poll-opt-input"))
    .map((el) => el.value.trim())
    .filter(Boolean);

  if (!title || rawOpts.length < 2) {
    alert("Enter a question and at least 2 options.");
    return;
  }

  const options = {};
  rawOpts.forEach((label, idx) => {
    options[`opt_${idx + 1}`] = { label, votes: 0 };
  });

  const actor = getCurrentActor();

  try {
    await push(ref(db, "farewell/polls"), {
      category,
      title,
      notes,
      imageData: pendingPollImage || "",
      options,
      authorName: actor.name,
      authorClass: actor.classSection,
      authorKind: actor.roleKind,
      pinned: false,
      locked: false,
      createdAt: Date.now()
    });
    e.target.reset();
    clearPendingPollImage();
  } catch (err) {
    alert(`Failed to create poll: ${err.message}`);
  }
});

// --- SenDo Messenger Thread, Replies, Image Paste, Timed Image Pins & Copy ---
const attachPreview = document.getElementById("chatAttachPreview");
const attachLabel = document.getElementById("chatAttachLabel");
const chatReplyPreview = document.getElementById("chatReplyPreview");
const chatReplyLabel = document.getElementById("chatReplyLabel");

function clearPendingImage() {
  pendingChatImage = "";
  attachPreview?.classList.add("is-hidden");
}

function setPendingReply(msg) {
  if (!msg) {
    pendingReplyTo = null;
    chatReplyPreview?.classList.add("is-hidden");
    return;
  }
  pendingReplyTo = {
    id: msg.id,
    authorName: msg.authorName || "Member",
    text: msg.text || (msg.imageData ? "[Photo]" : "")
  };
  if (chatReplyLabel) {
    chatReplyLabel.textContent = `Replying to ${pendingReplyTo.authorName}: ${pendingReplyTo.text}`;
  }
  chatReplyPreview?.classList.remove("is-hidden");
  document.getElementById("chatMessageInput")?.focus();
}

document.getElementById("clearAttachBtn")?.addEventListener("click", clearPendingImage);
document.getElementById("clearReplyBtn")?.addEventListener("click", () => setPendingReply(null));

document.getElementById("chatMessageInput")?.addEventListener("paste", async (e) => {
  const items = e.clipboardData?.items || [];
  for (const item of items) {
    if (item.type.startsWith("image/")) {
      e.preventDefault();
      const file = item.getAsFile();
      if (!file) return;
      try {
        pendingChatImage = await compressClipboardImage(file, 560, 0.68);
        if (attachLabel) attachLabel.textContent = "Photo ready to send";
        attachPreview?.classList.remove("is-hidden");
      } catch (err) {
        alert(`Could not attach image: ${err.message}`);
      }
      break;
    }
  }
});

function formatRemainingTime(untilMs) {
  const diff = Math.max(0, Number(untilMs || 0) - Date.now());
  if (!diff) return "Expired";
  const totalMins = Math.ceil(diff / 60000);
  if (totalMins < 60) return `${totalMins}m left`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return hrs < 24 ? `${hrs}h ${mins}m left` : `${Math.floor(hrs / 24)}d ${hrs % 24}h left`;
}

async function setImagePinDuration(msgId, durationMs) {
  if (!canParticipate()) {
    openPassModalBlank();
    return;
  }
  if (!db) {
    alert("Firebase DB is not initialized. Check databaseURL in sendo.js.");
    return;
  }

  const ms = Number(durationMs || 0);
  const pinUntil = ms > 0 ? Date.now() + ms : 0;

  try {
    await update(ref(db, `farewell/messages/${msgId}`), {
      pinnedImage: ms > 0,
      pinUntil
    });
    showToast(ms > 0 ? "Photo pinned with timer." : "Timer removed.");
  } catch (err) {
    alert(`Failed to update pin: ${err.message}`);
  }
}

setInterval(() => {
  if (!db) return;
  const now = Date.now();
  for (const m of latestMessages) {
    if (m.imageData && m.pinnedImage && m.pinUntil && Number(m.pinUntil) <= now) {
      update(ref(db, `farewell/messages/${m.id}`), { pinnedImage: false, pinUntil: 0 }).catch(() => {});
    }
  }
}, 15000);

function renderPinnedImagesStrip() {
  const strip = document.getElementById("pinnedImagesBar");
  if (!strip) return;

  const now = Date.now();
  const activePinned = latestMessages.filter(
    (m) => m.imageData && m.pinnedImage && (!m.pinUntil || Number(m.pinUntil) > now)
  );

  if (!activePinned.length) {
    strip.classList.add("is-hidden");
    strip.innerHTML = "";
    return;
  }

  strip.classList.remove("is-hidden");
  strip.innerHTML = activePinned
    .map(
      (m) => `
      <div class="ig-pinned-img-card">
        <img src="${m.imageData}" alt="Pinned chat photo" />
        <div style="flex:1; min-width:0;">
          <div style="font-size:0.78rem; font-weight:700;">Pinned • ${escapeHtml(m.authorName || "Member")}</div>
          <div class="ig-muted">${m.pinUntil ? formatRemainingTime(m.pinUntil) : "Pinned"}</div>
          <button class="ig-del-btn" type="button" data-unpin-img="${m.id}">Remove Timer</button>
        </div>
      </div>
    `
    )
    .join("");

  strip.querySelectorAll("[data-unpin-img]").forEach((btn) => {
    btn.addEventListener("click", () => setImagePinDuration(btn.dataset.unpinImg, 0));
  });
}

function renderChat() {
  renderPinnedImagesStrip();
  const chatStreamEl = document.getElementById("chatStream");
  if (!chatStreamEl) return;

  const currentActor = getCurrentActor();
  const now = Date.now();
  let lastDayKey = "";

  chatStreamEl.innerHTML = latestMessages.length
    ? latestMessages
        .map((m) => {
          const msgTime = Number(m.createdAt || Date.now());
          const dayKey = getIstDayKey(msgTime);
          const dateDividerHtml =
            dayKey !== lastDayKey
              ? `<div class="sd-day-chip">${escapeHtml(formatWhatsAppDateLabel(msgTime))}</div>`
              : "";
          lastDayKey = dayKey;

          const isOutgoing =
            Boolean(m.authorName) &&
            m.authorName === currentActor.name &&
            (m.authorClass || "XI") === currentActor.classSection;

          const isImgPinned = Boolean(m.imageData && m.pinnedImage && (!m.pinUntil || Number(m.pinUntil) > now));
          const replyHtml = m.replyTo
            ? `<div class="sd-quote">
                 <span class="sd-quote-author">${escapeHtml(m.replyTo.authorName || "Member")}</span>
                 <span class="sd-quote-body">${escapeHtml(m.replyTo.text || "")}</span>
               </div>`
            : "";

          const timeLabel = new Date(msgTime).toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit"
          });

          return `
            ${dateDividerHtml}
            <div class="sd-msg-row ${isOutgoing ? "is-out" : "is-in"}">
              <div class="sd-bubble ${isOutgoing ? "sd-bubble--out" : "sd-bubble--in"}">
                <div class="sd-bubble-top">
                  <span class="sd-sender">
                    ${renderColoredName(m.authorName, m.authorKind)}
                    <span class="sd-sec">${escapeHtml(m.authorClass || "XI")}</span>
                  </span>
                  <span class="sd-actions">
                    <button class="sd-act-btn" type="button" data-reply-msg="${m.id}">Reply</button>
                    ${m.text ? `<button class="sd-act-btn" type="button" data-copy-msg="${encodeURIComponent(m.text)}">Copy</button>` : ""}
                    ${
                      m.imageData
                        ? isImgPinned
                          ? `<span class="ig-tag ig-tag--grad">${m.pinUntil ? formatRemainingTime(m.pinUntil) : "Pinned"}</span>
                             <button class="sd-act-btn" type="button" data-pin-img="${m.id}" data-pin-ms="0">Remove Timer</button>`
                          : `<select class="ig-pin-select" data-pin-select="${m.id}" aria-label="Pin photo duration">
                               <option value="">Pin...</option>
                               <option value="3600000">1h</option>
                               <option value="21600000">6h</option>
                               <option value="86400000">24h</option>
                               <option value="604800000">7d</option>
                             </select>`
                        : ""
                    }
                    ${hasVcPowers() ? `<button class="ig-del-btn" type="button" data-del-msg="${m.id}">Delete</button>` : ""}
                  </span>
                </div>
                ${replyHtml}
                <div class="sd-msg-line">
                  <div class="sd-msg-content">
                    ${m.text ? `<span class="sd-text">${escapeHtml(m.text)}</span>` : ""}
                    ${m.imageData ? `<img src="${m.imageData}" alt="Shared chat photo" class="sd-photo" />` : ""}
                  </div>
                  <span class="sd-time">${escapeHtml(timeLabel)}</span>
                </div>
              </div>
            </div>
          `;
        })
        .join("")
    : `<div class="sd-empty">No messages yet. Start the Class 11 conversation below.</div>`;

  chatStreamEl.querySelectorAll("[data-reply-msg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetMsg = latestMessages.find((item) => item.id === btn.dataset.replyMsg);
      if (targetMsg) setPendingReply(targetMsg);
    });
  });

  chatStreamEl.querySelectorAll("[data-copy-msg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyTextToClipboard(decodeURIComponent(btn.dataset.copyMsg || ""));
    });
  });

  chatStreamEl.querySelectorAll("[data-pin-select]").forEach((sel) => {
    sel.addEventListener("change", () => {
      if (sel.value) setImagePinDuration(sel.dataset.pinSelect, Number(sel.value));
    });
  });

  chatStreamEl.querySelectorAll("[data-pin-img]").forEach((btn) => {
    btn.addEventListener("click", () => setImagePinDuration(btn.dataset.pinImg, Number(btn.dataset.pinMs)));
  });

  chatStreamEl.querySelectorAll("[data-del-msg]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!db || !hasVcPowers()) return;
      await remove(ref(db, `farewell/messages/${btn.dataset.delMsg}`));
    });
  });

  chatStreamEl.scrollTop = chatStreamEl.scrollHeight;
}

document.getElementById("chatSendForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (latestState.chatLocked && !hasVcPowers()) {
    alert("Class 11 chat room is closed.");
    return;
  }
  if (!canParticipate()) {
    openPassModalBlank();
    return;
  }
  if (!db) {
    alert("Firebase DB is not initialized. Check databaseURL in sendo.js.");
    return;
  }

  const input = document.getElementById("chatMessageInput");
  const pinSelect = document.getElementById("chatPinDuration");
  const text = input?.value.trim() || "";
  if (!text && !pendingChatImage) return;

  const pinMs = pendingChatImage ? Number(pinSelect?.value || 0) : 0;
  const actor = getCurrentActor();

  try {
    await push(ref(db, "farewell/messages"), {
      authorName: actor.name,
      authorClass: actor.classSection,
      authorKind: actor.roleKind,
      text,
      replyTo: pendingReplyTo || null,
      imageData: pendingChatImage || "",
      pinnedImage: pinMs > 0,
      pinUntil: pinMs > 0 ? Date.now() + pinMs : 0,
      createdAt: Date.now()
    });

    if (input) input.value = "";
    clearPendingImage();
    setPendingReply(null);
  } catch (err) {
    alert(`Failed to send message: ${err.message}`);
  }
});

// --- Desk Controls (Room Close/Open + Clock + Notice + Moderation + Login Export) ---
async function setRoomLockedState(locked) {
  if (!hasVcPowers()) {
    alert("Desk key required.");
    return;
  }
  latestState.chatLocked = Boolean(locked);
  syncRoomLockUI();
  if (db) {
    await update(ref(db, "farewell"), { chatLocked: Boolean(locked) });
  }
  showToast(locked ? "Class 11 chat room closed." : "Class 11 chat room opened.");
}

quickRoomToggleBtn?.addEventListener("click", () => {
  setRoomLockedState(!latestState.chatLocked);
});

document.getElementById("clockUpdateForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!hasVcPowers()) {
    alert("Desk key required.");
    return;
  }

  const title = document.getElementById("vcPracticeTitle")?.value.trim() || "";
  const meta = document.getElementById("vcPracticeMeta")?.value.trim() || "";
  const dtVal = document.getElementById("vcPracticeTime")?.value || "";
  const targetIso = dtVal ? new Date(dtVal).toISOString() : "";

  latestState.practiceClock = { title, meta, targetIso };
  tickVcCountdown();

  if (db) {
    await set(ref(db, "farewell/practiceClock"), { title, meta, targetIso });
  }
  pushDeviceAlert("Practice Confirmed", `${title} — ${meta}`.trim(), "sendo-practice");
});

document.getElementById("noticeUpdateForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!hasVcPowers()) {
    alert("Desk key required.");
    return;
  }

  const pinnedNotice = document.getElementById("vcNoticeText")?.value.trim() || "";
  const chatLocked = Boolean(document.getElementById("vcChatLockedCheck")?.checked);

  latestState.pinnedNotice = pinnedNotice;
  latestState.chatLocked = chatLocked;
  const noticeEl = document.getElementById("pinnedNoticeDisplay");
  if (noticeEl) noticeEl.textContent = pinnedNotice;
  syncRoomLockUI();

  if (db) {
    await update(ref(db, "farewell"), { pinnedNotice, chatLocked });
  }
  pushDeviceAlert("SenDo Notice", pinnedNotice, "sendo-notice");
});

function renderVcModeration() {
  const vcModerationList = document.getElementById("vcModerationList");
  if (!hasVcPowers() || !vcModerationList) return;

  const combined = [
    ...latestPitches.map((p) => ({ ...p, nodePath: `farewell/pitches/${p.id}`, labelType: "Pitch" })),
    ...latestPolls.map((p) => {
      const totalVotes = Object.values(p.options || {}).reduce((sum, o) => sum + Number(o.votes || 0), 0);
      return { ...p, votes: totalVotes, nodePath: `farewell/polls/${p.id}`, labelType: "Poll" };
    })
  ];

  const sorted = sortPinnedFirst(combined);
  vcModerationList.innerHTML = sorted.length
    ? sorted
        .map(
          (item) => `
        <div class="ig-mod-row">
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <span class="ig-muted"> • ${escapeHtml(item.labelType)} • ${item.votes || 0} votes</span>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="ig-pill-btn" type="button" data-mod-pin="${escapeHtml(item.nodePath)}" data-mod-val="${!item.pinned}">
              ${item.pinned ? "Unpin" : "Pin"}
            </button>
            <button class="ig-pill-btn" type="button" data-mod-lock="${escapeHtml(item.nodePath)}" data-mod-val="${!item.locked}">
              ${item.locked ? "Open" : "Close"}
            </button>
            <button class="ig-del-btn" type="button" data-mod-del="${escapeHtml(item.nodePath)}">Delete</button>
          </div>
        </div>
      `
        )
        .join("")
    : `<div class="ig-muted">No pitches or polls yet.</div>`;

  vcModerationList.querySelectorAll("[data-mod-pin]").forEach((b) => {
    b.addEventListener("click", async () => {
      if (!db) return;
      await update(ref(db, b.dataset.modPin), { pinned: b.dataset.modVal === "true" });
    });
  });

  vcModerationList.querySelectorAll("[data-mod-lock]").forEach((b) => {
    b.addEventListener("click", async () => {
      if (!db) return;
      await update(ref(db, b.dataset.modLock), { locked: b.dataset.modVal === "true" });
    });
  });

  vcModerationList.querySelectorAll("[data-mod-del]").forEach((b) => {
    b.addEventListener("click", async () => {
      if (!db) return;
      await remove(ref(db, b.dataset.modDel));
    });
  });
}

function downloadLoginFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportStudentLogins(format = "csv") {
  if (!latestStudentLogins.length) {
    showToast("No student logins to export.");
    return;
  }

  if (format === "json") {
    downloadLoginFile(
      "sendo-student-logins.json",
      JSON.stringify(latestStudentLogins, null, 2),
      "application/json"
    );
    showToast("Exported logins as JSON.");
    return;
  }

  const headers = ["name", "classSection", "status", "allowRelogin", "loginCount", "deviceId", "lastLoginAt", "lastLogoutAt"];
  const rows = latestStudentLogins.map((r) =>
    headers
      .map((h) => `"${String(r[h] ?? "").replaceAll('"', '""')}"`)
      .join(",")
  );
  downloadLoginFile("sendo-student-logins.csv", [headers.join(","), ...rows].join("\n"), "text/csv;charset=utf-8;");
  showToast("Exported logins as CSV.");
}

document.getElementById("exportLoginsCsvBtn")?.addEventListener("click", () => exportStudentLogins("csv"));
document.getElementById("exportLoginsJsonBtn")?.addEventListener("click", () => exportStudentLogins("json"));
document.getElementById("vcLoginSearchInput")?.addEventListener("input", () => renderStudentLoginLog());

function renderStudentLoginLog() {
  const listEl = document.getElementById("vcStudentLoginsList");
  const summaryEl = document.getElementById("vcLoginSummaryText");
  if (!hasVcPowers() || !listEl) return;

  const query = (document.getElementById("vcLoginSearchInput")?.value || "").trim().toLowerCase();
  const loggedOutCount = latestStudentLogins.filter((r) => r.status === "logged_out").length;
  if (summaryEl) {
    summaryEl.textContent = `${latestStudentLogins.length} total • ${loggedOutCount} logged out`;
  }

  const filtered = latestStudentLogins
    .filter((rec) => {
      if (!query) return rec.status === "logged_out" || rec.allowRelogin === true;
      return `${rec.name || ""} ${rec.classSection || ""} ${rec.status || ""}`.toLowerCase().includes(query);
    })
    .sort((a, b) => Number(b.lastLoginAt || 0) - Number(a.lastLoginAt || 0));

  listEl.innerHTML = filtered.length
    ? filtered
        .map((rec) => {
          const canReloginNow = rec.allowRelogin === true;
          return `
            <div class="ig-mod-row">
              <div>
                <strong>${escapeHtml(rec.name || "Unknown")}</strong>
                <span class="ig-muted"> (${escapeHtml(rec.classSection || "XI")}) • ${escapeHtml(rec.status || "active")}</span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button
                  class="ig-pill-btn"
                  type="button"
                  data-allow-relogin="${escapeHtml(rec.id)}"
                  data-relogin-val="${!canReloginNow}"
                >
                  ${canReloginNow ? "Revoke" : "Allow Re-Login"}
                </button>
              </div>
            </div>
          `;
        })
        .join("")
    : `<div class="ig-muted">${query ? "No matching student." : "No logged-out students waiting. Use Export CSV/JSON for full list."}</div>`;

  listEl.querySelectorAll("[data-allow-relogin]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!db || !hasVcPowers()) return;
      const targetId = btn.dataset.allowRelogin;
      const allow = btn.dataset.reloginVal === "true";
      await update(ref(db, `farewell/studentLogins/${targetId}`), {
        allowRelogin: allow,
        status: allow ? "relogin_allowed" : "blocked"
      });
      showToast(allow ? "Re-login enabled." : "Re-login revoked.");
    });
  });
}

refreshPassUI();