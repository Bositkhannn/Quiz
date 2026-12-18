/* =========================================================================
   11-F SINF • YANGI YIL BOLALIK SIRI TESTI (1 YOKI 2 RASM QO'LLAB-QUVVATLANADI)
   ========================================================================= */

const ADMIN_PIN = "bosit"; // O'zingizning maxfiy PIN-kodingizga o'zgartiring

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBuCikQbIZ4oO9RTk3gB2eLHCpxPELT9rQ",
  authDomain: "class-11f-newyear.firebaseapp.com",
  databaseURL: "https://class-11f-newyear-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "class-11f-newyear",
  storageBucket: "class-11f-newyear.firebasestorage.app",
  messagingSenderId: "666581236419",
  appId: "1:666581236419:web:a2c2d91042f8cc53eb8076",
  measurementId: "G-GXJJ3PHM9D"
};

const DEFAULT_SETTINGS = {
  locked: false,
  shuffleOptions: true,
  shuffleQuestions: true,
  antiCheat: true,
  timerSec: 20
};

const SHAPES = ["▲", "◆", "●", "■"];
const PAGE_LOADED_AT = Date.now();
const USE_FIREBASE = Boolean(
  FIREBASE_CONFIG.databaseURL &&
  !FIREBASE_CONFIG.databaseURL.includes("YOUR_DATABASE_URL")
);

/* ========================== YORDAMCHI FUNKSIYALAR ========================== */

function escapeHtml(str = "") {
  const amp = String.fromCharCode(38);
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": amp + "amp;",
    "<": amp + "lt;",
    ">": amp + "gt;",
    '"': amp + "quot;",
    "'": amp + "#39;"
  }[m]));
}

function normalizeKey(name) {
  return name.trim().toLowerCase().replace(/[.#$\[\]\/]/g, "_").replace(/\s+/g, "_");
}

// Eski (1 ta image) va yangi (1-2 ta images massiv) formatlarni bir xil o'qish
function getQuestionImages(q) {
  if (!q) return [];
  if (Array.isArray(q.images) && q.images.length) {
    return q.images.filter(Boolean).slice(0, 2);
  }
  return q.image ? [q.image] : [];
}

// Fisher-Yates aralashtirish algoritmi: har bir o'quvchi uchun alohida tartib
function fisherYatesShuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTime(ms) {
  return `${(ms / 1000).toFixed(1)} s`;
}

// Rasmni brauzerda siqish (~40-65KB JPEG) — RTDB tez va bepul ishlashi uchun
function compressImage(file, maxSize = 600, quality = 0.70) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ========================== OVOZ EFFEKTLARI ========================== */

let soundEnabled = true;
let audioCtx = null;

function playTone(freqs, duration = 0.14, type = "triangle") {
  if (!soundEnabled) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const now = audioCtx.currentTime;
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.12, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + duration);
    });
  } catch { /* avtomatik ovoz cheklovini e'tiborsiz qoldirish */ }
}

const SFX = {
  correct: () => playTone([523, 659, 784], 0.16),
  wrong: () => playTone([240, 180], 0.2, "sawtooth"),
  record: () => playTone([523, 659, 784, 1046], 0.28, "triangle"),
  finish: () => playTone([440, 554, 659, 880], 0.22)
};

/* ========================== QOR VA KONFETTI ========================== */

function startSnow() {
  const canvas = document.getElementById("snowCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w, h;
  const flakes = Array.from({ length: 55 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: Math.random() * 2.4 + 1,
    s: Math.random() * 0.8 + 0.35,
    d: Math.random() * 0.5 - 0.25
  }));

  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  (function loop() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    for (const f of flakes) {
      f.y += f.s;
      f.x += f.d;
      if (f.y > h) { f.y = -4; f.x = Math.random() * w; }
      if (f.x > w) f.x = 0;
      if (f.x < 0) f.x = w;
      ctx.moveTo(f.x, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    }
    ctx.fill();
    requestAnimationFrame(loop);
  })();
}

function launchConfetti(count = 95) {
  const canvas = document.getElementById("confettiCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#f5c542", "#38bdf8", "#fb7185", "#34d399", "#a78bfa"];
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -15 - Math.random() * 140,
    vx: (Math.random() - 0.5) * 5,
    vy: Math.random() * 4 + 3,
    size: Math.random() * 7 + 4,
    rot: Math.random() * Math.PI,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  let frames = 0;
  (function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += 0.1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (++frames < 140) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  })();
}

/* ==================== GIBRID BACKEND (FIREBASE / LOKAL) ==================== */

const LOCAL_KEY = "class11f_mystery_db_v1";
const localChannel = new BroadcastChannel("class11f_mystery_sync");

function createLocalBackend() {
  const listeners = [];
  const load = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}");
      return {
        settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) },
        questions: raw.questions || {},
        leaderboard: raw.leaderboard || {},
        record: raw.record || null
      };
    } catch {
      return { settings: { ...DEFAULT_SETTINGS }, questions: {}, leaderboard: {}, record: null };
    }
  };
  const save = (data) => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    localChannel.postMessage("sync");
    emit();
  };
  const emit = () => {
    const state = load();
    listeners.forEach((fn) => fn(state));
  };
  localChannel.onmessage = () => emit();
  window.addEventListener("storage", (e) => { if (e.key === LOCAL_KEY) emit(); });

  return {
    mode: "Lokal sinov rejimi",
    subscribe(fn) {
      listeners.push(fn);
      fn(load());
    },
    subscribePresence(fn) { fn(1); },
    async saveQuestion(q) {
      const db = load();
      db.questions[q.id] = q;
      save(db);
    },
    async deleteQuestion(id) {
      const db = load();
      delete db.questions[id];
      save(db);
    },
    async saveSettings(settings) {
      const db = load();
      db.settings = { ...DEFAULT_SETTINGS, ...settings };
      save(db);
    },
    async submitResult({ name, score, total, timeMs, answers }) {
      const db = load();
      const key = normalizeKey(name);
      const prev = db.leaderboard[key];
      let status = "first";

      if (!prev) {
        db.leaderboard[key] = { key, name, bestScore: score, total, bestTimeMs: timeMs, attempts: 1, updatedAt: Date.now() };
      } else {
        const beatPersonal = score > prev.bestScore || (score === prev.bestScore && timeMs < prev.bestTimeMs);
        db.leaderboard[key] = {
          ...prev,
          name,
          total,
          attempts: (prev.attempts || 1) + 1,
          bestScore: beatPersonal ? score : prev.bestScore,
          bestTimeMs: beatPersonal ? timeMs : prev.bestTimeMs,
          updatedAt: Date.now()
        };
        status = beatPersonal ? "improved" : "protected";
      }

      for (const a of answers) {
        const q = db.questions[a.qId];
        if (q) {
          q.stats = q.stats || { attempts: 0, correct: 0 };
          q.stats.attempts += 1;
          if (a.correct) q.stats.correct += 1;
        }
      }

      const prevRec = db.record;
      let brokeRecord = false;
      if (score > 0 && (!prevRec || score > prevRec.score)) {
        brokeRecord = true;
        db.record = {
          holder: name,
          score,
          total,
          prevHolder: prevRec ? prevRec.holder : null,
          prevScore: prevRec ? prevRec.score : 0,
          timestamp: Date.now()
        };
      }

      save(db);
      return { status, bestEntry: db.leaderboard[key], brokeRecord };
    },
    async deletePlayer(key) {
      const db = load();
      delete db.leaderboard[key];
      save(db);
    },
    async resetLeaderboard() {
      const db = load();
      db.leaderboard = {};
      db.record = null;
      Object.values(db.questions).forEach((q) => { q.stats = { attempts: 0, correct: 0 }; });
      save(db);
    },
    async wipeAll() {
      save({ settings: { ...DEFAULT_SETTINGS }, questions: {}, leaderboard: {}, record: null });
    }
  };
}

async function createFirebaseBackend() {
  const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
  const {
    getDatabase, ref, get, set, update, remove, onValue, runTransaction, onDisconnect, increment
  } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js");

  const app = initializeApp(FIREBASE_CONFIG);
  const db = getDatabase(app);

  return {
    mode: "Firebase Jonli",
    subscribe(fn) {
      onValue(ref(db, "quiz11f"), (snap) => {
        const raw = snap.val() || {};
        fn({
          settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) },
          questions: raw.questions || {},
          leaderboard: raw.leaderboard || {},
          record: raw.record || null
        });
      });
    },
    subscribePresence(fn) {
      const sid = "u_" + Math.random().toString(36).slice(2, 10);
      const userRef = ref(db, `quiz11f_presence/${sid}`);
      set(userRef, true);
      onDisconnect(userRef).remove();
      onValue(ref(db, "quiz11f_presence"), (snap) => {
        fn(Math.max(1, Object.keys(snap.val() || {}).length));
      });
    },
    async saveQuestion(q) {
      await set(ref(db, `quiz11f/questions/${q.id}`), q);
    },
    async deleteQuestion(id) {
      await remove(ref(db, `quiz11f/questions/${id}`));
    },
    async saveSettings(settings) {
      await set(ref(db, "quiz11f/settings"), { ...DEFAULT_SETTINGS, ...settings });
    },
    async submitResult({ name, score, total, timeMs, answers }) {
      const key = normalizeKey(name);
      let status = "first";

      const txRes = await runTransaction(ref(db, `quiz11f/leaderboard/${key}`), (prev) => {
        if (!prev) {
          status = "first";
          return { key, name, bestScore: score, total, bestTimeMs: timeMs, attempts: 1, updatedAt: Date.now() };
        }
        const beatPersonal = score > prev.bestScore || (score === prev.bestScore && timeMs < prev.bestTimeMs);
        status = beatPersonal ? "improved" : "protected";
        return {
          ...prev,
          name,
          total,
          attempts: (prev.attempts || 1) + 1,
          bestScore: beatPersonal ? score : prev.bestScore,
          bestTimeMs: beatPersonal ? timeMs : prev.bestTimeMs,
          updatedAt: Date.now()
        };
      });

      const statUpdates = {};
      for (const a of answers) {
        statUpdates[`quiz11f/questions/${a.qId}/stats/attempts`] = increment(1);
        if (a.correct) statUpdates[`quiz11f/questions/${a.qId}/stats/correct`] = increment(1);
      }
      if (Object.keys(statUpdates).length) await update(ref(db), statUpdates);

      let brokeRecord = false;
      if (score > 0) {
        await runTransaction(ref(db, "quiz11f/record"), (prevRec) => {
          if (!prevRec || score > prevRec.score) {
            brokeRecord = true;
            return {
              holder: name,
              score,
              total,
              prevHolder: prevRec ? prevRec.holder : null,
              prevScore: prevRec ? prevRec.score : 0,
              timestamp: Date.now()
            };
          }
          brokeRecord = false;
          return prevRec;
        });
      }

      return { status, bestEntry: txRes.snapshot.val(), brokeRecord };
    },
    async deletePlayer(key) {
      await remove(ref(db, `quiz11f/leaderboard/${key}`));
    },
    async resetLeaderboard() {
      const updates = {
        "quiz11f/leaderboard": null,
        "quiz11f/record": null
      };
      const snap = await get(ref(db, "quiz11f/questions"));
      if (snap.exists()) {
        Object.keys(snap.val()).forEach((qId) => {
          updates[`quiz11f/questions/${qId}/stats`] = { attempts: 0, correct: 0 };
        });
      }
      await update(ref(db), updates);
    },
    async wipeAll() {
      await remove(ref(db, "quiz11f"));
    }
  };
}

/* ==================== UMUMIY CHIZISH FUNKSIYALARI ==================== */

function getSortedQuestions(questionsMap) {
  return Object.values(questionsMap || {}).sort((a, b) => (a.order || 0) - (b.order || 0));
}

function getSortedLeaderboard(lbMap) {
  return Object.values(lbMap || {}).sort((a, b) => {
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    return (a.bestTimeMs || 0) - (b.bestTimeMs || 0);
  });
}

function renderLeaderboardRows(tbody, list, withDelete = false) {
  if (!tbody) return;
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="${withDelete ? 6 : 5}" class="muted center">Hozircha natijalar yo'q.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map((entry, idx) => {
    const rank = idx + 1;
    const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank;
    const rankClass = rank <= 3 ? `rank-${rank}` : "";
    return `
      <tr>
        <td class="${rankClass}">${medal}</td>
        <td class="${rankClass}">${escapeHtml(entry.name)}</td>
        <td><strong>${entry.bestScore}</strong> / ${entry.total}</td>
        <td class="muted">${formatTime(entry.bestTimeMs || 0)}</td>
        <td class="muted">${entry.attempts || 1}</td>
        ${withDelete ? `<td><button class="btn btn-sm btn-outline del-player-btn" data-key="${escapeHtml(entry.key)}">✕</button></td>` : ""}
      </tr>
    `;
  }).join("");
}

function renderPartyAwards(container, questionsList) {
  if (!container) return;
  const withData = questionsList.filter((q) => q.stats && q.stats.attempts > 0);
  if (!withData.length) {
    container.innerHTML = "";
    return;
  }
  const scored = withData.map((q) => ({
    q,
    thumb: getQuestionImages(q)[0] || "",
    rate: Math.round(((q.stats.correct || 0) / q.stats.attempts) * 100),
    answerName: q.options[q.correctIndex] || "Noma'lum"
  }));
  const hardest = [...scored].sort((a, b) => a.rate - b.rate)[0];
  const easiest = [...scored].sort((a, b) => b.rate - a.rate)[0];

  container.innerHTML = `
    <div class="award-card">
      <img src="${hardest.thumb}" alt="Niqob ustasi" />
      <div>
        <div class="eyebrow">🎭 NIQOB USTASI</div>
        <strong>${escapeHtml(hardest.answerName)}</strong>
        <p class="muted small">Sinfdoshlarning atigi ${hardest.rate}% qismi uni tanidi!</p>
      </div>
    </div>
    <div class="award-card">
      <img src="${easiest.thumb}" alt="Umuman o'zgarmagan" />
      <div>
        <div class="eyebrow">⏳ UMUMAN O'ZGARMAGAN</div>
        <strong>${escapeHtml(easiest.answerName)}</strong>
        <p class="muted small">${easiest.rate}% sinfdosh uni darrov tanidi!</p>
      </div>
    </div>
  `;
}

/* ========================== O'YINCHI SAHIFASI ========================== */

function initPlayerPage(backend) {
  let state = { settings: DEFAULT_SETTINGS, questions: {}, leaderboard: {}, record: null };
  let lastRecordTs = PAGE_LOADED_AT;
  let bannerTimer = null;

  let session = null;
  let timerInterval = null;
  let questionLocked = false;
  let zoomImages = [];
  let zoomIndex = 0;

  const els = {
    onlineCount: document.getElementById("onlineCount"),
    recordPillText: document.getElementById("recordPillText"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    recordBanner: document.getElementById("recordBanner"),
    recordBannerText: document.getElementById("recordBannerText"),
    lockedScreen: document.getElementById("lockedScreen"),
    startScreen: document.getElementById("startScreen"),
    quizScreen: document.getElementById("quizScreen"),
    resultScreen: document.getElementById("resultScreen"),
    playerNameInput: document.getElementById("playerNameInput"),
    startQuizBtn: document.getElementById("startQuizBtn"),
    quizCountBadge: document.getElementById("quizCountBadge"),
    startError: document.getElementById("startError"),
    startLeaderboardBody: document.getElementById("startLeaderboardBody"),
    qCounter: document.getElementById("qCounter"),
    qScoreLive: document.getElementById("qScoreLive"),
    timerText: document.getElementById("timerText"),
    timerFill: document.getElementById("timerFill"),
    photoGallery: document.getElementById("photoGallery"),
    hintBtn: document.getElementById("hintBtn"),
    hintBox: document.getElementById("hintBox"),
    optionsGrid: document.getElementById("optionsGrid"),
    feedbackBar: document.getElementById("feedbackBar"),
    resultEmoji: document.getElementById("resultEmoji"),
    resultTitle: document.getElementById("resultTitle"),
    resultScoreBig: document.getElementById("resultScoreBig"),
    resultBestNote: document.getElementById("resultBestNote"),
    resultAccuracyText: document.getElementById("resultAccuracyText"),
    resultTimeText: document.getElementById("resultTimeText"),
    playAgainBtn: document.getElementById("playAgainBtn"),
    resultLeaderboardBody: document.getElementById("resultLeaderboardBody"),
    awardsContainer: document.getElementById("awardsContainer"),
    zoomModal: document.getElementById("zoomModal"),
    zoomModalImg: document.getElementById("zoomModalImg"),
    closeZoomBtn: document.getElementById("closeZoomBtn"),
    zoomSwitcher: document.getElementById("zoomSwitcher"),
    zoomPrevBtn: document.getElementById("zoomPrevBtn"),
    zoomNextBtn: document.getElementById("zoomNextBtn"),
    zoomCounterText: document.getElementById("zoomCounterText")
  };

  els.playerNameInput.value = localStorage.getItem("class11f_player_name") || "";

  els.soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    els.soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
  });

  // 1 yoki 2 ta rasmni zoom qilish va o'rtasida almashish
  function updateZoomView() {
    if (!zoomImages.length) return;
    els.zoomModalImg.src = zoomImages[zoomIndex];
    const isDual = zoomImages.length > 1;
    els.zoomSwitcher.classList.toggle("hidden", !isDual);
    if (isDual) {
      els.zoomCounterText.textContent = `${zoomIndex + 1} / ${zoomImages.length}`;
      els.zoomPrevBtn.disabled = zoomIndex === 0;
      els.zoomNextBtn.disabled = zoomIndex === zoomImages.length - 1;
    }
  }

  function openZoom(images, startIdx = 0) {
    zoomImages = images;
    zoomIndex = startIdx;
    updateZoomView();
    els.zoomModal.classList.remove("hidden");
  }

  els.zoomPrevBtn.addEventListener("click", () => {
    if (zoomIndex > 0) { zoomIndex -= 1; updateZoomView(); }
  });
  els.zoomNextBtn.addEventListener("click", () => {
    if (zoomIndex < zoomImages.length - 1) { zoomIndex += 1; updateZoomView(); }
  });
  els.closeZoomBtn.addEventListener("click", () => els.zoomModal.classList.add("hidden"));
  els.zoomModal.querySelector(".modal-backdrop").addEventListener("click", () => {
    els.zoomModal.classList.add("hidden");
  });

  els.hintBtn.addEventListener("click", () => {
    els.hintBox.classList.remove("hidden");
    els.hintBtn.classList.add("hidden");
  });

  function showRecordBanner(rec) {
    els.recordBannerText.textContent = rec.prevHolder
      ? `YANGI REKORD! ${rec.holder} ${rec.prevHolder}ning ${rec.prevScore}/${rec.total} rekordini ${rec.score}/${rec.total} bilan yangiladi!`
      : `YANGI REKORD! ${rec.holder} ${rec.score}/${rec.total} bilan ilk rekordni o'rnatdi!`;
    els.recordBanner.classList.remove("hidden");
    SFX.record();
    launchConfetti(80);
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => els.recordBanner.classList.add("hidden"), 6500);
  }

  function showScreen(name) {
    els.lockedScreen.classList.toggle("hidden", name !== "locked");
    els.startScreen.classList.toggle("hidden", name !== "start");
    els.quizScreen.classList.toggle("hidden", name !== "quiz");
    els.resultScreen.classList.toggle("hidden", name !== "result");
  }

  backend.subscribePresence((n) => { els.onlineCount.textContent = n; });

  backend.subscribe((next) => {
    state = next;
    const qList = getSortedQuestions(state.questions);
    const lbList = getSortedLeaderboard(state.leaderboard);

    els.quizCountBadge.textContent = `📸 ${qList.length} ta savol`;
    renderLeaderboardRows(els.startLeaderboardBody, lbList);
    renderLeaderboardRows(els.resultLeaderboardBody, lbList);
    renderPartyAwards(els.awardsContainer, qList);

    if (state.record) {
      els.recordPillText.textContent = `${state.record.holder} (${state.record.score}/${state.record.total})`;
      if (state.record.timestamp > lastRecordTs) {
        lastRecordTs = state.record.timestamp;
        showRecordBanner(state.record);
      }
    } else {
      els.recordPillText.textContent = "Hozircha rekord yo'q";
    }

    if (state.settings.locked && !session) {
      showScreen("locked");
    } else if (!state.settings.locked && !session && els.resultScreen.classList.contains("hidden")) {
      showScreen("start");
    }
  });

  function startQuiz() {
    const name = els.playerNameInput.value.trim();
    const qList = getSortedQuestions(state.questions);

    if (name.length < 2) {
      els.startError.textContent = "Iltimos, ismingizni kiriting (kamida 2 ta harf).";
      els.startError.classList.remove("hidden");
      return;
    }
    if (!qList.length) {
      els.startError.textContent = "Hozircha rasmlar yuklanmagan! Boshlovchidan rasmlarni qo'shishni so'rang.";
      els.startError.classList.remove("hidden");
      return;
    }

    els.startError.classList.add("hidden");
    localStorage.setItem("class11f_player_name", name);

    const orderedQuestions = state.settings.shuffleQuestions ? fisherYatesShuffle(qList) : qList;
    const deck = orderedQuestions.map((q) => {
      const mappedOptions = q.options.map((text, idx) => ({
        text,
        isCorrect: idx === q.correctIndex
      }));
      return {
        id: q.id,
        images: getQuestionImages(q),
        hint: q.hint || "",
        options: state.settings.shuffleOptions ? fisherYatesShuffle(mappedOptions) : mappedOptions
      };
    });

    session = {
      name,
      deck,
      index: 0,
      score: 0,
      answers: [],
      startedAt: Date.now()
    };

    showScreen("quiz");
    renderCurrentQuestion();
  }

  function renderCurrentQuestion() {
    clearInterval(timerInterval);
    questionLocked = false;
    els.zoomModal.classList.add("hidden");
    const q = session.deck[session.index];

    els.qCounter.textContent = `${session.index + 1} / ${session.deck.length}`;
    els.qScoreLive.textContent = `Ball: ${session.score}`;
    els.feedbackBar.classList.add("hidden");

    // 1 yoki 2 ta rasmni chizish
    const imgs = q.images || [];
    els.photoGallery.className = `photo-gallery ${imgs.length > 1 ? "dual" : ""}`;
    els.photoGallery.innerHTML = "";
    imgs.forEach((src, idx) => {
      const tile = document.createElement("div");
      tile.className = "photo-tile";
      tile.innerHTML = `
        <img src="${src}" alt="Sirli bolalik rasmi ${idx + 1}" />
        ${imgs.length > 1 ? `<span class="photo-badge">${idx + 1}-rasm</span>` : ""}
        <button type="button" class="zoom-fab" title="Rasmni yaqinlashtirish">🔍 Kattalashtirish</button>
      `;
      tile.addEventListener("click", () => openZoom(imgs, idx));
      els.photoGallery.appendChild(tile);
    });

    els.hintBox.classList.add("hidden");
    if (q.hint) {
      els.hintBox.textContent = `💡 ${q.hint}`;
      els.hintBtn.classList.remove("hidden");
    } else {
      els.hintBtn.classList.add("hidden");
    }

    els.optionsGrid.innerHTML = "";
    q.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.className = `option-btn c${idx}`;
      btn.innerHTML = `<span class="option-shape">${SHAPES[idx]}</span><span>${escapeHtml(opt.text)}</span>`;
      btn.addEventListener("click", () => handleAnswer(idx));
      els.optionsGrid.appendChild(btn);
    });

    const limit = Number(state.settings.timerSec) || 0;
    if (limit > 0) {
      let remaining = limit;
      els.timerText.textContent = `${remaining} s`;
      els.timerFill.style.width = "100%";
      timerInterval = setInterval(() => {
        remaining -= 0.25;
        const pct = Math.max(0, (remaining / limit) * 100);
        els.timerFill.style.width = `${pct}%`;
        els.timerText.textContent = `${Math.ceil(Math.max(0, remaining))} s`;
        if (remaining <= 0) {
          clearInterval(timerInterval);
          handleAnswer(-1);
        }
      }, 250);
    } else {
      els.timerText.textContent = "∞";
      els.timerFill.style.width = "100%";
    }
  }

  function handleAnswer(selectedIdx) {
    if (questionLocked) return;
    questionLocked = true;
    clearInterval(timerInterval);

    const q = session.deck[session.index];
    const buttons = [...els.optionsGrid.querySelectorAll(".option-btn")];
    const picked = selectedIdx >= 0 ? q.options[selectedIdx] : null;
    const isCorrect = Boolean(picked && picked.isCorrect);

    if (isCorrect) session.score += 1;
    session.answers.push({ qId: q.id, correct: isCorrect });
    els.qScoreLive.textContent = `Ball: ${session.score}`;

    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      const opt = q.options[idx];
      if (idx === selectedIdx && isCorrect) {
        btn.classList.add("is-correct");
      } else if (idx === selectedIdx && !isCorrect) {
        btn.classList.add("is-wrong");
      } else if (opt.isCorrect && !state.settings.antiCheat) {
        btn.classList.add("is-correct");
      } else {
        btn.classList.add("is-dim");
      }
    });

    els.feedbackBar.classList.remove("hidden", "ok", "bad");
    if (isCorrect) {
      SFX.correct();
      els.feedbackBar.classList.add("ok");
      els.feedbackBar.textContent = `Topdingiz! Bu — ${picked.text}.`;
    } else {
      SFX.wrong();
      els.feedbackBar.classList.add("bad");
      const rightName = q.options.find((o) => o.isCorrect)?.text || "";
      els.feedbackBar.textContent = state.settings.antiCheat
        ? (selectedIdx === -1 ? "Vaqt tugadi! To'g'ri javob sir saqlanadi." : "Afsus, noto'g'ri! Anti-Cheat rejimida to'g'ri javob sir saqlanadi.")
        : (selectedIdx === -1 ? `Vaqt tugadi! Aslida bu ${rightName} edi.` : `Xato! Aslida bu ${rightName} edi.`);
    }

    setTimeout(() => {
      session.index += 1;
      if (session.index < session.deck.length) {
        renderCurrentQuestion();
      } else {
        finishQuiz();
      }
    }, 1250);
  }

  async function finishQuiz() {
    const total = session.deck.length;
    const timeMs = Date.now() - session.startedAt;
    const pct = Math.round((session.score / total) * 100);

    const res = await backend.submitResult({
      name: session.name,
      score: session.score,
      total,
      timeMs,
      answers: session.answers
    });

    els.resultScoreBig.textContent = `${session.score} / ${total}`;
    els.resultAccuracyText.textContent = `${pct}%`;
    els.resultTimeText.textContent = formatTime(timeMs);

    if (res.brokeRecord) {
      els.resultEmoji.textContent = "👑";
      els.resultTitle.textContent = `YANGI SINF REKORDI, ${session.name}!`;
      els.resultBestNote.textContent = "Siz jonli reytingda 1-o'ringa chiqdingiz!";
    } else if (res.status === "protected") {
      els.resultEmoji.textContent = "🛡️";
      els.resultTitle.textContent = `Yaxshi urinish, ${session.name}!`;
      els.resultBestNote.textContent = `Oldingi eng yaxshi natijangiz (${res.bestEntry.bestScore}/${total}) reytingda saqlanib qoldi!`;
    } else if (res.status === "improved") {
      els.resultEmoji.textContent = "🔥";
      els.resultTitle.textContent = `Shaxsiy rekord yangilandi, ${session.name}!`;
      els.resultBestNote.textContent = `Reytingdagi natijangiz ${res.bestEntry.bestScore}/${total} ga ko'tarildi!`;
    } else {
      els.resultEmoji.textContent = pct >= 70 ? "🎉" : "🕵️";
      els.resultTitle.textContent = `Barakalla, ${session.name}!`;
      els.resultBestNote.textContent = "Natijangiz 11-F sinf jonli reytingiga qo'shildi.";
    }

    SFX.finish();
    if (pct >= 70) launchConfetti(70);
    session = null;
    showScreen("result");
  }

  els.startQuizBtn.addEventListener("click", startQuiz);
  els.playerNameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") startQuiz(); });
  els.playAgainBtn.addEventListener("click", () => showScreen("start"));
}

/* ========================== ADMIN SAHIFASI ========================== */

function initAdminPage(backend) {
  let state = { settings: DEFAULT_SETTINGS, questions: {}, leaderboard: {}, record: null };
  let photoData1 = "";
  let photoData2 = "";

  const els = {
    pinOverlay: document.getElementById("pinOverlay"),
    pinInput: document.getElementById("pinInput"),
    pinSubmitBtn: document.getElementById("pinSubmitBtn"),
    pinError: document.getElementById("pinError"),
    adminApp: document.getElementById("adminApp"),
    backendStatusBadge: document.getElementById("backendStatusBadge"),
    adminQuestionCount: document.getElementById("adminQuestionCount"),
    adminPlayerCount: document.getElementById("adminPlayerCount"),
    adminOnlineCount: document.getElementById("adminOnlineCount"),
    qFormTitle: document.getElementById("qFormTitle"),
    editQId: document.getElementById("editQId"),
    photoDropZone1: document.getElementById("photoDropZone1"),
    photoInput1: document.getElementById("photoInput1"),
    photoPreview1: document.getElementById("photoPreview1"),
    photoMeta1: document.getElementById("photoMeta1"),
    photoDropZone2: document.getElementById("photoDropZone2"),
    photoInput2: document.getElementById("photoInput2"),
    photoPreview2: document.getElementById("photoPreview2"),
    photoMeta2: document.getElementById("photoMeta2"),
    removePhoto2Btn: document.getElementById("removePhoto2Btn"),
    opts: [0, 1, 2, 3].map((i) => document.getElementById(`opt${i}`)),
    hintInput: document.getElementById("hintInput"),
    saveQuestionBtn: document.getElementById("saveQuestionBtn"),
    cancelEditBtn: document.getElementById("cancelEditBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    loadDemoBtn: document.getElementById("loadDemoBtn"),
    questionsList: document.getElementById("questionsList"),
    toggleLocked: document.getElementById("toggleLocked"),
    toggleShuffleOptions: document.getElementById("toggleShuffleOptions"),
    toggleShuffleQuestions: document.getElementById("toggleShuffleQuestions"),
    toggleAntiCheat: document.getElementById("toggleAntiCheat"),
    timerSelect: document.getElementById("timerSelect"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),
    settingsToast: document.getElementById("settingsToast"),
    resetLeaderboardBtn: document.getElementById("resetLeaderboardBtn"),
    wipeAllBtn: document.getElementById("wipeAllBtn"),
    adminAwardsGrid: document.getElementById("adminAwardsGrid"),
    adminLeaderboardBody: document.getElementById("adminLeaderboardBody"),
    photoStatsList: document.getElementById("photoStatsList")
  };

  const unlock = () => {
    if (els.pinInput.value.trim() === ADMIN_PIN) {
      sessionStorage.setItem("class11f_admin_ok", "1");
      els.pinOverlay.classList.add("hidden");
      els.adminApp.classList.remove("hidden");
    } else {
      els.pinError.classList.remove("hidden");
    }
  };
  if (sessionStorage.getItem("class11f_admin_ok") === "1") {
    els.pinOverlay.classList.add("hidden");
    els.adminApp.classList.remove("hidden");
  }
  els.pinSubmitBtn.addEventListener("click", unlock);
  els.pinInput.addEventListener("keydown", (e) => { if (e.key === "Enter") unlock(); });

  els.backendStatusBadge.innerHTML = USE_FIREBASE
    ? `<span class="dot"></span> Firebase Jonli`
    : `<span class="dot dot-warn"></span> Lokal sinov rejimi`;

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.remove("hidden");
    });
  });

  // 1-rasm va 2-rasm uchun umumiy yuklash funksiyasi
  function setPhotoSlot(slot, dataUrl, showKb = false) {
    const isFirst = slot === 1;
    if (isFirst) photoData1 = dataUrl;
    else photoData2 = dataUrl;

    const preview = isFirst ? els.photoPreview1 : els.photoPreview2;
    const zone = isFirst ? els.photoDropZone1 : els.photoDropZone2;
    const meta = isFirst ? els.photoMeta1 : els.photoMeta2;
    const input = isFirst ? els.photoInput1 : els.photoInput2;

    if (dataUrl) {
      preview.src = dataUrl;
      preview.classList.remove("hidden");
      zone.querySelector(".drop-placeholder").classList.add("hidden");
      if (showKb) {
        const kb = Math.round((dataUrl.length * 3) / 4 / 1024);
        meta.textContent = `Siqilgan hajm: ~${kb} KB`;
      } else {
        meta.textContent = "";
      }
      if (!isFirst) els.removePhoto2Btn.classList.remove("hidden");
    } else {
      preview.src = "";
      preview.classList.add("hidden");
      zone.querySelector(".drop-placeholder").classList.remove("hidden");
      meta.textContent = "";
      input.value = "";
      if (!isFirst) els.removePhoto2Btn.classList.add("hidden");
    }
  }

  function bindDropZone(slot, zone, input) {
    const handleFile = async (file) => {
      if (!file || !file.type.startsWith("image/")) return;
      const compressed = await compressImage(file);
      setPhotoSlot(slot, compressed, true);
    };
    zone.addEventListener("click", () => input.click());
    input.addEventListener("change", (e) => handleFile(e.target.files[0]));
    zone.addEventListener("dragover", (e) => e.preventDefault());
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      handleFile(e.dataTransfer.files[0]);
    });
  }

  bindDropZone(1, els.photoDropZone1, els.photoInput1);
  bindDropZone(2, els.photoDropZone2, els.photoInput2);
  els.removePhoto2Btn.addEventListener("click", () => setPhotoSlot(2, ""));

  function resetForm() {
    els.editQId.value = "";
    els.qFormTitle.textContent = "Bolalik rasmini qo'shish";
    els.saveQuestionBtn.textContent = "Savolni saqlash";
    els.cancelEditBtn.classList.add("hidden");
    setPhotoSlot(1, "");
    setPhotoSlot(2, "");
    els.opts.forEach((input) => { input.value = ""; });
    document.querySelector('input[name="correctRadio"][value="0"]').checked = true;
    els.hintInput.value = "";
  }

  els.cancelEditBtn.addEventListener("click", resetForm);

  els.saveQuestionBtn.addEventListener("click", async () => {
    const options = els.opts.map((i) => i.value.trim());
    const correctIndex = Number(document.querySelector('input[name="correctRadio"]:checked').value);
    if (!photoData1) return alert("Avval 1-rasmni (asosiy rasmni) yuklang.");
    if (options.some((o) => !o)) return alert("Iltimos, barcha 4 ta variantni to'ldiring.");

    const existingId = els.editQId.value;
    const prevQ = existingId ? state.questions[existingId] : null;
    const id = existingId || "q_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    const images = photoData2 ? [photoData1, photoData2] : [photoData1];

    await backend.saveQuestion({
      id,
      image: images[0],
      images,
      options,
      correctIndex,
      hint: els.hintInput.value.trim(),
      order: prevQ ? prevQ.order : Object.keys(state.questions).length + 1,
      stats: prevQ?.stats || { attempts: 0, correct: 0 }
    });
    resetForm();
  });

  // Sinov uchun 3 ta namuna (1-savolda 2 ta rasm, qolganlarida 1 tadan rasm)
  els.loadDemoBtn.addEventListener("click", async () => {
    const makeSvg = (label, bg) =>
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450">
          <rect width="100%" height="100%" fill="${bg}"/>
          <circle cx="300" cy="180" r="78" fill="#fde68a"/>
          <circle cx="272" cy="168" r="9" fill="#1e293b"/>
          <circle cx="328" cy="168" r="9" fill="#1e293b"/>
          <path d="M268 208 Q300 236 332 208" stroke="#1e293b" stroke-width="7" fill="none" stroke-linecap="round"/>
          <text x="300" y="340" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="bold">${label}</text>
        </svg>`
      );

    const demos = [
      {
        images: [makeSvg("4 yosh • Bog'cha (1-rasm)", "#1e3a8a"), makeSvg("7 yosh • 1-sinf (2-rasm)", "#1d4ed8")],
        options: ["Davlatbibi", "Komila", "Odina", "Zahro"],
        correctIndex: 1,
        hint: "Ikkala rasmda ham tabassumi bir xil"
      },
      {
        images: [makeSvg("5 yosh • Bog'cha davri", "#4c1d95")],
        options: ["Aziz", "Sardor", "Javohir", "Timur"],
        correctIndex: 2,
        hint: "Soch turmagi deyarli o'zgarmagan"
      },
      {
        images: [makeSvg("7 yosh • Birinchi qo'ng'iroq", "#064e3b")],
        options: ["Madina", "Sevara", "Malika", "Dilnoza"],
        correctIndex: 0,
        hint: "Doim oldingi partada o'tirardi"
      }
    ];
    for (let i = 0; i < demos.length; i++) {
      const d = demos[i];
      await backend.saveQuestion({
        id: "demo_" + Date.now() + "_" + i,
        image: d.images[0],
        images: d.images,
        options: d.options,
        correctIndex: d.correctIndex,
        hint: d.hint,
        order: Object.keys(state.questions).length + i + 1,
        stats: { attempts: 0, correct: 0 }
      });
    }
  });

  els.exportJsonBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(getSortedQuestions(state.questions), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "11f-sinf-test-zaxira.json";
    a.click();
  });

  els.importJsonInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const list = JSON.parse(await file.text());
      for (const q of list) {
        const imgs = getQuestionImages(q);
        if (imgs.length && Array.isArray(q.options) && q.options.length === 4) {
          await backend.saveQuestion({
            ...q,
            id: q.id || "q_" + Math.random().toString(36).slice(2, 9),
            image: imgs[0],
            images: imgs
          });
        }
      }
      alert(`${list.length} ta savol muvaffaqiyatli yuklandi.`);
    } catch {
      alert("JSON fayl noto'g'ri formatda.");
    }
    e.target.value = "";
  });

  els.saveSettingsBtn.addEventListener("click", async () => {
    await backend.saveSettings({
      locked: els.toggleLocked.checked,
      shuffleOptions: els.toggleShuffleOptions.checked,
      shuffleQuestions: els.toggleShuffleQuestions.checked,
      antiCheat: els.toggleAntiCheat.checked,
      timerSec: Number(els.timerSelect.value)
    });
    els.settingsToast.classList.remove("hidden");
    setTimeout(() => els.settingsToast.classList.add("hidden"), 2500);
  });

  els.resetLeaderboardBtn.addEventListener("click", async () => {
    if (confirm("Barcha ballar, joriy rekord va rasmlar statistikasi tozalansinmi? Rasmlar o'chmaydi.")) {
      await backend.resetLeaderboard();
    }
  });

  els.wipeAllBtn.addEventListener("click", async () => {
    if (confirm("MAXFIYLIK TOZALASHI: Bazadagi BARCHA bolalik rasmlari, ballar va rekordlar butunlay o'chirilsinmi?")) {
      await backend.wipeAll();
      resetForm();
    }
  });

  backend.subscribePresence((n) => { els.adminOnlineCount.textContent = n; });

  backend.subscribe((next) => {
    state = next;
    const qList = getSortedQuestions(state.questions);
    const lbList = getSortedLeaderboard(state.leaderboard);

    els.adminQuestionCount.textContent = qList.length;
    els.adminPlayerCount.textContent = lbList.length;

    els.toggleLocked.checked = Boolean(state.settings.locked);
    els.toggleShuffleOptions.checked = Boolean(state.settings.shuffleOptions);
    els.toggleShuffleQuestions.checked = Boolean(state.settings.shuffleQuestions);
    els.toggleAntiCheat.checked = Boolean(state.settings.antiCheat);
    els.timerSelect.value = String(state.settings.timerSec ?? 20);

    els.questionsList.innerHTML = qList.length
      ? qList.map((q, i) => {
          const imgs = getQuestionImages(q);
          return `
            <div class="q-admin-item">
              <div class="q-admin-thumbs ${imgs.length > 1 ? "dual" : ""}">
                ${imgs.map((src, k) => `<img src="${src}" alt="${i + 1}-savol, ${k + 1}-rasm" />`).join("")}
              </div>
              <span class="muted small">📸 ${imgs.length} ta rasm</span>
              <ul class="q-admin-opts">
                ${q.options.map((opt, idx) => `<li class="${idx === q.correctIndex ? "right" : "muted"}">${idx === q.correctIndex ? "✓" : "•"} ${escapeHtml(opt)}</li>`).join("")}
              </ul>
              ${q.hint ? `<p class="muted small">💡 ${escapeHtml(q.hint)}</p>` : ""}
              <div class="btn-group">
                <button class="btn btn-sm btn-outline edit-q-btn" data-id="${q.id}">Tahrirlash</button>
                <button class="btn btn-sm btn-outline del-q-btn" data-id="${q.id}">O'chirish</button>
              </div>
            </div>
          `;
        }).join("")
      : `<p class="muted">Hozircha bolalik rasmlari qo'shilmagan.</p>`;

    els.questionsList.querySelectorAll(".edit-q-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = state.questions[btn.dataset.id];
        if (!q) return;
        const imgs = getQuestionImages(q);
        els.editQId.value = q.id;
        els.qFormTitle.textContent = "Savolni tahrirlash";
        els.saveQuestionBtn.textContent = "O'zgarishlarni saqlash";
        els.cancelEditBtn.classList.remove("hidden");
        setPhotoSlot(1, imgs[0] || "");
        setPhotoSlot(2, imgs[1] || "");
        q.options.forEach((opt, idx) => { els.opts[idx].value = opt; });
        document.querySelector(`input[name="correctRadio"][value="${q.correctIndex}"]`).checked = true;
        els.hintInput.value = q.hint || "";
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    els.questionsList.querySelectorAll(".del-q-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (confirm("Ushbu rasmli savolni o'chirasizmi?")) await backend.deleteQuestion(btn.dataset.id);
      });
    });

    renderLeaderboardRows(els.adminLeaderboardBody, lbList, true);
    els.adminLeaderboardBody.querySelectorAll(".del-player-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (confirm("Ushbu ishtirokchini reytingdan o'chirasizmi?")) {
          await backend.deletePlayer(btn.dataset.key);
        }
      });
    });

    renderPartyAwards(els.adminAwardsGrid, qList);
    els.photoStatsList.innerHTML = qList.length
      ? qList.map((q) => {
          const att = q.stats?.attempts || 0;
          const cor = q.stats?.correct || 0;
          const pct = att ? Math.round((cor / att) * 100) : 0;
          const thumb = getQuestionImages(q)[0] || "";
          return `
            <div class="stat-row-item">
              <img src="${thumb}" alt="" />
              <div style="min-width:110px;">
                <strong>${escapeHtml(q.options[q.correctIndex])}</strong>
                <div class="muted small">${cor}/${att} to'g'ri</div>
              </div>
              <div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div>
              <strong style="min-width:44px;text-align:right;">${pct}%</strong>
            </div>
          `;
        }).join("")
      : `<p class="muted">Sinfdoshlar o'ynashni boshlagach, statistika shu yerda ko'rinadi.</p>`;
  });
}

/* ========================== ISHGA TUSHIRISH ========================== */

(async function init() {
  startSnow();
  const backend = USE_FIREBASE ? await createFirebaseBackend() : createLocalBackend();
  const page = document.body.dataset.page;
  if (page === "admin") initAdminPage(backend);
  else initPlayerPage(backend);
})();
