/**
 * Calisthenics Upper-Body & Skill Biomechanics Library (45 Exercises, NO Leg Exercises)
 * Grouped & sorted logically by progression:
 * - Planche & Bổ trợ (Lean, Frog, Scapular, PPPU, Tuck/Adv/Straddle/Full, Press, Planche Push-ups)
 * - Front Lever & Bổ trợ (Scapular Pull, Tuck/Adv/Straddle/Full FL, FL Pull-ups/Rows, Raises, Negatives, Ice Cream Maker)
 * - Handstand & 1-Arm Handstand / OAHS (Wall Drill, HS, Straddle/Stag, Shoulder Taps, Weight Shift, Finger Assist, OAHS, Pike, HSPU)
 * - Pull, Push & Transition Khác (Row, Push-up, Diamond, Dip, Pull-up, Archer Pull-up, Back Lever, Muscle-Up)
 * - Core & Compression (Plank/Hollow, Hanging Leg Raise/T2B, L-Sit/V-Sit, Dragon Flag, Human Flag)
 */

export const CATEGORY_GROUPS = [
  { id: "all", label: "Tất cả", shortLabel: "Tất cả", icon: "📋" },
  { id: "planche", label: "Planche & Bổ trợ", shortLabel: "Planche", icon: "🔥" },
  { id: "front_lever", label: "Front Lever & Bổ trợ", shortLabel: "Front Lever", icon: "💪" },
  { id: "handstand", label: "Handstand & OAHS", shortLabel: "HS / 1-Arm", icon: "🤸" },
  { id: "pull_push", label: "Pull / Push / Skill khác", shortLabel: "Pull & Push", icon: "⚡" },
  { id: "core", label: "Core & Compression", shortLabel: "Core", icon: "🧱" }
];

export const LEVEL_LABELS = {
  1: "Cơ bản / Bổ trợ",
  2: "Trung cấp",
  3: "Nâng cao",
  4: "Elite"
};

function lineCheck(b, tol, limit = 12, label = "Lệch trục thân") {
  const diff = Math.abs(180 - b.angles.bodyLine);
  if (diff > limit + tol) return `${label} (${Math.round(b.angles.bodyLine)}°)`;
  return null;
}

export const EXERCISE_DB = {
  // ================= 🔥 PLANCHE & BỔ TRỢ =================
  planche_lean: {
    id: "planche_lean",
    name: "Planche Lean (Đổ vai thẳng tay)",
    group: "planche",
    category: "PLANCHE DRILL",
    level: 1,
    type: "static",
    primaryJoint: "shoulderLean",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (b.cm.shoulderLean < 15) {
        faults.push(`Đổ vai chưa đủ sâu (${Math.round(b.cm.shoulderLean)}cm < 15cm)`);
        status = status === "fault" ? "fault" : "warn";
      }
      const lineDiff = Math.abs(180 - b.angles.bodyLine);
      if (lineDiff > 13 + tol) {
        faults.push(b.cm.hipSagFromLine < 0 ? "Võng lưng dưới" : "Nhô mông quá cao (mất PPT)");
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.elbow)}° tay`,
        faults
      };
    }
  },

  frog_stand: {
    id: "frog_stand",
    name: "Frog Stand / Crow Pose (Cân bằng ếch)",
    group: "planche",
    category: "PLANCHE DRILL",
    level: 1,
    type: "static",
    primaryJoint: "trunkPitch",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.cm.shoulderLean < 8) {
        faults.push(`Thiếu độ đổ vai về trước (${Math.round(b.cm.shoulderLean)}cm)`);
        status = "warn";
      }
      if (Math.abs(b.angles.trunkPitch) > 38 + tol) {
        faults.push("Hông hơi thấp, đẩy nhẹ vai trước");
        status = "warn";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° thân`,
        faults
      };
    }
  },

  scapular_pushup: {
    id: "scapular_pushup",
    name: "Scapular Push-up (Khóa & đẩy bả vai)",
    group: "planche",
    category: "PLANCHE DRILL",
    level: 1,
    type: "rep",
    repConfig: { metric: "cm.shoulderAboveWrist", mode: "rise", lowThreshold: 38, highThreshold: 47 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow < 165 - tol) {
        faults.push(`Cong khuỷu tay khi đẩy bả vai (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 14 + tol) {
        faults.push("Võng hông khi thực hiện protraction");
        status = "warn";
      }
      return { status, faults };
    }
  },

  pppu: {
    id: "pppu",
    name: "Pseudo Planche Push-up (PPPU)",
    group: "planche",
    category: "PLANCHE DRILL",
    level: 2,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 152, bottomAngle: 98 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.cm.shoulderLean < 14) {
        faults.push(`Thiếu độ đổ vai về trước (${Math.round(peakFrame.cm.shoulderLean)}cm)`);
        status = "warn";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 14 + tol) {
        faults.push("Mất khóa xương chậu (võng lưng)");
        status = "fault";
      }
      return { status, faults };
    }
  },

  tuck_planche: {
    id: "tuck_planche",
    name: "Tuck Planche",
    group: "planche",
    category: "PLANCHE SKILL",
    level: 2,
    type: "static",
    primaryJoint: "elbow",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Khuỷu tay chưa khóa thẳng (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      const hipDiffCm = b.cm.hipAboveShoulder;
      if (hipDiffCm > 10) {
        faults.push(`Hông nhô cao hơn vai ${Math.round(hipDiffCm)}cm`);
        status = status === "fault" ? "fault" : "warn";
      } else if (hipDiffCm < -8) {
        faults.push(`Hông bị sệ thấp ${Math.round(Math.abs(hipDiffCm))}cm`);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm đổ vai`,
        alignVal: `${Math.round(b.angles.elbow)}° tay`,
        faults
      };
    }
  },

  tuck_planche_pushup: {
    id: "tuck_planche_pushup",
    name: "Tuck Planche Push-up",
    group: "planche",
    category: "PLANCHE DRILL",
    level: 3,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 158, bottomAngle: 96 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 102 + tol) {
        faults.push(`Hạ chưa đủ sâu (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      if (peakFrame.cm.hipAboveShoulder < -8) {
        faults.push("Sệ hông ở đáy rep");
        status = "fault";
      }
      return { status, faults };
    }
  },

  adv_tuck_planche: {
    id: "adv_tuck_planche",
    name: "Advanced Tuck Planche",
    group: "planche",
    category: "PLANCHE SKILL",
    level: 3,
    type: "static",
    primaryJoint: "elbow",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(b.angles.trunkPitch) > 14 + tol) {
        faults.push(`Lưng chưa song song sàn (lệch ${Math.round(Math.abs(b.angles.trunkPitch))}°)`);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm đổ vai`,
        alignVal: `${Math.round(b.angles.hip)}° hông`,
        faults
      };
    }
  },

  straddle_planche: {
    id: "straddle_planche",
    name: "Straddle Planche",
    group: "planche",
    category: "PLANCHE SKILL",
    level: 4,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Khuỷu tay cong (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      const lineErr = lineCheck(b, tol, 12, "Hông lệch trục ngang");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  straddle_planche_pushup: {
    id: "straddle_planche_pushup",
    name: "Straddle Planche Push-up",
    group: "planche",
    category: "PLANCHE SKILL",
    level: 4,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 160, bottomAngle: 98 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 102 + tol) {
        faults.push(`Chưa xuống đủ sâu (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      const lineErr = lineCheck(peakFrame, tol, 14, "Mất trục ngang khi đẩy");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return { status, faults };
    }
  },

  planche_press: {
    id: "planche_press",
    name: "Planche Press (Chuyển thế HS ↔ Planche)",
    group: "planche",
    category: "PLANCHE ELITE",
    level: 4,
    type: "rep",
    repConfig: { metric: "angles.trunkPitch", mode: "dip", topAngle: 68, bottomAngle: 12 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow < 166 - tol) {
        faults.push(`Cong khuỷu tay lúc press (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 16 + tol) {
        faults.push("Lưng võng / gập hông khi giữ pha ngang");
        status = "warn";
      }
      return { status, faults };
    }
  },

  full_planche: {
    id: "full_planche",
    name: "Full Planche",
    group: "planche",
    category: "ELITE SKILL",
    level: 4,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        faults.push(`Thiếu khóa khuỷu (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      const lineErr = lineCheck(b, tol, 10, "Mất đường thẳng vai-hông-chân");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  // ================= 💪 FRONT LEVER & BỔ TRỢ =================
  scapular_pull: {
    id: "scapular_pull",
    name: "Scapular Pull-up / Active Hang (Ép bả vai)",
    group: "front_lever",
    category: "FL DRILL",
    level: 1,
    type: "rep",
    repConfig: { metric: "angles.shoulder", mode: "dip", topAngle: 170, bottomAngle: 145 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow < 164 - tol) {
        faults.push(`Co tay ăn gian thay vì dùng bả vai (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  tuck_front_lever: {
    id: "tuck_front_lever",
    name: "Tuck Front Lever",
    group: "front_lever",
    category: "FRONT LEVER",
    level: 1,
    type: "static",
    primaryJoint: "elbow",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 166 - tol) {
        faults.push(`Co khuỷu tay kéo ăn gian (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(b.angles.trunkPitch) > 15 + tol) {
        faults.push(`Lưng chưa ngang sàn (lệch ${Math.round(Math.abs(b.angles.trunkPitch))}°)`);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`,
        faults
      };
    }
  },

  tuck_fl_pullup: {
    id: "tuck_fl_pullup",
    name: "Tuck Front Lever Pull-up / Row (Kéo Tuck)",
    group: "front_lever",
    category: "FL DRILL",
    level: 2,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 155, bottomAngle: 92 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 100 + tol) {
        faults.push(`Kéo chưa sát xà (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      if (Math.abs(peakFrame.angles.trunkPitch) > 18 + tol) {
        faults.push(`Sệ hông khỏi phương ngang (${Math.round(Math.abs(peakFrame.angles.trunkPitch))}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  adv_tuck_front_lever: {
    id: "adv_tuck_front_lever",
    name: "Advanced Tuck Front Lever",
    group: "front_lever",
    category: "FRONT LEVER",
    level: 2,
    type: "static",
    primaryJoint: "trunkPitch",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 166 - tol) {
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (b.angles.hip < 95 - tol) {
        faults.push(`Gối thu quá sát ngực (${Math.round(b.angles.hip)}° hông)`);
        status = "warn";
      }
      if (Math.abs(b.angles.trunkPitch) > 14 + tol) {
        faults.push(`Lưng rớt dưới ngang ${Math.round(Math.abs(b.angles.trunkPitch))}°`);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.hip)}° hông`,
        alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`,
        faults
      };
    }
  },

  adv_tuck_fl_pullup: {
    id: "adv_tuck_fl_pullup",
    name: "Advanced Tuck FL Pull-up / Row (Kéo Adv)",
    group: "front_lever",
    category: "FL DRILL",
    level: 3,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 155, bottomAngle: 92 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 100 + tol) {
        faults.push(`Chưa kéo ngực sát xà (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      if (Math.abs(peakFrame.angles.trunkPitch) > 16 + tol) {
        faults.push(`Hông bị sệ khi kéo (${Math.round(Math.abs(peakFrame.angles.trunkPitch))}°)`);
        status = "fault";
      }
      if (peakFrame.angles.hip < 90 - tol) {
        faults.push("Thu gối quá sát làm ngắn đòn bẩy");
        status = "warn";
      }
      return { status, faults };
    }
  },

  front_lever_raise: {
    id: "front_lever_raise",
    name: "Front Lever Raise (Nâng thân lên FL)",
    group: "front_lever",
    category: "FL DRILL",
    level: 3,
    type: "rep",
    repConfig: { metric: "angles.shoulder", mode: "dip", topAngle: 150, bottomAngle: 90 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow < 164 - tol) {
        faults.push(`Co tay khi nâng thân (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 16 + tol) {
        faults.push(`Gập hông / rớt thân (${Math.round(peakFrame.angles.bodyLine)}°)`);
        status = "fault";
      }
      return { status, faults };
    }
  },

  front_lever_negatives: {
    id: "front_lever_negatives",
    name: "Front Lever Negatives (Hạ chậm kiểm soát)",
    group: "front_lever",
    category: "FL DRILL",
    level: 3,
    type: "rep",
    repConfig: { metric: "angles.shoulder", mode: "dip", topAngle: 148, bottomAngle: 88 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow < 165 - tol) {
        faults.push(`Cong khuỷu tay pha hạ (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 14 + tol) {
        faults.push("Mất thẳng lưng - hông khi hạ xuống");
        status = "fault";
      }
      return { status, faults };
    }
  },

  ice_cream_maker: {
    id: "ice_cream_maker",
    name: "Ice Cream Maker (Kéo xà ↔ Front Lever)",
    group: "front_lever",
    category: "FL DRILL",
    level: 3,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 155, bottomAngle: 95 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 18 + tol) {
        faults.push(`Chưa giữ thẳng thân ở pha duỗi FL (${Math.round(peakFrame.angles.bodyLine)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  straddle_front_lever: {
    id: "straddle_front_lever",
    name: "Straddle Front Lever",
    group: "front_lever",
    category: "FRONT LEVER",
    level: 3,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 166 - tol) {
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      const lineErr = lineCheck(b, tol, 12, "Hông bị sệ xuống");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  straddle_fl_pullup: {
    id: "straddle_fl_pullup",
    name: "Straddle FL Pull-up / Row (Kéo Straddle)",
    group: "front_lever",
    category: "FL ELITE DRILL",
    level: 4,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 156, bottomAngle: 92 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 100 + tol) {
        faults.push(`Kéo chưa hết biên độ (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      const lineErr = lineCheck(peakFrame, tol, 14, "Sệ hông khi kéo Straddle");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return { status, faults };
    }
  },

  full_front_lever: {
    id: "full_front_lever",
    name: "Full Front Lever",
    group: "front_lever",
    category: "ELITE SKILL",
    level: 4,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Khuỷu tay chưa thẳng (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      const lineErr = lineCheck(b, tol, 10, "Rớt hông khỏi trục ngang");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  // ================= 🤸 HANDSTAND & 1-ARM HS (OAHS) =================
  handstand_wall_drill: {
    id: "handstand_wall_drill",
    name: "Handstand Wall Drill / Heel Pulls (Tách tường)",
    group: "handstand",
    category: "HS DRILL",
    level: 1,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.shoulder < 160 - tol) {
        faults.push(`Đẩy vai mở thêm (${Math.round(b.angles.shoulder)}°)`);
        status = "warn";
      }
      const lineDiff = Math.abs(180 - b.angles.bodyLine);
      if (lineDiff > 12 + tol) {
        faults.push(`Giữ lưng thẳng hơn (lệch ${Math.round(lineDiff)}°)`);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.shoulder)}° vai`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  handstand: {
    id: "handstand",
    name: "Handstand (Trồng chuối thẳng 2 tay)",
    group: "handstand",
    category: "STATIC SKILL",
    level: 1,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      const lineDiff = Math.abs(180 - b.angles.bodyLine);
      const shoulderOpen = b.angles.shoulder;

      if (shoulderOpen < 162 - tol) {
        faults.push(`Vai chưa mở hết (${Math.round(shoulderOpen)}° < 165°)`);
        status = "fault";
      }
      if (lineDiff > 10 + tol) {
        const sagType = b.cm.hipSagFromLine < 0 ? "võng lưng (Banana)" : "gập hông (Pike)";
        faults.push(`Trục thân ${sagType} lệch ${Math.round(lineDiff)}°`);
        status = "fault";
      } else if (lineDiff > 6 + tol * 0.5) {
        status = "warn";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.shoulder)}° vai`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  straddle_handstand: {
    id: "straddle_handstand",
    name: "Straddle Handstand (Mở chân — nền OAHS)",
    group: "handstand",
    category: "OAHS DRILL",
    level: 2,
    type: "static",
    primaryJoint: "shoulder",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.shoulder < 164 - tol) {
        faults.push(`Vai chưa khóa cao (${Math.round(b.angles.shoulder)}°)`);
        status = "fault";
      }
      if (b.cm.ankleSpread < 35) {
        faults.push(`Mở rộng Straddle hơn (${Math.round(b.cm.ankleSpread)}cm)`);
        status = "warn";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.ankleSpread)}cm mở chân`,
        alignVal: `${Math.round(b.angles.shoulder)}° vai`,
        faults
      };
    }
  },

  stag_handstand: {
    id: "stag_handstand",
    name: "Stag Handstand (Giữ cân bằng)",
    group: "handstand",
    category: "OAHS DRILL",
    level: 2,
    type: "static",
    primaryJoint: "shoulder",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.shoulder < 162 - tol) {
        faults.push(`Đẩy vai thẳng lên (${Math.round(b.angles.shoulder)}°)`);
        status = "fault";
      }
      if (b.angles.supportArmElbow < 168 - tol) {
        faults.push(`Khuỷu tay trụ bị chùng (${Math.round(b.angles.supportArmElbow)}°)`);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.shoulder)}° vai`,
        alignVal: `${Math.round(b.cm.comLateralShiftAbs)}cm lệch`,
        faults
      };
    }
  },

  pike_pushup: {
    id: "pike_pushup",
    name: "Pike Push-up / Elevated Pike",
    group: "handstand",
    category: "HS DRILL",
    level: 2,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 150, bottomAngle: 98 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 105 + tol) {
        faults.push(`Chưa hạ sâu đầu xuống (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      if (peakFrame.angles.knee < 155 - tol) {
        faults.push("Chùng gối làm giảm tải vai");
        status = "warn";
      }
      return { status, faults };
    }
  },

  hs_shoulder_tap: {
    id: "hs_shoulder_tap",
    name: "Handstand Shoulder Taps (Chạm vai)",
    group: "handstand",
    category: "OAHS DRILL",
    level: 2,
    type: "rep",
    repConfig: { metric: "cm.wristHeightDiff", mode: "rise", lowThreshold: 7, highThreshold: 22 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.supportArmElbow < 166 - tol) {
        faults.push(`Tay trụ bị cong khi nhấc tay (${Math.round(peakFrame.angles.supportArmElbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 15 + tol) {
        faults.push("Lưng võng / xoắn hông lúc chạm vai");
        status = "warn";
      }
      return { status, faults };
    }
  },

  oahs_weight_shift: {
    id: "oahs_weight_shift",
    name: "OAHS Weight Shift (Chuyển trọng tâm 1 tay)",
    group: "handstand",
    category: "OAHS DRILL",
    level: 3,
    type: "rep",
    repConfig: { metric: "cm.comLateralShiftAbs", mode: "rise", lowThreshold: 5, highThreshold: 14 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.supportArmElbow < 168 - tol) {
        faults.push(`Chùng tay trụ (${Math.round(peakFrame.angles.supportArmElbow)}°)`);
        status = "fault";
      }
      if (peakFrame.cm.shoulderHeightDiff > 12) {
        faults.push("Vai bên trụ bị sụp xuống");
        status = "warn";
      }
      return { status, faults };
    }
  },

  hspu: {
    id: "hspu",
    name: "Handstand Push-up (HSPU)",
    group: "handstand",
    category: "HS STRENGTH",
    level: 3,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 155, bottomAngle: 98 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 102 + tol) {
        faults.push(`Thiếu biên độ sâu (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 15 + tol) {
        faults.push("Ưỡn lưng quá mức khi đẩy lên");
        status = "fault";
      }
      return { status, faults };
    }
  },

  oahs_finger_assist: {
    id: "oahs_finger_assist",
    name: "OAHS Finger Assist (1 tay + chống ngón)",
    group: "handstand",
    category: "OAHS DRILL",
    level: 4,
    type: "static",
    primaryJoint: "comToSupportWrist",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.supportArmElbow < 168 - tol) {
        faults.push(`Khuỷu tay trụ chưa khóa (${Math.round(b.angles.supportArmElbow)}°)`);
        status = "fault";
      }
      if (b.cm.comToSupportWrist > 12 + tol * 0.5) {
        faults.push(`Trọng tâm còn xa tay trụ (${Math.round(b.cm.comToSupportWrist)}cm)`);
        status = "warn";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.comToSupportWrist)}cm tới trụ`,
        alignVal: `${Math.round(b.angles.supportArmElbow)}° trụ`,
        faults
      };
    }
  },

  one_arm_handstand: {
    id: "one_arm_handstand",
    name: "One-Arm Handstand (OAHS — 1 tay)",
    group: "handstand",
    category: "ELITE SKILL",
    level: 4,
    type: "static",
    primaryJoint: "comToSupportWrist",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.supportArmElbow < 170 - tol) {
        faults.push(`Tay trụ hơi cong (${Math.round(b.angles.supportArmElbow)}°)`);
        status = "fault";
      }
      if (b.cm.comToSupportWrist > 10 + tol * 0.5) {
        faults.push(`Trọng tâm lệch khỏi cổ tay trụ ${Math.round(b.cm.comToSupportWrist)}cm`);
        status = "fault";
      }
      if (b.angles.supportArmShoulder < 160 - tol) {
        faults.push(`Vai trụ chưa mở / đẩy cao (${Math.round(b.angles.supportArmShoulder)}°)`);
        status = "warn";
      }
      return {
        status,
        primaryVal: `${Math.round(b.cm.comToSupportWrist)}cm lệch trụ`,
        alignVal: `${Math.round(b.angles.supportArmElbow)}° tay trụ`,
        faults
      };
    }
  },

  // ================= ⚡ PULL / PUSH / SKILL KHÁC =================
  inverted_row: {
    id: "inverted_row",
    name: "Inverted Row (Australian Pull-up)",
    group: "pull_push",
    category: "BASIC PULL",
    level: 1,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 150, bottomAngle: 92 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 98 + tol) {
        faults.push(`Chưa kéo ngực sát xà (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      const lineErr = lineCheck(peakFrame, tol, 14, "Hông bị sệ khi kéo");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return { status, faults };
    }
  },

  pushup: {
    id: "pushup",
    name: "Push-up (Hít đất chuẩn)",
    group: "pull_push",
    category: "BASIC PUSH",
    level: 1,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 152, bottomAngle: 98 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 102 + tol) {
        faults.push(`Xuống chưa đủ sâu (${Math.round(peakFrame.angles.elbow)}° > 95°)`);
        status = "warn";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 13 + tol) {
        faults.push(peakFrame.cm.hipSagFromLine < 0 ? "Võng hông khi đẩy" : "Nhô mông cao");
        status = "fault";
      }
      return { status, faults };
    }
  },

  diamond_pushup: {
    id: "diamond_pushup",
    name: "Diamond Push-up (Hít đất kim cương)",
    group: "pull_push",
    category: "BASIC PUSH",
    level: 1,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 154, bottomAngle: 95 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 100 + tol) {
        faults.push(`Xuống chưa chạm tay (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      const lineErr = lineCheck(peakFrame, tol, 14, "Lệch trục thân");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return { status, faults };
    }
  },

  dip: {
    id: "dip",
    name: "Parallel Bar Dip (Xà kép)",
    group: "pull_push",
    category: "BASIC PUSH",
    level: 1,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 155, bottomAngle: 95 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 96 + tol) {
        faults.push(`Chưa xuống đủ 90° (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  pullup: {
    id: "pullup",
    name: "Pull-up / Chin-up (Kéo xà)",
    group: "pull_push",
    category: "BASIC PULL",
    level: 1,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 152, bottomAngle: 88 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 92 + tol) {
        faults.push(`Kéo chưa hết biên độ (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      if (peakFrame.angles.hip < 145 - tol) {
        faults.push("Đá chân / văng người (Kipping)");
        status = "fault";
      }
      return { status, faults };
    }
  },

  archer_pullup: {
    id: "archer_pullup",
    name: "Archer Pull-up (Kéo xà cung thủ)",
    group: "pull_push",
    category: "PULL DRILL",
    level: 2,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 155, bottomAngle: 90 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      const maxArm = Math.max(peakFrame.angles.leftElbow, peakFrame.angles.rightElbow);
      if (maxArm < 150 - tol) {
        faults.push(`Tay duỗi chưa thẳng (${Math.round(maxArm)}°)`);
        status = "warn";
      }
      if (peakFrame.angles.hip < 145 - tol) {
        faults.push("Văng chân hỗ trợ");
        status = "fault";
      }
      return { status, faults };
    }
  },

  back_lever: {
    id: "back_lever",
    name: "Back Lever (Tuck / Full)",
    group: "pull_push",
    category: "STATIC SKILL",
    level: 2,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Co khuỷu tay (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(b.angles.trunkPitch) > 14 + tol) {
        faults.push(`Thân lệch trục ngang ${Math.round(Math.abs(b.angles.trunkPitch))}°`);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.elbow)}° tay`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  muscle_up: {
    id: "muscle_up",
    name: "Bar Muscle-Up",
    group: "pull_push",
    category: "DYNAMIC SKILL",
    level: 3,
    type: "rep",
    repConfig: { metric: "angles.elbow", mode: "dip", topAngle: 152, bottomAngle: 90 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.hip < 135 - tol) {
        faults.push(`Vung chân mạnh qua pha chuyển tiếp (${Math.round(peakFrame.angles.hip)}° hông)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  // ================= 🧱 CORE & COMPRESSION =================
  plank: {
    id: "plank",
    name: "Plank / Hollow Body Hold",
    group: "core",
    category: "CORE BASIC",
    level: 1,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      const diff = Math.abs(180 - b.angles.bodyLine);
      if (diff > 11 + tol) {
        const why = b.cm.hipSagFromLine < 0 ? "Võng lưng dưới" : "Nhô mông quá cao";
        faults.push(`${why} (lệch ${Math.round(diff)}°)`);
        status = "fault";
      } else if (diff > 6 + tol * 0.5) {
        status = "warn";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.bodyLine)}° trục`,
        alignVal: `${Math.round(Math.abs(b.cm.hipSagFromLine))}cm lệch`,
        faults
      };
    }
  },

  hanging_leg_raise: {
    id: "hanging_leg_raise",
    name: "Hanging Leg Raise / Toes-to-Bar",
    group: "core",
    category: "CORE / FL DRILL",
    level: 1,
    type: "rep",
    repConfig: { metric: "angles.hip", mode: "dip", topAngle: 155, bottomAngle: 80 },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.hip > 92 + tol) {
        faults.push(`Nâng chân chưa đủ cao (${Math.round(peakFrame.angles.hip)}°)`);
        status = "warn";
      }
      if (peakFrame.angles.knee < 155 - tol) {
        faults.push(`Gập gối khi nâng (${Math.round(peakFrame.angles.knee)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  },

  l_sit: {
    id: "l_sit",
    name: "L-Sit / V-Sit Compression",
    group: "core",
    category: "CORE SKILL",
    level: 2,
    type: "static",
    primaryJoint: "hip",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.knee < 162 - tol) {
        faults.push(`Chùng đầu gối (${Math.round(b.angles.knee)}°)`);
        status = "fault";
      }
      if (b.angles.hip > 98 + tol) {
        faults.push(`Chân hạ thấp dưới góc 90° (${Math.round(b.angles.hip)}°)`);
        status = "fault";
      }
      const label = b.angles.hip < 62 ? "V-Sit" : "L-Sit";
      return {
        status,
        primaryVal: `${Math.round(b.angles.hip)}° gập hông`,
        alignVal: `${Math.round(b.angles.knee)}° gối (${label})`,
        faults
      };
    }
  },

  dragon_flag: {
    id: "dragon_flag",
    name: "Dragon Flag (Cờ rồng)",
    group: "core",
    category: "CORE / FL DRILL",
    level: 3,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      const lineErr = lineCheck(b, tol, 12, "Gập hông / võng lưng");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.trunkPitch)}° góc nâng`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  },

  human_flag: {
    id: "human_flag",
    name: "Human Flag (Cờ người)",
    group: "core",
    category: "ELITE SKILL",
    level: 4,
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      const lineErr = lineCheck(b, tol, 12, "Lệch trục cờ người");
      if (lineErr) {
        faults.push(lineErr);
        status = "fault";
      }
      if (Math.abs(b.angles.trunkPitch) > 16 + tol) {
        faults.push(`Chưa giữ ngang phương trọng lực (${Math.round(Math.abs(b.angles.trunkPitch))}°)`);
        status = "warn";
      }
      return {
        status,
        primaryVal: `${Math.round(b.angles.trunkPitch)}° ngang`,
        alignVal: `${Math.round(b.angles.bodyLine)}° trục`,
        faults
      };
    }
  }
};

export const EXERCISE_LIST = Object.values(EXERCISE_DB);

/**
 * Filter & sort exercise list for quick browsing
 */
export function getSortedExercises(group = "all", sortMode = "level") {
  const list = EXERCISE_LIST.filter(ex => group === "all" || ex.group === group);
  const groupOrder = new Map(CATEGORY_GROUPS.map((g, i) => [g.id, i]));

  return list.sort((a, b) => {
    if (sortMode === "az") return a.name.localeCompare(b.name, "vi");
    if (sortMode === "type_static") {
      if (a.type !== b.type) return a.type === "static" ? -1 : 1;
      return a.level - b.level || a.name.localeCompare(b.name, "vi");
    }
    if (sortMode === "type_rep") {
      if (a.type !== b.type) return a.type === "rep" ? -1 : 1;
      return a.level - b.level || a.name.localeCompare(b.name, "vi");
    }
    // Default: by group order then progression level
    const gDiff = (groupOrder.get(a.group) ?? 99) - (groupOrder.get(b.group) ?? 99);
    if (gDiff !== 0) return gDiff;
    if (a.level !== b.level) return a.level - b.level;
    return a.name.localeCompare(b.name, "vi");
  });
}

/**
 * Gravity-aware Real-time Upper-Body & Skill Classifier (No Leg Exercises)
 */
export function classifyPose(b, prevId = null) {
  const h = b.heights;
  const a = b.angles;

  // 1. INVERTED (Handstand, Straddle/Stag HS, OAHS, Weight Shift, Shoulder Tap, HSPU)
  const isInverted =
    h.ankle > h.hip + 0.08 &&
    h.hip > h.shoulder + 0.08 &&
    h.shoulder >= h.wrist - 0.05;

  if (isInverted) {
    if (b.cm.wristHeightDiff > 20) return "one_arm_handstand";
    if (b.cm.wristHeightDiff > 11) return "oahs_finger_assist";
    if (a.elbow < 142) return "hspu";
    if (b.cm.comLateralShiftAbs > 14 && prevId === "oahs_weight_shift") return "oahs_weight_shift";
    if (b.cm.ankleSpread > 42) return "straddle_handstand";
    if (Math.abs(a.leftKnee - a.rightKnee) > 35) return "stag_handstand";
    return "handstand";
  }

  // 2. HANGING FROM BAR (Front Lever & drills, Leg Raise, Pull-up, Muscle-up)
  const isHanging = h.wrist > h.shoulder + 0.14 && h.wrist > h.nose + 0.12;
  if (isHanging) {
    if (Math.abs(a.trunkPitch) < 28) {
      if (a.elbow < 142) {
        if (a.knee < 115 && a.hip < 115) return "tuck_fl_pullup";
        if (a.knee < 125 && a.hip >= 115) return "adv_tuck_fl_pullup";
        return "straddle_fl_pullup";
      }
      if (a.knee < 115 && a.hip < 115) return "tuck_front_lever";
      if (a.knee < 125 && a.hip >= 115 && a.hip < 152) return "adv_tuck_front_lever";
      if (b.cm.ankleSpread > 42) return "straddle_front_lever";
      return "full_front_lever";
    }
    if (h.hip > h.wrist - 0.05) return "muscle_up";
    if (a.elbow > 152 && a.hip < 125) return "hanging_leg_raise";
    return "pullup";
  }

  // 3. PIKE POSITION
  if (h.hip > h.shoulder + 0.12 && h.hip > h.ankle + 0.12 && h.shoulder >= h.wrist - 0.04) {
    return "pike_pushup";
  }

  // 4. SUPPORT ON BARS / FLOOR WITH FEET OFF GROUND (Planche family, L-Sit, Dip)
  const feetOffGround = h.ankle > h.wrist + 0.06 && h.hip > h.wrist + 0.06;
  if (feetOffGround && h.shoulder > h.wrist + 0.06) {
    if (a.trunkPitch > 45 && a.hip < 115) return "l_sit";
    if (Math.abs(a.trunkPitch) < 26) {
      if (a.elbow < 140) {
        if (a.knee < 115 && a.hip < 115) return "tuck_planche_pushup";
        return "straddle_planche_pushup";
      }
      if (a.knee < 110 && a.hip < 110) return "tuck_planche";
      if (a.knee < 135 && a.hip >= 110) return "adv_tuck_planche";
      if (b.cm.ankleSpread > 42) return "straddle_planche";
      return "full_planche";
    }
    if (a.trunkPitch > 55 && a.bodyLine > 145) return "dip";
  }

  // 5. HORIZONTAL FLOOR / LOW BAR (Inverted Row, PPPU, Planche Lean, Push-up, Plank)
  const isHorizontalBody = Math.abs(a.trunkPitch) < 30 && a.bodyLine > 135;
  if (isHorizontalBody) {
    if (h.wrist > h.shoulder + 0.08) return "inverted_row";
    if (b.cm.shoulderLean > 16 && a.elbow >= 165) return "planche_lean";
    if (b.cm.shoulderLean > 16 && a.elbow < 155) return "pppu";
    if (a.elbow < 150 || prevId === "pushup" || prevId === "pppu" || prevId === "diamond_pushup") {
      return b.cm.shoulderLean > 16 ? "pppu" : "pushup";
    }
    return "plank";
  }

  return null;
}
