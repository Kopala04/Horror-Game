// ---------------- DOM ----------------
const questionEl = document.getElementById("question");
const choicesEl = document.getElementById("choices");
const logEl = document.getElementById("log");
const clockEl = document.getElementById("clock");
const subjectEl = document.getElementById("subject");
const flashEl = document.getElementById("flash");
const fxEl = document.getElementById("fx");

const gameContainer = document.getElementById("gameContainer");
const menuEl = document.getElementById("menu");
const settingsEl = document.getElementById("settings");
const creditsEl = document.getElementById("credits");
const supportEl = document.getElementById("support");

const optAudio = document.getElementById("optAudio");
const optVol = document.getElementById("optVol");
const optFx = document.getElementById("optFx");
const optReduceMotion = document.getElementById("optReduceMotion");

const audioBtn = document.getElementById("audioBtn");

const briefingEl = document.getElementById("briefing");
const btnBegin = document.getElementById("btnBegin");

const nameModalEl = document.getElementById("nameModal");
const nameInputEl = document.getElementById("nameInput");
const nameErrorEl = document.getElementById("nameError");
const btnNameConfirm = document.getElementById("btnNameConfirm");
const btnNameSkip = document.getElementById("btnNameSkip");



// ---------------- AUDIO ----------------
const SFX = {
    ambience: "./audio/horror_ambient.mp3",
    hit: "./audio/stinger_hit_01.wav",
    whisper: "./audio/stinger_whisper_01.wav",
    glitch: "./audio/glitch_sound.wav",
    breath: "./audio/breath_low.wav",
    crawl: "./audio/crawl_ticks.wav",
};

let audio = {
    enabled: false,
    ctx: null,
    master: null,
    ambienceEl: null,
    ambienceGain: null,
    sfxGain: null,
};

const gameEl = document.getElementById("game");
function isGameOn() {
    return gameEl.classList.contains("on");
}



function createAudioGraph() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();

    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);

    const ambienceGain = ctx.createGain();
    ambienceGain.gain.value = 0.18;

    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.9;

    ambienceGain.connect(master);
    sfxGain.connect(master);

    audio.ctx = ctx;
    audio.master = master;
    audio.ambienceGain = ambienceGain;
    audio.sfxGain = sfxGain;
}

function ensureEnabledAudio() {
    if (audio.enabled) return;

    createAudioGraph();

    const ambienceEl = new Audio(SFX.ambience);
    ambienceEl.loop = true;
    ambienceEl.preload = "auto";
    ambienceEl.crossOrigin = "anonymous";

    const src = audio.ctx.createMediaElementSource(ambienceEl);
    src.connect(audio.ambienceGain);

    audio.ambienceEl = ambienceEl;
    audio.enabled = true;

    applySettingsToAudio(); // apply volume immediately
}

async function startAmbience() {
    ensureEnabledAudio();
    if (audio.ctx.state !== "running") await audio.ctx.resume();
    try { await audio.ambienceEl.play(); } catch { }
}

async function playSfx(url, { volume = 1.0, duck = true } = {}) {
    if (!audio.enabled) return;

    const el = new Audio(url);
    el.preload = "auto";
    el.crossOrigin = "anonymous";

    const node = audio.ctx.createMediaElementSource(el);
    const g = audio.ctx.createGain();
    g.gain.value = Math.max(0, Math.min(1, volume));
    node.connect(g);
    g.connect(audio.sfxGain);

    if (duck) duckAmbience(0.06, 180, 700);

    try { await el.play(); } catch { }
    el.addEventListener("ended", () => {
        try { node.disconnect(); g.disconnect(); } catch { }
    });
}

function duckAmbience(target, attackMs, releaseMs) {
    if (!audio.ambienceGain) return;
    const t = audio.ctx.currentTime;
    const g = audio.ambienceGain.gain;
    const current = g.value;

    g.cancelScheduledValues(t);
    g.setValueAtTime(current, t);
    g.linearRampToValueAtTime(target, t + attackMs / 1000);
    g.linearRampToValueAtTime(0.18, t + (attackMs + releaseMs) / 1000);
}

// ---------------- SETTINGS ----------------
function openModal(el) { el.classList.add("on"); }
function closeModal(el) { el.classList.remove("on"); }

document.getElementById("btnCloseSettings").onclick = () => closeModal(settingsEl);
document.getElementById("btnCloseCredits").onclick = () => closeModal(creditsEl);
document.getElementById("btnCloseSupport").onclick = () => closeModal(supportEl);

document.querySelectorAll(".menu-item[data-action]").forEach(btn => {
    btn.onclick = () => {
        const a = btn.dataset.action;
        if (a === "play") startGameFromMenu();
        if (a === "settings") openModal(settingsEl);
        if (a === "credits") openModal(creditsEl);
        if (a === "support") openModal(supportEl);
    };
});

window.addEventListener("keydown", (e) => {
    if (menuEl.classList.contains("on") && e.key === "Enter") startGameFromMenu();
});


function applySettingsToAudio() {
    if (!audio.enabled) return;
    const vol = (Number(optVol.value) || 0) / 100;
    audio.master.gain.value = vol;
}

optVol.oninput = applySettingsToAudio;

optAudio.onchange = async () => {
    if (optAudio.checked) {
        await startAmbience();
        applySettingsToAudio();
    } else {
        if (audio.ambienceEl) audio.ambienceEl.pause();
    }
};

audioBtn.onclick = async () => {
    try {
        await startAmbience();
        addLog("AUDIO: Enabled.");
    } catch {
        addLog("AUDIO: Blocked by browser (click again).");
    }
};

// ---------------- FEAR + SESSION ----------------
const fearScores = {
    bugs: 0,
    claustrophobia: 0,
    surveillance: 0,
    uncanny: 0,
    death: 0,
    loss_of_control: 0,
    contamination: 0
};

function applyTags(tags = {}) {
    if (!tags) return;
    for (const [k, v] of Object.entries(tags)) {
        if (fearScores[k] === undefined) fearScores[k] = 0;
        fearScores[k] += Number(v) || 0;
    }
}

const claims = {};
function applyClaims(newClaims = {}) {
    if (!newClaims) return;
    for (const [k, v] of Object.entries(newClaims)) {
        if (claims[k] !== undefined && claims[k] !== v) {
            addLog(`SYSTEM: Inconsistency detected (${k})`);
            claims[k] = "__contradiction__";   // ✅ add this
            triggerSfxForBeat("contradiction");
        } else {
            claims[k] = v;
        }
    }
}


const player = {
    name: null,
};

const session = {
    startMs: Date.now(),
    lastSfxAt: 0,
    asked: new Set(),
    turns: 0,
    ended: false,
};

function resetSession() {
    session.startMs = Date.now();
    session.lastSfxAt = 0;
    session.asked = new Set();
    session.turns = 0;
    session.ended = false;

    for (const k of Object.keys(fearScores)) fearScores[k] = 0;
    for (const k of Object.keys(claims)) delete claims[k];
    logEl.innerHTML = "";
}

function getMinute() {
    const m = Math.floor((Date.now() - session.startMs) / 60000) + 1;
    return Math.min(10, m);
}

function dominantFearTag() {
    const entries = Object.entries(fearScores);
    if (!entries.length) return "uncanny";
    const [tag] = entries.sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];
    return tag || "uncanny";
}

// ---------------- VISUAL ESCALATION + SHAKE ----------------
function applyShake(intensityPx) {
    if (optReduceMotion?.checked) {
        document.documentElement.style.setProperty("--shake-x", "0px");
        document.documentElement.style.setProperty("--shake-y", "0px");
        return;
    }
    const x = (Math.random() * 2 - 1) * intensityPx;
    const y = (Math.random() * 2 - 1) * intensityPx;
    document.documentElement.style.setProperty("--shake-x", `${x}px`);
    document.documentElement.style.setProperty("--shake-y", `${y}px`);
}

function setVisualEscalation() {
    const minute = getMinute();
    const tag = dominantFearTag();
    const fx = (Number(optFx?.value ?? 70) / 100);

    let intensity = Math.min(1, (minute - 1) / 9) * fx;

    const boost = {
        bugs: 0.10,
        claustrophobia: 0.14,
        surveillance: 0.08,
        uncanny: 0.12,
        death: 0.18,
        loss_of_control: 0.14,
        contamination: 0.12
    }[tag] ?? 0.10;

    intensity = Math.min(1, intensity + boost);

    fxEl.style.opacity = String(0.08 + intensity * 0.62);
    fxEl.style.filter = `blur(${intensity * 1.25}px)`;

    // mild shake scales up; separate fast loop below will apply the randomness
    return intensity;
}

// fast shake loop (only while game is running)
setInterval(() => {
    if (!isGameOn()) return;
    if (session.ended) return;

    const intensity = setVisualEscalation();
    applyShake(intensity * 2.4);
}, 90);

// ---------------- AUDIO BEATS ----------------
function microJump() {
    if (!audio.enabled) return;

    // violent shake burst
    applyShake(10);

    flashEl.classList.add("on");
    playSfx(SFX.hit, { volume: 1.0, duck: true });
    setTimeout(() => flashEl.classList.remove("on"), 70);
}

function triggerSfxForBeat(beat) {
    if (!audio.enabled) return;

    const now = Date.now();
    const minute = getMinute();

    const cooldownMs = Math.max(900, 2600 - minute * 160);
    if (now - session.lastSfxAt < cooldownMs) return;

    const tag = dominantFearTag();
    const vBase = 0.45 + minute * 0.03;

    if (beat === "milestone") {
        playSfx(SFX.glitch, { volume: Math.min(0.9, vBase), duck: true });
    }

    if (beat === "reveal") {
        if (tag === "bugs") playSfx(SFX.crawl, { volume: Math.min(0.95, 0.55 + minute * 0.04) });
        else if (tag === "claustrophobia") playSfx(SFX.breath, { volume: Math.min(0.9, 0.52 + minute * 0.035) });
        else if (tag === "surveillance") playSfx(SFX.whisper, { volume: Math.min(0.85, 0.45 + minute * 0.03) });
        else if (tag === "death") playSfx(SFX.hit, { volume: Math.min(0.95, 0.6 + minute * 0.03), duck: true });
        else playSfx(SFX.glitch, { volume: Math.min(0.9, 0.55 + minute * 0.03) });
    }

    if (beat === "pressure") {
        playSfx(SFX.breath, { volume: Math.min(0.9, 0.55 + minute * 0.03), duck: false });
        if (minute >= 4) playSfx(SFX.glitch, { volume: Math.min(0.9, 0.45 + minute * 0.025), duck: true });
    }

    if (beat === "contradiction") {
        playSfx(SFX.hit, { volume: Math.min(1.0, 0.78 + minute * 0.02), duck: true });
        if (minute >= 7) microJump(); // ✅ was minute >= 10 (and your timer was capped)
    }

    if (beat === "jumpscare") microJump();

    session.lastSfxAt = now;
}

// ambience loudness escalates each minute
let lastMinuteSeen = 1;
setInterval(() => {
    if (!audio.enabled || !audio.ambienceGain) return;
    if (!isGameOn()) return;

    const minute = getMinute();
    const base = 0.12;
    const add = Math.min(0.24, minute * 0.02);
    audio.ambienceGain.gain.value = base + add;

    if (minute !== lastMinuteSeen) {
        lastMinuteSeen = minute;
        addLog(`SYSTEM: Minute ${minute}.`);
        triggerSfxForBeat("milestone");
    }
}, 1000);

// ---------------- CLOCK ----------------
function tickClock() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    clockEl.textContent = `${hh}:${mm}`;
}
setInterval(tickClock, 1000);
tickClock();

// ---------------- LOG + TYPEWRITER ----------------
function addLog(line) {
    const div = document.createElement("div");
    div.className = "entry";
    div.textContent = line;
    logEl.prepend(div);
}

let typing = false;

async function typeText(text) {
    typing = true;
    questionEl.textContent = "";
    const minute = getMinute();
    // faster early, more tense later (slightly)
    const speed = Math.max(14, 26 - minute);
    for (let i = 0; i < text.length; i++) {
        questionEl.textContent += text[i];
        await new Promise(r => setTimeout(r, text[i] === "\n" ? speed * 6 : speed));
    }
    typing = false;
}

function renderChoices(choices) {
    choicesEl.innerHTML = "";
    choices.forEach((c, i) => {
        const btn = document.createElement("button");
        btn.className = "choice";
        btn.innerHTML = `<span class="idx">${i + 1}</span>${c.text}`;
        btn.onclick = () => choose(i);
        choicesEl.appendChild(btn);
    });
}

// ---------------- ADAPTIVE QUESTION BANK ----------------
let bank = null;
let currentQ = null;

async function loadBank() {
    const res = await fetch("./assets/story/questions.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`Failed to load questions.json: ${res.status}`);
    bank = await res.json();

    subjectEl.textContent = bank.subject || "UNKNOWN";
}

function clamp01(x) { return Math.max(0, Math.min(1, x)); }

function weightedPick(items, weightFn) {
    const weights = items.map(weightFn).map(w => Math.max(0, w));
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) return items[Math.floor(Math.random() * items.length)];
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
        r -= weights[i];
        if (r <= 0) return items[i];
    }
    return items[items.length - 1];
}

function fearUncertainty() {
    // If scores are close, keep asking broad questions
    const vals = Object.values(fearScores);
    const max = Math.max(...vals);
    const sorted = [...vals].sort((a, b) => b - a);
    const second = sorted[1] ?? 0;
    const gap = max - second;
    return gap < 2; // "uncertain"
}

function pickNextQuestion() {
    const minute = getMinute();
    const tier = minute; // 1..10
    const dom = dominantFearTag();
    const uncertain = fearUncertainty();

    const candidates = bank.questions
        .filter(q => (q.tier ?? 1) <= tier)
        .filter(q => {
            const minute = getMinute();
            if (minute < 4) return !session.asked.has(q.id);     // no repeats early
            // late: allow repeats if needed
            return true;
        });


    if (!candidates.length) return null;

    return weightedPick(candidates, (q) => {
        let w = 1;

        // Prefer calibration early, then targeted later
        if (tier <= 2) {
            w *= (q.group === "calibration") ? 3.0 : 0.9;
        } else {
            w *= (q.group === "calibration") ? 0.6 : 1.2;
        }

        // If uncertain, prefer "broad" or multi-tag probes
        if (uncertain) w *= (q.group === "broad") ? 1.7 : 1.0;

        // Prefer dominant fear questions mid/late
        const tags = q.tags || [];
        if (tags.includes(dom)) w *= 2.1;

        // Slight preference for questions that touch multiple fears (feels “smart”)
        if (tags.length >= 2) w *= 1.25;

        // Escalation: later minutes prefer harsher groups
        if (tier >= 7 && q.group === "late") w *= 1.6;
        if (tier >= 9 && q.group === "final") w *= 2.2;

        return w;
    });
}

function renderQuestion(q) {
    currentQ = q;
    session.asked.add(q.id);
    session.turns += 1;

    // occasional “pressure” beat
    if (getMinute() >= 4 && Math.random() < 0.12) triggerSfxForBeat("pressure");
    if (getMinute() >= 7 && audio.enabled && Math.random() < 0.06) microJump();

    // ✅ template question text
    const qText = tpl(q.text);
    typeText(qText);

    // ✅ template choices text too
    const choices = (q.choices || []).map(c => ({
        ...c,
        text: tpl(c.text),
    }));

    renderChoices(choices);
}


function endSession() {
    session.ended = true;

    const dom = dominantFearTag();
    const contradictions = Object.keys(claims).length > 0 && Object.values(claims).some(v => v === "__contradiction__");

    // choose an ending by dominant fear
    const ending = (bank.endings || []).find(e => e.key === dom) || (bank.endings || [])[0];
    const text = ending ? ending.text : "FILE CLOSED.";

    triggerSfxForBeat("jumpscare");
    typeText(text);
    choicesEl.innerHTML = "";

    addLog(`SYSTEM: Session ended (${dom}).`);
}

// ---------------- CHOICE HANDLER ----------------
function choose(index) {
    if (typing || session.ended) return;

    const c = (currentQ?.choices || [])[index];
    if (!c) return;

    addLog(`CHOICE: ${tpl(c.text)}`);


    applyTags(c.tags);
    applyClaims(c.claims);

    if (c.beat) triggerSfxForBeat(c.beat);
    else triggerSfxForBeat("reveal");

    // Hard ramp near the end: occasional microJump
    if (getMinute() >= 8 && audio.enabled && Math.random() < 0.06) microJump();

    // Decide next
    if (getMinute() >= 10) {
        endSession();
        return;
    }

    const next = pickNextQuestion();
    if (!next) {
        endSession();
        return;
    }

    renderQuestion(next);
}

window.addEventListener("keydown", (e) => {
    if (!isGameOn()) return;
    const n = Number(e.key);
    if (!Number.isNaN(n) && n >= 1 && n <= 9) choose(n - 1);
});

// ---------------- START GAME ----------------
// ---------------- BOOT ----------------
let hasStarted = false;

async function startGameFromMenu() {
    if (hasStarted) return;
    hasStarted = true;

    // hide menu, show game UI
    menuEl.classList.remove("on");
    document.getElementById("game").classList.add("on");

    // show briefing popup first
    openModal(briefingEl);

    // load bank now so we're ready
    await loadBank();
    resetSession();
    addLog("RUN: Ready.");
}

btnBegin.onclick = () => {
    closeModal(briefingEl);

    typeText("State your name.\n\n(Press ENTER to comply.)");
    choicesEl.innerHTML = `<button class="choice"><span class="idx">↵</span>Enter name</button>`;
    choicesEl.querySelector("button").onclick = openNameModal;

    window.addEventListener("keydown", function nameGate(e) {
        if (e.key === "Enter") {
            window.removeEventListener("keydown", nameGate);
            openNameModal();
        }
    });


    // start audio if enabled
    if (optAudio.checked) startAmbience().catch(() => { });

    // start questions
    const intro = bank.questions.find(q => q.id === "intro_1") || pickNextQuestion();
    if (!intro) {
        questionEl.textContent = "No questions available.";
        return;
    }
    renderQuestion(intro);
};

function normalizeName(raw) {
    return String(raw ?? "").trim().replace(/\s+/g, " ");
}

function validateName(name) {
    // Allowed: letters/numbers/space/_/-
    // length: 2..24
    if (!name) return { ok: false, msg: "Name is required." };
    if (name.length < 2) return { ok: false, msg: "Too short (min 2 chars)." };
    if (name.length > 24) return { ok: false, msg: "Too long (max 24 chars)." };
    if (!/^[\p{L}\p{N}_\- ]+$/u.test(name)) {
        return { ok: false, msg: "Only letters, numbers, space, - and _ allowed." };
    }
    return { ok: true, msg: "" };
}

function showNameError(msg) {
    nameErrorEl.textContent = msg;
    nameErrorEl.style.display = "block";
}
function hideNameError() {
    nameErrorEl.style.display = "none";
}

function openNameModal() {
    hideNameError();
    nameInputEl.value = player.name ?? "";
    openModal(nameModalEl);

    // focus input after modal opens
    setTimeout(() => nameInputEl.focus(), 50);
}

function confirmNameAndContinue() {
    const name = normalizeName(nameInputEl.value);
    const v = validateName(name);

    if (!v.ok) {
        showNameError(v.msg);
        return;
    }

    player.name = name;
    closeModal(nameModalEl);

    // Use it as subject label (optional)
    subjectEl.textContent = name;

    addLog(`IDENTITY: ${name}`);

    // Continue to first real question
    startInterviewQuestions();
}

btnNameConfirm.onclick = confirmNameAndContinue;

btnNameSkip.onclick = () => {
    player.name = "UNKNOWN";
    closeModal(nameModalEl);
    subjectEl.textContent = player.name;
    addLog("IDENTITY: Skipped.");
    startInterviewQuestions();
};

nameInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") confirmNameAndContinue();
});

btnBegin.onclick = () => {
    closeModal(briefingEl);
    if (optAudio.checked) startAmbience().catch(() => { });
    openNameModal(); // name -> then startInterviewQuestions()
};


function startInterviewQuestions() {
    // Start with intro if exists, else pick from bank
    const intro = bank.questions.find(q => q.id === "intro_1") || pickNextQuestion();
    if (!intro) {
        questionEl.textContent = "No questions available.";
        return;
    }

    // Optional: personalize question text if it contains {name}
    renderQuestion(intro);
}

function tpl(str) {
    const name = player?.name ?? "UNKNOWN";
    return String(str ?? "").replaceAll("{name}", name);
}




// Page load: show menu only
// BOOT: Menu only
(() => {
    document.getElementById("game").classList.remove("on");
    menuEl.classList.add("on");
})();


