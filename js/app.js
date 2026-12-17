/**
 * Main Application Orchestrator — CaliLab v2 (Mobile-First + Fullscreen + Sorted Skills)
 */
import {
  CATEGORY_GROUPS,
  LEVEL_LABELS,
  EXERCISE_DB,
  getSortedExercises
} from "./exerciseLibrary.js";
import { CaliPoseEngine } from "./poseEngine.js";
import { SkeletonReplayPlayer } from "./skeletonRecorder.js";
import { calculateBodyMetrics } from "./bodyFat.js";
import {
  getSavedApiKey,
  saveApiKey,
  generateFullSessionReport,
  analyzeBodyFatPhoto
} from "./aiAnalyzer.js";
import { buildDemoSet } from "./demoGenerator.js";

// DOM References
const videoEl = document.getElementById("videoInput");
const canvasEl = document.getElementById("skeletonCanvas");
const ctx = canvasEl.getContext("2d");
const viewportWrapper = document.getElementById("viewportWrapper");

const btnToggleCam = document.getElementById("btnToggleCam");
const btnToggleCamInline = document.getElementById("btnToggleCamInline");
const btnSwitchCam = document.getElementById("btnSwitchCam");
const btnMirrorCam = document.getElementById("btnMirrorCam");
const btnFullscreenTop = document.getElementById("btnFullscreenTop");
const btnFullscreenCam = document.getElementById("btnFullscreenCam");
const btnInstallPwa = document.getElementById("btnInstallPwa");

const btnOpenDrawer = document.getElementById("btnOpenDrawer");
const btnCloseDrawer = document.getElementById("btnCloseDrawer");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const controlDrawer = document.getElementById("controlDrawer");
const quickExerciseChip = document.getElementById("quickExerciseChip");

const categoryChipsContainer = document.getElementById("categoryChips");
const sortSelect = document.getElementById("sortSelect");
const exerciseGrid = document.getElementById("exerciseGrid");
const groundSegmentGroup = document.getElementById("groundSegmentGroup");
const strictnessSegmentGroup = document.getElementById("strictnessSegmentGroup");

const btnManualFinishSet = document.getElementById("btnManualFinishSet");
const btnAnalyzeSession = document.getElementById("btnAnalyzeSession");
const btnDrawerFinishSet = document.getElementById("btnDrawerFinishSet");

const stateBadge = document.getElementById("stateBadge");
const stateText = document.getElementById("stateText");
const fpsText = document.getElementById("fpsText");
const scaleText = document.getElementById("scaleText");
const detectedCategory = document.getElementById("detectedCategory");
const detectedName = document.getElementById("detectedName");
const detectedSub = document.getElementById("detectedSub");
const liveCounterVal = document.getElementById("liveCounterVal");
const liveAngleVal = document.getElementById("liveAngleVal");
const liveAlignmentVal = document.getElementById("liveAlignmentVal");
const liveSwayVal = document.getElementById("liveSwayVal");
const groundArrow = document.getElementById("groundArrow");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");

const setListContainer = document.getElementById("setListContainer");
const setCountBadge = document.getElementById("setCountBadge");
const sessionReportCard = document.getElementById("sessionReportCard");
const sessionReportContent = document.getElementById("sessionReportContent");

// App State
let stream = null;
let pose = null;
let isRunning = false;
let isProcessingFrame = false;
let wakeLock = null;
let deferredInstallPrompt = null;
let facingMode = "environment";
let mirrored = false;
let activeGroup = "all";
let activeSort = "level";
let activeGroundMode = "auto";
let completedSets = [];

let currentAnthro = calculateBodyMetrics({
  gender: "male",
  age: 22,
  height: 171,
  weight: 70,
  targetWeight: 65,
  neck: 37,
  waist: 81,
  hip: 94
});

// ================= REGISTER PWA SERVICE WORKER =================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  btnInstallPwa.classList.remove("hidden");
});

btnInstallPwa.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  btnInstallPwa.classList.add("hidden");
});

// ================= FULLSCREEN (HIDES CHROME URL / SEARCH BAR) =================
function isFullscreenActive() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function updateFullscreenButtons() {
  const fs = isFullscreenActive();
  const icon = fs ? "🗗" : "⛶";
  btnFullscreenTop.textContent = icon;
  btnFullscreenTop.title = fs ? "Thoát toàn màn hình" : "Toàn màn hình (ẩn thanh địa chỉ)";
  btnFullscreenCam.textContent = fs ? "🗗 Thu gọn" : "⛶ Full";
  document.body.classList.toggle("is-fullscreen", fs);
}

async function toggleFullscreen() {
  try {
    if (isFullscreenActive()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
    } else {
      const el = document.documentElement;
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    }
  } catch (err) {
    console.warn("Fullscreen unavailable:", err);
  }
  updateFullscreenButtons();
}

btnFullscreenTop.addEventListener("click", toggleFullscreen);
btnFullscreenCam.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreenButtons);
document.addEventListener("webkitfullscreenchange", updateFullscreenButtons);

async function requestWakeLock() {
  try {
    if ("wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch (_) {}
}

function releaseWakeLock() {
  try {
    if (wakeLock) { wakeLock.release(); wakeLock = null; }
  } catch (_) {}
}

// ================= POSE ENGINE =================
const engine = new CaliPoseEngine({
  onSetStarted(ex) {
    btnManualFinishSet.disabled = false;
    btnDrawerFinishSet.disabled = false;
    detectedCategory.textContent = `ĐANG GHI: ${ex.category}`;
    detectedName.textContent = ex.name;
    detectedSub.textContent = "Đang ghi quỹ đạo 33 khớp vào RAM...";
  },
  onTelemetry(t) {
    const dot = stateBadge.querySelector(".dot");
    dot.className = "dot " + (t.state === "ACTIVE" ? "dot-active" : t.state === "ENTERING" ? "dot-ready" : "dot-idle");
    stateText.textContent =
      t.state === "ACTIVE" ? "ĐANG THEO DÕI" :
      t.state === "ENTERING" ? "VÀO THẾ..." : "CHỜ TƯ THẾ";

    if (t.exercise && t.state !== "ACTIVE") {
      detectedCategory.textContent = `NHẬN DIỆN: ${t.exercise.category}`;
      detectedName.textContent = t.exercise.name;
      detectedSub.textContent = "Giữ ~1 giây để tự động đếm";
    } else if (!t.exercise && t.state === "IDLE") {
      detectedCategory.textContent = "SẴN SÀNG";
      detectedName.textContent = engine.lockedExerciseId === "auto"
        ? "Vào tư thế tập bất kỳ"
        : (EXERCISE_DB[engine.lockedExerciseId]?.name || "Vào thế tập");
      detectedSub.textContent = engine.lockedExerciseId === "auto"
        ? "Tự nhận diện skill & tự chốt khi nghỉ"
        : "Đang khóa chấm riêng bài đã chọn";
    }

    liveCounterVal.textContent = t.counterText;
    liveAngleVal.textContent = t.primaryVal;
    liveAlignmentVal.textContent = t.alignVal;
    liveSwayVal.textContent = t.swayVal;
  },
  onSetCompleted(setSummary) {
    btnManualFinishSet.disabled = true;
    btnDrawerFinishSet.disabled = true;
    completedSets.unshift(setSummary);
    renderSetList();
    btnAnalyzeSession.disabled = false;
  }
});

// ================= DRAWER & EXERCISE PICKER / SORT =================
function openDrawer() {
  controlDrawer.classList.add("open");
  drawerBackdrop.classList.remove("hidden");
  document.body.classList.add("drawer-open");
}

function closeDrawer() {
  controlDrawer.classList.remove("open");
  drawerBackdrop.classList.add("hidden");
  document.body.classList.remove("drawer-open");
}

btnOpenDrawer.addEventListener("click", openDrawer);
quickExerciseChip.addEventListener("click", openDrawer);
btnCloseDrawer.addEventListener("click", closeDrawer);
drawerBackdrop.addEventListener("click", closeDrawer);

function updateQuickChipLabel() {
  if (engine.lockedExerciseId === "auto") {
    quickExerciseChip.textContent = "🤖 Tự động ▾";
  } else {
    const ex = EXERCISE_DB[engine.lockedExerciseId];
    const short = ex ? ex.name.split(" (")[0] : "Tự động";
    quickExerciseChip.textContent = `🎯 ${short} ▾`;
  }
}

function renderCategoryChips() {
  categoryChipsContainer.innerHTML = "";
  CATEGORY_GROUPS.forEach(g => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-chip" + (activeGroup === g.id ? " active" : "");
    btn.textContent = `${g.icon} ${g.shortLabel}`;
    btn.addEventListener("click", () => {
      activeGroup = g.id;
      renderCategoryChips();
      renderExerciseGrid();
    });
    categoryChipsContainer.appendChild(btn);
  });
}

function selectExercise(id, closeAfter = true) {
  engine.lockedExerciseId = id;
  updateQuickChipLabel();
  renderExerciseGrid();
  if (closeAfter) closeDrawer();
}

function renderExerciseGrid() {
  exerciseGrid.innerHTML = "";

  // Auto-detect card always on top when viewing "all"
  if (activeGroup === "all") {
    const autoBtn = document.createElement("button");
    autoBtn.type = "button";
    autoBtn.className = "ex-item ex-item-auto" + (engine.lockedExerciseId === "auto" ? " selected" : "");
    autoBtn.innerHTML = `
      <span class="ex-item-title">🤖 Tự động nhận diện (45 bài)</span>
      <span class="ex-item-meta">Tự chuyển bài: Planche • Front Lever • HS/OAHS • Pull/Push • Core</span>
    `;
    autoBtn.addEventListener("click", () => selectExercise("auto"));
    exerciseGrid.appendChild(autoBtn);
  }

  const list = getSortedExercises(activeGroup, activeSort);
  let lastGroup = null;

  list.forEach(ex => {
    if (activeSort === "level" && activeGroup === "all" && ex.group !== lastGroup) {
      lastGroup = ex.group;
      const gMeta = CATEGORY_GROUPS.find(g => g.id === ex.group);
      if (gMeta) {
        const hdr = document.createElement("div");
        hdr.className = "ex-group-header";
        hdr.textContent = `${gMeta.icon} ${gMeta.label}`;
        exerciseGrid.appendChild(hdr);
      }
    }

    const item = document.createElement("button");
    item.type = "button";
    item.className = "ex-item" + (engine.lockedExerciseId === ex.id ? " selected" : "");
    const typeLabel = ex.type === "static" ? "Tĩnh" : "Động";
    const lvlLabel = LEVEL_LABELS[ex.level] || "";
    item.innerHTML = `
      <span class="ex-item-title">${ex.name}</span>
      <span class="ex-item-meta">
        <span class="ex-tag ex-tag-${ex.type}">${typeLabel}</span>
        <span class="ex-tag ex-tag-lvl">L${ex.level} · ${lvlLabel}</span>
      </span>
    `;
    item.addEventListener("click", () => selectExercise(ex.id));
    exerciseGrid.appendChild(item);
  });
}

sortSelect.addEventListener("change", () => {
  activeSort = sortSelect.value;
  renderExerciseGrid();
});

renderCategoryChips();
renderExerciseGrid();
updateQuickChipLabel();

// Segmented controls for Ground Orientation & Strictness
function updateGroundDirection(dir) {
  engine.groundDir = dir;
  const arrows = { down: "⬇️", right: "➡️", left: "⬅️", up: "⬆️" };
  groundArrow.textContent = arrows[dir] || "⬇️";
}

function detectAutoOrientation() {
  if (activeGroundMode !== "auto") return;
  const angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
  if (angle === 90) updateGroundDirection("right");
  else if (angle === -90 || angle === 270) updateGroundDirection("left");
  else if (angle === 180) updateGroundDirection("up");
  else updateGroundDirection("down");
}
window.addEventListener("orientationchange", detectAutoOrientation);
if (screen.orientation?.addEventListener) {
  screen.orientation.addEventListener("change", detectAutoOrientation);
}
detectAutoOrientation();

groundSegmentGroup.querySelectorAll(".seg-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    groundSegmentGroup.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeGroundMode = btn.dataset.val;
    if (activeGroundMode === "auto") detectAutoOrientation();
    else updateGroundDirection(activeGroundMode);
  });
});

strictnessSegmentGroup.querySelectorAll(".seg-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    strictnessSegmentGroup.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    engine.strictness = btn.dataset.val;
  });
});

// ================= TAB NAVIGATION =================
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// ================= CAMERA CONTROLS =================
btnMirrorCam.addEventListener("click", () => {
  mirrored = !mirrored;
  viewportWrapper.classList.toggle("mirrored", mirrored);
  btnMirrorCam.classList.toggle("active", mirrored);
});

btnSwitchCam.addEventListener("click", async () => {
  facingMode = facingMode === "environment" ? "user" : "environment";
  mirrored = facingMode === "user";
  viewportWrapper.classList.toggle("mirrored", mirrored);
  btnMirrorCam.classList.toggle("active", mirrored);
  if (isRunning) {
    await stopCamera();
    await startCamera();
  }
});

async function handleToggleCamera() {
  if (isRunning) await stopCamera();
  else await startCamera();
}

btnToggleCam.addEventListener("click", handleToggleCamera);
btnToggleCamInline.addEventListener("click", handleToggleCamera);

function handleFinishSet() {
  engine.finishCurrentSet();
  closeDrawer();
}

btnManualFinishSet.addEventListener("click", handleFinishSet);
btnDrawerFinishSet.addEventListener("click", handleFinishSet);

// MediaPipe Setup
async function initMediaPipe() {
  if (pose) return;
  pose = new window.Pose({
    locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
  });
  pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: false,
    enableSegmentation: false,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
  });
  pose.onResults(onPoseResults);
}

let frameCounter = 0;
let lastFpsTick = performance.now();

function onPoseResults(results) {
  const now = performance.now();
  frameCounter++;
  if (now - lastFpsTick >= 1000) {
    fpsText.textContent = `${frameCounter} FPS`;
    frameCounter = 0;
    lastFpsTick = now;
  }

  canvasEl.width = videoEl.videoWidth || 640;
  canvasEl.height = videoEl.videoHeight || 480;
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

  if (!results.poseLandmarks) return;
  const { lms, bio } = engine.processRawLandmarks(results.poseLandmarks, now);
  drawLiveSkeleton(lms, bio);
}

const LIVE_CONNECTIONS = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28]
];

function drawLiveSkeleton(lms, bio) {
  const W = canvasEl.width;
  const H = canvasEl.height;

  ctx.strokeStyle = engine.state === "ACTIVE" ? "#10b981" : "#38bdf8";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";

  for (const [i, j] of LIVE_CONNECTIONS) {
    if ((lms[i].visibility || 0) < 0.4 || (lms[j].visibility || 0) < 0.4) continue;
    ctx.beginPath();
    ctx.moveTo(lms[i].x * W, lms[i].y * H);
    ctx.lineTo(lms[j].x * W, lms[j].y * H);
    ctx.stroke();
  }

  for (let i = 11; i <= 28; i++) {
    if ((lms[i].visibility || 0) < 0.4) continue;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(lms[i].x * W, lms[i].y * H, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(bio.com.x * W, bio.com.y * H, 6, 0, Math.PI * 2);
  ctx.fill();
}

async function startCamera() {
  try {
    await initMediaPipe();
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode, width: { ideal: 960 }, height: { ideal: 720 } },
      audio: false
    });
    videoEl.srcObject = stream;
    await videoEl.play();

    isRunning = true;
    isProcessingFrame = false;
    viewportWrapper.classList.add("is-live");
    cameraPlaceholder.classList.add("hidden");
    btnToggleCam.textContent = "⏹ Tắt Cam";
    btnToggleCam.classList.remove("btn-primary");
    btnToggleCam.classList.add("btn-danger");
    btnSwitchCam.disabled = false;
    requestWakeLock();

    const processLoop = async () => {
      if (!isRunning) return;
      if (videoEl.readyState >= 2 && !isProcessingFrame) {
        isProcessingFrame = true;
        try {
          await pose.send({ image: videoEl });
        } catch (e) {
          console.warn("Frame skip:", e);
        } finally {
          isProcessingFrame = false;
        }
      }
      requestAnimationFrame(processLoop);
    };
    requestAnimationFrame(processLoop);
  } catch (err) {
    alert("Không thể mở camera: " + err.message);
  }
}

async function stopCamera() {
  isRunning = false;
  isProcessingFrame = false;
  releaseWakeLock();
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  videoEl.srcObject = null;
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  viewportWrapper.classList.remove("is-live");
  cameraPlaceholder.classList.remove("hidden");
  btnToggleCam.textContent = "▶ Bật Cam";
  btnToggleCam.classList.remove("btn-danger");
  btnToggleCam.classList.add("btn-primary");
  btnSwitchCam.disabled = true;
  fpsText.textContent = "0 FPS";
}

// ================= SET LIST & REPLAY =================
function renderSetList() {
  setCountBadge.textContent = `${completedSets.length} Set`;
  if (!completedSets.length) return;

  setListContainer.innerHTML = "";
  completedSets.forEach((s, idx) => {
    const setNum = completedSets.length - idx;
    const scoreClass = s.score >= 8.5 ? "score-good" : s.score >= 7.0 ? "score-mid" : "score-bad";

    const card = document.createElement("div");
    card.className = "set-card";
    card.innerHTML = `
      <div class="set-card-top">
        <div>
          <span class="set-tag">SET ${setNum}</span>
          <span class="set-title">${s.exerciseName}</span>
        </div>
        <span class="set-score ${scoreClass}">${s.score}/10</span>
      </div>
      <div class="set-metrics">${s.metricsText}</div>
      <div class="timeline-chips">
        ${s.chips.map(c => `<span class="chip chip-${c.type}">${c.label}</span>`).join("")}
      </div>
      <div class="set-diagnosis">${s.diagnosis}</div>
      <div class="set-actions">
        <button class="btn btn-primary btn-xs btn-replay-set" data-idx="${idx}">
          🦴 Xem lại (${s.recording.duration.toFixed(1)}s)
        </button>
        <span class="hud-mono" style="font-size:11px;color:var(--muted)">
          ${s.recording.frames.length} frame • RAM
        </span>
      </div>
    `;
    setListContainer.appendChild(card);
  });

  document.querySelectorAll(".btn-replay-set").forEach(btn => {
    btn.addEventListener("click", () => {
      const s = completedSets[Number(btn.dataset.idx)];
      openReplayModal(s);
    });
  });
}

const replayModal = document.getElementById("replayModal");
const replayCanvas = document.getElementById("replayCanvas");
const replayTitle = document.getElementById("replayTitle");
const replaySubtitle = document.getElementById("replaySubtitle");
const btnReplayPlayPause = document.getElementById("btnReplayPlayPause");
const replayScrubber = document.getElementById("replayScrubber");
const replayTimeLabel = document.getElementById("replayTimeLabel");
const replaySpeedSelect = document.getElementById("replaySpeedSelect");
const replayFaultsBar = document.getElementById("replayFaultsBar");

const replayPlayer = new SkeletonReplayPlayer(replayCanvas);

function openReplayModal(setItem) {
  replayTitle.textContent = `🦴 Phát Lại: ${setItem.exerciseName}`;
  replaySubtitle.textContent = `${setItem.metricsText} • Điểm: ${setItem.score}/10`;
  replaySpeedSelect.value = "0.5";
  replayPlayer.speed = 0.5;

  const frames = setItem.recording.frames;
  replayScrubber.max = Math.max(0, frames.length - 1);
  replayScrubber.value = 0;

  replayFaultsBar.innerHTML = "";
  const faultFrames = frames
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => f.status === "fault");

  if (faultFrames.length) {
    const step = Math.max(1, Math.floor(faultFrames.length / 5));
    for (let k = 0; k < faultFrames.length; k += step) {
      const { f, i } = faultFrames[k];
      const jumpBtn = document.createElement("button");
      jumpBtn.className = "btn btn-ghost btn-xs";
      jumpBtn.textContent = `⚠ Lỗi ${f.t.toFixed(1)}s`;
      jumpBtn.addEventListener("click", () => {
        replayPlayer.pause();
        btnReplayPlayPause.textContent = "▶ Tiếp tục";
        replayPlayer.seek(i);
      });
      replayFaultsBar.appendChild(jumpBtn);
    }
  }

  replayModal.classList.remove("hidden");
  replayPlayer.load(setItem.recording, (idx, total, ended) => {
    replayScrubber.value = idx;
    const curT = frames[idx]?.t || 0;
    replayTimeLabel.textContent = `${curT.toFixed(1)}s / ${setItem.recording.duration.toFixed(1)}s`;
    if (ended) btnReplayPlayPause.textContent = "↻ Phát lại";
  });
  replayPlayer.play();
  btnReplayPlayPause.textContent = "⏸ Tạm dừng";
}

btnReplayPlayPause.addEventListener("click", () => {
  if (replayPlayer.playing) {
    replayPlayer.pause();
    btnReplayPlayPause.textContent = "▶ Tiếp tục";
  } else {
    replayPlayer.play();
    btnReplayPlayPause.textContent = "⏸ Tạm dừng";
  }
});

replayScrubber.addEventListener("input", () => {
  replayPlayer.pause();
  btnReplayPlayPause.textContent = "▶ Tiếp tục";
  replayPlayer.seek(Number(replayScrubber.value));
});

replaySpeedSelect.addEventListener("change", () => {
  replayPlayer.speed = Number(replaySpeedSelect.value);
});

document.getElementById("btnCloseReplay").addEventListener("click", () => {
  replayPlayer.stop();
  replayModal.classList.add("hidden");
});

// Demo Buttons
document.getElementById("btnDemoHandstand").addEventListener("click", () => {
  completedSets.unshift(buildDemoSet("handstand"));
  renderSetList();
  btnAnalyzeSession.disabled = false;
  document.querySelector(".history-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
});
document.getElementById("btnDemoPushup").addEventListener("click", () => {
  completedSets.unshift(buildDemoSet("pushup"));
  renderSetList();
  btnAnalyzeSession.disabled = false;
  document.querySelector(".history-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
});
document.getElementById("btnDemoFrontLever").addEventListener("click", () => {
  completedSets.unshift(buildDemoSet("front_lever"));
  renderSetList();
  btnAnalyzeSession.disabled = false;
  document.querySelector(".history-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// Full Session Report
btnAnalyzeSession.addEventListener("click", async () => {
  if (!completedSets.length) return;
  sessionReportCard.classList.remove("hidden");
  sessionReportContent.textContent = "Đang tổng hợp dữ liệu cơ sinh học toàn buổi tập...";
  const report = await generateFullSessionReport(completedSets, currentAnthro);
  sessionReportContent.textContent = report;
  sessionReportCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
});
document.getElementById("btnCloseReport").addEventListener("click", () => {
  sessionReportCard.classList.add("hidden");
});

// ================= TAB 2: BODY FAT & ANTHROPOMETRY =================
const anthroForm = document.getElementById("anthroForm");
const bfResultsBox = document.getElementById("bfResultsBox");
const inputGender = document.getElementById("inputGender");
const hipGroup = document.getElementById("hipGroup");

function toggleHipField() {
  hipGroup.classList.toggle("hidden", inputGender.value === "male");
}
inputGender.addEventListener("change", toggleHipField);
toggleHipField();

function renderBodyMetrics() {
  const m = currentAnthro;
  engine.userHeightCm = m.height;
  scaleText.textContent = `${m.height}cm`;

  bfResultsBox.innerHTML = `
    <div class="stat-card">
      <span>Tỷ lệ mỡ cơ thể (Body Fat)</span>
      <strong>${m.bodyFat}%</strong>
      <small>Mỡ thừa: ${m.fatMass} kg • US Navy + Deurenberg</small>
    </div>
    <div class="stat-card">
      <span>Khối lượng cơ nạc (Lean Mass)</span>
      <strong>${m.lbm} kg</strong>
      <small>Chỉ số BMI: ${m.bmi}</small>
    </div>
    <div class="stat-card">
      <span>Cân nặng vàng Calisthenics (${m.height}cm)</span>
      <strong>${m.idealRange}</strong>
      <small>Mục tiêu: ${m.targetWeight} kg</small>
    </div>
    <div class="stat-card">
      <span>Hiệu chuẩn thước đo Camera</span>
      <strong>Đã đồng bộ</strong>
      <small>Đo chính xác độ sệ hông & vi dao động (cm)</small>
    </div>
  `;
}

anthroForm.addEventListener("submit", e => {
  e.preventDefault();
  currentAnthro = calculateBodyMetrics({
    gender: inputGender.value,
    age: Number(document.getElementById("inputAge").value),
    height: Number(document.getElementById("inputHeight").value),
    weight: Number(document.getElementById("inputWeight").value),
    targetWeight: Number(document.getElementById("inputTargetWeight").value),
    neck: Number(document.getElementById("inputNeck").value),
    waist: Number(document.getElementById("inputWaist").value),
    hip: Number(document.getElementById("inputHip").value)
  });
  renderBodyMetrics();
});
renderBodyMetrics();

// Body Fat Photo Upload (RAM only)
const bfPhotoInput = document.getElementById("bfPhotoInput");
const bfPreviewImg = document.getElementById("bfPreviewImg");
const bfUploadPrompt = document.getElementById("bfUploadPrompt");
const btnAnalyzeBfPhoto = document.getElementById("btnAnalyzeBfPhoto");
const bfPhotoResult = document.getElementById("bfPhotoResult");
let uploadedPhotoDataUrl = null;

document.getElementById("btnPickBfPhoto").addEventListener("click", () => bfPhotoInput.click());
bfPhotoInput.addEventListener("change", () => {
  const file = bfPhotoInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    uploadedPhotoDataUrl = reader.result;
    bfPreviewImg.src = uploadedPhotoDataUrl;
    bfPreviewImg.classList.remove("hidden");
    bfUploadPrompt.classList.add("hidden");
    btnAnalyzeBfPhoto.disabled = false;
  };
  reader.readAsDataURL(file);
});

btnAnalyzeBfPhoto.addEventListener("click", async () => {
  if (!uploadedPhotoDataUrl) return;
  bfPhotoResult.textContent = "Đang phân tích tỷ lệ mỡ & đòn bẩy cơ bắp...";
  bfPhotoResult.textContent = await analyzeBodyFatPhoto(uploadedPhotoDataUrl, currentAnthro);
});

// ================= GEMINI API KEY MODAL =================
const apiModal = document.getElementById("apiModal");
const geminiKeyInput = document.getElementById("geminiKeyInput");
const apiStatusText = document.getElementById("apiStatusText");

function refreshApiBadge() {
  const k = getSavedApiKey();
  apiStatusText.textContent = k ? "Online" : "Offline";
  apiStatusText.style.color = k ? "#10b981" : "";
}
refreshApiBadge();

document.getElementById("btnApiModal").addEventListener("click", () => {
  geminiKeyInput.value = getSavedApiKey();
  apiModal.classList.remove("hidden");
});
document.getElementById("btnCloseApiModal").addEventListener("click", () => apiModal.classList.add("hidden"));
document.getElementById("btnSaveApiKey").addEventListener("click", () => {
  saveApiKey(geminiKeyInput.value);
  refreshApiBadge();
  apiModal.classList.add("hidden");
});
document.getElementById("btnClearApiKey").addEventListener("click", () => {
  saveApiKey("");
  geminiKeyInput.value = "";
  refreshApiBadge();
  apiModal.classList.add("hidden");
});
