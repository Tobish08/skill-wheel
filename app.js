import {
  durations, legacyTopics, maxTopics, palette, parseTopics, starterTopics, startingTopics,
} from "./skills.js";

const ui = Object.fromEntries([
  "topics", "topic-feedback", "add-starters", "motion", "wheel-wrap", "wheel", "reel-wrap", "reel",
  "stage-empty", "spin", "spin-label", "selection", "duration", "clock", "progress",
  "timer-status", "start", "reset", "result", "result-topic",
].map((id) => [id, document.getElementById(id)]));
const context = ui.wheel.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const modes = ["wheel", "down", "up", "shuffle", "flip"];
const storageKey = "skill-spin-v1";
const easing = "cubic-bezier(.14,.72,.16,1)";
const wheelDuration = 6000;
const cardPace = [360, 440, 520, 620, 760, 920, 1080];
const cardMotion = {
  down: ["translateY(-130%)", "translateY(9%)", "translateY(0)"],
  up: ["translateY(130%)", "translateY(-9%)", "translateY(0)"],
  shuffle: ["translateX(-85%) rotate(-15deg)", "translateX(55%) rotate(12deg)", "translateX(-17%) rotate(-5deg)", "translateX(0) rotate(0)"],
  flip: ["rotateX(-90deg) scale(.82)", "rotateX(19deg) scale(1.035)", "rotateX(0) scale(1)"],
};

function load() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return {};
  }
}

const saved = load();
let minutes = durations.includes(saved.minutes) ? saved.minutes : 15;
let motion = [...modes, "surprise"].includes(saved.motion) ? saved.motion : "wheel";
const migrateStarters = saved.starterVersion !== 2 && saved.draft === legacyTopics;
let draft = typeof saved.draft === "string" && !migrateStarters ? saved.draft : startingTopics;
let { topics, error } = parseTopics(draft);
let missingStarters = findMissingStarters();
let selected = typeof saved.selected === "string" ? saved.selected : null;
let remaining = Number.isFinite(saved.remaining)
  ? Math.min(minutes * 60000, Math.max(0, saved.remaining))
  : minutes * 60000;
let deadline = Number.isFinite(saved.deadline) ? saved.deadline : null;
let busy = false;
let rotation = 0;
let timerInterval;
let storageAvailable = true;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      minutes, motion, draft, selected, remaining, deadline, starterVersion: 2,
    }));
  } catch {
    storageAvailable = false;
    renderFeedback();
  }
}

function renderFeedback() {
  const count = `${topics.length} ${topics.length === 1 ? "topic" : "topics"}`;
  ui["topic-feedback"].textContent = error || (storageAvailable ? count : `${count} · Changes stay on this page`);
  ui.topics.setAttribute("aria-invalid", String(Boolean(error)));
}

function findMissingStarters() {
  const existingNames = new Set(topics.map((topic) => topic.toLowerCase()));
  return starterTopics.filter((topic) => !existingNames.has(topic.toLowerCase()));
}

function drawWheel() {
  const center = ui.wheel.width / 2;
  const slice = 2 * Math.PI / topics.length;
  const showLabels = topics.length <= 20;
  const labelRadius = topics.length > 10 ? 304 : 269;
  const labelWidth = topics.length > 2 ? Math.min(290, 1.86 * labelRadius * Math.tan(slice / 2)) : 290;
  context.clearRect(0, 0, ui.wheel.width, ui.wheel.height);

  topics.forEach((topic, index) => {
    const angle = index * slice - Math.PI / 2;
    context.beginPath();
    if (topics.length > 1) context.moveTo(center, center);
    context.arc(center, center, center - 5, angle - slice / 2, angle + slice / 2);
    context.closePath();
    context.fillStyle = palette[index % palette.length];
    context.fill();
    context.strokeStyle = "#22251c";
    context.lineWidth = showLabels ? 4 : 1.25;
    context.stroke();

    if (!showLabels) return;
    context.save();
    context.translate(center, center);
    context.rotate(angle + Math.PI / 2);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#22251c";
    context.font = topics.length > 10 ? "650 26px system-ui" : "650 32px system-ui";
    let label = topic;
    if (context.measureText(topic).width > labelWidth) {
      const letters = [...topic];
      do {
        letters.pop();
        label = letters.join("") + "…";
      } while (letters.length > 1 && context.measureText(label).width > labelWidth);
    }
    context.fillText(label, 0, -labelRadius, labelWidth);
    context.restore();
  });

  context.beginPath();
  context.arc(center, center, center - 5, 0, Math.PI * 2);
  context.lineWidth = 9;
  context.stroke();
}

function showMode(mode) {
  const empty = !topics.length || Boolean(error);
  ui["wheel-wrap"].hidden = empty || mode !== "wheel";
  ui["reel-wrap"].hidden = empty || mode === "wheel";
  ui["stage-empty"].hidden = !empty;
  ui["stage-empty"].textContent = error ? "Edit your topics to update the wheel." : "Add topics to fill the wheel.";
}

function cardFace(topic) {
  const icon = document.createElement("span");
  const label = document.createElement("strong");
  icon.textContent = "✳";
  label.textContent = topic ?? "Ready to reveal";
  const index = topics.indexOf(topic);
  ui.reel.style.backgroundColor = index >= 0 ? palette[index % palette.length] : "";
  ui.reel.replaceChildren(icon, label);
}

function setRotation(degrees) {
  rotation = degrees;
  ui.wheel.style.transform = `rotate(${degrees}deg)`;
}

function targetRotation(topic) {
  const index = topics.indexOf(topic);
  return index >= 0 ? (360 - index * 360 / topics.length) % 360 : 0;
}

function renderPicker() {
  if (topics.length && !error) drawWheel();
  setRotation(targetRotation(selected));
  showMode(motion === "surprise" ? "wheel" : motion);
  cardFace(selected);
  ui.selection.textContent = selected ? `Practice: ${selected}` : "";
}

async function reveal(topic, mode) {
  showMode(mode);
  const target = targetRotation(topic);
  if (mode === "wheel") {
    const delta = (target - rotation + 360) % 360;
    const end = rotation + 2520 + delta;
    if (!reducedMotion.matches) {
      await ui.wheel.animate([
        { transform: `rotate(${rotation}deg)` }, { transform: `rotate(${end}deg)` },
      ], { duration: wheelDuration, easing }).finished;
    }
    setRotation(target);
    return;
  }

  const frames = cardMotion[mode].map((transform) => ({ transform }));
  if (!reducedMotion.matches) {
    const candidates = topics.filter((name) => name !== topic);
    for (const duration of cardPace.slice(0, candidates.length)) {
      const index = Math.floor(Math.random() * candidates.length);
      cardFace(candidates.splice(index, 1)[0]);
      await ui.reel.animate(frames, { duration, easing }).finished;
    }
  }
  cardFace(topic);
  setRotation(target);
  if (!reducedMotion.matches) {
    await ui.reel.animate(frames, { duration: 1300, easing }).finished;
  }
}

function currentRemaining() {
  return deadline === null ? remaining : Math.max(0, deadline - Date.now());
}

function renderTimer() {
  const left = currentRemaining();
  const seconds = Math.ceil(left / 1000);
  const total = minutes * 60;
  const running = deadline !== null;
  const active = left > 0 && left < minutes * 60000;
  ui.clock.textContent = [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
  ui.progress.max = total;
  ui.progress.value = total - seconds;
  ui.start.textContent = running ? "Pause timer" : active ? "Resume timer" : left === 0 ? "Start again" : "Start timer";
  const status = left === 0 ? "Session complete" : running ? "In focus" : active ? "Paused" : "Ready";
  if (ui["timer-status"].textContent !== status) ui["timer-status"].textContent = status;
  ui.duration.disabled = busy || running || active;
  ui.start.disabled = busy;
  ui.reset.disabled = busy || (!running && left === minutes * 60000);
  ui.topics.disabled = busy || running || active;
  ui["add-starters"].disabled = ui.topics.disabled || Boolean(error) || !missingStarters.length;
  ui.motion.disabled = busy;
  ui.spin.disabled = busy || running || active || !topics.length || Boolean(error);
}

function tick() {
  if (deadline !== null && currentRemaining() === 0) {
    deadline = null;
    remaining = 0;
    clearInterval(timerInterval);
    save();
  }
  renderTimer();
}

ui.start.addEventListener("click", () => {
  if (deadline === null) {
    if (remaining === 0) remaining = minutes * 60000;
    deadline = Date.now() + remaining;
    timerInterval = setInterval(tick, 250);
  } else {
    remaining = currentRemaining();
    deadline = null;
    clearInterval(timerInterval);
  }
  save();
  renderTimer();
});

ui.reset.addEventListener("click", () => {
  clearInterval(timerInterval);
  deadline = null;
  remaining = minutes * 60000;
  save();
  renderTimer();
});

ui.duration.addEventListener("change", (event) => {
  minutes = Number(event.target.value);
  remaining = minutes * 60000;
  save();
  renderTimer();
});

function updateTopics(value, { keepSelection = false } = {}) {
  draft = value;
  ({ topics, error } = parseTopics(draft));
  missingStarters = findMissingStarters();
  if (!keepSelection && !topics.includes(selected)) selected = null;
  renderFeedback();
  renderPicker();
  renderTimer();
  save();
}

ui.topics.addEventListener("input", () => updateTopics(ui.topics.value));

ui["add-starters"].addEventListener("click", () => {
  const extra = topics.length + missingStarters.length - maxTopics;
  if (extra > 0) {
    ui["topic-feedback"].textContent = `Make room for ${extra} more ${extra === 1 ? "topic" : "topics"} before adding the starter list.`;
    return;
  }
  const addition = missingStarters.join("\n");
  ui.topics.value = [draft.trimEnd(), addition].filter(Boolean).join("\n");
  updateTopics(ui.topics.value, { keepSelection: true });
});

ui.motion.addEventListener("change", () => {
  motion = ui.motion.value;
  renderPicker();
  save();
});

ui.spin.addEventListener("click", async () => {
  const choices = topics.length > 1 ? topics.filter((topic) => topic !== selected) : topics;
  const topic = choices[Math.floor(Math.random() * choices.length)];
  const mode = motion === "surprise" ? modes[Math.floor(Math.random() * modes.length)] : motion;
  busy = true;
  ui["spin-label"].textContent = "Picking a topic…";
  renderTimer();

  try {
    await reveal(topic, mode);
    selected = topic;
    remaining = minutes * 60000;
    ui.selection.textContent = `Practice: ${selected}`;
    save();
  } finally {
    busy = false;
    ui["spin-label"].textContent = "Spin for a topic";
    renderTimer();
  }

  ui["result-topic"].textContent = topic;
  ui.result.returnValue = "";
  ui.result.showModal();
});

ui.result.addEventListener("close", () => {
  if (ui.result.returnValue === "remove") {
    const winner = selected.toLowerCase();
    ui.topics.value = draft
      .split(/\r?\n/)
      .filter((line) => line.trim().toLowerCase() !== winner)
      .join("\n");
    updateTopics(ui.topics.value, { keepSelection: true });
  }
  (ui.spin.disabled ? ui.topics : ui.spin).focus();
});

ui.topics.value = draft;
ui.duration.querySelector(`[value="${minutes}"]`).checked = true;
ui.motion.value = motion;
renderFeedback();
renderPicker();
tick();
if (deadline !== null) timerInterval = setInterval(tick, 250);
