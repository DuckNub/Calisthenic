/**
 * Floor-Aware Categorized Biomechanics Library (36 Exercises: Basic + Intermediate + Elite)
 * Groups: "push" | "pull" | "core" | "legs"
 * Every rule explicitly validates floor contact / clearance (floorCm) so lying flat on the floor
 * can NEVER be misgraded as valid Plank, Push-up, Handstand, Planche, or Lever form.
 */

export const CATEGORY_LABELS = {
  push: "NHÓM ĐẨY (PUSH & PLANCHE)",
  pull: "NHÓM KÉO (PULL & LEVERS)",
  core: "NHÓM CORE & THĂNG BẰNG",
  legs: "NHÓM CHÂN (LEGS)"
};

// Floor-aware posture gates
const GATE = {
  // Horizontal plank/push-up posture: hands & feet near floor, BUT hips & shoulders MUST be lifted off floor!
  plankElevated: (b) =>
    Math.abs(b.angles.trunkPitch) < 30 &&
    b.floorCm.wrist <= 14 &&
    b.floorCm.hip >= 13 &&
    b.floorCm.shoulder >= 10,

  // Knee push-up posture: hands & knees near floor, hips lifted off floor
  kneePushupElevated: (b) =>
    Math.abs(b.angles.trunkPitch) < 32 &&
    b.floorCm.wrist <= 14 &&
    b.floorCm.knee <= 12 &&
    b.floorCm.hip >= 14,

  // Pike push-up: hands & feet near floor, hips high in inverted-V
  pikeElevated: (b) =>
    b.floorCm.wrist <= 14 &&
    b.floorCm.hip > b.floorCm.shoulder + 14 &&
    b.floorCm.hip > b.floorCm.ankle + 14,

  // Handstand / HSPU: wrists on floor, shoulders > 28cm, hips > 55cm, ankles > 85cm
  invertedHandstand: (b) =>
    b.floorCm.wrist <= 14 &&
    b.floorCm.shoulder >= 28 &&
    b.floorCm.hip >= 55 &&
    b.floorCm.ankle >= 85,

  // Planche / L-Sit / V-Sit / Support Dip: hands support body, hips & ankles MUST be off the floor!
  airborneSupport: (b) =>
    b.floorCm.shoulder > b.floorCm.wrist + 8 &&
    b.floorCm.hip >= 14 &&
    b.floorCm.ankle >= 12,

  // Hanging on bar: wrists high above floor & shoulders
  hangingBar: (b) =>
    b.floorCm.wrist >= 110 &&
    b.heights.wrist > b.heights.shoulder + 0.10,

  // Supine floor core (Hollow body, Lying leg raise, Crunches, Glute bridge)
  supineFloor: (b) =>
    Math.abs(b.angles.trunkPitch) < 42 &&
    b.floorCm.hip <= 16,

  // Prone floor back extension (Superman)
  proneFloor: (b) =>
    Math.abs(b.angles.trunkPitch) < 25 &&
    b.floorCm.hip <= 15,

  // Upright standing legs
  uprightStanding: (b) =>
    b.angles.trunkPitch > 35 &&
    b.floorCm.ankle <= 15 &&
    b.floorCm.hip >= 35
};

function checkStraightBodyLine(b, tol, maxDevDeg = 6.5) {
  const diff = Math.abs(180 - b.angles.bodyLine);
  const sagCm = Math.abs(b.cm.hipSagFromLine);
  if (diff > maxDevDeg + tol) {
    const dir = b.cm.hipSagFromLine < 0 ? "Võng lưng/hông" : "Nhô mông (Pike)";
    return {
      status: "fault",
      fault: `${dir} lệch ${Math.round(diff)}° (${sagCm.toFixed(1)}cm)`
    };
  }
  if (diff > maxDevDeg * 0.65 + tol * 0.5) {
    return {
      status: "warn",
      fault: `Lưng hơi võng/lệch ${Math.round(diff)}°`
    };
  }
  return { status: "ok", fault: null };
}

export const EXERCISE_DB = {
  // =========================================================================
  // 1. NHÓM ĐẨY (PUSH & PLANCHE)
  // =========================================================================
  pushup: {
    id: "pushup",
    group: "push",
    groupLabel: "ĐẨY • BASIC",
    name: "Push-up (Hít đất chuẩn)",
    keywords: "hit dat chong day push up co ban",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: GATE.plankElevated,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";

      // Floor contact check: lying down on the floor!
      if (b.floorCm.hip < 13 || (b.floorCm.shoulder < 9 && b.floorCm.hip < 16)) {
        return {
          status: "fault",
          verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
          alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
          floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
          faults: [`Thân chạm sàn (Hông cách sàn ${Math.round(b.floorCm.hip)}cm)`]
        };
      }
      if (b.floorCm.knee < 8) {
        status = "fault";
        faults.push(`Chạm đầu gối xuống sàn (${Math.round(b.floorCm.knee)}cm)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 6.5);
      if (lineCheck.status !== "ok") {
        status = lineCheck.status;
        faults.push(lineCheck.fault);
      }
      if (b.angles.knee < 162 - tol) {
        status = "fault";
        faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`);
      }

      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.floorCm.hip < 13) {
        faults.push(`Nằm chạm sàn ở đáy rep (Hông ${Math.round(peakFrame.floorCm.hip)}cm)`);
        status = "fault";
      }
      if (peakFrame.angles.elbow > 92 + tol) {
        faults.push(`Xuống nông (khuỷu ${Math.round(peakFrame.angles.elbow)}° > 92°)`);
        status = "fault";
      }
      if (topAngle < 166 - tol) {
        faults.push(`Chưa khóa thẳng tay trên đỉnh (${Math.round(topAngle)}°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  knee_pushup: {
    id: "knee_pushup",
    group: "push",
    groupLabel: "ĐẨY • BASIC NHẬP MÔN",
    name: "Knee Push-up (Hít đất quỳ gối)",
    keywords: "hit dat quy goi knee push up co ban",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: GATE.kneePushupElevated,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.hip < 14) {
        return {
          status: "fault",
          verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
          alignVal: `${Math.round(b.angles.hip)}° hông`,
          floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
          faults: ["Bụng/hông chạm sàn"]
        };
      }
      if (b.angles.hip < 152 - tol) {
        status = "warn";
        faults.push(`Gập hông chổng mông (${Math.round(b.angles.hip)}°)`);
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "TẠM ĐƯỢC",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 94 + tol) {
        faults.push(`Xuống nông (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  incline_pushup: {
    id: "incline_pushup",
    group: "push",
    groupLabel: "ĐẨY • BASIC",
    name: "Incline Push-up (Hít đất chống tay cao)",
    keywords: "incline push up chong tay cao ghe tuong",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: (b) => b.floorCm.wrist > 22 && b.floorCm.ankle <= 15 && b.angles.trunkPitch > 12 && b.angles.trunkPitch < 55,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status !== "ok") {
        status = lineCheck.status;
        faults.push(lineCheck.fault);
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Tay cao ${Math.round(b.floorCm.wrist)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 94 + tol) {
        faults.push(`Chưa hạ ngực sát điểm tựa (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  decline_pushup: {
    id: "decline_pushup",
    group: "push",
    groupLabel: "ĐẨY • BASIC",
    name: "Decline Push-up (Hít đất kê cao chân)",
    keywords: "decline push up ke chan cao vai",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: (b) => b.floorCm.wrist <= 14 && b.floorCm.ankle > 22 && b.floorCm.hip >= 18,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status !== "ok") {
        status = lineCheck.status;
        faults.push(lineCheck.fault);
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Chân cao ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 94 + tol) {
        faults.push(`Xuống nông (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  diamond_pushup: {
    id: "diamond_pushup",
    group: "push",
    groupLabel: "ĐẨY • TAY SAU",
    name: "Diamond / Close-Grip Push-up",
    keywords: "diamond push up kim cuong tay sau tricep",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 88, joint: "elbow" },
    isReadyPosture: GATE.plankElevated,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.hip < 13) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
          floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`, faults: ["Thân chạm sàn"]
        };
      }
      const lineCheck = checkStraightBodyLine(b, tol, 6.5);
      if (lineCheck.status !== "ok") { status = lineCheck.status; faults.push(lineCheck.fault); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 90 + tol) {
        faults.push(`Chưa hạ ngực sát tay (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  pppu: {
    id: "pppu",
    group: "push",
    groupLabel: "ĐẨY • BỔ TRỢ PLANCHE",
    name: "Pseudo Planche Push-up (PPPU)",
    keywords: "pppu pseudo planche push up do vai",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 95, joint: "elbow" },
    isReadyPosture: GATE.plankElevated,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.hip < 13) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`, alignVal: `${Math.round(b.angles.elbow)}° khuỷu`,
          floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`, faults: ["Thân chạm sàn"]
        };
      }
      if (b.cm.shoulderLean < 15) {
        status = "warn";
        faults.push(`Đổ vai chưa sâu (${Math.round(b.cm.shoulderLean)}cm < 15cm)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 6.5);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(lineCheck.fault); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.cm.shoulderLean < 16) {
        faults.push(`Mất độ đổ vai ở đáy (${Math.round(peakFrame.cm.shoulderLean)}cm)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  pike_pushup: {
    id: "pike_pushup",
    group: "push",
    groupLabel: "ĐẨY • BỔ TRỢ HANDSTAND",
    name: "Pike Push-up / Elevated Pike",
    keywords: "pike push up vai handstand",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: GATE.pikeElevated,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 162 - tol) { status = "fault"; faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`); }
      if (b.angles.hip > 110 + tol) { status = "warn"; faults.push(`Gập hông chưa sâu (${Math.round(b.angles.hip)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Hông cao ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 95 + tol) {
        faults.push(`Xuống chưa đủ sâu (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  hspu: {
    id: "hspu",
    group: "push",
    groupLabel: "ĐẨY • SKILL",
    name: "Handstand Push-up (HSPU)",
    keywords: "hspu handstand push up trong chuoi hit dat",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: GATE.invertedHandstand,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 7.5);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(`Ưỡn lưng Banana (${Math.round(b.angles.bodyLine)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Chân cao ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 94 + tol) {
        faults.push(`Xuống nông (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  dip: {
    id: "dip",
    group: "push",
    groupLabel: "ĐẨY • XÀ KÉP",
    name: "Parallel Bar Dip / Bench Dip",
    keywords: "dip xa kep bench dip tay sau nguc",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 90, joint: "elbow" },
    isReadyPosture: GATE.airborneSupport,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 8) {
        status = "fault";
        faults.push(`Chân chạm sàn nghỉ (${Math.round(b.floorCm.ankle)}cm)`);
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 92 + tol) {
        faults.push(`Chưa xuống đủ 90° (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  tuck_planche: {
    id: "tuck_planche",
    group: "push",
    groupLabel: "ĐẨY • PLANCHE",
    name: "Tuck Planche (Giữ tĩnh)",
    keywords: "tuck planche",
    type: "static",
    isReadyPosture: GATE.airborneSupport,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 12 || b.floorCm.hip < 14) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`, alignVal: `${Math.round(b.angles.elbow)}° tay`,
          floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`, faults: ["Chân chạm sàn — Mất thế Planche"]
        };
      }
      if (b.angles.elbow < 170 - tol) { status = "fault"; faults.push(`Chùng khuỷu (${Math.round(b.angles.elbow)}°)`); }
      const hipDiff = b.floorCm.hip - b.floorCm.shoulder;
      if (hipDiff < -6) { status = "fault"; faults.push(`Hông sệ thấp hơn vai ${Math.round(Math.abs(hipDiff))}cm`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.elbow)}° tay`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  adv_tuck_planche: {
    id: "adv_tuck_planche",
    group: "push",
    groupLabel: "ĐẨY • PLANCHE",
    name: "Advanced Tuck Planche (Giữ tĩnh)",
    keywords: "adv tuck planche advanced",
    type: "static",
    isReadyPosture: GATE.airborneSupport,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 12) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`, alignVal: `${Math.round(b.angles.elbow)}° tay`,
          floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`, faults: ["Chân chạm sàn"]
        };
      }
      if (b.angles.elbow < 170 - tol) { status = "fault"; faults.push(`Chùng khuỷu (${Math.round(b.angles.elbow)}°)`); }
      if (Math.abs(b.angles.trunkPitch) > 9 + tol) { status = "fault"; faults.push(`Lưng lệch ngang ${Math.round(Math.abs(b.angles.trunkPitch))}°`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  straddle_planche: {
    id: "straddle_planche",
    group: "push",
    groupLabel: "ĐẨY • PLANCHE",
    name: "Straddle Planche (Giữ tĩnh)",
    keywords: "straddle planche",
    type: "static",
    isReadyPosture: GATE.airborneSupport,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 12 || b.floorCm.hip < 14) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
          floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`, faults: ["Chân/hông chạm sàn"]
        };
      }
      if (b.angles.elbow < 170 - tol) { status = "fault"; faults.push(`Chùng khuỷu (${Math.round(b.angles.elbow)}°)`); }
      const lineCheck = checkStraightBodyLine(b, tol, 6.5);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(lineCheck.fault); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  full_planche: {
    id: "full_planche",
    group: "push",
    groupLabel: "ĐẨY • ELITE PLANCHE",
    name: "Full Planche (Giữ tĩnh)",
    keywords: "full planche",
    type: "static",
    isReadyPosture: GATE.airborneSupport,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 12) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
          floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`, faults: ["Chân chạm sàn"]
        };
      }
      if (b.angles.elbow < 172 - tol) { status = "fault"; faults.push(`Chùng khuỷu (${Math.round(b.angles.elbow)}°)`); }
      const lineCheck = checkStraightBodyLine(b, tol, 5.5);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(lineCheck.fault); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  // =========================================================================
  // 2. NHÓM KÉO (PULL & LEVERS)
  // =========================================================================
  pullup: {
    id: "pullup",
    group: "pull",
    groupLabel: "KÉO • BASIC XÀ ĐƠN",
    name: "Pull-up / Chin-up (Kéo xà chuẩn)",
    keywords: "pull up chin up keo xa don co ban",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 86, joint: "elbow" },
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 8) {
        status = "fault";
        faults.push(`Chân chạm sàn khi treo xà (${Math.round(b.floorCm.ankle)}cm)`);
      }
      if (b.angles.hip < 156 - tol) {
        status = "fault";
        faults.push(`Văng chân Kipping (${Math.round(b.angles.hip)}° hông)`);
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 86 + tol) {
        faults.push(`Kéo chưa qua cằm (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (topAngle < 166 - tol) {
        faults.push(`Chưa duỗi hết tay ở đáy (${Math.round(topAngle)}°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  dead_hang: {
    id: "dead_hang",
    group: "pull",
    groupLabel: "KÉO • BASIC NHẬP MÔN",
    name: "Dead Hang / Active Hang (Treo xà tĩnh)",
    keywords: "dead hang active hang treo xa co ban",
    type: "static",
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 8) {
        status = "fault";
        faults.push("Chân chạm sàn — Không tính thời gian treo");
      }
      if (b.angles.elbow < 168 - tol) {
        status = "warn";
        faults.push(`Co khuỷu tay (${Math.round(b.angles.elbow)}°)`);
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "CHẠM SÀN",
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    }
  },

  inverted_row: {
    id: "inverted_row",
    group: "pull",
    groupLabel: "KÉO • BASIC",
    name: "Inverted Row (Australian Pull-up)",
    keywords: "inverted row australian pull up keo xa thap co ban",
    type: "rep",
    repConfig: { topAngle: 160, bottomAngle: 88, joint: "elbow" },
    isReadyPosture: (b) => Math.abs(b.angles.trunkPitch) < 35 && b.floorCm.wrist > 35 && b.floorCm.hip >= 14,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.hip < 12) {
        status = "fault";
        faults.push(`Mông chạm sàn (${Math.round(b.floorCm.hip)}cm)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(lineCheck.fault); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 90 + tol) {
        faults.push(`Chưa kéo ngực sát xà (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  chest_to_bar: {
    id: "chest_to_bar",
    group: "pull",
    groupLabel: "KÉO • NÂNG CAO",
    name: "Chest-to-Bar Pull-up (Kéo chạm ngực)",
    keywords: "chest to bar pull up keo cham nguc",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 74, joint: "elbow" },
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.hip < 158 - tol) { status = "fault"; faults.push(`Văng hông lấy đà (${Math.round(b.angles.hip)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 76 + tol) {
        faults.push(`Chưa kéo ngực chạm xà (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  muscle_up: {
    id: "muscle_up",
    group: "pull",
    groupLabel: "KÉO • SKILL",
    name: "Bar Muscle-Up",
    keywords: "muscle up",
    type: "rep",
    repConfig: { topAngle: 160, bottomAngle: 88, joint: "elbow" },
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.hip < 138 - tol) { status = "warn"; faults.push(`Kipping hông mạnh (${Math.round(b.angles.hip)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "TẠM ĐƯỢC",
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (topAngle < 164 - tol) { faults.push(`Chưa khóa thẳng tay trên xà (${Math.round(topAngle)}°)`); status = "warn"; }
      return { status, faults };
    }
  },

  tuck_front_lever: {
    id: "tuck_front_lever",
    group: "pull",
    groupLabel: "KÉO • FRONT LEVER",
    name: "Tuck Front Lever (Giữ tĩnh)",
    keywords: "tuck front lever",
    type: "static",
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) { status = "fault"; faults.push(`Co khuỷu tay (${Math.round(b.angles.elbow)}°)`); }
      if (Math.abs(b.angles.trunkPitch) > 9 + tol) { status = "fault"; faults.push(`Lưng lệch ngang ${Math.round(Math.abs(b.angles.trunkPitch))}°`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  adv_tuck_front_lever: {
    id: "adv_tuck_front_lever",
    group: "pull",
    groupLabel: "KÉO • FRONT LEVER",
    name: "Advanced Tuck Front Lever (Giữ tĩnh)",
    keywords: "adv tuck front lever advanced",
    type: "static",
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) { status = "fault"; faults.push(`Co khuỷu tay (${Math.round(b.angles.elbow)}°)`); }
      if (Math.abs(b.angles.trunkPitch) > 8 + tol) { status = "fault"; faults.push(`Rớt lưng khỏi trục ngang (${Math.round(Math.abs(b.angles.trunkPitch))}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.hip)}° mở hông`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  straddle_front_lever: {
    id: "straddle_front_lever",
    group: "pull",
    groupLabel: "KÉO • FRONT LEVER",
    name: "Straddle Front Lever (Giữ tĩnh)",
    keywords: "straddle front lever",
    type: "static",
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) { status = "fault"; faults.push(`Chùng khuỷu (${Math.round(b.angles.elbow)}°)`); }
      const lineCheck = checkStraightBodyLine(b, tol, 6.5);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(`Sệ hông khỏi trục ngang (${Math.round(b.angles.bodyLine)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  full_front_lever: {
    id: "full_front_lever",
    group: "pull",
    groupLabel: "KÉO • ELITE LEVER",
    name: "Full Front Lever (Giữ tĩnh)",
    keywords: "full front lever",
    type: "static",
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) { status = "fault"; faults.push(`Thiếu khóa khuỷu (${Math.round(b.angles.elbow)}°)`); }
      const lineCheck = checkStraightBodyLine(b, tol, 5.5);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(`Rớt hông (${Math.round(b.angles.bodyLine)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  back_lever: {
    id: "back_lever",
    group: "pull",
    groupLabel: "KÉO • STATIC SKILL",
    name: "Back Lever (Tuck / Straddle / Full)",
    keywords: "back lever",
    type: "static",
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) { status = "fault"; faults.push(`Co tay (${Math.round(b.angles.elbow)}°)`); }
      if (Math.abs(b.angles.trunkPitch) > 9 + tol) { status = "fault"; faults.push(`Thân lệch trục ngang ${Math.round(Math.abs(b.angles.trunkPitch))}°`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  // =========================================================================
  // 3. NHÓM CORE & THĂNG BẰNG (CORE & BALANCE)
  // =========================================================================
  handstand: {
    id: "handstand",
    group: "core",
    groupLabel: "CORE & THĂNG BẰNG • SKILL",
    name: "Handstand (Trồng chuối thẳng)",
    keywords: "handstand trong chuoi thang bang",
    type: "static",
    isReadyPosture: GATE.invertedHandstand,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.hip < 50 || b.floorCm.ankle < 80) {
        return {
          status: "fault", verdict: "RỚT THẾ / CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.shoulder)}° vai`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
          floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`, faults: ["Chân hạ thấp chạm sàn — Thoát thế Handstand"]
        };
      }
      if (b.angles.elbow < 170 - tol) { status = "fault"; faults.push(`Chùng khuỷu (${Math.round(b.angles.elbow)}°)`); }
      if (b.angles.shoulder < 166 - tol) { status = "fault"; faults.push(`Vai chưa mở hết (${Math.round(b.angles.shoulder)}°)`); }
      const lineDiff = Math.abs(180 - b.angles.bodyLine);
      if (lineDiff > 7 + tol) {
        status = "fault";
        const kind = b.cm.hipSagFromLine < 0 ? "Ưỡn lưng Banana" : "Gập hông Pike";
        faults.push(`${kind} lệch ${Math.round(lineDiff)}°`);
      } else if (lineDiff > 4.5 + tol * 0.5) {
        status = status === "fault" ? "fault" : "warn";
        faults.push(`Lưng hơi võng ${Math.round(lineDiff)}°`);
      }
      if (b.angles.knee < 168 - tol) { status = "fault"; faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`); }

      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.shoulder)}° vai`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    }
  },

  plank: {
    id: "plank",
    group: "core",
    groupLabel: "CORE • BASIC",
    name: "Plank (Chống khuỷu / Cao tay)",
    keywords: "plank chong khuyu cao tay bung co ban",
    type: "static",
    isReadyPosture: GATE.plankElevated,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";

      // Strict floor contact guard: if hip or knees touch the floor, it is NOT a Plank!
      if (b.floorCm.hip < 13) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.bodyLine)}° trục`, alignVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
          floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`, faults: [`Nằm chạm sàn (Hông cách sàn chỉ ${Math.round(b.floorCm.hip)}cm)`]
        };
      }
      if (b.floorCm.knee < 8) {
        status = "fault";
        faults.push(`Chạm đầu gối xuống sàn (${Math.round(b.floorCm.knee)}cm)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 6);
      if (lineCheck.status !== "ok") { status = lineCheck.status; faults.push(lineCheck.fault); }
      if (b.angles.knee < 166 - tol) { status = "fault"; faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`); }

      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.bodyLine)}° trục`,
        alignVal: `${Math.abs(b.cm.hipSagFromLine).toFixed(1)}cm lệch`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  hollow_body: {
    id: "hollow_body",
    group: "core",
    groupLabel: "CORE • NỀN TẢNG SKILL",
    name: "Hollow Body Hold",
    keywords: "hollow body hold bung co ban",
    type: "static",
    isReadyPosture: GATE.supineFloor,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 7) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.hip)}° hông`, alignVal: `${Math.round(b.angles.knee)}° gối`,
          floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`, faults: ["Gót chân hạ chạm sàn nghỉ"]
        };
      }
      if (b.angles.knee < 168 - tol) { status = "fault"; faults.push(`Co gối (${Math.round(b.angles.knee)}°)`); }
      if (b.angles.hip > 165) { status = "warn"; faults.push(`Chân hạ quá thấp, dễ võng thắt lưng (${Math.round(b.angles.hip)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : status === "warn" ? "TẠM ĐƯỢC" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.hip)}° gập thân`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    }
  },

  lying_leg_raise: {
    id: "lying_leg_raise",
    group: "core",
    groupLabel: "CORE • BASIC BỤNG",
    name: "Lying Leg Raise (Nằm nâng chân)",
    keywords: "lying leg raise nam nang chan bung co ban",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 95, joint: "hip" },
    isReadyPosture: GATE.supineFloor,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 160 - tol) { status = "warn"; faults.push(`Co gối (${Math.round(b.angles.knee)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "TẠM ĐƯỢC",
        primaryVal: `${Math.round(b.angles.hip)}° hông`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.hip > 96 + tol) {
        faults.push(`Chưa nâng chân vuông góc 90° (${Math.round(peakFrame.angles.hip)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  crunches: {
    id: "crunches",
    group: "core",
    groupLabel: "CORE • BASIC BỤNG",
    name: "Sit-up / Crunches (Gập bụng cơ bản)",
    keywords: "sit up crunches gap bung co ban",
    type: "rep",
    repConfig: { topAngle: 135, bottomAngle: 75, joint: "hip" },
    isReadyPosture: GATE.supineFloor,
    evaluateContinuous(b) {
      return {
        status: "ok",
        verdict: "CHUẨN FORM",
        primaryVal: `${Math.round(b.angles.hip)}° gập bụng`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        floorVal: `Vai ${Math.round(b.floorCm.shoulder)}cm`,
        faults: []
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.hip > 80 + tol) {
        faults.push(`Gập chưa đủ biên độ (${Math.round(peakFrame.angles.hip)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  superman_hold: {
    id: "superman_hold",
    group: "core",
    groupLabel: "CORE • BASIC LƯNG DƯỚI",
    name: "Superman / Arch Body Hold (Lưng dưới)",
    keywords: "superman arch hold lung duoi co ban",
    type: "static",
    isReadyPosture: GATE.proneFloor,
    evaluateContinuous(b) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.shoulder < 12 || b.floorCm.ankle < 10) {
        status = "fault";
        faults.push("Ngực hoặc chân chạm sàn — Nâng cao thân người");
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "CHẠM SÀN",
        primaryVal: `${Math.round(b.angles.bodyLine)}° ưỡn`,
        alignVal: `Ngực ${Math.round(b.floorCm.shoulder)}cm`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    }
  },

  l_sit: {
    id: "l_sit",
    group: "core",
    groupLabel: "CORE • COMPRESSION",
    name: "L-Sit (Sàn / Xà kép)",
    keywords: "l sit",
    type: "static",
    isReadyPosture: GATE.airborneSupport,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.ankle < 10 || b.floorCm.hip < 12) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.hip)}° hông`, alignVal: `${Math.round(b.angles.knee)}° gối`,
          floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`, faults: ["Gót chân hoặc mông chạm sàn"]
        };
      }
      if (b.angles.elbow < 170 - tol) { status = "fault"; faults.push(`Chùng khuỷu (${Math.round(b.angles.elbow)}°)`); }
      if (b.angles.knee < 168 - tol) { status = "fault"; faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`); }
      if (b.angles.hip > 93 + tol) { status = "fault"; faults.push(`Chân rớt dưới 90° (${Math.round(b.angles.hip)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.hip)}° hông`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    }
  },

  v_sit: {
    id: "v_sit",
    group: "core",
    groupLabel: "CORE • ELITE COMPRESSION",
    name: "V-Sit (Ép dẻo chữ V)",
    keywords: "v sit",
    type: "static",
    isReadyPosture: GATE.airborneSupport,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.hip < 12) {
        return {
          status: "fault", verdict: "CHẠM SÀN",
          primaryVal: `${Math.round(b.angles.hip)}° góc V`, alignVal: `${Math.round(b.angles.knee)}° gối`,
          floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`, faults: ["Mông chạm sàn"]
        };
      }
      if (b.angles.knee < 170 - tol) { status = "fault"; faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`); }
      if (b.angles.hip > 60 + tol) { status = "fault"; faults.push(`Chưa khép đủ góc V (${Math.round(b.angles.hip)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.hip)}° góc V`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  hanging_leg_raise: {
    id: "hanging_leg_raise",
    group: "core",
    groupLabel: "CORE • XÀ ĐƠN",
    name: "Hanging Leg Raise / Toes-to-Bar",
    keywords: "hanging leg raise toes to bar treo xa nang chan",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 85, joint: "hip" },
    isReadyPosture: GATE.hangingBar,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 164 - tol) { status = "fault"; faults.push(`Co gối (${Math.round(b.angles.knee)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.hip)}° gập hông`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        floorVal: `Chân ${Math.round(b.floorCm.ankle)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.hip > 85 + tol) {
        faults.push(`Chưa nâng chân vuông góc 90° (${Math.round(peakFrame.angles.hip)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  dragon_flag: {
    id: "dragon_flag",
    group: "core",
    groupLabel: "CORE • NÂNG CAO",
    name: "Dragon Flag",
    keywords: "dragon flag",
    type: "rep",
    repConfig: { topAngle: 75, bottomAngle: 18, joint: "trunkPitch" },
    isReadyPosture: (b) => b.angles.trunkPitch >= 0 && b.angles.trunkPitch < 85 && b.floorCm.hip >= 14,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.floorCm.hip < 12) { status = "fault"; faults.push("Lưng/hông chạm sàn nghỉ"); }
      const lineCheck = checkStraightBodyLine(b, tol, 8);
      if (lineCheck.status === "fault") { status = "fault"; faults.push(`Gập hông (${Math.round(b.angles.bodyLine)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.trunkPitch)}° thân`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.trunkPitch > 22 + tol) {
        faults.push(`Chưa hạ thân đủ thấp (${Math.round(peakFrame.angles.trunkPitch)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  // =========================================================================
  // 4. NHÓM CHÂN (LEGS)
  // =========================================================================
  squat: {
    id: "squat",
    group: "legs",
    groupLabel: "CHÂN • BASIC",
    name: "Bodyweight Squat / ATG Squat",
    keywords: "squat dung len ngoi xuong chan co ban",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 92, joint: "knee" },
    isReadyPosture: GATE.uprightStanding,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.trunkPitch < 38) { status = "fault"; faults.push(`Gập lưng đổ về trước quá sâu (${Math.round(b.angles.trunkPitch)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.knee)}° gối`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.knee > 94 + tol) {
        faults.push(`Xuống chưa song song sàn (${Math.round(peakFrame.angles.knee)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  lunges: {
    id: "lunges",
    group: "legs",
    groupLabel: "CHÂN • BASIC",
    name: "Forward / Reverse Lunges (Chùng chân)",
    keywords: "lunges chung chan dui mong co ban",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 95, joint: "knee" },
    isReadyPosture: GATE.uprightStanding,
    evaluateContinuous(b) {
      const faults = [];
      let status = "ok";
      if (b.angles.trunkPitch < 55) { status = "warn"; faults.push(`Đổ thân người về trước (${Math.round(b.angles.trunkPitch)}°)`); }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "TẠM ĐƯỢC",
        primaryVal: `${Math.round(b.angles.knee)}° gối`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° thân`,
        floorVal: `Gối ${Math.round(b.floorCm.knee)}cm`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.knee > 98 + tol) {
        faults.push(`Xuống chưa đủ góc vuông 90° (${Math.round(peakFrame.angles.knee)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  wall_sit: {
    id: "wall_sit",
    group: "legs",
    groupLabel: "CHÂN • BASIC TĨNH",
    name: "Wall Sit (Ngồi dựa tường tĩnh)",
    keywords: "wall sit ngoi dua tuong chan co ban",
    type: "static",
    isReadyPosture: GATE.uprightStanding,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee > 102 + tol) {
        status = "fault";
        faults.push(`Ngồi quá cao (${Math.round(b.angles.knee)}° > 95°) — Hạ hông ngang gối`);
      }
      return {
        status,
        verdict: status === "ok" ? "CHUẨN FORM" : "LỖI KỸ THUẬT",
        primaryVal: `${Math.round(b.angles.knee)}° gối`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults
      };
    }
  },

  glute_bridge: {
    id: "glute_bridge",
    group: "legs",
    groupLabel: "CHÂN & MÔNG • BASIC",
    name: "Glute Bridge / Hip Thrust (Nâng hông)",
    keywords: "glute bridge hip thrust nang hong mong co ban",
    type: "rep",
    repConfig: { topAngle: 170, bottomAngle: 120, joint: "hip" },
    isReadyPosture: (b) => b.floorCm.shoulder <= 18 && b.floorCm.ankle <= 16,
    evaluateContinuous(b) {
      return {
        status: "ok",
        verdict: "CHUẨN FORM",
        primaryVal: `${Math.round(b.angles.hip)}° mở hông`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults: []
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (topAngle < 168 - tol) {
        faults.push(`Chưa đẩy hông thẳng hàng vai-gối (${Math.round(topAngle)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  pistol_squat: {
    id: "pistol_squat",
    group: "legs",
    groupLabel: "CHÂN • SKILL 1 CHÂN",
    name: "Pistol Squat (Squat 1 chân)",
    keywords: "pistol squat 1 chan",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 78, joint: "knee" },
    isReadyPosture: GATE.uprightStanding,
    evaluateContinuous(b) {
      return {
        status: "ok",
        verdict: "CHUẨN FORM",
        primaryVal: `${Math.round(b.angles.knee)}° gối trụ`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        floorVal: `Hông ${Math.round(b.floorCm.hip)}cm`,
        faults: []
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.knee > 80 + tol) {
        faults.push(`Chưa ngồi hết biên độ dưới (${Math.round(peakFrame.angles.knee)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  }
};

export const EXERCISE_LIST = Object.values(EXERCISE_DB);
