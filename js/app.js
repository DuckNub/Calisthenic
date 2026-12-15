/**
 * KINEO BIOMECHANICS — Main Application Orchestrator
 * - Floor Plane Visualization + Interactive 2-Point Drag Calibration on Canvas
 * - Category Filter + Instant Search across 36 Basic & Skill Calisthenics Exercises
 * - Real-Time Assessment Feed + Synchronized Skeleton Replay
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
const floorModeSelect = document.getElementById("floorModeSelect");
const btnCalibrateFloor = document.getElementById("btnCalibrateFloor");
const exerciseSelect = document.getElementById("exerciseSelect");
const exerciseSearchInput = document.getElementById("exerciseSearchInput");
const exerciseMatchCount = document.getElementById("exerciseMatchCount");
const categoryPills = document.getElementById("categoryPills");
const strictnessSelect = document.getElementById("strictnessSelect");
const btnManualFinishSet = document.getElementById("btnManualFinishSet");
const btnAnalyzeSession = document.getElementById("btnAnalyzeSession");

const stateBadge = document.getElementById("stateBadge");
const stateText = document.getElementById("stateText");
const fpsText = document.getElementById("fpsText");
const floorStatusText = document.getElementById("floorStatusText");
const scaleText = document.getElementById("scaleText");
const detectedCategory = document.getElementById("detectedCategory");
const detectedName = document.getElementById("detectedName");
const detectedSub = document.getElementById("detectedSub");

const liveVerdictBox = document.getElementById("liveVerdictBox");
const liveVerdictTag = document.getElementById("liveVerdictTag");
const liveVerdictMsg = document.getElementById("liveVerdictMsg");

const liveCounterVal = document.getElementById("liveCounterVal");
const liveAngleVal = document.getElementById("liveAngleVal");
const liveAlignmentVal = document.getElementById("liveAlignmentVal");
const liveFloorClearanceVal = document.getElementById("liveFloorClearanceVal");
const liveSwayVal = document.getElementById("liveSwayVal");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");

const liveAssessmentFeed = document.getElementById("liveAssessmentFeed");
const liveFeedStatus = document.getElementById("liveFeedStatus");
const setListContainer = document.getElementById("setListContainer");
const setCountBadge = document.getElementById("setCountBadge");
const sessionReportCard = document.getElementById("sessionReportCard");
const sessionReportContent = document.getElementById("sessionReportContent");

// State
let stream = null;
let pose = null;
let isRunning = false;
let facingMode = "environment";
let mirrored = false;
let activeCategory = "all";
let searchQuery = "";
let lastFilteredLandmarks = null;
let completedSets = [];
let currentAnthro = calculateBodyMetrics({
  gender: "male", age: 22, height: 171, weight: 70, targetWeight: 65, neck: 37, waist: 81, hip: 94
});

// Normalize Vietnamese diacritics for effortless search
function normalizeText(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
}

function populateExerciseSelect(preserveId = null) {
  const prevVal = preserveId || exerciseSelect.value || "pushup";
  exerciseSelect.innerHTML = "";

  const q = normalizeText(searchQuery.trim());
  const groupsToRender = activeCategory === "all" ? ["push", "pull", "core", "legs"] : [activeCategory];
  let totalMatches = 0;

  groupsToRender.forEach(gKey => {
    const matched = EXERCISE_LIST.filter(ex => {
      if (ex.group !== gKey) return false;
      if (!q) return true;
      const hay = normalizeText(`${ex.name} ${ex.groupLabel} ${ex.keywords || ""}`);
      return hay.includes(q);
    });

    if (matched.length > 0) {
      const optGroup = document.createElement("optgroup");
      optGroup.label = CATEGORY_LABELS[gKey];
      matched.forEach(ex => {
        totalMatches++;
        const opt = document.createElement("option");
        opt.value = ex.id;
        opt.textContent = `${ex.name} [${ex.type === "static" ? "Giữ tĩnh" : "Đếm Rep"}]`;
        optGroup.appendChild(opt);
      });
      exerciseSelect.appendChild(optGroup);
    }
  });

  exerciseMatchCount.textContent = `${totalMatches} bài`;

  if (totalMatches === 0) {
    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = "Không tìm thấy bài phù hợp với từ khóa...";
    exerciseSelect.appendChild(emptyOpt);
    return;
  }

  const exists = Array.from(exerciseSelect.options).some(o => o.value === prevVal);
  if (exists) exerciseSelect.value = prevVal;
  else exerciseSelect.value = exerciseSelect.options[0].value;

  syncSelectedExercise();
}

function syncSelectedExercise() {
  const exId = exerciseSelect.value;
  const ex = EXERCISE_DB[exId];
  if (!ex) return;
  engine.setSelectedExercise(exId);
  detectedCategory.textContent = ex.groupLabel;
  detectedName.textContent = ex.name;
  detectedSub.textContent = "Đặt toàn thân vào khung hình để khóa mặt sàn & bắt đầu chấm form";
}

categoryPills.querySelectorAll(".cat-pill").forEach(pill => {
  pill.addEventListener("click", () => {
    categoryPills.querySelectorAll(".cat-pill").forEach(p => p.classList.remove("active"));
    pill.classList.add("active");
    activeCategory = pill.dataset.cat;
    populateExerciseSelect();
  });
});

exerciseSearchInput.addEventListener("input", () => {
  searchQuery = exerciseSearchInput.value;
  populateExerciseSelect();
});

// Initialize Pose Engine
const engine = new CaliPoseEngine({
  onSetStarted(ex) {
    btnManualFinishSet.disabled = false;
    liveFeedStatus.textContent = "RECORDING LIVE";
    liveAssessmentFeed.innerHTML = "";
    detectedCategory.textContent = `ĐANG CHẤM: ${ex.groupLabel}`;
    detectedName.textContent = ex.name;
    detectedSub.textContent = "Đang đo góc khớp & khoảng cách sàn liên tục...";
  },
  onLiveCommentary(entry) {
    const row = document.createElement("div");
    row.className = `feed-item st-${entry.status}`;
    const badgeCls = entry.status === "ok" ? "fb-ok" : entry.status === "warn" ? "fb-warn" : "fb-fault";
    row.innerHTML = `
      <span class="feed-time">${entry.t.toFixed(1)}s</span>
      <span class="feed-badge ${badgeCls}">${entry.verdict}</span>
      <span class="feed-text">${entry.message}</span>
    `;
    liveAssessmentFeed.prepend(row);
    while (liveAssessmentFeed.children.length > 35) {
      liveAssessmentFeed.removeChild(liveAssessmentFeed.lastChild);
    }
  },
  onTelemetry(t) {
    const dot = stateBadge.querySelector(".dot");
    dot.className = "dot " + (t.state === "ACTIVE" ? "dot-active" : t.state === "ENTERING" ? "dot-ready" : "dot-idle");
    stateText.textContent =
      t.state === "ACTIVE" ? "ĐANG CHẤM FORM (LIVE)" :
      t.state === "ENTERING" ? "ĐÃ NHẬN THẾ • CHUẨN BỊ..." : "CHỜ VÀO TƯ THẾ";

    liveVerdictBox.className = `hud-verdict verdict-${t.status === "ok" ? "ok" : t.status === "warn" ? "warn" : t.status === "fault" ? "fault" : "neutral"}`;
    liveVerdictTag.textContent = t.verdict;
    liveVerdictMsg.textContent = t.liveFault;

    liveCounterVal.textContent = t.counterText;
    liveAngleVal.textContent = t.primaryVal;
    liveAlignmentVal.textContent = t.alignVal;
    liveFloorClearanceVal.textContent = t.floorVal;
    liveSwayVal.textContent = t.swayVal;
  },
  onSetCompleted(setSummary) {
    btnManualFinishSet.disabled = true;
    liveFeedStatus.textContent = "STANDBY";
    completedSets.unshift(setSummary);
    renderSetList();
    btnAnalyzeSession.disabled = false;
    syncSelectedExercise();
  }
});

populateExerciseSelect("pushup");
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

// Floor Plane Controls & Interactive Canvas Dragging
floorModeSelect.addEventListener("change", () => {
  engine.floorManager.setMode(floorModeSelect.value);
  const labels = {
    auto: "Sàn: Tự động",
    bottom: "Sàn: Dưới (0°)",
    right: "Sàn: Phải (90°)",
    left: "Sàn: Trái (270°)",
    top: "Sàn: Trên (180°)",
    manual: "Sàn: Kéo thủ công"
  };
  floorStatusText.textContent = labels[floorModeSelect.value] || "Sàn: Tự động";
});

btnCalibrateFloor.addEventListener("click", () => {
  if (lastFilteredLandmarks) {
    engine.calibrateFloorNow(lastFilteredLandmarks);
    floorStatusText.textContent = "Sàn: Đã chốt khóa";
  } else {
    alert("Bật camera và đứng/chống tay vào khung hình trước khi chốt mặt sàn.");
  }
});

function getCanvasNormPoint(e) {
  const rect = viewportWrapper.getBoundingClientRect();
  let nx = (e.clientX - rect.left) / rect.width;
  const ny = (e.clientY - rect.top) / rect.height;
  if (mirrored) nx = 1 - nx;
  return { x: nx, y: ny };
}

viewportWrapper.addEventListener("pointerdown", e => {
  const pt = getCanvasNormPoint(e);
  if (engine.floorManager.onPointerDown(pt)) {
    floorModeSelect.value = "manual";
    floorStatusText.textContent = "Sàn: Kéo thủ công";
    viewportWrapper.setPointerCapture(e.pointerId);
  }
});
viewportWrapper.addEventListener("pointermove", e => {
  const pt = getCanvasNormPoint(e);
  engine.floorManager.onPointerMove(pt);
});
viewportWrapper.addEventListener("pointerup", () => {
  engine.floorManager.onPointerUp();
});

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

  if (!results.poseLandmarks) {
    drawFloorOverlay(null);
    return;
  }
  const { lms, bio, status } = engine.processRawLandmarks(results.poseLandmarks, now);
  lastFilteredLandmarks = lms;
  drawFloorOverlay(bio);
  drawLiveSkeleton(lms, bio, status);
}

const LIVE_CONNECTIONS = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28]
];

function drawFloorOverlay(bio) {
  const W = canvasEl.width;
  const H = canvasEl.height;
  const fm = engine.floorManager;

  ctx.save();
  // Floor horizon line
  ctx.strokeStyle = "#00d4aa";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fm.p1.x * W, fm.p1.y * H);
  ctx.lineTo(fm.p2.x * W, fm.p2.y * H);
  ctx.stroke();

  // Floor surface hatch marks
  ctx.strokeStyle = "rgba(0, 212, 170, 0.38)";
  ctx.lineWidth = 1.5;
  for (let s = 0.05; s <= 0.95; s += 0.07) {
    const bx = (fm.p1.x + (fm.p2.x - fm.p1.x) * s) * W;
    const by = (fm.p1.y + (fm.p2.y - fm.p1.y) * s) * H;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - fm.normal.x * 10 + 5, by - fm.normal.y * 10 + 5);
    ctx.stroke();
  }

  // Draggable endpoint handles (so user can grab & tilt floor plane anytime)
  [fm.p1, fm.p2].forEach(pt => {
    ctx.fillStyle = "#080b10";
    ctx.strokeStyle = "#00d4aa";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pt.x * W, pt.y * H, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Draw perpendicular ruler from Hip & Shoulder down to the Floor Plane
  if (bio && bio.midpoints) {
    const hipPt = bio.midpoints.hip;
    const projHip = fm.projectOntoFloor(hipPt);
    const hipLow = bio.floorCm.hip < 13;

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = hipLow ? "#ef4444" : "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hipPt.x * W, hipPt.y * H);
    ctx.lineTo(projHip.x * W, projHip.y * H);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = hipLow ? "#fca5a5" : "#7dd3fc";
    ctx.font = "bold 11px monospace";
    ctx.fillText(
      `Hông-Sàn: ${Math.round(bio.floorCm.hip)}cm`,
      ((hipPt.x + projHip.x) / 2) * W + 6,
      ((hipPt.y + projHip.y) / 2) * H - 4
    );
  }
  ctx.restore();
}

function drawLiveSkeleton(lms, bio, status) {
  const W = canvasEl.width;
  const H = canvasEl.height;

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
    btnToggleCam.textContent = "Dừng Camera";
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
  btnToggleCam.textContent = "Bật Cảm Biến Camera";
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
          Phát Lại Khung Xương & Nhật Ký (${s.recording.duration.toFixed(1)}s)
        </button>
        <span class="hud-mono" style="font-size:11px;color:var(--muted)">
          ${s.recording.frames.length} frames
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

// Interactive Skeleton Replay Modal with Synchronized Commentary Log
const replayModal = document.getElementById("replayModal");
const replayCanvas = document.getElementById("replayCanvas");
const replayTitle = document.getElementById("replayTitle");
const replaySubtitle = document.getElementById("replaySubtitle");
const btnReplayPlayPause = document.getElementById("btnReplayPlayPause");
const replayScrubber = document.getElementById("replayScrubber");
const replayTimeLabel = document.getElementById("replayTimeLabel");
const replaySpeedSelect = document.getElementById("replaySpeedSelect");
const replayHeatmap = document.getElementById("replayHeatmap");
const replayCommentaryList = document.getElementById("replayCommentaryList");

const replayPlayer = new SkeletonReplayPlayer(replayCanvas);

function openReplayModal(setItem) {
  replayTitle.textContent = `Phát Lại Chuyển Động: ${setItem.exerciseName}`;
  replaySubtitle.textContent = `${setItem.metricsText} • Điểm kỹ thuật: ${setItem.score}/10`;
  replaySpeedSelect.value = "0.5";
  replayPlayer.speed = 0.5;

  const frames = setItem.recording.frames;
  const logs = setItem.recording.commentaryLog || [];
  replayScrubber.max = Math.max(0, frames.length - 1);
  replayScrubber.value = 0;

  // Build color-coded timeline heatmap
  replayHeatmap.innerHTML = "";
  const bucketCount = Math.min(80, Math.max(1, frames.length));
  const stepSize = Math.max(1, Math.floor(frames.length / bucketCount));
  for (let i = 0; i < frames.length; i += stepSize) {
    const f = frames[i];
    const seg = document.createElement("div");
    seg.className = `hm-seg hm-${f.status}`;
    seg.title = `${f.t.toFixed(1)}s: ${f.faults[0] || f.verdict}`;
    seg.addEventListener("click", () => {
      replayPlayer.pause();
      btnReplayPlayPause.textContent = "Tiếp tục";
      replayPlayer.seek(i);
    });
    replayHeatmap.appendChild(seg);
  }

  // Build Synchronized Real-time Assessment Commentary List
  replayCommentaryList.innerHTML = "";
  if (logs.length === 0) {
    replayCommentaryList.innerHTML = `<div class="empty-mini">Không có nhật ký chi tiết cho set này.</div>`;
  } else {
    logs.forEach((entry, lIdx) => {
      const row = document.createElement("div");
      row.className = `replay-log-row st-${entry.status}`;
      row.dataset.logIdx = lIdx;
      const badgeCls = entry.status === "ok" ? "fb-ok" : entry.status === "warn" ? "fb-warn" : "fb-fault";
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
          <span class="feed-time">${entry.t.toFixed(1)}s</span>
          <span class="feed-badge ${badgeCls}">${entry.verdict}</span>
        </div>
        <div style="color:#e2e8f0;">${entry.message}</div>
      `;
      row.addEventListener("click", () => {
        replayPlayer.pause();
        btnReplayPlayPause.textContent = "Tiếp tục";
        replayPlayer.seek(entry.frameIdx);
      });
      replayCommentaryList.appendChild(row);
    });
  }

  replayModal.classList.remove("hidden");
  replayPlayer.load(setItem.recording, (idx, total, ended) => {
    replayScrubber.value = idx;
    const curT = frames[idx]?.t || 0;
    replayTimeLabel.textContent = `${curT.toFixed(1)}s / ${setItem.recording.duration.toFixed(1)}s`;

    // Highlight active commentary entry matching current playback second
    if (logs.length) {
      let activeLogIdx = 0;
      for (let k = 0; k < logs.length; k++) {
        if (logs[k].t <= curT + 0.15) activeLogIdx = k;
      }
      replayCommentaryList.querySelectorAll(".replay-log-row").forEach((el, k) => {
        el.classList.toggle("active-row", k === activeLogIdx);
      });
    }

    if (ended) btnReplayPlayPause.textContent = "Phát lại";
  });
  replayPlayer.play();
  btnReplayPlayPause.textContent = "Tạm dừng";
}

btnReplayPlayPause.addEventListener("click", () => {
  if (replayPlayer.playing) {
    replayPlayer.pause();
    btnReplayPlayPause.textContent = "Tiếp tục";
  } else {
    replayPlayer.play();
    btnReplayPlayPause.textContent = "Tạm dừng";
  }
});

replayScrubber.addEventListener("input", () => {
  replayPlayer.pause();
  btnReplayPlayPause.textContent = "Tiếp tục";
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
document.getElementById("btnDemoPushupFloor").addEventListener("click", () => {
  completedSets.unshift(buildDemoSet("pushup_floor"));
  renderSetList();
  btnAnalyzeSession.disabled = false;
});
document.getElementById("btnDemoHandstand").addEventListener("click", () => {
  completedSets.unshift(buildDemoSet("handstand"));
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
  sessionReportContent.textContent = await generateFullSessionReport(completedSets, currentAnthro);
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
      <span>Cân nặng tối ưu Calisthenics (${m.height}cm)</span>
      <strong>${m.idealRange}</strong>
      <small>Mục tiêu hiện tại: ${m.targetWeight} kg</small>
    </div>
    <div class="stat-card">
      <span>Hiệu chuẩn thước đo mặt sàn</span>
      <strong>Đã đồng bộ</strong>
      <small>Quy đổi chính xác chiều cao hông/vai cách sàn (cm)</small>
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

// Body Fat Photo Upload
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
  apiStatusText.textContent = k ? "Gemini Connected" : "Local Core";
  apiStatusText.style.color = k ? "#00d4aa" : "";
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
