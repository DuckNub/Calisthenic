/**
 * Floor-Aware High-Precision Pose Engine
 * - Integrates FloorPlaneManager so every frame knows exact distance to the floor in cm
 * - Detects if user collapses/lies on the floor mid-set and immediately flags "CHẠM SÀN"
 * - Emits structured Real-Time Assessment Commentary entries every 0.8s or on state/fault change
 */

import { SkeletonFilterBank } from "./oneEuroFilter.js";
import { extractBiomechanics, dist2D } from "./biomechanics.js";
import { EXERCISE_DB } from "./exerciseLibrary.js";
import { SkeletonRecorder } from "./skeletonRecorder.js";
import { FloorPlaneManager } from "./floorDetector.js";

export class CaliPoseEngine {
  constructor(callbacks) {
    this.cb = callbacks;
    this.filterBank = new SkeletonFilterBank(33);
    this.recorder = new SkeletonRecorder();
    this.floorManager = new FloorPlaneManager();

    this.state = "IDLE"; // IDLE | ENTERING | ACTIVE
    this.selectedExerciseId = "pushup";
    this.userHeightCm = 171;
    this.strictness = "strict";

    this.enterStartMs = null;
    this.idleStartMs = null;
    this.lastFrameMs = null;
    this.lastCommentarySec = -1;
    this.lastVerdictKey = "";

    // Frame stats
    this.totalActiveFrames = 0;
    this.okFrames = 0;
    this.warnFrames = 0;
    this.faultFrames = 0;
    this.continuousFaults = new Set();

    // Rep tracking
    this.repPhase = "TOP";
    this.repCount = 0;
    this.repPeakFrame = null;
    this.repMaxTopAngle = 0;
    this.repLogs = [];

    // Static hold & sway
    this.holdSeconds = 0;
    this.cleanHoldSeconds = 0;
    this.attempts = [];
    this.secondBuckets = [];
    this.prevCom = null;
    this.swayWindow = [];
  }

  getTolerance() {
    if (this.strictness === "training") return 3;
    if (this.strictness === "competition") return -1.5;
    return 0;
  }

  setSelectedExercise(exId) {
    if (this.state === "ACTIVE") {
      this.finishCurrentSet();
    }
    this.selectedExerciseId = exId;
    this.resetSessionCounters();
  }

  calibrateFloorNow(lastLandmarks) {
    if (lastLandmarks) {
      this.floorManager.updateFromSkeleton(lastLandmarks, true);
    }
  }

  resetSessionCounters() {
    this.state = "IDLE";
    this.enterStartMs = null;
    this.idleStartMs = null;
    this.lastCommentarySec = -1;
    this.lastVerdictKey = "";
    this.totalActiveFrames = 0;
    this.okFrames = 0;
    this.warnFrames = 0;
    this.faultFrames = 0;
    this.continuousFaults.clear();

    this.repPhase = "TOP";
    this.repCount = 0;
    this.repPeakFrame = null;
    this.repMaxTopAngle = 0;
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

    // Update floor plane geometry (if auto mode and not locked)
    this.floorManager.updateFromSkeleton(lms, false);

    const bio = extractBiomechanics(lms, this.floorManager, this.userHeightCm);

    // Micro-sway rolling 0.5s window
    if (this.prevCom) {
      const stepCm = dist2D(bio.com, this.prevCom) * bio.normToCm;
      this.swayWindow.push({ t: nowMs, cm: stepCm });
      this.swayWindow = this.swayWindow.filter(s => nowMs - s.t <= 500);
    }
    this.prevCom = { ...bio.com };
    bio.swayCm = this.swayWindow.reduce((acc, s) => acc + s.cm, 0);

    const ex = EXERCISE_DB[this.selectedExerciseId];
    if (!ex) return { lms, bio, status: "ok" };

    const tol = this.getTolerance();
    const inPosture = ex.isReadyPosture(bio);

    if (this.state === "IDLE") {
      if (inPosture) {
        this.state = "ENTERING";
        this.enterStartMs = nowMs;
      }
    } else if (this.state === "ENTERING") {
      if (!inPosture) {
        this.state = "IDLE";
        this.enterStartMs = null;
      } else if (nowMs - this.enterStartMs >= 700) {
        this.state = "ACTIVE";
        this.idleStartMs = null;
        this.recorder.start(nowMs);
        if (this.cb.onSetStarted) this.cb.onSetStarted(ex);
      }
    } else if (this.state === "ACTIVE") {
      const frameEval = ex.evaluateContinuous(bio, tol);

      // Micro-sway check for static holds
      if (ex.type === "static" && inPosture) {
        if (bio.swayCm > 3.8) {
          frameEval.status = "fault";
          frameEval.verdict = "LỖI KỸ THUẬT";
          frameEval.faults.push(`Mất ổn định trọng tâm (sway ${bio.swayCm.toFixed(1)}cm)`);
        } else if (bio.swayCm > 2.4 && frameEval.status === "ok") {
          frameEval.status = "warn";
          frameEval.verdict = "TẠM ĐƯỢC";
          frameEval.faults.push(`Dao động nhẹ (${bio.swayCm.toFixed(1)}cm)`);
        }
      }

      if (!inPosture) {
        if (!this.idleStartMs) this.idleStartMs = nowMs;

        // If user dropped onto the floor mid-set, flag it explicitly as a floor-contact fault!
        frameEval.status = "fault";
        frameEval.verdict = "CHẠM SÀN / THOÁT THẾ";
        if (!frameEval.faults.length) {
          frameEval.faults.push(`Thân chạm sàn hoặc rời tư thế (Hông-Sàn ${Math.round(bio.floorCm.hip)}cm)`);
        }

        if (ex.type === "static" && this.holdSeconds > 0.3 && this.holdSeconds < 2.0) {
          this.attempts.push(+this.holdSeconds.toFixed(1));
          this.holdSeconds = 0;
          this.cleanHoldSeconds = 0;
        }

        if (nowMs - this.idleStartMs >= 2600) {
          this.finishCurrentSet();
          return { lms, bio, status: "ok" };
        }
      } else {
        this.idleStartMs = null;
        this.totalActiveFrames++;
        if (frameEval.status === "fault") {
          this.faultFrames++;
          frameEval.faults.forEach(f => this.continuousFaults.add(f));
        } else if (frameEval.status === "warn") {
          this.warnFrames++;
          frameEval.faults.forEach(f => this.continuousFaults.add(f));
        } else {
          this.okFrames++;
        }

        if (ex.type === "static") {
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
          } else {
            if (frameEval.status === "fault") {
              this.secondBuckets[secIdx].status = "fault";
              if (frameEval.faults[0]) this.secondBuckets[secIdx].faults = [frameEval.faults[0]];
            } else if (frameEval.status === "warn" && this.secondBuckets[secIdx].status === "ok") {
              this.secondBuckets[secIdx].status = "warn";
              if (frameEval.faults[0]) this.secondBuckets[secIdx].faults = [frameEval.faults[0]];
            }
          }
        } else if (ex.type === "rep") {
          const cfg = ex.repConfig;
          const jAngle = bio.angles[cfg.joint];
          this.repMaxTopAngle = Math.max(this.repMaxTopAngle, jAngle);

          if (this.repPhase === "TOP") {
            if (jAngle <= cfg.topAngle - 22) {
              this.repPhase = "BOTTOM";
              this.repPeakFrame = bio;
            }
          } else if (this.repPhase === "BOTTOM") {
            if (this.repPeakFrame && jAngle < this.repPeakFrame.angles[cfg.joint]) {
              this.repPeakFrame = bio;
            }
            if (jAngle >= cfg.topAngle - 10) {
              this.repPhase = "TOP";
              this.repCount++;
              const repEval = ex.evaluateRep(this.repPeakFrame || bio, this.repMaxTopAngle, tol);

              const finalRepStatus =
                frameEval.status === "fault" || repEval.status === "fault" ? "fault" :
                frameEval.status === "warn" || repEval.status === "warn" ? "warn" : "ok";

              const mergedFaults = [...repEval.faults, ...frameEval.faults];
              frameEval.status = finalRepStatus;
              frameEval.verdict = finalRepStatus === "ok" ? "CHUẨN FORM" : finalRepStatus === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT";
              frameEval.faults = mergedFaults;

              if (finalRepStatus !== "ok" && mergedFaults[0]) {
                this.recorder.markRecentFramesFault(14, `Rep ${this.repCount}: ${mergedFaults[0]}`, finalRepStatus);
              }

              this.repLogs.push({
                rep: this.repCount,
                status: finalRepStatus,
                peakAngle: Math.round((this.repPeakFrame || bio).angles[cfg.joint]),
                faults: mergedFaults
              });
              this.repPeakFrame = null;
              this.repMaxTopAngle = jAngle;
            }
          }
        }
      }

      this.recorder.pushFrame(nowMs, lms, bio, frameEval, this.floorManager.exportState());

      // Emit Real-time Assessment Commentary every 0.8s or immediately when verdict changes
      const elapsedSec = this.recorder.frames.length ? this.recorder.frames[this.recorder.frames.length - 1].t : 0;
      const commentaryMsg = frameEval.faults[0] || `Trục ${Math.round(bio.angles.bodyLine)}°, cách sàn ${Math.round(bio.floorCm.hip)}cm — Ổn định`;
      const verdictKey = `${frameEval.status}:${commentaryMsg}`;

      if (elapsedSec - this.lastCommentarySec >= 0.85 || verdictKey !== this.lastVerdictKey) {
        this.lastCommentarySec = elapsedSec;
        this.lastVerdictKey = verdictKey;
        const entry = {
          t: +elapsedSec.toFixed(1),
          status: frameEval.status,
          verdict: frameEval.verdict,
          message: commentaryMsg
        };
        this.recorder.pushCommentary(elapsedSec, frameEval.status, frameEval.verdict, commentaryMsg);
        if (this.cb.onLiveCommentary) this.cb.onLiveCommentary(entry);
      }

      if (this.cb.onTelemetry) {
        this.cb.onTelemetry({
          state: this.state,
          exercise: ex,
          inPosture,
          verdict: frameEval.verdict,
          liveFault: frameEval.faults[0] || commentaryMsg,
          status: frameEval.status,
          counterText: ex.type === "static" ? `${this.holdSeconds.toFixed(1)}s` : `${this.repCount} reps`,
          primaryVal: frameEval.primaryVal,
          alignVal: frameEval.alignVal,
          floorVal: frameEval.floorVal || `Hông ${Math.round(bio.floorCm.hip)}cm`,
          swayVal: `${bio.swayCm.toFixed(1)} cm`
        });
      }
      return { lms, bio, status: frameEval.status };
    }

    // IDLE / ENTERING preview telemetry
    if (this.cb.onTelemetry) {
      const previewEval = ex.evaluateContinuous(bio, tol);
      this.cb.onTelemetry({
        state: this.state,
        exercise: ex,
        inPosture,
        verdict: inPosture ? "ĐÃ NHẬN THẾ" : "CHỜ TƯ THẾ",
        liveFault: inPosture
          ? "Giữ yên tư thế 0.7s để bắt đầu tính giờ/rep..."
          : `Đưa cơ thể vào tư thế ${ex.name} (Hông cách sàn: ${Math.round(bio.floorCm.hip)}cm)`,
        status: inPosture ? "ok" : "neutral",
        counterText: "0",
        primaryVal: previewEval.primaryVal,
        alignVal: previewEval.alignVal,
        floorVal: previewEval.floorVal || `Hông ${Math.round(bio.floorCm.hip)}cm`,
        swayVal: `${bio.swayCm.toFixed(1)} cm`
      });
    }

    return { lms, bio, status: inPosture ? "ready" : "idle" };
  }

  finishCurrentSet() {
    if (this.state !== "ACTIVE") {
      this.resetSessionCounters();
      return null;
    }

    const ex = EXERCISE_DB[this.selectedExerciseId];
    const recording = this.recorder.exportRecording();

    if (recording.duration < 1.2 && this.repCount === 0 && this.attempts.length === 0) {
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

    const totalF = Math.max(1, this.totalActiveFrames);
    const frameQualityRatio = (this.okFrames * 1.0 + this.warnFrames * 0.55 + this.faultFrames * 0.08) / totalF;

    if (ex.type === "rep") {
      const okCount = this.repLogs.filter(r => r.status === "ok").length;
      const warnCount = this.repLogs.filter(r => r.status === "warn").length;
      const badCount = this.repLogs.filter(r => r.status === "fault").length;

      if (this.repLogs.length === 0) {
        score = Math.max(2.0, +(frameQualityRatio * 4.5).toFixed(1));
        metricsText = "0 Reps hoàn chỉnh (Chưa đủ biên độ hoặc chạm sàn sớm)";
        faultsSet.add("Chưa hoàn thành chu kỳ lên/xuống hợp lệ nào");
      } else {
        const repRatio = (okCount * 1.0 + warnCount * 0.6 + badCount * 0.2) / this.repLogs.length;
        score = Math.max(2.0, Math.min(10, (repRatio * 0.6 + frameQualityRatio * 0.4) * 10));
        metricsText = `${this.repLogs.length} Reps (${okCount} chuẩn, ${warnCount} tạm được, ${badCount} lỗi form)`;
      }

      chips = this.repLogs.map(r => {
        r.faults.forEach(f => faultsSet.add(`Rep ${r.rep}: ${f}`));
        return {
          label: `R${r.rep} (${r.peakAngle}°)`,
          type: r.status === "ok" ? "ok" : r.status === "warn" ? "warn" : "bad"
        };
      });
    } else {
      const totalHold = +this.holdSeconds.toFixed(1);
      const cleanHold = +this.cleanHoldSeconds.toFixed(1);
      score = Math.max(2.0, Math.min(10, frameQualityRatio * 10));

      const attemptStr = this.attempts.length ? ` • Thử ${this.attempts.length} lần (${this.attempts.join("s, ")}s)` : "";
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

    Array.from(this.continuousFaults).slice(0, 3).forEach(cf => faultsSet.add(cf));
    const diagnosisList = Array.from(faultsSet).slice(0, 5);
    const diagnosis = diagnosisList.length
      ? diagnosisList.join(" • ")
      : "Kiểm soát chuẩn xác! Duy trì khoảng cách sàn và trục cơ sinh học ổn định.";

    return {
      id: Date.now(),
      exerciseId: ex.id,
      exerciseName: ex.name,
      category: ex.groupLabel,
      type: ex.type,
      score: +score.toFixed(1),
      metricsText,
      chips,
      diagnosis,
      recording
    };
  }
}
