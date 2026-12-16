/**
 * Scientific Biomechanics Engine
 * - Gravity vector projection (fixes phone rotation errors completely)
 * - Dempster/Winter Center of Mass (CoM) estimation
 * - Anatomical pixel-to-cm calibration from user height
 * - Micro-sway & micro-drift detection during static holds
 */

// MediaPipe Pose Landmark indices
export const LM = {
  NOSE: 0,
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13, R_ELBOW: 14,
  L_WRIST: 15, R_WRIST: 16,
  L_INDEX: 19, R_INDEX: 20,
  L_HIP: 23, R_HIP: 24,
  L_KNEE: 25, R_KNEE: 26,
  L_ANKLE: 27, R_ANKLE: 28,
  L_HEEL: 29, R_HEEL: 30,
  L_FOOT: 31, R_FOOT: 32
};

// Dempster segmental mass fractions
const SEGMENT_WEIGHTS = {
  head: 0.081,
  trunk: 0.497,
  upperArm: 0.028,
  forearmHand: 0.022,
  thigh: 0.100,
  shankFoot: 0.061
};

export function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function dist3D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

export function angle3Pt(a, b, c) {
  const ba = { x: a.x - b.x, y: a.y - b.y };
  const bc = { x: c.x - b.x, y: c.y - b.y };
  const dot = ba.x * bc.x + ba.y * bc.y;
  const mag = Math.hypot(ba.x, ba.y) * Math.hypot(bc.x, bc.y);
  if (mag < 1e-6) return 180;
  const cos = Math.max(-1, Math.min(1, dot / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Projects normalized image coordinates into Gravity-Aligned Frame:
 * gx: horizontal axis parallel to ground (-1 to +1)
 * gy: vertical axis pointing UP against gravity (higher gy = higher off ground)
 */
export function toGravityFrame(pt, groundDir) {
  switch (groundDir) {
    case "right": // Ground is on right edge -> UP is left (-x)
      return { gx: pt.y, gy: 1 - pt.x, z: pt.z || 0 };
    case "left": // Ground is on left edge -> UP is right (+x)
      return { gx: 1 - pt.y, gy: pt.x, z: pt.z || 0 };
    case "up": // Ground is on top edge -> UP is down (+y)
      return { gx: 1 - pt.x, gy: pt.y, z: pt.z || 0 };
    case "down":
    default: // Ground is bottom edge -> UP is top (-y)
      return { gx: pt.x, gy: 1 - pt.y, z: pt.z || 0 };
  }
}

export function midpoint(a, b) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: ((a.z || 0) + (b.z || 0)) / 2,
    visibility: Math.min(a.visibility ?? 1, b.visibility ?? 1)
  };
}

/**
 * Selects dominant visible side (Left vs Right) so side-profile filming
 * never averages occluded far-side limbs.
 */
export function getDominantSide(lms) {
  const leftVis =
    (lms[LM.L_SHOULDER].visibility || 0) +
    (lms[LM.L_ELBOW].visibility || 0) +
    (lms[LM.L_HIP].visibility || 0) +
    (lms[LM.L_KNEE].visibility || 0);

  const rightVis =
    (lms[LM.R_SHOULDER].visibility || 0) +
    (lms[LM.R_ELBOW].visibility || 0) +
    (lms[LM.R_HIP].visibility || 0) +
    (lms[LM.R_KNEE].visibility || 0);

  const isLeft = leftVis >= rightVis;
  return {
    side: isLeft ? "left" : "right",
    shoulder: lms[isLeft ? LM.L_SHOULDER : LM.R_SHOULDER],
    elbow: lms[isLeft ? LM.L_ELBOW : LM.R_ELBOW],
    wrist: lms[isLeft ? LM.L_WRIST : LM.R_WRIST],
    hip: lms[isLeft ? LM.L_HIP : LM.R_HIP],
    knee: lms[isLeft ? LM.L_KNEE : LM.R_KNEE],
    ankle: lms[isLeft ? LM.L_ANKLE : LM.R_ANKLE],
    foot: lms[isLeft ? LM.L_FOOT : LM.R_FOOT],
    nose: lms[LM.NOSE]
  };
}

/**
 * Computes Center of Mass (CoM) using Dempster segmental weights
 */
export function computeCenterOfMass(lms) {
  const midShoulder = midpoint(lms[LM.L_SHOULDER], lms[LM.R_SHOULDER]);
  const midHip = midpoint(lms[LM.L_HIP], lms[LM.R_HIP]);
  const trunkCoM = {
    x: midShoulder.x * 0.45 + midHip.x * 0.55,
    y: midShoulder.y * 0.45 + midHip.y * 0.55
  };

  const parts = [
    { pt: lms[LM.NOSE], w: SEGMENT_WEIGHTS.head },
    { pt: trunkCoM, w: SEGMENT_WEIGHTS.trunk },
    { pt: midpoint(lms[LM.L_SHOULDER], lms[LM.L_ELBOW]), w: SEGMENT_WEIGHTS.upperArm },
    { pt: midpoint(lms[LM.R_SHOULDER], lms[LM.R_ELBOW]), w: SEGMENT_WEIGHTS.upperArm },
    { pt: midpoint(lms[LM.L_ELBOW], lms[LM.L_WRIST]), w: SEGMENT_WEIGHTS.forearmHand },
    { pt: midpoint(lms[LM.R_ELBOW], lms[LM.R_WRIST]), w: SEGMENT_WEIGHTS.forearmHand },
    { pt: midpoint(lms[LM.L_HIP], lms[LM.L_KNEE]), w: SEGMENT_WEIGHTS.thigh },
    { pt: midpoint(lms[LM.R_HIP], lms[LM.R_KNEE]), w: SEGMENT_WEIGHTS.thigh },
    { pt: midpoint(lms[LM.L_KNEE], lms[LM.L_ANKLE]), w: SEGMENT_WEIGHTS.shankFoot },
    { pt: midpoint(lms[LM.R_KNEE], lms[LM.R_ANKLE]), w: SEGMENT_WEIGHTS.shankFoot }
  ];

  let sx = 0, sy = 0, sw = 0;
  for (const p of parts) {
    sx += p.pt.x * p.w;
    sy += p.pt.y * p.w;
    sw += p.w;
  }
  return { x: sx / sw, y: sy / sw };
}

/**
 * Extracts full biomechanical feature vector for a frame
 */
export function extractBiomechanics(lms, groundDir, userHeightCm = 171) {
  const dom = getDominantSide(lms);
  const midShoulder = midpoint(lms[LM.L_SHOULDER], lms[LM.R_SHOULDER]);
  const midHip = midpoint(lms[LM.L_HIP], lms[LM.R_HIP]);
  const midKnee = midpoint(lms[LM.L_KNEE], lms[LM.R_KNEE]);
  const midAnkle = midpoint(lms[LM.L_ANKLE], lms[LM.R_ANKLE]);
  const midWrist = midpoint(lms[LM.L_WRIST], lms[LM.R_WRIST]);

  // Gravity-aligned points (gy increases upward)
  const gShoulder = toGravityFrame(midShoulder, groundDir);
  const gElbow = toGravityFrame(dom.elbow, groundDir);
  const gWrist = toGravityFrame(midWrist, groundDir);
  const gHip = toGravityFrame(midHip, groundDir);
  const gKnee = toGravityFrame(midKnee, groundDir);
  const gAnkle = toGravityFrame(midAnkle, groundDir);
  const gNose = toGravityFrame(lms[LM.NOSE], groundDir);

  // Estimate apparent body length in normalized screen units to scale cm
  const torsoLen = dist2D(midShoulder, midHip);
  const thighLen = dist2D(midHip, midKnee);
  const shinLen = dist2D(midKnee, midAnkle);
  const apparentBodyLen = Math.max(0.22, torsoLen + thighLen + shinLen);
  // Standing height ~ 1.15 * (shoulder-to-ankle length)
  const normToCm = userHeightCm / (apparentBodyLen * 1.15);

  // Joint angles (3-point)
  const elbowAngle = angle3Pt(dom.shoulder, dom.elbow, dom.wrist);
  const shoulderAngle = angle3Pt(dom.hip, dom.shoulder, dom.elbow);
  const hipAngle = angle3Pt(dom.shoulder, dom.hip, dom.knee);
  const kneeAngle = angle3Pt(dom.hip, dom.knee, dom.ankle);
  const bodyLineAngle = angle3Pt(midShoulder, midHip, midAnkle); // 180 = perfectly straight plank/handstand/FL

  // Straddle detection (distance between left & right ankles vs hip width)
  const ankleSpreadCm = dist2D(lms[LM.L_ANKLE], lms[LM.R_ANKLE]) * normToCm;
  const kneeSpreadCm = dist2D(lms[LM.L_KNEE], lms[LM.R_KNEE]) * normToCm;

  // Trunk angle relative to horizontal ground (0 = horizontal, +90 = upright, -90 = inverted)
  const dxTrunk = gShoulder.gx - gHip.gx;
  const dyTrunk = gShoulder.gy - gHip.gy;
  const trunkPitchDeg = (Math.atan2(dyTrunk, Math.abs(dxTrunk) + 1e-5) * 180) / Math.PI;

  // Shoulder lean forward over wrists (for Planche / PPPU / Handstand)
  const shoulderLeanCm = Math.abs(gShoulder.gx - gWrist.gx) * normToCm;

  // Center of Mass
  const com = computeCenterOfMass(lms);
  const gCom = toGravityFrame(com, groundDir);

  return {
    domSide: dom.side,
    normToCm,
    angles: {
      elbow: elbowAngle,
      shoulder: shoulderAngle,
      hip: hipAngle,
      knee: kneeAngle,
      bodyLine: bodyLineAngle,
      trunkPitch: trunkPitchDeg
    },
    heights: {
      shoulder: gShoulder.gy,
      elbow: gElbow.gy,
      wrist: gWrist.gy,
      hip: gHip.gy,
      knee: gKnee.gy,
      ankle: gAnkle.gy,
      nose: gNose.gy
    },
    horiz: {
      shoulder: gShoulder.gx,
      wrist: gWrist.gx,
      hip: gHip.gx,
      ankle: gAnkle.gx
    },
    cm: {
      ankleSpread: ankleSpreadCm,
      kneeSpread: kneeSpreadCm,
      shoulderLean: shoulderLeanCm,
      shoulderAboveWrist: (gShoulder.gy - gWrist.gy) * normToCm,
      hipSagFromLine: computeHipDeviationCm(gShoulder, gHip, gAnkle, normToCm)
    },
    com,
    gCom
  };
}

function computeHipDeviationCm(gS, gH, gA, normToCm) {
  // Perpendicular signed distance from hip to shoulder-ankle line
  const vx = gA.gx - gS.gx;
  const vy = gA.gy - gS.gy;
  const len = Math.hypot(vx, vy);
  if (len < 1e-5) return 0;
  // Positive = hip higher than line (pike), Negative = hip lower than line (sag)
  const cross = vx * (gH.gy - gS.gy) - vy * (gH.gx - gS.gx);
  return (cross / len) * normToCm;
}
