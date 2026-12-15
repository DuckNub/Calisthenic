/**
 * 2D Oriented Floor Plane Detector & Interactive Calibrator
 * - Models the floor as a true 2D segment P1 -> P2 with upward unit normal N
 * - Automatically detects floor horizon from contact extremities (wrists/ankles/toes)
 * - Supports 0°, 90°, 180°, 270° presets AND arbitrary tilted floor lines via drag handles
 * - Computes signed perpendicular clearance above the floor in centimeters for every joint
 */

import { LM, midpoint } from "./biomechanics.js";

export class FloorPlaneManager {
  constructor() {
    this.mode = "auto"; // auto | bottom | right | left | top | manual
    // Normalized coordinates (0..1) defining the floor line P1 -> P2
    this.p1 = { x: 0.06, y: 0.86 };
    this.p2 = { x: 0.94, y: 0.86 };
    // Upward unit normal pointing into the air (away from floor)
    this.normal = { x: 0, y: -1 };
    this.locked = false;
    this.draggingHandle = null; // "p1" | "p2" | "line" | null
    this.dragOffset = { x: 0, y: 0 };
  }

  setMode(mode) {
    this.mode = mode;
    this.locked = false;
    if (mode === "bottom") {
      this.setEndpoints({ x: 0.06, y: 0.86 }, { x: 0.94, y: 0.86 }, { x: 0, y: -1 });
    } else if (mode === "right") {
      // Floor on right edge (when phone is rotated 90° clockwise)
      this.setEndpoints({ x: 0.86, y: 0.06 }, { x: 0.86, y: 0.94 }, { x: -1, y: 0 });
    } else if (mode === "left") {
      // Floor on left edge (when phone is rotated 270°)
      this.setEndpoints({ x: 0.14, y: 0.06 }, { x: 0.14, y: 0.94 }, { x: 1, y: 0 });
    } else if (mode === "top") {
      this.setEndpoints({ x: 0.06, y: 0.14 }, { x: 0.94, y: 0.14 }, { x: 0, y: 1 });
    }
  }

  setEndpoints(p1, p2, preferredNormal = null) {
    this.p1 = { x: Math.max(0.02, Math.min(0.98, p1.x)), y: Math.max(0.02, Math.min(0.98, p1.y)) };
    this.p2 = { x: Math.max(0.02, Math.min(0.98, p2.x)), y: Math.max(0.02, Math.min(0.98, p2.y)) };

    const dx = this.p2.x - this.p1.x;
    const dy = this.p2.y - this.p1.y;
    const len = Math.max(1e-5, Math.hypot(dx, dy));
    // Two candidate normals perpendicular to (dx, dy)
    const n1 = { x: -dy / len, y: dx / len };
    const n2 = { x: dy / len, y: -dx / len };

    if (preferredNormal) {
      const dot1 = n1.x * preferredNormal.x + n1.y * preferredNormal.y;
      this.normal = dot1 >= 0 ? n1 : n2;
    } else {
      // Keep continuity with existing normal
      const dot1 = n1.x * this.normal.x + n1.y * this.normal.y;
      this.normal = dot1 >= 0 ? n1 : n2;
    }
  }

  /**
   * Smart Auto-Detection from Skeleton Extremities:
   * - Uses screen orientation + body bounding geometry to detect whether the floor is at bottom, right, or left
   * - Tracks the lowest ground-contact extremities (wrists/ankles/toes) smoothly
   */
  updateFromSkeleton(lms, forceCalibrate = false) {
    if (this.mode === "manual" && !forceCalibrate) return;

    const midShoulder = midpoint(lms[LM.L_SHOULDER], lms[LM.R_SHOULDER]);
    const midHip = midpoint(lms[LM.L_HIP], lms[LM.R_HIP]);
    const midWrist = midpoint(lms[LM.L_WRIST], lms[LM.R_WRIST]);
    const midAnkle = midpoint(lms[LM.L_ANKLE], lms[LM.R_ANKLE]);
    const midFoot = midpoint(lms[LM.L_FOOT], lms[LM.R_FOOT]);

    const contacts = [
      lms[LM.L_WRIST], lms[LM.R_WRIST],
      lms[LM.L_ANKLE], lms[LM.R_ANKLE],
      lms[LM.L_FOOT], lms[LM.R_FOOT]
    ].filter(p => (p.visibility ?? 1) > 0.35);

    if (!contacts.length) return;

    // Determine gravity axis if in "auto" mode
    let effectiveSide = this.mode;
    if (this.mode === "auto") {
      const angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
      if (angle === 90) effectiveSide = "right";
      else if (angle === -90 || angle === 270) effectiveSide = "left";
      else {
        // Also inspect body spread: if standing vertically along X (head at left/right, feet at opposite X) while Y is narrow
        const spanX = Math.abs(midShoulder.x - midAnkle.x);
        const spanY = Math.abs(midShoulder.y - midAnkle.y);
        // Only switch to side-floor if wrist/feet are clearly anchored on right/left wall AND screen is portrait-tall
        if (window.innerHeight > window.innerWidth && spanX > spanY * 1.45 && Math.max(midWrist.x, midFoot.x) > 0.78 && Math.min(midShoulder.y, midHip.y) > 0.25 && Math.max(midShoulder.y, midHip.y) < 0.75) {
          effectiveSide = midWrist.x > 0.5 ? "right" : "left";
        } else {
          effectiveSide = "bottom";
        }
      }
    }

    const alpha = forceCalibrate ? 1.0 : 0.08;

    if (effectiveSide === "bottom") {
      // Lowest point has maximum Y
      const maxY = Math.max(...contacts.map(p => p.y));
      const targetY = Math.min(0.95, Math.max(0.50, maxY + 0.01));
      const newY = forceCalibrate ? targetY : Math.max(this.p1.y * (1 - alpha) + targetY * alpha, targetY - 0.015);
      this.setEndpoints({ x: 0.06, y: newY }, { x: 0.94, y: newY }, { x: 0, y: -1 });
    } else if (effectiveSide === "right") {
      const maxX = Math.max(...contacts.map(p => p.x));
      const targetX = Math.min(0.95, Math.max(0.50, maxX + 0.01));
      const newX = forceCalibrate ? targetX : Math.max(this.p1.x * (1 - alpha) + targetX * alpha, targetX - 0.015);
      this.setEndpoints({ x: newX, y: 0.06 }, { x: newX, y: 0.94 }, { x: -1, y: 0 });
    } else if (effectiveSide === "left") {
      const minX = Math.min(...contacts.map(p => p.x));
      const targetX = Math.max(0.05, Math.min(0.50, minX - 0.01));
      const newX = forceCalibrate ? targetX : Math.min(this.p1.x * (1 - alpha) + targetX * alpha, targetX + 0.015);
      this.setEndpoints({ x: newX, y: 0.06 }, { x: newX, y: 0.94 }, { x: 1, y: 0 });
    } else if (effectiveSide === "top") {
      const minY = Math.min(...contacts.map(p => p.y));
      const targetY = Math.max(0.05, Math.min(0.50, minY - 0.01));
      const newY = forceCalibrate ? targetY : Math.min(this.p1.y * (1 - alpha) + targetY * alpha, targetY + 0.015);
      this.setEndpoints({ x: 0.06, y: newY }, { x: 0.94, y: newY }, { x: 0, y: 1 });
    }

    if (forceCalibrate) {
      this.locked = true;
    }
  }

  /**
   * Signed distance above floor in normalized units (> 0 means above floor, <= 0 means on/below floor)
   */
  signedNormHeight(pt) {
    return (pt.x - this.p1.x) * this.normal.x + (pt.y - this.p1.y) * this.normal.y;
  }

  /**
   * Project any point onto the floor line (for drawing vertical drop-rulers)
   */
  projectOntoFloor(pt) {
    const h = this.signedNormHeight(pt);
    return {
      x: pt.x - h * this.normal.x,
      y: pt.y - h * this.normal.y
    };
  }

  exportState() {
    return {
      p1: { ...this.p1 },
      p2: { ...this.p2 },
      normal: { ...this.normal }
    };
  }

  // Interactive pointer drag helpers for manual floor adjustment
  onPointerDown(normPt) {
    const d1 = Math.hypot(normPt.x - this.p1.x, normPt.y - this.p1.y);
    const d2 = Math.hypot(normPt.x - this.p2.x, normPt.y - this.p2.y);
    if (d1 < 0.06) {
      this.draggingHandle = "p1";
      this.mode = "manual";
      return true;
    }
    if (d2 < 0.06) {
      this.draggingHandle = "p2";
      this.mode = "manual";
      return true;
    }
    const distToLine = Math.abs(this.signedNormHeight(normPt));
    if (distToLine < 0.04) {
      this.draggingHandle = "line";
      this.dragOffset = { x: normPt.x - this.p1.x, y: normPt.y - this.p1.y };
      this.mode = "manual";
      return true;
    }
    return false;
  }

  onPointerMove(normPt) {
    if (!this.draggingHandle) return false;
    if (this.draggingHandle === "p1") {
      this.setEndpoints(normPt, this.p2);
    } else if (this.draggingHandle === "p2") {
      this.setEndpoints(this.p1, normPt);
    } else if (this.draggingHandle === "line") {
      const dx = this.p2.x - this.p1.x;
      const dy = this.p2.y - this.p1.y;
      const newP1 = { x: normPt.x - this.dragOffset.x, y: normPt.y - this.dragOffset.y };
      const newP2 = { x: newP1.x + dx, y: newP1.y + dy };
      this.setEndpoints(newP1, newP2);
    }
    return true;
  }

  onPointerUp() {
    this.draggingHandle = null;
  }
}
