/**
 * Strict Scientific Biomechanics Library (Categorized: Push, Pull, Core, Legs)
 * Every exercise defines:
 * - categoryGroup: "push" | "pull" | "core" | "legs"
 * - isReadyPosture(b): checks whether user has entered the valid anatomical setup for THAT selected exercise
 * - evaluateContinuous(b, tol): runs EVERY SINGLE FRAME (0.03s) to catch micro-sagging, knee bend, elbow unlock, neck crane, or micro-sway
 * - evaluateRep(peakFrame, topLockoutAngle, tol): runs at rep completion for rep-based movements
 */

export const CATEGORY_LABELS = {
  push: "💪 NHÓM ĐẨY (PUSH & PLANCHE)",
  pull: "🔥 NHÓM KÉO (PULL & LEVERS)",
  core: "⚖️ NHÓM CORE & THĂNG BẰNG",
  legs: "🦵 NHÓM CHÂN (LEGS)"
};

// Reusable strict posture gates
const GATE = {
  inverted: (b) =>
    b.heights.ankle > b.heights.hip + 0.08 &&
    b.heights.hip > b.heights.shoulder + 0.06 &&
    b.heights.shoulder >= b.heights.wrist - 0.05,

  horizontalFloor: (b) =>
    Math.abs(b.angles.trunkPitch) < 32 &&
    b.heights.shoulder >= b.heights.wrist - 0.04,

  pikeFloor: (b) =>
    b.heights.hip > b.heights.shoulder + 0.09 &&
    b.heights.hip > b.heights.ankle + 0.09 &&
    b.heights.shoulder >= b.heights.wrist - 0.04,

  hanging: (b) =>
    b.heights.wrist > b.heights.shoulder + 0.12,

  supportOffGround: (b) =>
    b.heights.shoulder > b.heights.wrist + 0.04 &&
    b.heights.ankle > b.heights.wrist + 0.04,

  uprightStanding: (b) =>
    b.angles.trunkPitch > 35 &&
    b.heights.shoulder > b.heights.hip &&
    b.heights.hip > b.heights.ankle
};

// Reusable continuous body-line checker (catches even 6-7° hip sag or pike every frame)
function checkStraightBodyLine(b, tol, maxDevDeg = 7) {
  const diff = Math.abs(180 - b.angles.bodyLine);
  const sagCm = Math.abs(b.cm.hipSagFromLine);
  if (diff > maxDevDeg + tol) {
    const dir = b.cm.hipSagFromLine < 0 ? "Võng lưng/hông" : "Nhô mông (Pike)";
    return {
      status: "fault",
      fault: `${dir} lệch ${Math.round(diff)}° (${sagCm.toFixed(1)}cm)`
    };
  }
  if (diff > (maxDevDeg * 0.65) + tol * 0.5) {
    return {
      status: "warn",
      fault: `Trục thân hơi lệch ${Math.round(diff)}°`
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
    groupLabel: "ĐẨY • CƠ BẢN",
    name: "Push-up (Hít đất chuẩn)",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: GATE.horizontalFloor,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status !== "ok") {
        status = lineCheck.status;
        faults.push(lineCheck.fault);
      }
      if (b.angles.knee < 162 - tol) {
        status = "fault";
        faults.push(`Chùng đầu gối (${Math.round(b.angles.knee)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 92 + tol) {
        faults.push(`Xuống nông (khuỷu ${Math.round(peakFrame.angles.elbow)}° > 92°)`);
        status = "fault";
      }
      if (topAngle < 166 - tol) {
        faults.push(`Chưa khóa thẳng tay trên đỉnh (${Math.round(topAngle)}° < 166°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      const lineCheck = checkStraightBodyLine(peakFrame, tol, 7);
      if (lineCheck.status === "fault") {
        faults.push(lineCheck.fault);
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
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 88, joint: "elbow" },
    isReadyPosture: GATE.horizontalFloor,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 6.5);
      if (lineCheck.status !== "ok") {
        status = lineCheck.status;
        faults.push(lineCheck.fault);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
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
      if (topAngle < 168 - tol) {
        faults.push(`Thiếu khóa khuỷu trên đỉnh (${Math.round(topAngle)}°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  pppu: {
    id: "pppu",
    group: "push",
    groupLabel: "ĐẨY • BỔ TRỢ PLANCHE",
    name: "Pseudo Planche Push-up (PPPU)",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 95, joint: "elbow" },
    isReadyPosture: GATE.horizontalFloor,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.cm.shoulderLean < 15) {
        status = "warn";
        faults.push(`Đổ vai chưa đủ sâu (${Math.round(b.cm.shoulderLean)}cm < 15cm)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(lineCheck.fault);
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.cm.shoulderLean < 16) {
        faults.push(`Mất độ đổ vai ở điểm thấp nhất (${Math.round(peakFrame.cm.shoulderLean)}cm)`);
        status = "fault";
      }
      if (peakFrame.angles.elbow > 98 + tol) {
        faults.push(`Xuống nông (${Math.round(peakFrame.angles.elbow)}°)`);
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
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: GATE.pikeFloor,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 162 - tol) {
        status = "fault";
        faults.push(`Chùng gối (${Math.round(b.angles.knee)}° < 165°)`);
      }
      if (b.angles.hip > 112 + tol) {
        status = "warn";
        faults.push(`Góc gập hông quá mở (${Math.round(b.angles.hip)}°), giảm tải vai`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 95 + tol) {
        faults.push(`Chưa hạ sâu đầu xuống (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (topAngle < 166 - tol) {
        faults.push(`Chưa đẩy hết biên độ vai trên đỉnh (${Math.round(topAngle)}°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  hspu: {
    id: "hspu",
    group: "push",
    groupLabel: "ĐẨY • SKILL",
    name: "Handstand Push-up (HSPU)",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 92, joint: "elbow" },
    isReadyPosture: GATE.inverted,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 8);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(`Ưỡn lưng Banana khi đẩy (${Math.round(b.angles.bodyLine)}°)`);
      }
      if (b.angles.knee < 166 - tol) {
        status = "fault";
        faults.push(`Co gối (${Math.round(b.angles.knee)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 94 + tol) {
        faults.push(`Xuống chưa hết biên độ (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (topAngle < 168 - tol) {
        faults.push(`Chưa khóa thẳng tay trên đỉnh (${Math.round(topAngle)}°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  dip: {
    id: "dip",
    group: "push",
    groupLabel: "ĐẨY • XÀ KÉP",
    name: "Parallel Bar Dip / Ring Dip",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 90, joint: "elbow" },
    isReadyPosture: GATE.supportOffGround,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.hip < 148 - tol) {
        status = "warn";
        faults.push(`Đá chân / gập hông lấy đà (${Math.round(b.angles.hip)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 92 + tol) {
        faults.push(`Chưa xuống đủ góc 90° (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (topAngle < 168 - tol) {
        faults.push(`Chưa khóa thẳng tay trên xà (${Math.round(topAngle)}°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  tuck_planche: {
    id: "tuck_planche",
    group: "push",
    groupLabel: "ĐẨY • PLANCHE",
    name: "Tuck Planche (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.supportOffGround,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        status = "fault";
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}° < 170°)`);
      }
      const hipDiffCm = (b.heights.hip - b.heights.shoulder) * b.normToCm;
      if (hipDiffCm < -6) {
        status = "fault";
        faults.push(`Hông sệ thấp hơn vai ${Math.round(Math.abs(hipDiffCm))}cm`);
      } else if (hipDiffCm > 9) {
        status = status === "fault" ? "fault" : "warn";
        faults.push(`Hông nhô cao hơn vai ${Math.round(hipDiffCm)}cm`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.elbow)}° tay`,
        faults
      };
    }
  },

  adv_tuck_planche: {
    id: "adv_tuck_planche",
    group: "push",
    groupLabel: "ĐẨY • PLANCHE",
    name: "Advanced Tuck Planche (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.supportOffGround,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        status = "fault";
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
      }
      if (Math.abs(b.angles.trunkPitch) > 9 + tol) {
        status = "fault";
        faults.push(`Lưng chưa phẳng ngang (lệch ${Math.round(Math.abs(b.angles.trunkPitch))}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.hip)}° mở hông`,
        faults
      };
    }
  },

  straddle_planche: {
    id: "straddle_planche",
    group: "push",
    groupLabel: "ĐẨY • PLANCHE",
    name: "Straddle Planche (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.supportOffGround,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        status = "fault";
        faults.push(`Khuỷu tay cong (${Math.round(b.angles.elbow)}°)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(lineCheck.fault);
      }
      if (b.angles.knee < 166 - tol) {
        status = "fault";
        faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  full_planche: {
    id: "full_planche",
    group: "push",
    groupLabel: "ĐẨY • ELITE PLANCHE",
    name: "Full Planche (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.supportOffGround,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 172 - tol) {
        status = "fault";
        faults.push(`Thiếu khóa khuỷu (${Math.round(b.angles.elbow)}°)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 6);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(lineCheck.fault);
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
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
    groupLabel: "KÉO • XÀ ĐƠN",
    name: "Pull-up / Chin-up (Kéo xà chuẩn)",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 86, joint: "elbow" },
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.hip < 156 - tol) {
        status = "fault";
        faults.push(`Đá chân / văng người Kipping (${Math.round(b.angles.hip)}° hông)`);
      }
      if (b.angles.knee < 155 - tol) {
        status = status === "fault" ? "fault" : "warn";
        faults.push(`Co gập chân (${Math.round(b.angles.knee)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 86 + tol) {
        faults.push(`Kéo chưa qua cằm (${Math.round(peakFrame.angles.elbow)}° > 86°)`);
        status = "fault";
      }
      if (topAngle < 166 - tol) {
        faults.push(`Chưa duỗi hết tay ở đáy (${Math.round(topAngle)}° < 166°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  chest_to_bar: {
    id: "chest_to_bar",
    group: "pull",
    groupLabel: "KÉO • NÂNG CAO",
    name: "Chest-to-Bar Pull-up (Kéo chạm ngực)",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 74, joint: "elbow" },
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.hip < 158 - tol) {
        status = "fault";
        faults.push(`Văng hông lấy đà (${Math.round(b.angles.hip)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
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

  inverted_row: {
    id: "inverted_row",
    group: "pull",
    groupLabel: "KÉO • CƠ BẢN",
    name: "Inverted Row (Australian Pull-up)",
    type: "rep",
    repConfig: { topAngle: 160, bottomAngle: 88, joint: "elbow" },
    isReadyPosture: (b) => Math.abs(b.angles.trunkPitch) < 35 && b.heights.wrist > b.heights.shoulder + 0.05,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(lineCheck.fault);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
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

  muscle_up: {
    id: "muscle_up",
    group: "pull",
    groupLabel: "KÉO • DYNAMIC SKILL",
    name: "Bar Muscle-Up",
    type: "rep",
    repConfig: { topAngle: 160, bottomAngle: 88, joint: "elbow" },
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.hip < 138 - tol) {
        status = "warn";
        faults.push(`Vung chân Kipping mạnh (${Math.round(b.angles.hip)}° hông)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° khuỷu`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (topAngle < 164 - tol) {
        faults.push(`Chưa khóa thẳng tay trên xà (${Math.round(topAngle)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  tuck_front_lever: {
    id: "tuck_front_lever",
    group: "pull",
    groupLabel: "KÉO • FRONT LEVER",
    name: "Tuck Front Lever (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        status = "fault";
        faults.push(`Co khuỷu tay kéo ăn gian (${Math.round(b.angles.elbow)}° < 168°)`);
      }
      if (Math.abs(b.angles.trunkPitch) > 9 + tol) {
        status = "fault";
        faults.push(`Lưng chưa phẳng ngang sàn (lệch ${Math.round(Math.abs(b.angles.trunkPitch))}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`,
        faults
      };
    }
  },

  adv_tuck_front_lever: {
    id: "adv_tuck_front_lever",
    group: "pull",
    groupLabel: "KÉO • FRONT LEVER",
    name: "Advanced Tuck Front Lever (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        status = "fault";
        faults.push(`Co khuỷu tay (${Math.round(b.angles.elbow)}°)`);
      }
      if (Math.abs(b.angles.trunkPitch) > 8 + tol) {
        status = "fault";
        faults.push(`Rớt lưng khỏi trục ngang (${Math.round(Math.abs(b.angles.trunkPitch))}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.hip)}° mở hông`,
        faults
      };
    }
  },

  straddle_front_lever: {
    id: "straddle_front_lever",
    group: "pull",
    groupLabel: "KÉO • FRONT LEVER",
    name: "Straddle Front Lever (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        status = "fault";
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 7);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(`Sệ hông khỏi trục ngang (${Math.round(b.angles.bodyLine)}°)`);
      }
      if (b.angles.knee < 166 - tol) {
        status = "fault";
        faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  full_front_lever: {
    id: "full_front_lever",
    group: "pull",
    groupLabel: "KÉO • ELITE LEVER",
    name: "Full Front Lever (Giữ tĩnh)",
    type: "static",
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        status = "fault";
        faults.push(`Khuỷu tay chưa khóa thẳng (${Math.round(b.angles.elbow)}°)`);
      }
      const lineCheck = checkStraightBodyLine(b, tol, 6);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(`Rớt hông khỏi trục ngang (${Math.round(b.angles.bodyLine)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  back_lever: {
    id: "back_lever",
    group: "pull",
    groupLabel: "KÉO • STATIC SKILL",
    name: "Back Lever (Tuck / Straddle / Full)",
    type: "static",
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        status = "fault";
        faults.push(`Co tay (${Math.round(b.angles.elbow)}°)`);
      }
      if (Math.abs(b.angles.trunkPitch) > 9 + tol) {
        status = "fault";
        faults.push(`Thân lệch trục ngang ${Math.round(Math.abs(b.angles.trunkPitch))}°`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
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
    type: "static",
    isReadyPosture: GATE.inverted,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        status = "fault";
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}° < 170°)`);
      }
      if (b.angles.shoulder < 166 - tol) {
        status = "fault";
        faults.push(`Vai chưa mở hết (${Math.round(b.angles.shoulder)}° < 168°)`);
      }
      const lineDiff = Math.abs(180 - b.angles.bodyLine);
      if (lineDiff > 7 + tol) {
        status = "fault";
        const kind = b.cm.hipSagFromLine < 0 ? "Ưỡn lưng (Banana)" : "Gập hông (Pike)";
        faults.push(`${kind} lệch ${Math.round(lineDiff)}°`);
      } else if (lineDiff > 4.5 + tol * 0.5) {
        status = status === "fault" ? "fault" : "warn";
        faults.push(`Trục lưng hơi lệch ${Math.round(lineDiff)}°`);
      }
      if (b.angles.knee < 168 - tol) {
        status = "fault";
        faults.push(`Chùng đầu gối (${Math.round(b.angles.knee)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.shoulder)}° vai`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  plank: {
    id: "plank",
    group: "core",
    groupLabel: "CORE • CƠ BẢN",
    name: "Plank (Chống khuỷu / Cao tay)",
    type: "static",
    isReadyPosture: GATE.horizontalFloor,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 6);
      if (lineCheck.status !== "ok") {
        status = lineCheck.status;
        faults.push(lineCheck.fault);
      }
      if (b.angles.knee < 166 - tol) {
        status = "fault";
        faults.push(`Chùng đầu gối (${Math.round(b.angles.knee)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.bodyLine)}° trục`,
        alignVal: `${Math.abs(b.cm.hipSagFromLine).toFixed(1)}cm lệch`,
        faults
      };
    }
  },

  hollow_body: {
    id: "hollow_body",
    group: "core",
    groupLabel: "CORE • NỀN TẢNG SKILL",
    name: "Hollow Body Hold",
    type: "static",
    isReadyPosture: (b) => Math.abs(b.angles.trunkPitch) < 38,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 168 - tol) {
        status = "fault";
        faults.push(`Co gối (${Math.round(b.angles.knee)}°)`);
      }
      if (b.angles.hip > 165) {
        status = "warn";
        faults.push(`Chân hạ quá thấp, dễ võng lưng dưới (${Math.round(b.angles.hip)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.hip)}° gập thân`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        faults
      };
    }
  },

  l_sit: {
    id: "l_sit",
    group: "core",
    groupLabel: "CORE • COMPRESSION",
    name: "L-Sit (Sàn / Xà kép)",
    type: "static",
    isReadyPosture: GATE.supportOffGround,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        status = "fault";
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
      }
      if (b.angles.knee < 168 - tol) {
        status = "fault";
        faults.push(`Chùng đầu gối (${Math.round(b.angles.knee)}° < 170°)`);
      }
      if (b.angles.hip > 93 + tol) {
        status = "fault";
        faults.push(`Chân rớt dưới góc 90° (${Math.round(b.angles.hip)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.hip)}° hông`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        faults
      };
    }
  },

  v_sit: {
    id: "v_sit",
    group: "core",
    groupLabel: "CORE • ELITE COMPRESSION",
    name: "V-Sit (Ép dẻo chữ V)",
    type: "static",
    isReadyPosture: GATE.supportOffGround,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 170 - tol) {
        status = "fault";
        faults.push(`Chùng gối (${Math.round(b.angles.knee)}°)`);
      }
      if (b.angles.hip > 60 + tol) {
        status = "fault";
        faults.push(`Chưa khép đủ góc V-Sit (${Math.round(b.angles.hip)}° > 60°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.hip)}° góc V`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        faults
      };
    }
  },

  hanging_leg_raise: {
    id: "hanging_leg_raise",
    group: "core",
    groupLabel: "CORE • XÀ ĐƠN",
    name: "Hanging Leg Raise / Toes-to-Bar",
    type: "rep",
    repConfig: { topAngle: 162, bottomAngle: 85, joint: "hip" },
    isReadyPosture: GATE.hanging,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 164 - tol) {
        status = "fault";
        faults.push(`Co đầu gối khi đá chân (${Math.round(b.angles.knee)}°)`);
      }
      if (b.angles.elbow < 165 - tol) {
        status = status === "fault" ? "fault" : "warn";
        faults.push(`Co tay kéo người (${Math.round(b.angles.elbow)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.hip)}° gập hông`,
        alignVal: `${Math.round(b.angles.knee)}° gối`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.hip > 85 + tol) {
        faults.push(`Chưa nâng chân đạt góc vuông 90° (${Math.round(peakFrame.angles.hip)}°)`);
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
    type: "rep",
    repConfig: { topAngle: 75, bottomAngle: 18, joint: "trunkPitch" },
    isReadyPosture: (b) => b.angles.trunkPitch >= 0 && b.angles.trunkPitch < 85,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      const lineCheck = checkStraightBodyLine(b, tol, 8);
      if (lineCheck.status === "fault") {
        status = "fault";
        faults.push(`Gập hông ăn gian (${Math.round(b.angles.bodyLine)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.trunkPitch)}° góc thân`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.trunkPitch > 22 + tol) {
        faults.push(`Chưa hạ thân đủ thấp sát ghế (${Math.round(peakFrame.angles.trunkPitch)}°)`);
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
    groupLabel: "CHÂN • CƠ BẢN",
    name: "Bodyweight Squat / ATG Squat",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 92, joint: "knee" },
    isReadyPosture: GATE.uprightStanding,
    evaluateContinuous(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.trunkPitch < 38) {
        status = "fault";
        faults.push(`Gập lưng đổ về trước quá sâu (${Math.round(b.angles.trunkPitch)}°)`);
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.knee)}° gối`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`,
        faults
      };
    },
    evaluateRep(peakFrame, topAngle, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.knee > 94 + tol) {
        faults.push(`Xuống chưa song song sàn (${Math.round(peakFrame.angles.knee)}° > 92°)`);
        status = "fault";
      }
      if (topAngle < 168 - tol) {
        faults.push(`Chưa đứng thẳng khóa hông/gối trên đỉnh (${Math.round(topAngle)}°)`);
        status = status === "fault" ? "fault" : "warn";
      }
      return { status, faults };
    }
  },

  pistol_squat: {
    id: "pistol_squat",
    group: "legs",
    groupLabel: "CHÂN • SKILL 1 CHÂN",
    name: "Pistol Squat (Squat 1 chân)",
    type: "rep",
    repConfig: { topAngle: 164, bottomAngle: 78, joint: "knee" },
    isReadyPosture: GATE.uprightStanding,
    evaluateContinuous(b, tol) {
      return {
        status: "ok",
        primaryVal: `${Math.round(b.angles.knee)}° gối trụ`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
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
