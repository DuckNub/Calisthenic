/**
 * Floor-Aware Scientific Biomechanics Engine
 * - Computes exact centimeter clearance above the oriented 2D floor plane for EVERY joint
 * - Calculates joint angles, body line alignment, trunk pitch, shoulder lean, and Dempster CoM
 */

export const LM = {
  NOSE: 0,
  L_EAR: 7, R_EAR: 8,
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13, R_ELBOW: 14,
  L_WRIST: 15, R_WRIST: 16,
  L_HIP: 23, R_HIP: 24,
  L_KNEE: 25, R_KNEE: 26,
  L_ANKLE: 27, R_ANKLE: 28,
  L_FOOT: 31, R_FOOT: 32
};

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

export function angle3Pt(a, b, c) {
  const ba = { x: a.x - b.x, y: a.y - b.y };
  const bc = { x: c.x - b.x, y: c.y - b.y };
  const dot = ba.x * bc.x + ba.y * bc.y;
  const mag = Math.hypot(ba.x, ba.y) * Math.hypot(bc.x, bc.y);
  if (mag < 1e-6) return 180;
  const cos = Math.max(-1, Math.min(1, dot / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function midpoint(a, b) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: ((a.z || 0) + (b.z || 0)) / 2,
    visibility: Math.min(a.visibility ?? 1, b.visibility ?? 1)
  };
}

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
    ear: lms[isLeft ? LM.L_EAR : LM.R_EAR],
    nose: lms[LM.NOSE]
  };
}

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

export function extractBiomechanics(lms, floorManager, userHeightCm = 171) {
  const dom = getDominantSide(lms);
  const midShoulder = midpoint(lms[LM.L_SHOULDER], lms[LM.R_SHOULDER]);
  const midHip = midpoint(lms[LM.L_HIP], lms[LM.R_HIP]);
  const midKnee = midpoint(lms[LM.L_KNEE], lms[LM.R_KNEE]);
  const midAnkle = midpoint(lms[LM.L_ANKLE], lms[LM.R_ANKLE]);
  const midWrist = midpoint(lms[LM.L_WRIST], lms[LM.R_WRIST]);

  // Anatomical scale factor (normalized units -> centimeters)
  const torsoLen = dist2D(midShoulder, midHip);
  const thighLen = dist2D(midHip, midKnee);
  const shinLen = dist2D(midKnee, midAnkle);
  const apparentBodyLen = Math.max(0.20, torsoLen + thighLen + shinLen);
  const normToCm = userHeightCm / (apparentBodyLen * 1.15);

  // Project joints into Floor Coordinate Frame:
  // gy = perpendicular height above floor (normalized), gx = position along floor tangent
  const tx = -floorManager.normal.y;
  const ty = floorManager.normal.x;

  const toFloorCoords = (pt) => ({
    gx: (pt.x - floorManager.p1.x) * tx + (pt.y - floorManager.p1.y) * ty,
    gy: floorManager.signedNormHeight(pt)
  });

  const fShoulder = toFloorCoords(midShoulder);
  const fElbow = toFloorCoords(dom.elbow);
  const fWrist = toFloorCoords(midWrist);
  const fHip = toFloorCoords(midHip);
  const fKnee = toFloorCoords(midKnee);
  const fAnkle = toFloorCoords(midAnkle);
  const fNose = toFloorCoords(lms[LM.NOSE]);

  // Exact Height Above Floor in Centimeters for every key landmark!
  const floorCm = {
    shoulder: Math.max(0, fShoulder.gy * normToCm),
    elbow: Math.max(0, fElbow.gy * normToCm),
    wrist: Math.max(0, fWrist.gy * normToCm),
    hip: Math.max(0, fHip.gy * normToCm),
    knee: Math.max(0, fKnee.gy * normToCm),
    ankle: Math.max(0, fAnkle.gy * normToCm),
    nose: Math.max(0, fNose.gy * normToCm)
  };

  // Joint Angles
  const elbowAngle = angle3Pt(dom.shoulder, dom.elbow, dom.wrist);
  const shoulderAngle = angle3Pt(dom.hip, dom.shoulder, dom.elbow);
  const hipAngle = angle3Pt(dom.shoulder, dom.hip, dom.knee);
  const kneeAngle = angle3Pt(dom.hip, dom.knee, dom.ankle);
  const bodyLineAngle = angle3Pt(midShoulder, midHip, midAnkle);
  const neckAngle = angle3Pt(dom.hip, dom.shoulder, dom.ear);

  // Trunk pitch relative to floor plane (0° = parallel to floor, +90° = vertical upright, -90° = inverted handstand)
  const dGx = fShoulder.gx - fHip.gx;
  const dGy = fShoulder.gy - fHip.gy;
  const trunkPitchDeg = (Math.atan2(dGy, Math.abs(dGx) + 1e-5) * 180) / Math.PI;

  const shoulderLeanCm = Math.abs(fShoulder.gx - fWrist.gx) * normToCm;
  const com = computeCenterOfMass(lms);

  return {
    domSide: dom.side,
    normToCm,
    midpoints: { shoulder: midShoulder, hip: midHip, knee: midKnee, ankle: midAnkle, wrist: midWrist },
    angles: {
      elbow: elbowAngle,
      shoulder: shoulderAngle,
      hip: hipAngle,
      knee: kneeAngle,
      bodyLine: bodyLineAngle,
      trunkPitch: trunkPitchDeg,
      neck: neckAngle
    },
    heights: {
      shoulder: fShoulder.gy,
      elbow: fElbow.gy,
      wrist: fWrist.gy,
      hip: fHip.gy,
      knee: fKnee.gy,
      ankle: fAnkle.gy,
      nose: fNose.gy
    },
    floorCm,
    cm: {
      shoulderLean: shoulderLeanCm,
      hipSagFromLine: computeHipDeviationCm(fShoulder, fHip, fAnkle, normToCm)
    },
    com
  };
}

function computeHipDeviationCm(fS, fH, fA, normToCm) {
  const vx = fA.gx - fS.gx;
  const vy = fA.gy - fS.gy;
  const len = Math.hypot(vx, vy);
  if (len < 1e-5) return 0;
  const cross = vx * (fH.gy - fS.gy) - vy * (fH.gx - fS.gx);
  return (cross / len) * normToCm;
}
