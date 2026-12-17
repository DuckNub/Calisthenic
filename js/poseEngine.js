/**
 * High-Precision Pose Engine + Auto-Start / Auto-Stop State Machine
 * - Supports angle-based AND cm-based reps (e.g., shoulder taps, OAHS weight shift, scapular push-ups)
 * - Supports both "dip" (high -> low -> high) and "rise" (low -> high -> low) rep cycles
 * - Tracks failed kick-up attempts before a successful static hold
 */

import { SkeletonFilterBank } from "./oneEuroFilter.js";
import { extractBiomechanics, dist2D } from "./biomechanics.js";
import { EXERCISE_DB, classifyPose } from "./exerciseLibrary.js";
import { SkeletonRecorder } from "./skeletonRecorder.js";

function readMetric(bio, cfg) {
  const metric = cfg.metric || (cfg.joint ? `angles.${cfg.joint}` : "angles.elbow");
  const [bucket, key] = metric.split(".");
  if (bucket && key && bio[bucket] && typeof bio[bucket][key] === "number") {
    return bio[bucket][key];
  }
  return bio.angles.elbow;
}

function formatMetric(value, cfg) {
  const metric = cfg.metric || (cfg.joint ? `angles.${cfg.joint}` : "angles.elbow");
  if (metric.startsWith("cm.")) {
    return `${Math.round(value)}cm`;
  }
  const labels = {
    "angles.elbow": "khuỷu",
    "angles.shoulder": "vai",
    "angles.hip": "hông",
    "angles.trunkPitch": "lưng"
  };
  return `${Math.round(value)}° ${labels[metric] || ""}`.trim();
}

export class CaliPoseEngine {
  constructor(callbacks) {
    this.cb = callbacks;
    this.filterBank = new SkeletonFilterBank(33);
    this.recorder = new SkeletonRecorder();

    this.state = "IDLE";
    this.activeExerciseId = null;
    this.lockedExerciseId = "auto";
    this.groundDir = "down";
    this.userHeightCm = 171;
    this.strictness = "strict";

    this.enterStartMs = null;
    this.idleStartMs = null;
    this.activeStartMs = null;
    this.lastFrameMs = null;

    this.repPhase = "READY"; // READY | PEAK
    this.repCount = 0;
    this.repPeakFrame = null;
    this.repPeakVal = null;
    this.repLogs = [];

    this.holdSeconds = 0;
    this.cleanHoldSeconds = 0;
    this.attempts = [];
    this.secondBuckets = [];
    this.prevCom = null;
    this.swayWindow = [];
  }

  getTolerance() {
    if (this.strictness === "training") return 6;
    if (this.strictness === "competition") return -3;
    return 0;
  }

  resetSessionCounters() {
    this.state = "IDLE";
    this.activeExerciseId = null;
    this.enterStartMs = null;
    this.idleStartMs = null;
    this.activeStartMs = null;
    this.repPhase = "READY";
    this.repCount = 0;
    this.repPeakFrame = null;
    this.repPeakVal = null;
    this.repLogs = [];
    this.holdSeconds = 0;
    this.cleanHoldSeconds = 0;
    this.attempts = [];
    this.secondBuckets = [];
    this.prevCom = null;
    this.swayWindow = [];
  }

  processRawLandmarks(rawLandmarks, nowMs) {
    const dt = this.lastFrameMs ? Math.max(0.005, (nowMs - this.lastFrameMs) / 1000) : 0.033;
    this.lastFrameMs = nowMs;

    const lms = this.filterBank.apply(rawLandmarks, nowMs / 1000);
    const bio = extractBiomechanics(lms, this.groundDir, this.userHeightCm);

    if (this.prevCom) {
      const stepCm = dist2D(bio.com, this.prevCom) * bio.normToCm;
      this.swayWindow.push({ t: nowMs, cm: stepCm });
      this.swayWindow = this.swayWindow.filter(s => nowMs - s.t <= 500);
    }
    this.prevCom = { ...bio.com };
    bio.swayCm = this.swayWindow.reduce((acc, s) => acc + s.cm, 0);

    const detectedId =
      this.lockedExerciseId !== "auto"
        ? this.lockedExerciseId
        : classifyPose(bio, this.activeExerciseId);

    const tol = this.getTolerance();

    if (this.state === "IDLE") {
      if (detectedId) {
        this.state = "ENTERING";
        this.activeExerciseId = detectedId;
        this.enterStartMs = nowMs;
      }
    } else if (this.state === "ENTERING") {
      if (!detectedId) {
        this.state = "IDLE";
        this.activeExerciseId = null;
        this.enterStartMs = null;
      } else {
        this.activeExerciseId = detectedId;
        if (nowMs - this.enterStartMs >= 850) {
          this.state = "ACTIVE";
          this.activeStartMs = nowMs;
          this.idleStartMs = null;
          this.recorder.start(nowMs);
          if (this.cb.onSetStarted) this.cb.onSetStarted(EXERCISE_DB[this.activeExerciseId]);
        }
      }
    } else if (this.state === "ACTIVE") {
      if (this.lockedExerciseId === "auto" && detectedId && detectedId !== this.activeExerciseId) {
        const currentEx = EXERCISE_DB[this.activeExerciseId];
        const nextEx = EXERCISE_DB[detectedId];
        if (currentEx && nextEx && currentEx.type !== nextEx.type && this.repCount === 0 && this.holdSeconds < 2.2) {
          this.activeExerciseId = detectedId;
        }
      }

      const ex = EXERCISE_DB[this.activeExerciseId];
      if (!ex) return { lms, bio };

      const isResting = !detectedId;
      if (isResting) {
        if (!this.idleStartMs) this.idleStartMs = nowMs;

        if (ex.type === "static" && this.holdSeconds > 0.3 && this.holdSeconds < 2.2) {
          this.attempts.push(+this.holdSeconds.toFixed(1));
          this.holdSeconds = 0;
          this.cleanHoldSeconds = 0;
          this.secondBuckets = [];
        }

        if (nowMs - this.idleStartMs >= 3200) {
          this.finishCurrentSet();
          return { lms, bio };
        }
      } else {
        this.idleStartMs = null;
      }

      let frameEval = { status: "ok", primaryVal: "--", alignVal: "--", faults: [] };

      if (ex.type === "static" && !isResting) {
        frameEval = ex.evaluateFrame(bio, tol);
        if (bio.swayCm > 4.5 && frameEval.status === "ok") {
          frameEval.status = "warn";
          frameEval.faults.push(`Dao động thăng bằng ${bio.swayCm.toFixed(1)}cm`);
        }

        this.holdSeconds += dt;
        if (frameEval.status === "ok") this.cleanHoldSeconds += dt;

        const secIdx = Math.floor(this.holdSeconds);
        if (!this.secondBuckets[secIdx]) {
          this.secondBuckets[secIdx] = {
            sec: secIdx + 1,
            status: frameEval.status,
            swayCm: +bio.swayCm.toFixed(1),
            faults: [...frameEval.faults]
          };
        } else if (frameEval.status === "fault") {
          this.secondBuckets[secIdx].status = "fault";
          if (frameEval.faults[0]) this.secondBuckets[secIdx].faults = [frameEval.faults[0]];
        }
      } else if (ex.type === "rep" && !isResting) {
        const cfg = ex.repConfig;
        const val = readMetric(bio, cfg);
        const mode = cfg.mode || "dip";

        frameEval = {
          status: "ok",
          primaryVal: formatMetric(val, cfg),
          alignVal: `${Math.round(bio.angles.bodyLine)}° trục`,
          faults: []
        };

        if (mode === "rise") {
          if (this.repPhase === "READY") {
            if (val >= cfg.highThreshold) {
              this.repPhase = "PEAK";
              this.repPeakFrame = bio;
              this.repPeakVal = val;
            }
          } else if (this.repPhase === "PEAK") {
            if (val > this.repPeakVal) {
              this.repPeakFrame = bio;
              this.repPeakVal = val;
            }
            if (val <= cfg.lowThreshold) {
              this.repPhase = "READY";
              this.repCount++;
              const repEval = ex.evaluateRep(this.repPeakFrame || bio, tol);
              frameEval.status = repEval.status;
              frameEval.faults = repEval.faults;
              this.repLogs.push({
                rep: this.repCount,
                status: repEval.status,
                peakLabel: formatMetric(this.repPeakVal ?? val, cfg).split(" ")[0],
                faults: repEval.faults
              });
              this.repPeakFrame = null;
              this.repPeakVal = null;
            }
          }
        } else {
          if (this.repPhase === "READY") {
            if (val <= cfg.bottomAngle + 14) {
              this.repPhase = "PEAK";
              this.repPeakFrame = bio;
              this.repPeakVal = val;
            }
          } else if (this.repPhase === "PEAK") {
            if (val < this.repPeakVal) {
              this.repPeakFrame = bio;
              this.repPeakVal = val;
            }
            if (val >= cfg.topAngle - 8) {
              this.repPhase = "READY";
              this.repCount++;
              const repEval = ex.evaluateRep(this.repPeakFrame || bio, tol);
              frameEval.status = repEval.status;
              frameEval.faults = repEval.faults;
              this.repLogs.push({
                rep: this.repCount,
                status: repEval.status,
                peakLabel: `${Math.round(this.repPeakVal ?? val)}°`,
                faults: repEval.faults
              });
              this.repPeakFrame = null;
              this.repPeakVal = null;
            }
          }
        }
      }

      this.recorder.pushFrame(nowMs, lms, bio, frameEval);

      if (this.cb.onTelemetry) {
        this.cb.onTelemetry({
          state: this.state,
          exercise: ex,
          counterText: ex.type === "static" ? `${this.holdSeconds.toFixed(1)}s` : `${this.repCount} reps`,
          primaryVal: frameEval.primaryVal,
          alignVal: frameEval.alignVal,
          swayVal: `${bio.swayCm.toFixed(1)} cm`
        });
      }
    }

    if (this.state !== "ACTIVE" && this.cb.onTelemetry) {
      const previewEx = detectedId ? EXERCISE_DB[detectedId] : null;
      this.cb.onTelemetry({
        state: this.state,
        exercise: previewEx,
        counterText: "0",
        primaryVal: `${Math.round(bio.angles.elbow)}° tay`,
        alignVal: `${Math.round(bio.angles.bodyLine)}° trục`,
        swayVal: `${bio.swayCm.toFixed(1)} cm`
      });
    }

    return { lms, bio };
  }

  finishCurrentSet() {
    if (this.state !== "ACTIVE" || !this.activeExerciseId) {
      this.resetSessionCounters();
      return null;
    }

    const ex = EXERCISE_DB[this.activeExerciseId];
    const recording = this.recorder.exportRecording();

    if (ex.type === "rep" && this.repCount === 0 && recording.duration < 2.0) {
      this.resetSessionCounters();
      return null;
    }
    if (ex.type === "static" && this.holdSeconds < 1.2 && this.attempts.length === 0) {
      this.resetSessionCounters();
      return null;
    }

    const setSummary = this.buildSetSummary(ex, recording);
    this.resetSessionCounters();
    if (this.cb.onSetCompleted) this.cb.onSetCompleted(setSummary);
    return setSummary;
  }

  buildSetSummary(ex, recording) {
    const faultsSet = new Set();
    let score = 10.0;
    let metricsText = "";
    let chips = [];

    if (ex.type === "rep") {
      const okCount = this.repLogs.filter(r => r.status === "ok").length;
      const warnCount = this.repLogs.filter(r => r.status === "warn").length;
      const badCount = this.repLogs.filter(r => r.status === "fault").length;
      const total = Math.max(1, this.repLogs.length);
      score = Math.max(3.5, Math.min(10, (okCount * 10 + warnCount * 7.5 + badCount * 5) / total));
      metricsText = `${this.repLogs.length} Reps (${okCount} chuẩn, ${warnCount} lệch nhẹ, ${badCount} lỗi trục)`;

      chips = this.repLogs.map(r => {
        r.faults.forEach(f => faultsSet.add(`Rep ${r.rep}: ${f}`));
        return {
          label: `R${r.rep} (${r.peakLabel})`,
          type: r.status === "ok" ? "ok" : r.status === "warn" ? "warn" : "bad"
        };
      });
    } else {
      const totalHold = +this.holdSeconds.toFixed(1);
      const cleanHold = +this.cleanHoldSeconds.toFixed(1);
      const ratio = totalHold > 0 ? cleanHold / totalHold : 0;
      score = Math.max(4.0, Math.min(10, 5 + ratio * 5));

      const attemptStr = this.attempts.length ? ` • Đá thử ${this.attempts.length} lần (${this.attempts.join("s, ")}s)` : "";
      metricsText = `Giữ ${totalHold}s (${cleanHold}s chuẩn form)${attemptStr}`;

      this.attempts.forEach((aSec, idx) => {
        chips.push({ label: `Thử #${idx + 1}: Rớt ${aSec}s`, type: "attempt" });
      });

      this.secondBuckets.filter(Boolean).forEach(b => {
        if (b.faults.length) faultsSet.add(`Giây ${b.sec}s: ${b.faults[0]}`);
        chips.push({
          label: `${b.sec}s (${b.swayCm}cm)`,
          type: b.status === "ok" ? "ok" : b.status === "warn" ? "warn" : "bad"
        });
      });
    }

    const diagnosisList = Array.from(faultsSet).slice(0, 4);
    const diagnosis = diagnosisList.length
      ? diagnosisList.join(" • ")
      : "Kỹ thuật rất chắc chắn, kiểm soát trọng tâm và biên độ chuẩn cơ sinh học.";

    return {
      id: Date.now(),
      exerciseId: ex.id,
      exerciseName: ex.name,
      category: ex.category,
      type: ex.type,
      score: +score.toFixed(1),
      metricsText,
      chips,
      diagnosis,
      recording
    };
  }
}
