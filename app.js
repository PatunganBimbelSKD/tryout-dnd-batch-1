(() => {
  'use strict';

  // Login sederhana sisi-browser: cocok untuk formalitas akses, bukan keamanan tingkat tinggi.
  let QUESTIONS = [];
  let VISUALS = {};
  let ANSWER_DATA = { metadata: {}, answers: [] };
  let ANSWERS = {};
  let SECTION_META = [
    { code: 'TWK', name: 'Tes Wawasan Kebangsaan (TWK)', start: 1, end: 30, count: 30, maxScore: 150, passingGrade: 65 },
    { code: 'TIU', name: 'Tes Intelegensi Umum (TIU)', start: 31, end: 65, count: 35, maxScore: 175, passingGrade: 80 },
    { code: 'TKP', name: 'Tes Karakteristik Pribadi (TKP)', start: 66, end: 110, count: 45, maxScore: 225, passingGrade: 166 }
  ];
  let TOTAL_MAX_SCORE = 550;
  let protectedDataLoaded = false;
  const ALLOWED_EMAILS = new Set([
    'arthacyber@gmail.com',
    'ummulkhatimah66@gmail.com',
    'sricandy72@gmail.com',
    'saya.vendiprasetyo08@gmail.com',
    'citrarahmasari01@gmail.com',
    'shintyachristi1996@gmail.com',
    'naro40984@gmail.com',
    'its05876@gmail.com',
    'kerjaandian70@gmail.com',
    'nfadilahrhmn25@gmail.com',
    'delunastuffofficial@gmail.com',
    'fujaaslamiyah@gmail.com',
    'rizkayato@gmail.com',
    'febrirahmana6@gmail.com',
    'teresiasisca95@gmail.com',
    'triagapinem@gmail.com',
    'idewaayumahayani15@gmail.com',
    'morthen07@gmail.com',
    'yuliambarwati32@gmail.com',
    'shefiyanialdhaputri.19@gmail.com',
    'pelajarperjuangang@gmail.com',
    'aldifa.taufiqurrahman@gmail.com',
    'apriliaanggun124@gmail.com',
    'khainisa721@gmail.com',
    'bilaoliviana@gmail.com',
    'lala31973@gmail.com',
    'rizokaydude@gmail.com',
    'ravenclawboty@gmail.com',
    'mariskaenii@gmail.com',
    'sendyd33@gmail.com'
  ]);
  const ACCESS_PASSWORD = 'luluscpns27';
  const APP_VERSION = '2027.2.0';
  const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
  const TOTAL_SECONDS = 100 * 60;
  const SESSION_KEY = 'patungan-skd-session-v1';
  const ACTIVE_PKG_KEY = 'patungan-skd-active-pkg-v1';

  const PACKAGES = [
    {
      id: 'pretest',
      shortTitle: 'Paket 1 · Pretest',
      badge: 'PAKET 1 · UTUH',
      title: 'PRETEST SKD CPNS 2027 BATCH 1',
      eyebrow: 'BONUS SKD CPNS 2027 · BATCH 1',
      subtitle: '110 soal TWK · TIU · TKP · 100 menit · Paket Pretest asli',
      dataScript: './data.js',
      answerScript: './answer-data.js',
      qVar: 'SKD_QUESTIONS',
      vVar: 'SKD_VISUALS',
      aVar: 'SKD_ANSWER_DATA',
      attemptKey: 'patungan-skd-attempt-v2',
      legacyAttemptKey: 'patungan-skd-attempt-v1',
      historyKey: 'patungan-skd-history-v1'
    },
    {
      id: 'to2',
      shortTitle: 'Paket 2 · Try Out 2',
      badge: 'PAKET 2 · BARU',
      title: 'TRY OUT 2 SKD CPNS 2026 BATCH 1',
      eyebrow: 'TRY OUT 2 SKD CPNS 2026 · BATCH 1',
      subtitle: '110 soal TWK · TIU · TKP · 100 menit · Gambar Figural Asli & Pembahasan Lengkap',
      dataScript: './to2-data.js',
      answerScript: './to2-answer-data.js',
      qVar: 'SKD_TO2_QUESTIONS',
      vVar: 'SKD_TO2_VISUALS',
      aVar: 'SKD_TO2_ANSWER_DATA',
      attemptKey: 'patungan-skd-to2-attempt-v1',
      legacyAttemptKey: null,
      historyKey: 'patungan-skd-to2-history-v1'
    }
  ];

  let activePackageId = (() => {
    try {
      const saved = localStorage.getItem(ACTIVE_PKG_KEY);
      return PACKAGES.some(p => p.id === saved) ? saved : 'pretest';
    } catch (_) {
      return 'pretest';
    }
  })();
  let loadedPackageId = null;

  function getActivePackage(id = activePackageId) {
    return PACKAGES.find(p => p.id === id) || PACKAGES[0];
  }
  const app = document.getElementById('app');
  let timerHandle = null;
  let toastHandle = null;
  let storageWarningShown = false;
  let reviewMode = false;
  let reviewFilter = 'all';

  const readStore = (key) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch (_) { return null; }
  };
  const writeStore = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  };
  const removeStore = (key) => {
    try { localStorage.removeItem(key); return true; }
    catch (_) { return false; }
  };
  let session = readStore(SESSION_KEY);
  let attempt = null;

  function normalizeParticipant(name = '') {
    return String(name).trim().toLocaleLowerCase('id-ID').replace(/\s+/g, ' ');
  }

  function participantKey(name = session?.email || session?.name || 'peserta') {
    return encodeURIComponent(normalizeParticipant(name) || 'peserta');
  }

  function participantAttemptKey(name = session?.email || session?.name || 'peserta', pkgId = activePackageId) {
    const pkg = getActivePackage(pkgId);
    return `${pkg.attemptKey}:${participantKey(name)}`;
  }

  function safeTimestamp(value, fallback = Date.now()) {
    const numeric = typeof value === 'number' ? value : Date.parse(value);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : fallback;
  }

  function normalizeAttemptRecord(saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
    const startedAt = safeTimestamp(saved.startedAt, 0);
    if (!startedAt) return null;
    const deadlineValue = Number(saved.deadline);
    const deadline = Number.isFinite(deadlineValue) && deadlineValue > 0 ? deadlineValue : startedAt + TOTAL_SECONDS * 1000;
    const answers = {};
    if (saved.answers && typeof saved.answers === 'object' && !Array.isArray(saved.answers)) {
      Object.entries(saved.answers).forEach(([rawId, letter]) => {
        const id = Number(rawId);
        if (Number.isInteger(id) && id >= 1 && id <= 110 && /^[A-E]$/.test(String(letter))) answers[id] = String(letter);
      });
    }
    const flags = Array.isArray(saved.flags)
      ? [...new Set(saved.flags.map(Number).filter(id => Number.isInteger(id) && id >= 1 && id <= 110))].sort((a,b) => a-b)
      : [];
    const currentValue = Number(saved.current);
    const fontValue = Number(saved.fontScale);
    return {
      current: Number.isInteger(currentValue) ? Math.min(110, Math.max(1, currentValue)) : 1,
      answers,
      flags,
      startedAt,
      deadline,
      finished: Boolean(saved.finished),
      finishedAt: saved.finished ? safeTimestamp(saved.finishedAt, Date.now()) : null,
      timeUsedSeconds: Math.min(TOTAL_SECONDS, Math.max(0, Number(saved.timeUsedSeconds) || 0)),
      autoSubmitted: Boolean(saved.autoSubmitted),
      fontScale: Number.isFinite(fontValue) ? Math.min(1.25, Math.max(.9, fontValue)) : 1,
      historyId: typeof saved.historyId === 'string' ? saved.historyId.slice(0, 120) : null
    };
  }

  function normalizeHistoryRecord(record, index = 0, name = session?.email || session?.name || 'peserta') {
    if (!record || typeof record !== 'object' || Array.isArray(record) || !record.answers || typeof record.answers !== 'object' || Array.isArray(record.answers)) return null;
    const answers = {};
    Object.entries(record.answers).forEach(([rawId, letter]) => {
      const id = Number(rawId);
      if (Number.isInteger(id) && id >= 1 && id <= 110 && /^[A-E]$/.test(String(letter))) answers[id] = String(letter);
    });
    const finishedAt = safeTimestamp(record.finishedAt, Date.now());
    const startedAt = safeTimestamp(record.startedAt, finishedAt);
    const durationValue = Number(record.timeUsedSeconds);
    const timeUsedSeconds = Number.isFinite(durationValue)
      ? Math.min(TOTAL_SECONDS, Math.max(0, durationValue))
      : Math.min(TOTAL_SECONDS, Math.max(0, Math.round((finishedAt - startedAt) / 1000)));
    const flaggedValue = Number(record.flagged);
    const scoreBreakdown = calculateScores(answers);
    return {
      id: typeof record.id === 'string' && record.id.length <= 120 ? record.id : `local-${finishedAt}-${index}`,
      participant: normalizeParticipant(name),
      startedAt,
      finishedAt,
      timeUsedSeconds,
      answered: Object.keys(answers).length,
      unanswered: 110 - Object.keys(answers).length,
      flagged: Number.isFinite(flaggedValue) ? Math.min(110, Math.max(0, flaggedValue)) : 0,
      autoSubmitted: Boolean(record.autoSubmitted),
      answers,
      score: scoreBreakdown.totalScore,
      scoreBreakdown,
      scoringStatus: 'scored'
    };
  }

  function loadParticipantAttempt(name, pkgId = activePackageId) {
    const pkg = getActivePackage(pkgId);
    const key = participantAttemptKey(name, pkg.id);
    let saved = readStore(key);
    if (!saved && pkg.legacyAttemptKey) {
      const legacy = readStore(pkg.legacyAttemptKey);
      if (legacy) {
        saved = legacy;
        removeStore(pkg.legacyAttemptKey);
      }
    }
    const normalized = normalizeAttemptRecord(saved);
    if (normalized) writeStore(key, normalized);
    else if (saved) removeStore(key);
    return normalized;
  }

  function getParticipantHistory(name = session?.email || session?.name || 'peserta', pkgId = activePackageId) {
    const pkg = getActivePackage(pkgId);
    const allRaw = readStore(pkg.historyKey);
    const all = allRaw && typeof allRaw === 'object' && !Array.isArray(allRaw) ? allRaw : {};
    const key = participantKey(name);
    const history = all[key];
    if (!Array.isArray(history)) return [];
    const normalized = history.map((record, index) => normalizeHistoryRecord(record, index, name)).filter(Boolean)
      .sort((a,b) => a.finishedAt - b.finishedAt);
    if (JSON.stringify(history) !== JSON.stringify(normalized)) {
      all[key] = normalized;
      writeStore(pkg.historyKey, all);
    }
    return normalized;
  }

  function saveParticipantHistory(history, name = session?.email || session?.name || 'peserta', pkgId = activePackageId) {
    const pkg = getActivePackage(pkgId);
    const allRaw = readStore(pkg.historyKey);
    const all = allRaw && typeof allRaw === 'object' && !Array.isArray(allRaw) ? allRaw : {};
    all[participantKey(name)] = (Array.isArray(history) ? history : [])
      .map((record, index) => normalizeHistoryRecord(record, index, name)).filter(Boolean)
      .sort((a,b) => a.finishedAt - b.finishedAt);
    const stored = writeStore(pkg.historyKey, all);
    if (!stored && !storageWarningShown) {
      storageWarningShown = true;
      showToast('Penyimpanan browser penuh atau tidak tersedia. Ekspor riwayat secara berkala.');
    }
    return stored;
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function fmtTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return [h, m, sec].map(v => String(v).padStart(2, '0')).join(':');
  }

  function getRemaining() {
    if (!attempt || !attempt.deadline) return TOTAL_SECONDS;
    return Math.max(0, Math.ceil((attempt.deadline - Date.now()) / 1000));
  }

  function saveAttempt() {
    if (attempt && (session?.email || session?.name)) {
      if (!writeStore(participantAttemptKey(), attempt) && !storageWarningShown) {
        storageWarningShown = true;
        showToast('Penyimpanan browser tidak tersedia. Riwayat dapat hilang jika halaman ditutup.');
      }
    }
  }

  function stopTimer() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = null;
  }

  function showToast(message) {
    document.querySelector('.toast')?.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.body.appendChild(el);
    clearTimeout(toastHandle);
    toastHandle = setTimeout(() => el.remove(), 2400);
  }

  function loadProtectedScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${new URL(src, document.baseURI).href}?v=${APP_VERSION}&t=${Date.now()}`;
      script.async = true;
      script.dataset.protectedData = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Gagal memuat data tryout.'));
      document.head.appendChild(script);
    });
  }

  async function loadProtectedData(pkgId = activePackageId) {
    const pkg = getActivePackage(pkgId);
    if (protectedDataLoaded && loadedPackageId === pkg.id && QUESTIONS.length === 110 && Object.keys(ANSWERS).length === 110) return;
    if (!window[pkg.qVar] || !window[pkg.aVar]) {
      await Promise.all([loadProtectedScript(pkg.dataScript), loadProtectedScript(pkg.answerScript)]);
    }
    QUESTIONS = window[pkg.qVar] || [];
    VISUALS = window[pkg.vVar] || {};
    ANSWER_DATA = window[pkg.aVar] || { metadata: {}, answers: [] };
    ANSWERS = Object.fromEntries((ANSWER_DATA.answers || []).map(item => [item.id, item]));
    SECTION_META = ANSWER_DATA.metadata?.sections || [
      { code: 'TWK', name: 'Tes Wawasan Kebangsaan (TWK)', start: 1, end: 30, count: 30, maxScore: 150, passingGrade: 65 },
      { code: 'TIU', name: 'Tes Intelegensi Umum (TIU)', start: 31, end: 65, count: 35, maxScore: 175, passingGrade: 80 },
      { code: 'TKP', name: 'Tes Karakteristik Pribadi (TKP)', start: 66, end: 110, count: 45, maxScore: 225, passingGrade: 166 }
    ];
    TOTAL_MAX_SCORE = ANSWER_DATA.metadata?.maxScore || 550;
    protectedDataLoaded = true;
    loadedPackageId = pkg.id;
    if (QUESTIONS.length !== 110 || Object.keys(ANSWERS).length !== 110) {
      throw new Error('Data tryout tidak lengkap.');
    }
  }

  function clearProtectedData() {
    QUESTIONS = [];
    VISUALS = {};
    ANSWER_DATA = { metadata: {}, answers: [] };
    ANSWERS = {};
    SECTION_META = [
      { code: 'TWK', name: 'Tes Wawasan Kebangsaan (TWK)', start: 1, end: 30, count: 30, maxScore: 150, passingGrade: 65 },
      { code: 'TIU', name: 'Tes Intelegensi Umum (TIU)', start: 31, end: 65, count: 35, maxScore: 175, passingGrade: 80 },
      { code: 'TKP', name: 'Tes Karakteristik Pribadi (TKP)', start: 66, end: 110, count: 45, maxScore: 225, passingGrade: 166 }
    ];
    TOTAL_MAX_SCORE = 550;
    protectedDataLoaded = false;
    loadedPackageId = null;
    PACKAGES.forEach(p => { delete window[p.qVar]; delete window[p.vVar]; delete window[p.aVar]; });
    document.querySelectorAll('script[data-protected-data="true"]').forEach(node => node.remove());
  }

  async function switchPackage(pkgId) {
    const pkg = getActivePackage(pkgId);
    activePackageId = pkg.id;
    try { localStorage.setItem(ACTIVE_PKG_KEY, pkg.id); } catch (_) {}
    stopTimer();
    reviewMode = false;
    reviewFilter = 'all';
    try {
      await loadProtectedData(pkg.id);
      attempt = loadParticipantAttempt(session?.email || session?.name, pkg.id);
      renderWelcome();
      showToast(`Paket aktif: ${pkg.shortTitle}`);
    } catch (err) {
      showToast(err?.message || 'Gagal memuat paket tryout.');
    }
  }

  async function logout() {
    stopTimer();
    removeStore(SESSION_KEY);
    session = null;
    attempt = null;
    reviewMode = false;
    clearProtectedData();
    renderLogin();
  }

  function isValidSavedSession(saved) {
    if (!saved?.email || !ALLOWED_EMAILS.has(String(saved.email).trim().toLowerCase())) return false;
    const loggedInAt = Number(saved.loggedInAt || 0);
    return Number.isFinite(loggedInAt) && loggedInAt > 0 && loggedInAt <= Date.now() + 60_000 && Date.now() - loggedInAt < SESSION_DURATION_MS;
  }

  function renderLogin(error = '') {
    stopTimer();
    app.innerHTML = `
      <main class="auth-shell">
        <div class="auth-glow"></div>
        <section class="auth-card" aria-label="Login Patungan Bimbel SKD">
          <div class="auth-brand">
            <div class="brand-top">
              <div class="brand-logo"><img src="assets/logo.png" alt="Logo Patungan Bimbel SKD"></div>
              <div class="brand-eyebrow"><span class="dot"></span> Bonus SKD CPNS 2027 Batch 1</div>
            </div>
            <div class="brand-copy">
              <h1>Persiapkan diri.<br><span>Uji kemampuan.</span><br>Raih peluang terbaik.</h1>
              <p>Ruang latihan SKD CPNS dengan pengalaman tryout yang fokus, nyaman, dan terukur.</p>
            </div>
            <div class="brand-foot">PATUNGAN BIMBEL SKD · 2027</div>
          </div>
          <div class="auth-form-wrap">
            <div class="mini-brand">
              <img src="assets/logo.png" alt="Logo Patungan Bimbel SKD">
              <div><strong>PATUNGAN BIMBEL SKD</strong><small>Bonus SKD CPNS 2027 Batch 1</small></div>
            </div>
            <div class="bonus-chip"><span class="dot"></span> BONUS SKD CPNS 2027 BATCH 1</div>
            <h2>Selamat datang</h2>
            <p class="subline">Masuk ke ruang tryout dan mulai ukur kesiapanmu.</p>
            <form id="login-form" autocomplete="on">
              <label class="field">
                <span>Email</span>
                <input id="participant-email" name="email" type="email" placeholder="Masukkan email" maxlength="254" required autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false">
              </label>
              <label class="field">
                <span>Password</span>
                <input id="participant-password" name="password" type="password" placeholder="Masukkan password" required autocomplete="current-password">
              </label>
              <div class="auth-error" id="auth-error" role="alert">${escapeHTML(error)}</div>
              <button class="primary-btn auth-submit" type="submit">Masuk ke Tryout <span aria-hidden="true">→</span></button>
            </form>
            <p class="auth-note">Patungan Bimbel SKD · Tryout CPNS 2027</p>
          </div>
        </section>
      </main>`;

    document.getElementById('login-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const emailInput = document.getElementById('participant-email');
      const passInput = document.getElementById('participant-password');
      const email = emailInput.value.trim().toLowerCase();
      const password = passInput.value;
      const button = event.currentTarget.querySelector('button[type="submit"]');
      const errorEl = document.getElementById('auth-error');
      if (!email || !password) return;
      button.disabled = true;
      button.textContent = 'Memeriksa...';
      errorEl.textContent = '';
      try {
        if (!ALLOWED_EMAILS.has(email) || password !== ACCESS_PASSWORD) {
          throw new Error('invalid');
        }
        session = { name: email, email, loggedInAt: Date.now() };
        const sessionSaved = writeStore(SESSION_KEY, session);
        await loadProtectedData();
        attempt = loadParticipantAttempt(session.email);
        reviewMode = false;
        if (attempt?.finished) {
          archiveFinishedAttempt();
          saveAttempt();
          renderResult();
        } else renderWelcome();
        if (!sessionSaved && !storageWarningShown) {
          storageWarningShown = true;
          showToast('Login aktif, tetapi browser tidak dapat menyimpan sesi atau riwayat.');
        }
      } catch (error) {
        if (error.message !== 'invalid') {
          removeStore(SESSION_KEY);
          session = null;
          attempt = null;
          clearProtectedData();
        }
        errorEl.textContent = error.message === 'invalid'
          ? 'Email atau password tidak sesuai.'
          : 'Tidak dapat memuat tryout. Silakan muat ulang halaman.';
        button.disabled = false;
        button.innerHTML = 'Masuk ke Tryout <span aria-hidden="true">→</span>';
        passInput.focus();
      }
    });
  }

  function formatDate(timestamp) {
    if (!timestamp) return 'Tanggal tidak tersedia';
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }).format(new Date(timestamp));
  }

  function completionPercent(record) {
    return Math.round(((record?.answered || 0) / QUESTIONS.length) * 100);
  }

  function calculateScores(answers = {}) {
    const categories = {};
    SECTION_META.forEach(meta => {
      categories[meta.code] = {
        code: meta.code, name: meta.code, score: 0, maxScore: meta.maxScore,
        passingGrade: meta.passingGrade, count: meta.count, answered: 0,
        correct: 0, wrong: 0, blank: 0,
        pointDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
      };
    });
    QUESTIONS.forEach(question => {
      const meta = ANSWERS[question.id];
      const selected = answers[question.id] || answers[String(question.id)] || '';
      const bucket = categories[question.section];
      if (!bucket || !meta) return;
      if (!selected) { bucket.blank++; return; }
      bucket.answered++;
      if (question.section === 'TKP') {
        const points = Number(meta.scores?.[selected] || 0);
        bucket.score += points;
        if (points >= 1 && points <= 5) bucket.pointDistribution[points]++;
      } else if (selected === meta.correct) {
        bucket.score += 5;
        bucket.correct++;
      } else {
        bucket.wrong++;
      }
    });
    Object.values(categories).forEach(bucket => {
      bucket.pass = bucket.score >= bucket.passingGrade;
      bucket.gap = Math.max(0, bucket.passingGrade - bucket.score);
      bucket.percent = Math.round(bucket.score / bucket.maxScore * 100);
    });
    const objective = ['TWK', 'TIU'].map(code => categories[code]);
    const objectiveAnswered = objective.reduce((sum, item) => sum + item.answered, 0);
    const objectiveCorrect = objective.reduce((sum, item) => sum + item.correct, 0);
    const totalScore = Object.values(categories).reduce((sum, item) => sum + item.score, 0);
    return {
      totalScore, maxScore: TOTAL_MAX_SCORE,
      passed: Object.values(categories).every(item => item.pass),
      objectiveAccuracy: objectiveAnswered ? Math.round(objectiveCorrect / objectiveAnswered * 100) : 0,
      objectiveAnswered, objectiveCorrect,
      categories
    };
  }

  function getQuestionPoints(questionId, selected) {
    if (!selected) return 0;
    const question = QUESTIONS[questionId - 1];
    const meta = ANSWERS[questionId];
    if (!question || !meta) return 0;
    if (question.section === 'TKP') return Number(meta.scores?.[selected] || 0);
    return selected === meta.correct ? 5 : 0;
  }

  function getReviewQuestionIds(filter = reviewFilter) {
    return QUESTIONS.filter(question => {
      const selected = attempt?.answers?.[question.id] || '';
      const meta = ANSWERS[question.id];
      if (filter === 'blank') return !selected;
      if (filter === 'flagged') return (attempt?.flags || []).includes(question.id);
      if (filter === 'needs-work') {
        if (!selected || !meta) return false;
        return question.section === 'TKP'
          ? Number(meta.scores?.[selected] || 0) < 5
          : selected !== meta.correct;
      }
      return true;
    }).map(question => question.id);
  }

  function renderHistoryChart(history) {
    if (!history.length) {
      return `<div class="chart-empty"><div class="chart-empty-icon">↗</div><strong>Grafik perkembangan akan muncul di sini</strong><span>Selesaikan tryout pertama untuk mulai membangun riwayat nilai dan melihat progresmu.</span></div>`;
    }
    const points = history.slice(-8);
    const width = 640, height = 190, left = 38, right = 18, top = 18, bottom = 34;
    const chartW = width - left - right, chartH = height - top - bottom;
    const slot = chartW / points.length;
    const barW = Math.min(42, slot * .54);
    const grid = [0, 25, 50, 75, 100].map(v => {
      const y = top + chartH - (v / 100) * chartH;
      return `<line x1="${left}" y1="${y}" x2="${width-right}" y2="${y}" class="chart-gridline"/><text x="${left-8}" y="${y+3}" text-anchor="end" class="chart-axis">${Math.round(TOTAL_MAX_SCORE*v/100)}</text>`;
    }).join('');
    const bars = points.map((record, i) => {
      const value = Math.max(0, Math.min(TOTAL_MAX_SCORE, Number(record.score ?? 0)));
      const h = Math.max(3, (value / TOTAL_MAX_SCORE) * chartH);
      const x = left + i * slot + (slot - barW) / 2;
      const y = top + chartH - h;
      return `<g class="chart-bar-group"><rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="7" class="chart-bar"/><text x="${x + barW/2}" y="${Math.max(12,y-7)}" text-anchor="middle" class="chart-value">${value}</text><text x="${x + barW/2}" y="${height-10}" text-anchor="middle" class="chart-label">#${i + Math.max(1, history.length - points.length) + 1}</text></g>`;
    }).join('');
    return `<svg class="history-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Grafik perkembangan nilai tryout dari 0 sampai ${TOTAL_MAX_SCORE}">${grid}${bars}</svg>`;
  }

  function renderRecentHistory(history, limit = 4) {
    if (!history.length) {
      return `<div class="history-empty"><div class="history-empty-mark">✦</div><div><strong>Belum ada riwayat tryout</strong><p>Setelah tryout diselesaikan, nilai dan ringkasan pengerjaan akan tersimpan otomatis di perangkat ini.</p></div></div>`;
    }
    return history.slice(-limit).reverse().map((record, index) => {
      const number = history.length - index;
      const passed = record.scoreBreakdown?.passed;
      const scoreText = record.score == null ? `${completionPercent(record)}% terisi` : `Nilai ${record.score}/${TOTAL_MAX_SCORE}`;
      return `<article class="history-item">
        <div class="history-index">${String(number).padStart(2,'0')}</div>
        <div class="history-main"><strong>Tryout #${number}</strong><small>${formatDate(record.finishedAt)}</small></div>
        <div class="history-progress"><strong>${scoreText}</strong><span>${record.answered || 0}/${QUESTIONS.length} soal dijawab</span></div>
        <div class="history-duration"><small>${record.score == null ? 'STATUS' : 'PASSING GRADE'}</small><strong class="history-status ${record.score == null ? '' : (passed ? 'passed' : 'failed')}">${record.score == null ? '—' : (passed ? 'LULUS' : 'BELUM LULUS')}</strong></div>
        <div class="history-duration"><small>WAKTU</small><strong>${fmtTime(record.timeUsedSeconds || 0)}</strong></div>
      </article>`;
    }).join('');
  }

  function renderWelcome() {
    stopTimer();
    const activeAttempt = attempt && !attempt.finished;
    const history = getParticipantHistory();
    const latest = history[history.length - 1];
    const averageScore = history.length
      ? Math.round(history.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / history.length)
      : 0;
    const bestScore = history.length ? Math.max(...history.map(item => Number(item.score) || 0)) : 0;
    const latestScore = latest?.score == null ? '—' : `${latest.score}/${TOTAL_MAX_SCORE}`;
    app.innerHTML = `
      <main class="welcome-shell dashboard-shell">
        <div class="dashboard-orb dashboard-orb-one"></div><div class="dashboard-orb dashboard-orb-two"></div>
        <section class="welcome-card dashboard-card">
          <header class="welcome-top">
            <div class="brand-inline">
              <img src="assets/logo.png" alt="Logo Patungan Bimbel SKD">
              <div><strong>PATUNGAN BIMBEL SKD</strong><small>Ruang Tryout Digital · 2027</small></div>
            </div>
            <div class="dashboard-top-actions">
              <button class="soft-btn" id="history-btn">◷ Riwayat saya</button>
              <button class="text-btn" id="logout-btn">Keluar ↗</button>
            </div>
          </header>
          <section class="pkg-switcher-section" aria-label="Pilih Paket Tryout">
            <div class="pkg-switcher-head">
              <div><span class="panel-kicker">PILIH PAKET TRYOUT</span><h2>Daftar Paket SKD Batch 1</h2></div>
              <span class="panel-tag">${PACKAGES.length} Paket Tersedia</span>
            </div>
            <div class="pkg-cards-grid">
              ${PACKAGES.map(pkg => {
                const isActive = pkg.id === activePackageId;
                const pkgHist = getParticipantHistory(session?.email || session?.name, pkg.id);
                const pkgAtt = loadParticipantAttempt(session?.email || session?.name, pkg.id);
                const hasOpen = pkgAtt && !pkgAtt.finished;
                const best = pkgHist.length ? Math.max(...pkgHist.map(i => Number(i.score) || 0)) : null;
                return `<button type="button" class="pkg-card ${isActive ? 'is-active' : ''}" data-pkg-id="${pkg.id}">
                  <div class="pkg-card-top"><span class="pkg-badge ${pkg.id === 'to2' ? 'pkg-badge-new' : ''}">${pkg.badge}</span>${isActive ? '<span class="pkg-active-pill">● Aktif</span>' : '<span class="pkg-select-hint">Pilih →</span>'}</div>
                  <strong>${pkg.title}</strong>
                  <p>${pkg.subtitle}</p>
                  <div class="pkg-card-foot"><span>${pkgHist.length} sesi</span><span>${hasOpen ? '⏳ Sedang berjalan' : (best != null ? '★ Terbaik ' + best : 'Siap dikerjakan')}</span></div>
                </button>`;
              }).join('')}
            </div>
          </section>
          <div class="dashboard-hero">
            <div class="dashboard-hero-copy">
              <div class="eyebrow"><span class="live-dot"></span> ${getActivePackage().eyebrow}</div>
              <h1>Selamat datang,<br><span>${escapeHTML(session?.email || session?.name || 'Peserta')}.</span></h1>
              <p>Paket aktif: <strong>${getActivePackage().title}</strong>. Setiap sesi latihan dan progres tiap paket disimpan terpisah agar perkembanganmu terpantau akurat.</p>
              <button class="primary-btn dashboard-start" id="start-btn">${activeAttempt ? 'Lanjutkan ' + getActivePackage().shortTitle : 'Mulai ' + getActivePackage().shortTitle} <span aria-hidden="true">→</span></button>
              ${activeAttempt ? '<div class="resume-hint">Ada sesi yang belum selesai pada paket ini. Lanjutkan dari soal terakhir.</div>' : ''}
            </div>
            <div class="hero-emblem" aria-hidden="true"><div class="emblem-ring"><div class="emblem-core"><span>SKD</span><small>${activePackageId === 'to2' ? 'TO 2 · B1' : 'PRETEST'}</small></div></div><div class="emblem-spark spark-a">✦</div><div class="emblem-spark spark-b">✧</div></div>
            <div class="hero-footnote"><span>110 SOAL</span><i></i><span>100 MENIT</span><i></i><span>TWK · TIU · TKP</span></div>
          </div>
          <div class="dashboard-metrics">
            <article class="dashboard-metric"><div class="metric-icon metric-blue">▤</div><div><small>Total percobaan</small><strong>${history.length}</strong><span>Sesi tersimpan</span></div></article>
            <article class="dashboard-metric"><div class="metric-icon metric-gold">↗</div><div><small>Rata-rata nilai</small><strong>${history.length ? averageScore : '—'}</strong><span>Dari ${TOTAL_MAX_SCORE} poin</span></div></article>
            <article class="dashboard-metric"><div class="metric-icon metric-green">★</div><div><small>Nilai tertinggi</small><strong>${history.length ? bestScore : '—'}</strong><span>Dari ${TOTAL_MAX_SCORE} poin</span></div></article>
            <article class="dashboard-metric"><div class="metric-icon metric-navy">◎</div><div><small>Nilai terakhir</small><strong>${latestScore}</strong><span>${latest?.score == null ? 'Belum ada sesi' : (latest.scoreBreakdown?.passed ? 'Passing grade terpenuhi' : 'Perlu peningkatan')}</span></div></article>
          </div>
          <section class="dashboard-lower-grid">
            <article class="dashboard-panel progress-panel">
              <div class="panel-heading"><div><span class="panel-kicker">PERKEMBANGAN</span><h2>Progres latihanmu</h2></div><span class="panel-tag">${history.length} sesi</span></div>
              <p class="panel-description">Grafik menunjukkan perkembangan nilai total setiap percobaan, maksimal ${TOTAL_MAX_SCORE} poin.</p>
              <div class="history-chart">${renderHistoryChart(history)}</div>
              <div class="chart-legend"><span><i></i> Nilai total per percobaan</span><small>Skor TWK, TIU, dan bobot parsial TKP dihitung otomatis.</small></div>
            </article>
            <article class="dashboard-panel quick-panel">
              <div class="panel-heading"><div><span class="panel-kicker">RINGKASAN TRYOUT</span><h2>Informasi ujian</h2></div><span class="status-pill">● Siap</span></div>
              <div class="quick-info-row"><span>Jumlah soal</span><strong>110 butir</strong></div>
              <div class="quick-info-row"><span>Durasi</span><strong>100 menit</strong></div>
              <div class="quick-info-row"><span>Materi</span><strong>TWK · TIU · TKP</strong></div>
              <div class="quick-info-row"><span>Passing grade</span><strong>65 · 80 · 166</strong></div>
              <div class="quick-info-row"><span>Penyimpanan</span><strong>Perangkat ini</strong></div>
              <div class="local-note"><span>▣</span><p>Riwayat disimpan di browser perangkat ini dan dipisahkan berdasarkan email peserta.</p></div>
            </article>
          </section>
          <section class="dashboard-panel recent-panel">
            <div class="panel-heading"><div><span class="panel-kicker">TRACKING PERSONAL</span><h2>Riwayat pengerjaan</h2></div><button class="text-link" id="history-btn-bottom">Lihat semua <span>→</span></button></div>
            <div class="history-list">${renderRecentHistory(history)}</div>
          </section>
          <footer class="dashboard-footer"><span>© 2027 Patungan Bimbel SKD</span><span>Data pribadi tersimpan secara lokal pada perangkat peserta</span></footer>
        </section>
      </main>`;

    document.querySelectorAll('.pkg-card[data-pkg-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.pkgId && btn.dataset.pkgId !== activePackageId) void switchPackage(btn.dataset.pkgId);
      });
    });
    document.getElementById('logout-btn').addEventListener('click', () => { void logout(); });
    document.getElementById('history-btn')?.addEventListener('click', renderHistory);
    document.getElementById('history-btn-bottom')?.addEventListener('click', renderHistory);
    document.getElementById('start-btn').addEventListener('click', () => {
      if (!attempt || attempt.finished) {
        attempt = {
          current: 1,
          answers: {},
          flags: [],
          startedAt: Date.now(),
          deadline: Date.now() + TOTAL_SECONDS * 1000,
          finished: false,
          fontScale: 1
        };
        saveAttempt();
      }
      if (getRemaining() <= 0) {
        finishAttempt(true);
        return;
      }
      reviewMode = false;
      renderTest();
    });
  }

  function exportParticipantHistory() {
    const payload = {
      application: `Patungan Bimbel SKD — ${getActivePackage().title}`,
      participant: session?.email || session?.name || 'Peserta',
      exportedAt: new Date().toISOString(),
      note: 'Riwayat dan nilai tersimpan lokal pada perangkat peserta. File ini dapat diimpor kembali pada browser yang sama atau perangkat lain.',
      attempts: getParticipantHistory()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `riwayat-tryout-skd-${participantKey().replace(/%/g,'')}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    showToast('Riwayat berhasil diekspor.');
  }

  function importParticipantHistory(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('File riwayat terlalu besar. Maksimal 2 MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result || '{}'));
        if (!payload || typeof payload !== 'object' || !Array.isArray(payload.attempts)) throw new Error('Format riwayat tidak dikenali.');
        const backupOwner = normalizeParticipant(payload.participant || '');
        const activeOwner = normalizeParticipant(session?.email || session?.name || '');
        if (!backupOwner || backupOwner !== activeOwner) throw new Error('File cadangan ini bukan milik email peserta yang sedang masuk.');
        const current = getParticipantHistory();
        const byId = new Map(current.map(item => [item.id, item]));
        payload.attempts.slice(-100).forEach((record, index) => {
          const normalized = normalizeHistoryRecord(record, byId.size + index + 1, session?.email || session?.name || 'Peserta');
          if (normalized) byId.set(normalized.id, normalized);
        });
        const stored = saveParticipantHistory([...byId.values()].sort((a,b) => a.finishedAt - b.finishedAt).slice(-100));
        if (!stored) throw new Error('Penyimpanan browser tidak tersedia. Riwayat belum berhasil dipulihkan.');
        renderHistory();
        showToast('Riwayat berhasil dipulihkan.');
      } catch (error) {
        showToast(error.message || 'File riwayat tidak dapat dibaca.');
      }
      event.target.value = '';
    };
    reader.onerror = () => {
      showToast('File riwayat gagal dibaca.');
      event.target.value = '';
    };
    reader.readAsText(file);
  }

  function renderHistory() {
    stopTimer();
    const history = getParticipantHistory();
    const avg = history.length ? Math.round(history.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / history.length) : 0;
    app.innerHTML = `
      <main class="history-shell">
        <section class="history-page-card">
          <header class="history-page-header">
            <div class="brand-inline"><img src="assets/logo.png" alt="Logo Patungan Bimbel SKD"><div><strong>PATUNGAN BIMBEL SKD</strong><small>Riwayat peserta</small></div></div>
            <button class="soft-btn" id="back-dashboard">← Dashboard</button>
          </header>
          <div class="history-page-hero"><span class="panel-kicker">PERSONAL PERFORMANCE LOG</span><h1>Riwayat · ${getActivePackage().shortTitle}</h1><p>Halo, ${escapeHTML(session?.email || session?.name || 'Peserta')}. Semua sesi yang kamu selesaikan tersimpan di browser perangkat ini.</p></div>
          <div class="history-summary-grid">
            <div><small>Total sesi</small><strong>${history.length}</strong></div>
            <div><small>Rata-rata nilai</small><strong>${history.length ? avg : '—'}</strong></div>
            <div><small>Nilai terakhir</small><strong>${history.length && history[history.length-1].score != null ? history[history.length-1].score + '/' + TOTAL_MAX_SCORE : '—'}</strong></div>
          </div>
          <div class="history-page-toolbar"><div><h2>Semua percobaan</h2><p>Urutan terbaru ditampilkan lebih dahulu.</p></div><div class="history-toolbar-actions"><button class="secondary-btn" id="export-history">↓ Ekspor data</button><button class="secondary-btn" id="import-history">↑ Pulihkan data</button><input type="file" id="import-history-file" accept="application/json,.json" hidden><button class="secondary-btn danger-outline" id="clear-history" ${history.length ? '' : 'disabled'}>Hapus riwayat</button></div></div>
          <div class="history-list history-list-full">${history.length ? renderRecentHistory(history, history.length) : '<div class="history-empty"><div class="history-empty-mark">◷</div><div><strong>Belum ada riwayat</strong><p>Riwayat akan muncul setelah kamu menyelesaikan tryout pertama.</p></div></div>'}</div>
          <div class="history-page-note"><strong>Catatan penyimpanan:</strong> Data hanya tersedia pada browser dan perangkat ini. Gunakan tombol Ekspor Data untuk membuat salinan cadangan. Menghapus data situs atau browser dapat menghilangkan riwayat lokal.</div>
        </section>
      </main>`;
    document.getElementById('back-dashboard').addEventListener('click', renderWelcome);
    document.getElementById('export-history').addEventListener('click', exportParticipantHistory);
    document.getElementById('import-history')?.addEventListener('click', () => document.getElementById('import-history-file')?.click());
    document.getElementById('import-history-file')?.addEventListener('change', importParticipantHistory);
    document.getElementById('clear-history')?.addEventListener('click', () => {
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true"><div class="modal-icon">!</div><h3>Hapus semua riwayat?</h3><p>Riwayat tryout untuk email ini akan dihapus dari perangkat. Sebaiknya ekspor data terlebih dahulu jika ingin menyimpannya.</p><div class="modal-actions"><button class="secondary-btn" id="cancel-clear">Batal</button><button class="primary-btn" id="confirm-clear">Hapus riwayat</button></div></div>`;
      document.body.appendChild(modal);
      modal.querySelector('#cancel-clear').addEventListener('click', () => modal.remove());
      modal.querySelector('#confirm-clear').addEventListener('click', () => {
        modal.remove();
        const cleared = saveParticipantHistory([]);
        renderHistory();
        showToast(cleared ? 'Riwayat lokal dihapus.' : 'Browser tidak dapat menyimpan perubahan riwayat.');
      });
    });
  }

  function renderTable(table) {
    if (!table) return '';
    const headers = (table.headers || []).map(h => `<th>${escapeHTML(h)}</th>`).join('');
    const rows = (table.rows || []).map(row => `<tr>${row.map(cell => `<td>${escapeHTML(cell)}</td>`).join('')}</tr>`).join('');
    return `<div class="question-table-wrap"><table class="question-table"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function countAnswered() {
    return Object.keys(attempt?.answers || {}).filter(key => attempt.answers[key]).length;
  }

  function getSectionLabel(section) {
    if (section === 'TWK') return 'Tes Wawasan Kebangsaan (TWK)';
    if (section === 'TIU') return 'Tes Intelegensi Umum (TIU)';
    return 'Tes Karakteristik Pribadi (TKP)';
  }

  function questionStatus(number) {
    const selected = attempt.answers[number];
    const flagged = (attempt.flags || []).includes(number);
    if (!reviewMode) {
      if (number === attempt.current) return 'current';
      if (flagged) return 'flagged';
      if (selected) return 'answered';
      return '';
    }
    const question = QUESTIONS[number - 1];
    const meta = ANSWERS[number];
    let status = !selected ? 'review-blank' : (question.section === 'TKP'
      ? (Number(meta?.scores?.[selected] || 0) === 5 ? 'review-correct' : 'review-partial')
      : (selected === meta?.correct ? 'review-correct' : 'review-wrong'));
    if (flagged) status += ' flagged';
    if (number === attempt.current) status += ' current';
    return status;
  }

  function renderExplanationTable(table) {
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return '';
    const headers = table.headers.map(cell => `<th>${escapeHTML(cell)}</th>`).join('');
    const rows = table.rows.map(row => `<tr>${row.map(cell => `<td>${escapeHTML(cell)}</td>`).join('')}</tr>`).join('');
    return `<div class="explanation-table-wrap"><table class="explanation-table"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function renderExplanationContent(meta) {
    if (Array.isArray(meta.explanationBlocks) && meta.explanationBlocks.length) {
      return meta.explanationBlocks.map(block => {
        if (block.type === 'table') return renderExplanationTable(block);
        if (block.type === 'visual' && VISUALS[block.ref]) return `<div class="explanation-visual">${VISUALS[block.ref]}</div>`;
        return String(block.text || '').split(/\n{2,}/).filter(Boolean).map(part => `<p>${escapeHTML(part)}</p>`).join('');
      }).join('');
    }
    const text = String(meta.explanation || 'Pembahasan belum tersedia.').split(/\n{2,}/).map(part => `<p>${escapeHTML(part)}</p>`).join('');
    const visual = meta.explanationVisual && VISUALS[meta.explanationVisual]
      ? `<div class="explanation-visual">${VISUALS[meta.explanationVisual]}</div>` : '';
    return `${text}${visual}`;
  }

  function renderReviewPanel(question, selected, meta) {
    if (!reviewMode || !meta) return '';
    const isTKP = question.section === 'TKP';
    const points = getQuestionPoints(question.id, selected);
    const statusText = !selected ? 'Belum dijawab' : (isTKP ? `${points} dari 5 poin` : (selected === meta.correct ? 'Jawaban benar · 5 poin' : 'Jawaban belum tepat · 0 poin'));
    const answerLabel = selected || 'Tidak dijawab';
    const keyLabel = isTKP ? meta.ranking.map((letter, index) => `${letter} (${5-index})`).join(' · ') : meta.correct;
    const explanation = renderExplanationContent(meta);
    const topic = meta.topic || meta.skill || question.section;
    return `<section class="review-answer-panel">
      <div class="review-answer-summary">
        <div class="review-answer-stat"><small>JAWABAN KAMU</small><strong>${escapeHTML(answerLabel)}</strong></div>
        <div class="review-answer-stat"><small>${isTKP ? 'URUTAN BOBOT TKP' : 'KUNCI JAWABAN'}</small><strong>${escapeHTML(keyLabel)}</strong></div>
        <div class="review-answer-stat review-answer-points"><small>HASIL SOAL</small><strong>${escapeHTML(statusText)}</strong></div>
      </div>
      ${isTKP ? `<div class="tkp-score-guide"><strong>Bobot setiap opsi</strong><span>${meta.ranking.map((letter,index)=>`<i>${letter}<b>${5-index} poin</b></i>`).join('')}</span></div>` : ''}
      <div class="explanation-heading"><span>✦</span><div><small>PEMBAHASAN RESMI</small><strong>${escapeHTML(topic)}</strong></div></div>
      <div class="explanation-copy">${explanation}</div>
    </section>`;
  }

  function renderEmptyReview() {
    const messages = {
      'needs-work': ['Tidak ada jawaban yang perlu diperbaiki', 'Semua jawaban yang diperiksa pada sesi ini sudah mencapai hasil terbaik.'],
      blank: ['Tidak ada soal kosong', 'Seluruh soal sudah memiliki jawaban.'],
      flagged: ['Belum ada soal yang ditandai ragu', 'Anda tidak menandai soal apa pun selama pengerjaan.']
    };
    const [heading, description] = messages[reviewFilter] || ['Tidak ada soal pada filter ini', 'Pilih filter lain untuk melihat soal.'];
    app.innerHTML = `<main class="app-shell">
      <header class="topbar"><div class="topbar-brand"><img src="assets/logo.png" alt="Logo Patungan Bimbel SKD"><div><strong>PATUNGAN BIMBEL SKD</strong><small>BONUS SKD CPNS 2027 BATCH 1</small></div></div><div class="topbar-right"><span class="user-pill">◉ ${escapeHTML(session?.email || 'Peserta')}</span><button class="logout-btn" id="logout-btn">Keluar</button></div></header>
      <div class="test-wrap"><section class="empty-review-card"><div class="empty-review-icon">✓</div><h2>${escapeHTML(heading)}</h2><p>${escapeHTML(description)}</p><div class="empty-review-actions"><button class="primary-btn" id="reset-review-filter">Lihat semua soal</button><button class="secondary-btn" id="back-result">Kembali ke evaluasi</button></div></section></div>
    </main>`;
    document.getElementById('reset-review-filter')?.addEventListener('click', () => { reviewFilter = 'all'; attempt.current = 1; renderTest(); });
    document.getElementById('back-result')?.addEventListener('click', () => { reviewMode = false; renderResult(); });
    document.getElementById('logout-btn')?.addEventListener('click', () => { void logout(); });
  }

  function renderTest() {
    stopTimer();
    const visibleIds = reviewMode ? getReviewQuestionIds() : QUESTIONS.map(item => item.id);
    if (reviewMode && visibleIds.length === 0) { renderEmptyReview(); return; }
    if (reviewMode && !visibleIds.includes(attempt.current)) attempt.current = visibleIds[0];
    const q = QUESTIONS[(attempt.current || 1) - 1];
    const answered = countAnswered();
    const flagged = attempt.flags?.length || 0;
    const remaining = getRemaining();
    const timerText = reviewMode ? 'SELESAI' : fmtTime(remaining);
    const progress = Math.round((answered / QUESTIONS.length) * 100);
    const selected = attempt.answers[q.id] || '';
    const isFlagged = (attempt.flags || []).includes(q.id);
    const answerMeta = ANSWERS[q.id];
    const optionsHTML = Object.entries(q.options).map(([letter, text]) => {
      const optionPoints = q.section === 'TKP' ? Number(answerMeta?.scores?.[letter] || 0) : null;
      const isCorrectObjective = reviewMode && q.section !== 'TKP' && letter === answerMeta?.correct;
      const isWrongSelection = reviewMode && q.section !== 'TKP' && selected === letter && selected !== answerMeta?.correct;
      const isBestTKP = reviewMode && q.section === 'TKP' && optionPoints === 5;
      const classes = ['option-btn', selected === letter ? 'selected' : '', isCorrectObjective || isBestTKP ? 'review-correct' : '', isWrongSelection ? 'review-wrong' : '', reviewMode && q.section === 'TKP' && selected === letter ? 'review-selected' : ''].filter(Boolean).join(' ');
      return `<button class="${classes}" data-choice="${letter}" ${reviewMode ? 'disabled' : ''}>
        <span class="option-letter">${letter}</span>
        <span class="option-copy">${q.visual ? '' : escapeHTML(text)}</span>
        ${reviewMode && q.section === 'TKP' ? `<span class="option-points">${optionPoints} poin</span>` : ''}
        ${reviewMode && isCorrectObjective ? '<span class="review-mark">KUNCI</span>' : ''}
      </button>`;
    }).join('');
    const visualHTML = q.visual && VISUALS[q.visual] ? `<div class="figure-wrap">${VISUALS[q.visual]}</div>` : '';
    const numbersHTML = visibleIds.map(id => `
      <button class="question-number ${questionStatus(id)}" data-goto="${id}" aria-label="Buka soal ${id}" title="Soal ${id}">${id}</button>`).join('');
    const reviewFiltersHTML = reviewMode ? `<div class="review-filters">
      ${[{id:'all',label:'Semua'},{id:'needs-work',label:'Salah / belum maksimal'},{id:'blank',label:'Kosong'},{id:'flagged',label:'Ragu'}].map(item => `<button class="review-filter ${reviewFilter===item.id?'active':''}" data-review-filter="${item.id}">${item.label} <b>${getReviewQuestionIds(item.id).length}</b></button>`).join('')}
    </div>` : '';
    const reviewPanelHTML = renderReviewPanel(q, selected, answerMeta);
    const fontScale = attempt.fontScale || 1;

    app.innerHTML = `
      <main class="app-shell">
        <header class="topbar">
          <div class="topbar-brand">
            <img src="assets/logo.png" alt="Logo Patungan Bimbel SKD">
            <div><strong>PATUNGAN BIMBEL SKD</strong><small>BONUS SKD CPNS 2027 BATCH 1</small></div>
          </div>
          <div class="topbar-right">
            <span class="user-pill">◉ ${escapeHTML(session?.email || session?.name || 'Peserta')}</span>
            <button class="logout-btn" id="logout-btn">Keluar</button>
          </div>
        </header>
        <div class="test-wrap">
          <section class="test-overview">
            <div class="overview-line">
              <div class="overview-title"><small>TRYOUT</small><h1>${getActivePackage().title}</h1></div>
              <div class="timer-pill ${!reviewMode && remaining <= 600 ? 'warning' : ''}" id="timer-pill">◷ <span id="timer-value">${timerText}</span></div>
            </div>
            <div class="progress-line"><span>Soal ${q.id} / ${QUESTIONS.length}</span><span>${answered} dijawab · ${QUESTIONS.length - answered} kosong</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
          </section>
          <div class="test-layout">
            <section class="question-card">
              ${reviewMode ? `<div class="review-banner review-banner-v3"><div><strong>Mode pembahasan & belajar</strong><br><span>Kunci jawaban, bobot TKP, dan penjelasan ditampilkan setelah sesi selesai.</span></div><button class="secondary-btn" id="back-result">Kembali ke evaluasi</button>${reviewFiltersHTML}</div>` : ''}
              <div class="question-head">
                <span class="section-chip"><span class="section-dot"></span>${getSectionLabel(q.section)}</span>
                <div class="question-head-tools">
                  ${!reviewMode ? `<div class="font-tool"><button id="font-down" aria-label="Perkecil teks">A−</button><button id="font-reset" aria-label="Ukuran normal">M</button><button id="font-up" aria-label="Perbesar teks">A+</button></div>` : ''}
                  <span>Soal ${q.id}</span>
                </div>
              </div>
              <div class="question-content">
                <div class="question-label">Pertanyaan</div>
                <div class="question-stem" style="font-size:${14 * fontScale}px"><span class="qnum">${q.id}.</span>${escapeHTML(q.stem)}</div>
                ${renderTable(q.table)}
                ${visualHTML}
                <div class="options-list">${optionsHTML}</div>
              </div>
              ${reviewPanelHTML}
              <div class="question-actions">
                ${reviewMode ? '' : `
                  <button class="action-btn danger" id="clear-answer">× Kosongkan</button>
                  <button class="action-btn ${isFlagged ? 'flagged' : ''}" id="flag-answer">⚑ ${isFlagged ? 'Hapus ragu' : 'Ragu-ragu'}</button>
                `}
                <span class="action-spacer"></span>
                <button class="action-btn" id="prev-btn" ${reviewMode && reviewFilter !== 'all' ? (visibleIds.indexOf(q.id) <= 0 ? 'disabled' : '') : (q.id === 1 ? 'disabled' : '')}>← Sebelumnya</button>
                <button class="primary-btn" id="next-btn" style="min-height:38px;padding:0 18px;font-size:11px">${!reviewMode && q.id === QUESTIONS.length ? 'Ke evaluasi' : 'Selanjutnya'} →</button>
              </div>
            </section>
            <aside class="sidebar-card">
              <button class="mobile-grid-toggle" id="mobile-grid-toggle"><span>Daftar nomor soal</span><span>${answered}/110 terjawab⌄</span></button>
              <div class="sidebar-content" id="sidebar-content">
                <div class="sidebar-head"><strong>Nomor Soal</strong><small>${flagged} ragu-ragu</small></div>
                <div class="sidebar-nav"><button id="side-prev" ${q.id === 1 ? 'disabled' : ''}>← Prev</button><button id="side-next">Next →</button></div>
                <div class="question-grid">${numbersHTML}</div>
                <div class="legend">
                  <span><i class="l-current"></i>Sedang dibuka</span>
                  <span><i class="l-answered"></i>Sudah dijawab</span>
                  <span><i class="l-flagged"></i>Ragu-ragu</span>
                  <span><i></i>Belum dijawab</span>
                </div>
                ${reviewMode ? `<div class="review-sidebar-note">${visibleIds.length} soal pada filter ini</div>` : `<button class="finish-btn" id="finish-btn">✓ Selesaikan Tryout</button>`}
                <div class="sidebar-info">
                  <div><small>SOAL</small><strong>110</strong></div>
                  <div><small>DIJAWAB</small><strong>${answered}</strong></div>
                  <div><small>KOSONG</small><strong>${QUESTIONS.length - answered}</strong></div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>`;

    bindTestEvents();
    if (!reviewMode) startTimerTicker();
  }

  function bindTestEvents() {
    document.querySelectorAll('[data-choice]').forEach(button => {
      button.addEventListener('click', () => {
        if (reviewMode) return;
        const qid = attempt.current;
        attempt.answers[qid] = button.dataset.choice;
        saveAttempt();
        renderTest();
      });
    });
    document.querySelectorAll('[data-goto]').forEach(button => {
      button.addEventListener('click', () => goToQuestion(Number(button.dataset.goto)));
    });
    const stepQuestion = (delta) => {
      if (reviewMode && reviewFilter !== 'all') {
        const ids = getReviewQuestionIds();
        const index = ids.indexOf(attempt.current);
        const nextIndex = Math.max(0, Math.min(ids.length - 1, index + delta));
        if (ids.length) goToQuestion(ids[nextIndex]);
        return;
      }
      const next = attempt.current + delta;
      if (next < 1 || next > QUESTIONS.length) { if (!reviewMode && delta > 0) showFinishModal(); else showToast('Tidak ada soal berikutnya pada daftar ini.'); return; }
      goToQuestion(next);
    };
    document.getElementById('prev-btn')?.addEventListener('click', () => stepQuestion(-1));
    document.getElementById('next-btn')?.addEventListener('click', () => {
      if (attempt.current === QUESTIONS.length && !reviewMode) showFinishModal();
      else stepQuestion(1);
    });
    document.getElementById('side-prev')?.addEventListener('click', () => stepQuestion(-1));
    document.getElementById('side-next')?.addEventListener('click', () => stepQuestion(1));
    document.querySelectorAll('[data-review-filter]').forEach(button => button.addEventListener('click', () => {
      reviewFilter = button.dataset.reviewFilter;
      const ids = getReviewQuestionIds();
      if (ids.length && !ids.includes(attempt.current)) attempt.current = ids[0];
      renderTest();
    }));
    document.getElementById('clear-answer')?.addEventListener('click', () => {
      delete attempt.answers[attempt.current];
      saveAttempt();
      renderTest();
      showToast('Jawaban dikosongkan.');
    });
    document.getElementById('flag-answer')?.addEventListener('click', () => {
      const flags = new Set(attempt.flags || []);
      if (flags.has(attempt.current)) flags.delete(attempt.current);
      else flags.add(attempt.current);
      attempt.flags = [...flags].sort((a,b) => a-b);
      saveAttempt();
      renderTest();
    });
    document.getElementById('finish-btn')?.addEventListener('click', showFinishModal);
    document.getElementById('font-down')?.addEventListener('click', () => changeFont(-0.05));
    document.getElementById('font-up')?.addEventListener('click', () => changeFont(0.05));
    document.getElementById('font-reset')?.addEventListener('click', () => { attempt.fontScale = 1; saveAttempt(); renderTest(); });
    document.getElementById('logout-btn')?.addEventListener('click', () => { void logout(); });
    document.getElementById('mobile-grid-toggle')?.addEventListener('click', () => {
      document.getElementById('sidebar-content')?.classList.toggle('collapsed');
    });
    document.getElementById('back-result')?.addEventListener('click', () => { reviewMode = false; renderResult(); });
  }

  function changeFont(delta) {
    attempt.fontScale = Math.min(1.25, Math.max(.9, (attempt.fontScale || 1) + delta));
    saveAttempt();
    renderTest();
  }

  function goToQuestion(number) {
    attempt.current = Math.max(1, Math.min(QUESTIONS.length, number));
    saveAttempt();
    renderTest();
    if (window.innerWidth <= 700) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startTimerTicker() {
    const update = () => {
      const remaining = getRemaining();
      const timerValue = document.getElementById('timer-value');
      const timerPill = document.getElementById('timer-pill');
      if (timerValue) timerValue.textContent = fmtTime(remaining);
      if (timerPill) timerPill.classList.toggle('warning', remaining <= 600);
      if (remaining <= 0) {
        stopTimer();
        finishAttempt(true);
      }
    };
    update();
    timerHandle = setInterval(update, 1000);
  }

  function showFinishModal() {
    const unanswered = QUESTIONS.length - countAnswered();
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="finish-title">
        <div class="modal-icon">✓</div>
        <h3 id="finish-title">Selesaikan tryout?</h3>
        <p>${unanswered > 0 ? `Masih ada <strong>${unanswered} soal</strong> yang belum dijawab. ` : 'Semua soal sudah memiliki jawaban. '}Setelah dikumpulkan, sesi akan ditutup dan statistik pengerjaan akan ditampilkan.</p>
        <div class="modal-actions">
          <button class="secondary-btn" id="cancel-finish">Kembali</button>
          <button class="primary-btn" id="confirm-finish" style="min-height:43px">Ya, selesaikan</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#cancel-finish').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#confirm-finish').addEventListener('click', () => { modal.remove(); finishAttempt(false); });
  }

  function archiveFinishedAttempt() {
    if (!attempt || attempt.historyId) return;
    const history = getParticipantHistory();
    const record = {
      id: `tryout-${attempt.finishedAt || Date.now()}-${history.length + 1}`,
      participant: session?.email || session?.name || 'Peserta',
      startedAt: attempt.startedAt,
      finishedAt: attempt.finishedAt || Date.now(),
      timeUsedSeconds: attempt.timeUsedSeconds || 0,
      answered: countAnswered(),
      unanswered: QUESTIONS.length - countAnswered(),
      flagged: attempt.flags?.length || 0,
      autoSubmitted: !!attempt.autoSubmitted,
      answers: { ...(attempt.answers || {}) },
      sections: sectionStats().map(section => ({ code: section.code, total: section.total, answered: section.answered, blank: section.blank })),
      score: calculateScores(attempt.answers || {}).totalScore,
      scoreBreakdown: calculateScores(attempt.answers || {}),
      scoringStatus: 'scored'
    };
    history.push(record);
    const stored = saveParticipantHistory(history.slice(-100));
    // Jika penyimpanan gagal, jangan tandai arsip selesai agar sesi dapat dicoba diarsipkan lagi.
    if (stored) attempt.historyId = record.id;
  }

  function finishAttempt(auto = false) {
    if (!attempt || attempt.finished) return;
    document.querySelector('.modal-backdrop')?.remove();
    stopTimer();
    attempt.finished = true;
    attempt.finishedAt = Date.now();
    attempt.timeUsedSeconds = Math.min(TOTAL_SECONDS, Math.max(0, Math.floor((attempt.finishedAt - attempt.startedAt) / 1000)));
    attempt.autoSubmitted = auto;
    archiveFinishedAttempt();
    saveAttempt();
    reviewMode = false;
    renderResult();
    if (typeof launchConfetti === 'function') launchConfetti();
  }

  function sectionStats() {
    const sections = SECTION_META;
    return sections.map(section => {
      const total = section.count || (section.end - section.start + 1);
      let answered = 0;
      for (let n = section.start; n <= section.end; n++) if (attempt.answers[n]) answered++;
      return { ...section, total, answered, blank: total - answered };
    });
  }

  function renderSkillAnalysis(answers) {
    const groups = new Map();
    QUESTIONS.forEach(question => {
      const meta = ANSWERS[question.id] || {};
      const label = meta.skill || meta.topic || question.section;
      if (!groups.has(label)) groups.set(label, { label, section: question.section, score: 0, max: 0, total: 0, answered: 0 });
      const group = groups.get(label);
      group.total++;
      group.max += 5;
      const selected = answers[question.id] || '';
      if (selected) group.answered++;
      group.score += getQuestionPoints(question.id, selected);
    });
    return [...groups.values()].map(group => ({ ...group, percent: Math.round(group.score / group.max * 100) }))
      .sort((a,b) => a.percent - b.percent || a.label.localeCompare(b.label, 'id'));
  }

  function renderResult() {
    stopTimer();
    const answered = countAnswered();
    const unanswered = QUESTIONS.length - answered;
    const flagged = attempt.flags?.length || 0;
    const used = attempt.timeUsedSeconds ?? Math.min(TOTAL_SECONDS, Math.floor((Date.now() - attempt.startedAt) / 1000));
    const result = calculateScores(attempt.answers || {});
    const categories = SECTION_META.map(meta => result.categories[meta.code]);
    const categoryHTML = categories.map(category => {
      const status = category.pass ? 'LULUS' : 'BELUM LULUS';
      const gapText = category.pass ? `Melewati ambang ${category.score - category.passingGrade} poin` : `Kurang ${category.gap} poin ke passing grade`;
      const detail = category.code === 'TKP'
        ? `Bobot 5 poin: ${category.pointDistribution[5]} · 4 poin: ${category.pointDistribution[4]} · 3 poin: ${category.pointDistribution[3]} · 2 poin: ${category.pointDistribution[2]} · 1 poin: ${category.pointDistribution[1]} · Kosong: ${category.blank}`
        : `Benar ${category.correct} · Salah ${category.wrong} · Kosong ${category.blank}`;
      return `<article class="score-category-card ${category.pass ? 'is-passed' : 'is-failed'}">
        <div class="score-category-head"><div><small>${category.count} SOAL</small><h3>${category.code}</h3></div><span class="score-status">${status}</span></div>
        <div class="score-number"><strong>${category.score}</strong><span>/ ${category.maxScore}</span></div>
        <div class="score-track"><i style="width:${category.percent}%"></i></div>
        <div class="score-passline"><span>Passing grade ${category.passingGrade}</span><b>${gapText}</b></div>
        <p>${detail}</p>
      </article>`;
    }).join('');
    const skillRows = renderSkillAnalysis(attempt.answers || {}).slice(0, 6).map(group => `
      <div class="skill-row"><div class="skill-row-title"><strong>${escapeHTML(group.label)}</strong><span>${group.score}/${group.max} poin · ${group.total} soal</span></div><div class="skill-track"><i style="width:${group.percent}%"></i></div><b>${group.percent}%</b></div>`).join('');
    const failed = categories.filter(category => !category.pass);
    const recommendations = failed.length
      ? `<div class="result-insight warning"><strong>Prioritas peningkatan</strong><p>${failed.map(category => `${category.code} masih kurang ${category.gap} poin dari passing grade ${category.passingGrade}`).join('; ')}. Mulai dari kategori dengan selisih terbesar, lalu tinjau soal yang salah atau belum maksimal.</p></div>`
      : `<div class="result-insight success"><strong>Semua passing grade terpenuhi.</strong><p>Nilai TWK, TIU, dan TKP telah mencapai ambang masing-masing. Pertahankan konsistensi dan gunakan pembahasan untuk memperkuat konsep.</p></div>`;
    const accuracyLabel = result.objectiveAnswered ? `${result.objectiveAccuracy}%` : '—';
    app.innerHTML = `
      <main class="result-shell result-shell-v3">
        <section class="result-card result-card-v3">
          <div class="result-banner ${result.passed ? 'result-banner-passed' : 'result-banner-failed'}">
            <small>PATUNGAN BIMBEL SKD · ${getActivePackage().eyebrow}</small>
            <div class="result-banner-row"><div><span class="result-verdict">${result.passed ? '✓ LULUS PASSING GRADE' : '! BELUM LULUS PASSING GRADE'}</span><h1>Tryout selesai.</h1><p>Terima kasih, ${escapeHTML(session?.email || session?.name || 'Peserta')}. Berikut evaluasi ${getActivePackage().title}.</p></div><div class="total-score-ring"><strong>${result.totalScore}</strong><span>DARI ${TOTAL_MAX_SCORE}</span></div></div>
          </div>
          <div class="result-body result-body-v3">
            <div class="result-metrics result-metrics-v3">
              <div class="result-metric"><small>TOTAL NILAI</small><strong>${result.totalScore}<span> / ${TOTAL_MAX_SCORE}</span></strong><em>${Math.round(result.totalScore / TOTAL_MAX_SCORE * 100)}% dari nilai maksimal</em></div>
              <div class="result-metric"><small>SOAL DIJAWAB</small><strong>${answered}<span> / 110</span></strong><em>${unanswered ? `${unanswered} soal belum dijawab` : 'Seluruh soal terjawab'}</em></div>
              <div class="result-metric"><small>AKURASI OBJEKTIF</small><strong>${accuracyLabel}</strong><em>${result.objectiveCorrect} benar dari ${result.objectiveAnswered} dijawab</em></div>
              <div class="result-metric"><small>WAKTU PENGERJAAN</small><strong>${fmtTime(used)}</strong><em>${attempt.autoSubmitted ? 'Dikirim otomatis saat waktu habis' : 'Sesi diselesaikan peserta'}</em></div>
            </div>
            ${recommendations}
            <section class="result-section score-section-v3"><div class="result-section-heading"><div><small>EVALUASI PER KATEGORI</small><h2>Capaian passing grade</h2></div><span>Skor maksimal 550</span></div><div class="score-category-grid">${categoryHTML}</div></section>
            <section class="result-section skill-analysis-section"><div class="result-section-heading"><div><small>ANALISIS KOMPETENSI</small><h2>Area yang perlu diperkuat</h2></div><span>Diurutkan dari capaian terendah</span></div><div class="skill-analysis-list">${skillRows}</div><p class="analysis-footnote">Analisis dihitung dari skor setiap kelompok materi pada paket ini. Untuk TKP, nilai parsial 1–5 poin tetap diperhitungkan.</p></section>
            <section class="result-section completion-section"><h2>Ringkasan pengerjaan</h2><div class="completion-stats"><span><i class="dot-correct"></i> Dijawab ${answered}</span><span><i class="dot-blank"></i> Kosong ${unanswered}</span><span><i class="dot-flagged"></i> Ditandai ragu ${flagged}</span></div></section>
            <div class="result-note"><strong>Riwayat tersimpan otomatis.</strong> Nilai, jawaban, waktu, dan analisis sesi ini tersimpan pada browser perangkat peserta. Gunakan fitur ekspor/pulihkan data untuk memindahkan riwayat ke perangkat lain.</div>
            <div class="result-actions result-actions-v3">
              <button class="primary-btn" id="review-btn">✦ Lihat kunci & pembahasan</button>
              <button class="secondary-btn" id="back-packages-btn">← Pilih Paket / Beranda</button>
              <button class="secondary-btn" id="print-result-btn">Cetak / Simpan PDF</button>
              <button class="secondary-btn" id="history-result-btn">Riwayat nilai</button>
              <button class="secondary-btn" id="restart-btn">Ulangi tryout</button>
              <button class="secondary-btn" id="logout-btn">Keluar</button>
            </div>
          </div>
        </section>
      </main>`;
    document.getElementById('review-btn').addEventListener('click', () => {
      reviewMode = true;
      reviewFilter = 'all';
      attempt.current = 1;
      saveAttempt();
      renderTest();
    });
    document.getElementById('back-packages-btn')?.addEventListener('click', () => { reviewMode = false; renderWelcome(); });
    document.getElementById('print-result-btn')?.addEventListener('click', () => window.print());
    document.getElementById('history-result-btn')?.addEventListener('click', renderHistory);
    document.getElementById('restart-btn').addEventListener('click', () => {
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `<div class="modal-card"><div class="modal-icon">↻</div><h3>Mulai ulang tryout?</h3><p>Jawaban dari sesi sebelumnya akan tetap tersimpan di riwayat. Sesi baru akan dimulai dari soal pertama.</p><div class="modal-actions"><button class="secondary-btn" id="cancel-restart">Batal</button><button class="primary-btn" id="confirm-restart" style="min-height:43px">Mulai ulang</button></div></div>`;
      document.body.appendChild(modal);
      modal.querySelector('#cancel-restart').addEventListener('click', () => modal.remove());
      modal.querySelector('#confirm-restart').addEventListener('click', () => {
        modal.remove(); attempt = null; removeStore(participantAttemptKey()); reviewMode = false; reviewFilter = 'all'; renderWelcome();
      });
    });
    document.getElementById('logout-btn').addEventListener('click', () => { void logout(); });
  }

  function init() {
    if (!Array.isArray(QUESTIONS) || QUESTIONS.length !== 110 || Object.keys(ANSWERS).length !== 110) {
      app.innerHTML = '<div style="padding:30px;font-family:sans-serif">Data tryout belum dapat dimuat. Silakan muat ulang halaman.</div>';
      return;
    }
    if (session?.name) attempt = loadParticipantAttempt(session.email);
    if (attempt && !attempt.finished && getRemaining() <= 0) {
      finishAttempt(true);
      return;
    }
    if (!session) renderLogin();
    else if (attempt?.finished) {
      archiveFinishedAttempt();
      saveAttempt();
      renderResult();
    } else renderWelcome();
  }

  async function boot() {
    const savedSession = readStore(SESSION_KEY);
    if (!isValidSavedSession(savedSession)) {
      removeStore(SESSION_KEY);
      session = null;
      renderLogin();
      return;
    }
    try {
      session = { name: savedSession.email, email: savedSession.email, loggedInAt: savedSession.loggedInAt };
      await loadProtectedData();
      init();
    } catch (_) {
      removeStore(SESSION_KEY);
      session = null;
      attempt = null;
      clearProtectedData();
      renderLogin('Data tryout belum dapat dimuat. Silakan muat ulang halaman.');
    }
  }

  window.addEventListener('pagehide', () => { if (attempt && !attempt.finished) saveAttempt(); });
  void boot();

  // --- Motion Graphics: Ambient Constellation Canvas, Confetti & Figural Lightbox ---
  function initMotionCanvas() {
    const canvas = document.getElementById('motion-bg-canvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, particles = [];
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(42, Math.max(16, Math.floor((w * h) / 38000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 2 + 1
      }));
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    const step = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
        ctx.fill();
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(37, 99, 235, ${(1 - dist / 130) * 0.11})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#2563eb', '#10b981', '#f59e0b', '#6366f1', '#ec4899'];
    const bits = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 2.5 + Math.random() * 4.5,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frame = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      bits.forEach(b => {
        b.x += b.vx; b.y += b.vy; b.vy += 0.06; b.rot += b.vrot;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.6);
        ctx.restore();
      });
      frame++;
      if (frame < 150) requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    requestAnimationFrame(draw);
  }

  document.addEventListener('click', (ev) => {
    const img = ev.target?.closest?.('img[data-zoomable="true"]');
    if (!img) return;
    const overlay = document.createElement('div');
    overlay.className = 'fig-lightbox';
    overlay.innerHTML = `<div class="fig-lightbox-inner"><button type="button" class="fig-lightbox-close" aria-label="Tutup">✕</button><img src="${img.src}" alt="${escapeHTML(img.alt || 'Gambar soal')}"></div>`;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('.fig-lightbox-close')) overlay.remove();
    });
    document.body.appendChild(overlay);
  });

  initMotionCanvas();
})();
