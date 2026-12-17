/**
 * Scientific Biomechanics Engine
 * - Gravity vector projection (fixes phone rotation errors completely)
 * - Dempster/Winter Center of Mass (CoM) estimation
 * - Anatomical pixel-to-cm calibration from user height
 * - Bilateral & OAHS / Planche / Front Lever metrics
 */

export const LM = {
  NOSE: 0,
  L_EAR: 7, R_EAR: 8,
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

export function toGravityFrame(pt, groundDir) {
  switch (groundDir) {
    case "right":
      return { gx: pt.y, gy: 1 - pt.x, z: pt.z || 0 };
    case "left":
      return { gx: 1 - pt.y, gy: pt.x, z: pt.z || 0 };
    case "up":
      return { gx: 1 - pt.x, gy: pt.y, z: pt.z || 0 };
    case "down":
    default:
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

export function extractBiomechanics(lms, groundDir, userHeightCm = 171) {
  const dom = getDominantSide(lms);
  const midShoulder = midpoint(lms[LM.L_SHOULDER], lms[LM.R_SHOULDER]);
  const midHip = midpoint(lms[LM.L_HIP], lms[LM.R_HIP]);
  const midKnee = midpoint(lms[LM.L_KNEE], lms[LM.R_KNEE]);
  const midAnkle = midpoint(lms[LM.L_ANKLE], lms[LM.R_ANKLE]);
  const midWrist = midpoint(lms[LM.L_WRIST], lms[LM.R_WRIST]);
  const midEar = midpoint(lms[LM.L_EAR], lms[LM.R_EAR]);

  const gShoulder = toGravityFrame(midShoulder, groundDir);
  const gElbow = toGravityFrame(dom.elbow, groundDir);
  const gWrist = toGravityFrame(midWrist, groundDir);
  const gHip = toGravityFrame(midHip, groundDir);
  const gKnee = toGravityFrame(midKnee, groundDir);
  const gAnkle = toGravityFrame(midAnkle, groundDir);
  const gNose = toGravityFrame(lms[LM.NOSE], groundDir);
  const gEar = toGravityFrame(midEar, groundDir);

  const gLWrist = toGravityFrame(lms[LM.L_WRIST], groundDir);
  const gRWrist = toGravityFrame(lms[LM.R_WRIST], groundDir);
  const gLShoulder = toGravityFrame(lms[LM.L_SHOULDER], groundDir);
  const gRShoulder = toGravityFrame(lms[LM.R_SHOULDER], groundDir);

  const torsoLen = dist2D(midShoulder, midHip);
  const thighLen = dist2D(midHip, midKnee);
  const shinLen = dist2D(midKnee, midAnkle);
  const apparentBodyLen = Math.max(0.22, torsoLen + thighLen + shinLen);
  const normToCm = userHeightCm / (apparentBodyLen * 1.15);

  const leftElbow = angle3Pt(lms[LM.L_SHOULDER], lms[LM.L_ELBOW], lms[LM.L_WRIST]);
  const rightElbow = angle3Pt(lms[LM.R_SHOULDER], lms[LM.R_ELBOW], lms[LM.R_WRIST]);
  const leftShoulder = angle3Pt(lms[LM.L_HIP], lms[LM.L_SHOULDER], lms[LM.L_ELBOW]);
  const rightShoulder = angle3Pt(lms[LM.R_HIP], lms[LM.R_SHOULDER], lms[LM.R_ELBOW]);
  const leftHip = angle3Pt(lms[LM.L_SHOULDER], lms[LM.L_HIP], lms[LM.L_KNEE]);
  const rightHip = angle3Pt(lms[LM.R_SHOULDER], lms[LM.R_HIP], lms[LM.R_KNEE]);
  const leftKnee = angle3Pt(lms[LM.L_HIP], lms[LM.L_KNEE], lms[LM.L_ANKLE]);
  const rightKnee = angle3Pt(lms[LM.R_HIP], lms[LM.R_KNEE], lms[LM.R_ANKLE]);

  const elbowAngle = angle3Pt(dom.shoulder, dom.elbow, dom.wrist);
  const shoulderAngle = angle3Pt(dom.hip, dom.shoulder, dom.elbow);
  const hipAngle = angle3Pt(dom.shoulder, dom.hip, dom.knee);
  const kneeAngle = angle3Pt(dom.hip, dom.knee, dom.ankle);
  const bodyLineAngle = angle3Pt(midShoulder, midHip, midAnkle);

  const ankleSpreadCm = dist2D(lms[LM.L_ANKLE], lms[LM.R_ANKLE]) * normToCm;
  const kneeSpreadCm = dist2D(lms[LM.L_KNEE], lms[LM.R_KNEE]) * normToCm;
  const wristSpreadCm = dist2D(lms[LM.L_WRIST], lms[LM.R_WRIST]) * normToCm;

  const dxTrunk = gShoulder.gx - gHip.gx;
  const dyTrunk = gShoulder.gy - gHip.gy;
  const trunkPitchDeg = (Math.atan2(dyTrunk, Math.abs(dxTrunk) + 1e-5) * 180) / Math.PI;

  const shoulderLeanCm = Math.abs(gShoulder.gx - gWrist.gx) * normToCm;
  const wristHeightDiffCm = Math.abs(gLWrist.gy - gRWrist.gy) * normToCm;
  const shoulderHeightDiffCm = Math.abs(gLShoulder.gy - gRShoulder.gy) * normToCm;

  // Support arm = lower wrist in gravity frame (for Handstand / OAHS / Shoulder tap)
  const leftIsLower = gLWrist.gy <= gRWrist.gy;
  const supportWristG = leftIsLower ? gLWrist : gRWrist;
  const supportArmElbow = leftIsLower ? leftElbow : rightElbow;
  const supportArmShoulder = leftIsLower ? leftShoulder : rightShoulder;
  const supportSide = leftIsLower ? "left" : "right";

  const com = computeCenterOfMass(lms);
  const gCom = toGravityFrame(com, groundDir);

  const comLateralShiftCm = (gCom.gx - gWrist.gx) * normToCm;
  const comLateralShiftAbsCm = Math.abs(comLateralShiftCm);
  const comToSupportWristCm = Math.abs(gCom.gx - supportWristG.gx) * normToCm;
  const earShoulderDistCm = Math.abs(gShoulder.gy - gEar.gy) * normToCm;

  return {
    domSide: dom.side,
    supportSide,
    normToCm,
    angles: {
      elbow: elbowAngle,
      shoulder: shoulderAngle,
      hip: hipAngle,
      knee: kneeAngle,
      bodyLine: bodyLineAngle,
      trunkPitch: trunkPitchDeg,
      leftElbow,
      rightElbow,
      leftShoulder,
      rightShoulder,
      leftHip,
      rightHip,
      leftKnee,
      rightKnee,
      supportArmElbow,
      supportArmShoulder
    },
    heights: {
      shoulder: gShoulder.gy,
      elbow: gElbow.gy,
      wrist: gWrist.gy,
      leftWrist: gLWrist.gy,
      rightWrist: gRWrist.gy,
      hip: gHip.gy,
      knee: gKnee.gy,
      ankle: gAnkle.gy,
      nose: gNose.gy,
      ear: gEar.gy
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
      wristSpread: wristSpreadCm,
      wristHeightDiff: wristHeightDiffCm,
      shoulderHeightDiff: shoulderHeightDiffCm,
      shoulderLean: shoulderLeanCm,
      shoulderAboveWrist: (gShoulder.gy - gWrist.gy) * normToCm,
      hipAboveShoulder: (gHip.gy - gShoulder.gy) * normToCm,
      hipSagFromLine: computeHipDeviationCm(gShoulder, gHip, gAnkle, normToCm),
      comLateralShift: comLateralShiftCm,
      comLateralShiftAbs: comLateralShiftAbsCm,
      comToSupportWrist: comToSupportWristCm,
      earShoulderDist: earShoulderDistCm
    },
    com,
    gCom
  };
}

function computeHipDeviationCm(gS, gH, gA, normToCm) {
  const vx = gA.gx - gS.gx;
  const vy = gA.gy - gS.gy;
  const len = Math.hypot(vx, vy);
  if (len < 1e-5) return 0;
  const cross = vx * (gH.gy - gS.gy) - vy * (gH.gx - gS.gx);
  return (cross / len) * normToCm;
}
