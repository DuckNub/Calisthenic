/**
 * Main Application Orchestrator
 * - Manual Categorized Exercise Selection (Push / Pull / Core / Legs)
 * - Strict Frame-by-Frame Biomechanics Tracking & Interactive Skeleton Replay
 */
import { EXERCISE_DB, EXERCISE_LIST, CATEGORY_LABELS } from "./exerciseLibrary.js";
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
const btnSwitchCam = document.getElementById("btnSwitchCam");
const btnMirrorCam = document.getElementById("btnMirrorCam");
const groundSelect = document.getElementById("groundSelect");
const exerciseSelect = document.getElementById("exerciseSelect");
const categoryPills = document.getElementById("categoryPills");
const strictnessSelect = document.getElementById("strictnessSelect");
const btnManualFinishSet = document.getElementById("btnManualFinishSet");
const btnAnalyzeSession = document.getElementById("btnAnalyzeSession");

const stateBadge = document.getElementById("stateBadge");
const stateText = document.getElementById("stateText");
const fpsText = document.getElementById("fpsText");
const scaleText = document.getElementById("scaleText");
const detectedCategory = document.getElementById("detectedCategory");
const detectedName = document.getElementById("detectedName");
const detectedSub = document.getElementById("detectedSub");
const liveFaultBanner = document.getElementById("liveFaultBanner");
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
let facingMode = "environment";
let mirrored = false;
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

// Populate Categorized Exercise Dropdown (<optgroup> by Push / Pull / Core / Legs)
function populateExerciseSelect(filterGroup = "all", preserveId = null) {
  const prevVal = preserveId || exerciseSelect.value || "handstand";
  exerciseSelect.innerHTML = "";

  const groupsToRender = filterGroup === "all" ? ["push", "pull", "core", "legs"] : [filterGroup];

  groupsToRender.forEach(gKey => {
    const optGroup = document.createElement("optgroup");
    optGroup.label = CATEGORY_LABELS[gKey];

    EXERCISE_LIST.filter(ex => ex.group === gKey).forEach(ex => {
      const opt = document.createElement("option");
      opt.value = ex.id;
      opt.textContent = `${ex.name} (${ex.type === "static" ? "Giữ tĩnh" : "Đếm Rep"})`;
      optGroup.appendChild(opt);
    });

    exerciseSelect.appendChild(optGroup);
  });

  // Restore previous selection if still in filtered list, otherwise select first option
  const exists = Array.from(exerciseSelect.options).some(o => o.value === prevVal);
  if (exists) {
    exerciseSelect.value = prevVal;
  } else if (exerciseSelect.options.length > 0) {
    exerciseSelect.value = exerciseSelect.options[0].value;
  }
  syncSelectedExercise();
}

function syncSelectedExercise() {
  const exId = exerciseSelect.value;
  const ex = EXERCISE_DB[exId];
  if (!ex) return;
  engine.setSelectedExercise(exId);
  detectedCategory.textContent = `ĐÃ CHỌN: ${ex.groupLabel}`;
  detectedName.textContent = ex.name;
  detectedSub.textContent = "Vào đúng tư thế bài này ~0.8s để bắt đầu chấm form từng 0.1s";
}

categoryPills.querySelectorAll(".cat-pill").forEach(pill => {
  pill.addEventListener("click", () => {
    categoryPills.querySelectorAll(".cat-pill").forEach(p => p.classList.remove("active"));
    pill.classList.add("active");
    populateExerciseSelect(pill.dataset.cat);
  });
});

// Initialize Pose Engine
const engine = new CaliPoseEngine({
  onSetStarted(ex) {
    btnManualFinishSet.disabled = false;
    detectedCategory.textContent = `ĐANG CHẤM FORM: ${ex.groupLabel}`;
    detectedName.textContent = ex.name;
    detectedSub.textContent = "Đang ghi khung xương & soi lỗi từng 0.1 giây...";
  },
  onTelemetry(t) {
    const dot = stateBadge.querySelector(".dot");
    dot.className = "dot " + (t.state === "ACTIVE" ? "dot-active" : t.state === "ENTERING" ? "dot-ready" : "dot-idle");
    stateText.textContent =
      t.state === "ACTIVE" ? "ĐANG CHẤM FORM (LIVE)" :
      t.state === "ENTERING" ? "ĐÃ NHẬN THẾ • BẮT ĐẦU..." : "CHỜ VÀO TƯ THẾ BÀI CHỌN";

    if (t.liveFault && (t.state === "ACTIVE" || t.inPosture)) {
      liveFaultBanner.textContent = `⚠ ${t.liveFault}`;
      liveFaultBanner.classList.remove("hidden");
    } else {
      liveFaultBanner.classList.add("hidden");
    }

    liveCounterVal.textContent = t.counterText;
    liveAngleVal.textContent = t.primaryVal;
    liveAlignmentVal.textContent = t.alignVal;
    liveSwayVal.textContent = t.swayVal;
  },
  onSetCompleted(setSummary) {
    btnManualFinishSet.disabled = true;
    liveFaultBanner.classList.add("hidden");
    completedSets.unshift(setSummary);
    renderSetList();
    btnAnalyzeSession.disabled = false;
    syncSelectedExercise();
  }
});

populateExerciseSelect("all", "handstand");
exerciseSelect.addEventListener("change", syncSelectedExercise);

// Tab Navigation
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Ground Orientation
function updateGroundDirection(dir) {
  engine.groundDir = dir;
  const arrows = { down: "⬇️", right: "➡️", left: "⬅️", up: "⬆️" };
  groundArrow.textContent = arrows[dir] || "⬇️";
}

groundSelect.addEventListener("change", () => {
  if (groundSelect.value === "auto") detectAutoOrientation();
  else updateGroundDirection(groundSelect.value);
});

function detectAutoOrientation() {
  if (groundSelect.value !== "auto") return;
  const angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
  if (angle === 90) updateGroundDirection("right");
  else if (angle === -90 || angle === 270) updateGroundDirection("left");
  else if (angle === 180) updateGroundDirection("up");
  else updateGroundDirection("down");
}
window.addEventListener("orientationchange", detectAutoOrientation);
detectAutoOrientation();

strictnessSelect.addEventListener("change", () => {
  engine.strictness = strictnessSelect.value;
});

btnMirrorCam.addEventListener("click", () => {
  mirrored = !mirrored;
  viewportWrapper.classList.toggle("mirrored", mirrored);
});

btnSwitchCam.addEventListener("click", async () => {
  facingMode = facingMode === "environment" ? "user" : "environment";
  mirrored = facingMode === "user";
  viewportWrapper.classList.toggle("mirrored", mirrored);
  if (isRunning) {
    await stopCamera();
    await startCamera();
  }
});

btnToggleCam.addEventListener("click", async () => {
  if (isRunning) await stopCamera();
  else await startCamera();
});

btnManualFinishSet.addEventListener("click", () => {
  engine.finishCurrentSet();
});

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
    minDetectionConfidence: 0.65,
    minTrackingConfidence: 0.65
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
  const { lms, bio, status } = engine.processRawLandmarks(results.poseLandmarks, now);
  drawLiveSkeleton(lms, bio, status);
}

const LIVE_CONNECTIONS = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28]
];

function drawLiveSkeleton(lms, bio, status) {
  const W = canvasEl.width;
  const H = canvasEl.height;

  // Live color-coding: red if current frame has a fault!
  ctx.strokeStyle =
    status === "fault" ? "#ef4444" :
    status === "warn" ? "#f59e0b" :
    engine.state === "ACTIVE" ? "#10b981" : "#38bdf8";

  ctx.lineWidth = status === "fault" ? 4.5 : 3.5;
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

  ctx.fillStyle = "#38bdf8";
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
    cameraPlaceholder.classList.add("hidden");
    btnToggleCam.textContent = "⏹ Tắt Camera";
    btnSwitchCam.disabled = false;

    const processLoop = async () => {
      if (!isRunning) return;
      if (videoEl.readyState >= 2) {
        await pose.send({ image: videoEl });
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
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  btnToggleCam.textContent = "▶ Bật Camera AI";
  btnSwitchCam.disabled = true;
}

// Render Set List + Replay Triggers
function renderSetList() {
  setCountBadge.textContent = `${completedSets.length} Set`;
  if (!completedSets.length) return;

  setListContainer.innerHTML = "";
  completedSets.forEach((s, idx) => {
    const setNum = completedSets.length - idx;
    const scoreClass = s.score >= 8.5 ? "score-good" : s.score >= 6.8 ? "score-mid" : "score-bad";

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
          🦴 Xem lại khung xương (${s.recording.duration.toFixed(1)}s)
        </button>
        <span class="hud-mono" style="font-size:11px;color:var(--muted)">
          ${s.recording.frames.length} khung hình • RAM-only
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

// Interactive Skeleton Replay Modal
const replayModal = document.getElementById("replayModal");
const replayCanvas = document.getElementById("replayCanvas");
const replayTitle = document.getElementById("replayTitle");
const replaySubtitle = document.getElementById("replaySubtitle");
const btnReplayPlayPause = document.getElementById("btnReplayPlayPause");
const replayScrubber = document.getElementById("replayScrubber");
const replayTimeLabel = document.getElementById("replayTimeLabel");
const replaySpeedSelect = document.getElementById("replaySpeedSelect");
const replayFaultsBar = document.getElementById("replayFaultsBar");
const replayHeatmap = document.getElementById("replayHeatmap");

const replayPlayer = new SkeletonReplayPlayer(replayCanvas);

function openReplayModal(setItem) {
  replayTitle.textContent = `🦴 Phát Lại Khung Xương: ${setItem.exerciseName}`;
  replaySubtitle.textContent = `${setItem.metricsText} • Điểm: ${setItem.score}/10`;
  replaySpeedSelect.value = "0.5";
  replayPlayer.speed = 0.5;

  const frames = setItem.recording.frames;
  replayScrubber.max = Math.max(0, frames.length - 1);
  replayScrubber.value = 0;

  // Build interactive color-coded timeline heatmap (click any segment to jump to that exact moment)
  replayHeatmap.innerHTML = "";
  const bucketCount = Math.min(80, Math.max(1, frames.length));
  const stepSize = Math.max(1, Math.floor(frames.length / bucketCount));
  for (let i = 0; i < frames.length; i += stepSize) {
    const f = frames[i];
    const seg = document.createElement("div");
    seg.className = `hm-seg hm-${f.status}`;
    seg.title = `${f.t.toFixed(1)}s: ${f.faults[0] || "Chuẩn form"}`;
    seg.addEventListener("click", () => {
      replayPlayer.pause();
      btnReplayPlayPause.textContent = "▶ Tiếp tục";
      replayPlayer.seek(i);
    });
    replayHeatmap.appendChild(seg);
  }

  // Build quick-jump fault buttons
  replayFaultsBar.innerHTML = "";
  const faultFrames = frames
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => f.status === "fault" || f.status === "warn");

  if (faultFrames.length) {
    const jumpStep = Math.max(1, Math.floor(faultFrames.length / 6));
    for (let k = 0; k < faultFrames.length; k += jumpStep) {
      const { f, i } = faultFrames[k];
      const jumpBtn = document.createElement("button");
      jumpBtn.className = "btn btn-ghost btn-xs";
      jumpBtn.textContent = `⚠ Soi lỗi ${f.t.toFixed(1)}s`;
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
});
document.getElementById("btnDemoPushup").addEventListener("click", () => {
  completedSets.unshift(buildDemoSet("pushup"));
  renderSetList();
  btnAnalyzeSession.disabled = false;
});
document.getElementById("btnDemoFrontLever").addEventListener("click", () => {
  completedSets.unshift(buildDemoSet("front_lever"));
  renderSetList();
  btnAnalyzeSession.disabled = false;
});

// Full Session Report
btnAnalyzeSession.addEventListener("click", async () => {
  if (!completedSets.length) return;
  sessionReportCard.classList.remove("hidden");
  sessionReportContent.textContent = "Đang tổng hợp dữ liệu cơ sinh học toàn buổi tập...";
  const report = await generateFullSessionReport(completedSets, currentAnthro);
  sessionReportContent.textContent = report;
});
document.getElementById("btnCloseReport").addEventListener("click", () => {
  sessionReportCard.classList.add("hidden");
});

// ================= TAB 2: BODY FAT & ANTHROPOMETRY =================
const anthroForm = document.getElementById("anthroForm");
const bfResultsBox = document.getElementById("bfResultsBox");

function renderBodyMetrics() {
  const m = currentAnthro;
  engine.userHeightCm = m.height;
  scaleText.textContent = `Tỷ lệ: ${m.height}cm`;

  bfResultsBox.innerHTML = `
    <div class="stat-card">
      <span>Tỷ lệ mỡ cơ thể (Body Fat)</span>
      <strong>${m.bodyFat}%</strong>
      <small>Mỡ thừa: ${m.fatMass} kg • Công thức US Navy + Deurenberg</small>
    </div>
    <div class="stat-card">
      <span>Khối lượng cơ nạc (Lean Mass)</span>
      <strong>${m.lbm} kg</strong>
      <small>Chỉ số BMI: ${m.bmi}</small>
    </div>
    <div class="stat-card">
      <span>Cân nặng vàng Calisthenics (${m.height}cm)</span>
      <strong>${m.idealRange}</strong>
      <small>Mục tiêu của bạn: ${m.targetWeight} kg</small>
    </div>
    <div class="stat-card">
      <span>Hiệu chuẩn thước đo Camera</span>
      <strong>Đã đồng bộ</strong>
      <small>Tính chính xác từng cm độ sệ hông & vi dao động</small>
    </div>
  `;
}

anthroForm.addEventListener("submit", e => {
  e.preventDefault();
  currentAnthro = calculateBodyMetrics({
    gender: document.getElementById("inputGender").value,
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
  apiStatusText.textContent = k ? "Đã kết nối" : "Chế độ Offline";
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
