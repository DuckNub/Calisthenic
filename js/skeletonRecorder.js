/**
 * RAM-Only Skeleton Recorder & Interactive Replay Engine
 * - Records every frame (~50 KB/set, 0 MB disk)
 * - Renders CoM micro-sway trail & color-codes faulty segments in real time
 */

const CONNECTIONS = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15],
  [12, 14], [14, 16],
  [23, 25], [25, 27], [27, 31],
  [24, 26], [26, 28], [28, 32]
];

export class SkeletonRecorder {
  constructor() {
    this.frames = [];
    this.startTime = null;
  }

  start(timestampMs) {
    this.frames = [];
    this.startTime = timestampMs;
  }

  pushFrame(timestampMs, landmarks, bio, evalResult) {
    if (this.startTime === null) this.start(timestampMs);
    const t = (timestampMs - this.startTime) / 1000;
    const pts = landmarks.map(p => ({
      x: +p.x.toFixed(4),
      y: +p.y.toFixed(4),
      v: +(p.visibility ?? 1).toFixed(2)
    }));

    this.frames.push({
      t,
      pts,
      com: { x: +bio.com.x.toFixed(4), y: +bio.com.y.toFixed(4) },
      angles: {
        elbow: Math.round(bio.angles.elbow),
        shoulder: Math.round(bio.angles.shoulder),
        hip: Math.round(bio.angles.hip),
        knee: Math.round(bio.angles.knee),
        bodyLine: Math.round(bio.angles.bodyLine)
      },
      swayCm: +(bio.swayCm || 0).toFixed(2),
      status: evalResult?.status || "ok",
      faults: [...(evalResult?.faults || [])]
    });
  }

  // Retroactively marks frames around a bad rep peak so replay highlights the exact faulty rep
  markRecentFramesFault(lookbackCount, faultMsg, status = "fault") {
    const startIdx = Math.max(0, this.frames.length - lookbackCount);
    for (let i = startIdx; i < this.frames.length; i++) {
      this.frames[i].status = status;
      if (!this.frames[i].faults.includes(faultMsg)) {
        this.frames[i].faults.unshift(faultMsg);
      }
    }
  }

  exportRecording() {
    return {
      duration: this.frames.length ? this.frames[this.frames.length - 1].t : 0,
      frames: this.frames
    };
  }
}

export class SkeletonReplayPlayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.recording = null;
    this.idx = 0;
    this.playing = false;
    this.speed = 0.5;
    this.lastTick = null;
    this.rafId = null;
    this.onFrameUpdate = null;
  }

  load(recording, onFrameUpdate) {
    this.stop();
    this.recording = recording;
    this.idx = 0;
    this.onFrameUpdate = onFrameUpdate;
    this.renderFrame(0);
  }

  play() {
    if (!this.recording || !this.recording.frames.length) return;
    if (this.idx >= this.recording.frames.length - 1) this.idx = 0;
    this.playing = true;
    this.lastTick = performance.now();
    const loop = (now) => {
      if (!this.playing) return;
      const dt = ((now - this.lastTick) / 1000) * this.speed;
      this.lastTick = now;

      const frames = this.recording.frames;
      const targetT = frames[this.idx].t + dt;
      while (this.idx < frames.length - 1 && frames[this.idx].t < targetT) {
        this.idx++;
      }

      this.renderFrame(this.idx);
      if (this.onFrameUpdate) this.onFrameUpdate(this.idx, frames.length);

      if (this.idx >= frames.length - 1) {
        this.playing = false;
        if (this.onFrameUpdate) this.onFrameUpdate(this.idx, frames.length, true);
        return;
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  pause() {
    this.playing = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  stop() {
    this.pause();
    this.idx = 0;
  }

  seek(frameIndex) {
    if (!this.recording) return;
    this.idx = Math.max(0, Math.min(this.recording.frames.length - 1, frameIndex));
    this.renderFrame(this.idx);
    if (this.onFrameUpdate) this.onFrameUpdate(this.idx, this.recording.frames.length);
  }

  renderFrame(index) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Biomechanics lab grid
    ctx.strokeStyle = "rgba(38, 50, 72, 0.45)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    if (!this.recording || !this.recording.frames.length) return;
    const frames = this.recording.frames;
    const f = frames[index];
    const pts = f.pts;

    // 1. Center of Mass (CoM) micro-sway trail
    const trailStart = Math.max(0, index - 50);
    ctx.beginPath();
    for (let i = trailStart; i <= index; i++) {
      const c = frames[i].com;
      if (i === trailStart) ctx.moveTo(c.x * W, c.y * H);
      else ctx.lineTo(c.x * W, c.y * H);
    }
    ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(f.com.x * W, f.com.y * H, 6, 0, Math.PI * 2);
    ctx.fill();

    // 2. Skeleton Connections (Color-coded per frame status)
    const boneColor =
      f.status === "fault" ? "#ef4444" :
      f.status === "warn" ? "#f59e0b" : "#10b981";

    ctx.lineCap = "round";
    for (const [i, j] of CONNECTIONS) {
      if (!pts[i] || !pts[j]) continue;
      ctx.strokeStyle = boneColor;
      ctx.lineWidth = f.status === "fault" ? 5.5 : 4;
      ctx.beginPath();
      ctx.moveTo(pts[i].x * W, pts[i].y * H);
      ctx.lineTo(pts[j].x * W, pts[j].y * H);
      ctx.stroke();
    }

    // 3. Joints
    for (let i = 11; i <= 32; i++) {
      if (!pts[i]) continue;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(pts[i].x * W, pts[i].y * H, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Biomechanical Telemetry Overlay
    ctx.fillStyle = "rgba(11, 15, 23, 0.88)";
    ctx.fillRect(12, 12, 330, 112);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 12px monospace";
    ctx.fillText(`THỜI GIAN: ${f.t.toFixed(2)}s  |  SWAY: ${f.swayCm} cm`, 22, 32);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`Khuỷu: ${f.angles.elbow}° | Vai: ${f.angles.shoulder}°`, 22, 54);
    ctx.fillText(`Hông: ${f.angles.hip}° | Gối: ${f.angles.knee}° | Trục: ${f.angles.bodyLine}°`, 22, 74);

    if (f.faults && f.faults.length) {
      ctx.fillStyle = f.status === "fault" ? "#fca5a5" : "#fcd34d";
      ctx.fillText(`⚠ ${f.faults[0]}`, 22, 98);
    } else {
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("✓ Form ổn định & đúng trục cơ sinh học", 22, 98);
    }
  }
}
