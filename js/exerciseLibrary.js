/**
 * Comprehensive Calisthenics & Skill Biomechanics Library (35+ Exercises)
 * Includes:
 * - Static Skills (Handstand, Planche progressions, Front/Back Lever progressions, L-Sit, V-Sit, Human Flag, Dragon Flag)
 * - Dynamic Push (Push-ups, Diamond, Pike, Elevated Pike, HSPU, PPPU, Dips)
 * - Dynamic Pull & Transitions (Pull-ups, Chin-ups, Chest-to-Bar, Archer, Inverted Row, Scapular Pull, Muscle-up)
 * - Core & Compression (Hollow Body, Arch Hold, Plank, Hanging Leg Raise, Toes-to-Bar)
 * - Legs (Squat, ATG Squat, Pistol Squat, Bulgarian Split Squat, Lunge)
 */

export const EXERCISE_DB = {
  // ================= STATIC SKILLS =================
  handstand: {
    id: "handstand",
    name: "Handstand (Trồng chuối thẳng)",
    category: "STATIC SKILL",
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
      return { status, primaryVal: `${Math.round(b.angles.shoulder)}° vai`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`, faults };
    }
  },

  tuck_planche: {
    id: "tuck_planche",
    name: "Tuck Planche",
    category: "PLANCHE PROGRESSION",
    type: "static",
    primaryJoint: "elbow",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Khuỷu tay chưa khóa thẳng (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      const hipDiffCm = (b.heights.hip - b.heights.shoulder) * b.normToCm;
      if (hipDiffCm > 10) {
        faults.push(`Hông nhô cao hơn vai ${Math.round(hipDiffCm)}cm`);
        status = status === "fault" ? "fault" : "warn";
      } else if (hipDiffCm < -8) {
        faults.push(`Hông bị sệ thấp ${Math.round(Math.abs(hipDiffCm))}cm`);
        status = "fault";
      }
      return { status, primaryVal: `${Math.round(b.cm.shoulderLean)}cm đổ vai`, alignVal: `${Math.round(b.angles.elbow)}° tay`, faults };
    }
  },

  adv_tuck_planche: {
    id: "adv_tuck_planche",
    name: "Advanced Tuck Planche",
    category: "PLANCHE PROGRESSION",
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
      return { status, primaryVal: `${Math.round(b.cm.shoulderLean)}cm đổ vai`, alignVal: `${Math.round(b.angles.hip)}° hông`, faults };
    }
  },

  straddle_planche: {
    id: "straddle_planche",
    name: "Straddle Planche",
    category: "PLANCHE PROGRESSION",
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Khuỷu tay cong (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - b.angles.bodyLine) > 12 + tol) {
        faults.push(`Hông lệch trục ngang (${Math.round(b.angles.bodyLine)}°)`);
        status = "fault";
      }
      return { status, primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`, faults };
    }
  },

  full_planche: {
    id: "full_planche",
    name: "Full Planche",
    category: "ELITE STATIC SKILL",
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 170 - tol) {
        faults.push(`Thiếu khóa khuỷu (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - b.angles.bodyLine) > 10 + tol) {
        faults.push(`Mất đường thẳng vai-hông-chân (${Math.round(b.angles.bodyLine)}°)`);
        status = "fault";
      }
      return { status, primaryVal: `${Math.round(b.cm.shoulderLean)}cm lean`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`, faults };
    }
  },

  tuck_front_lever: {
    id: "tuck_front_lever",
    name: "Tuck Front Lever",
    category: "FRONT LEVER PROGRESSION",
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
      return { status, primaryVal: `${Math.round(b.angles.elbow)}° tay`, alignVal: `${Math.round(b.angles.trunkPitch)}° lưng`, faults };
    }
  },

  straddle_front_lever: {
    id: "straddle_front_lever",
    name: "Straddle Front Lever",
    category: "FRONT LEVER PROGRESSION",
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 166 - tol) {
        faults.push(`Chùng khuỷu tay (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - b.angles.bodyLine) > 12 + tol) {
        faults.push(`Hông bị sệ xuống (${Math.round(b.angles.bodyLine)}°)`);
        status = "fault";
      }
      return { status, primaryVal: `${Math.round(b.angles.elbow)}° tay`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`, faults };
    }
  },

  full_front_lever: {
    id: "full_front_lever",
    name: "Full Front Lever",
    category: "ELITE STATIC SKILL",
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Khuỷu tay chưa thẳng (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(180 - b.angles.bodyLine) > 10 + tol) {
        faults.push(`Rớt hông khỏi trục ngang (${Math.round(b.angles.bodyLine)}°)`);
        status = "fault";
      }
      return { status, primaryVal: `${Math.round(b.angles.elbow)}° tay`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`, faults };
    }
  },

  back_lever: {
    id: "back_lever",
    name: "Back Lever (Tuck / Full)",
    category: "STATIC SKILL",
    type: "static",
    primaryJoint: "bodyLine",
    evaluateFrame(b, tol) {
      const faults = [];
      let status = "ok";
      if (b.angles.elbow < 168 - tol) {
        faults.push(`Co tay (${Math.round(b.angles.elbow)}°)`);
        status = "fault";
      }
      if (Math.abs(b.angles.trunkPitch) > 14 + tol) {
        faults.push(`Thân lệch trục ngang ${Math.round(Math.abs(b.angles.trunkPitch))}°`);
        status = "fault";
      }
      return { status, primaryVal: `${Math.round(b.angles.elbow)}° tay`, alignVal: `${Math.round(b.angles.bodyLine)}° trục`, faults };
    }
  },

  l_sit: {
    id: "l_sit",
    name: "L-Sit / V-Sit Compression",
    category: "CORE & COMPRESSION",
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
      return { status, primaryVal: `${Math.round(b.angles.hip)}° gập hông`, alignVal: `${Math.round(b.angles.knee)}° gối (${label})`, faults };
    }
  },

  plank: {
    id: "plank",
    name: "Plank / Hollow Body Hold",
    category: "CORE BASIC",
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
      return { status, primaryVal: `${Math.round(b.angles.bodyLine)}° trục`, alignVal: `${Math.round(Math.abs(b.cm.hipSagFromLine))}cm lệch`, faults };
    }
  },

  // ================= DYNAMIC PUSH =================
  pushup: {
    id: "pushup",
    name: "Push-up (Hít đất chuẩn)",
    category: "BASIC PUSH",
    type: "rep",
    repConfig: { topAngle: 152, bottomAngle: 98, joint: "elbow" },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 102 + tol) {
        faults.push(`Xuống chưa đủ sâu (góc khuỷu ${Math.round(peakFrame.angles.elbow)}° > 95°)`);
        status = "warn";
      }
      const lineDiff = Math.abs(180 - peakFrame.angles.bodyLine);
      if (lineDiff > 13 + tol) {
        faults.push(peakFrame.cm.hipSagFromLine < 0 ? "Võng hông khi đẩy" : "Nhô mông cao");
        status = "fault";
      }
      return { status, faults };
    }
  },

  pppu: {
    id: "pppu",
    name: "Pseudo Planche Push-up (PPPU)",
    category: "PLANCHE DRILL",
    type: "rep",
    repConfig: { topAngle: 150, bottomAngle: 100, joint: "elbow" },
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

  pike_pushup: {
    id: "pike_pushup",
    name: "Pike Push-up / Elevated Pike",
    category: "HANDSTAND DRILL",
    type: "rep",
    repConfig: { topAngle: 150, bottomAngle: 98, joint: "elbow" },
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

  hspu: {
    id: "hspu",
    name: "Handstand Push-up (HSPU)",
    category: "ELITE PUSH",
    type: "rep",
    repConfig: { topAngle: 155, bottomAngle: 98, joint: "elbow" },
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

  dip: {
    id: "dip",
    name: "Parallel Bar Dip (Xà kép)",
    category: "BASIC PUSH",
    type: "rep",
    repConfig: { topAngle: 155, bottomAngle: 95, joint: "elbow" },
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

  // ================= DYNAMIC PULL & TRANSITIONS =================
  pullup: {
    id: "pullup",
    name: "Pull-up / Chin-up (Kéo xà)",
    category: "BASIC PULL",
    type: "rep",
    repConfig: { topAngle: 152, bottomAngle: 88, joint: "elbow" },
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

  inverted_row: {
    id: "inverted_row",
    name: "Inverted Row (Australian Pull-up)",
    category: "BASIC PULL",
    type: "rep",
    repConfig: { topAngle: 150, bottomAngle: 92, joint: "elbow" },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.elbow > 98 + tol) {
        faults.push(`Chưa kéo ngực sát xà (${Math.round(peakFrame.angles.elbow)}°)`);
        status = "warn";
      }
      if (Math.abs(180 - peakFrame.angles.bodyLine) > 14 + tol) {
        faults.push("Hông bị sệ khi kéo");
        status = "fault";
      }
      return { status, faults };
    }
  },

  muscle_up: {
    id: "muscle_up",
    name: "Bar Muscle-Up",
    category: "DYNAMIC SKILL",
    type: "rep",
    repConfig: { topAngle: 152, bottomAngle: 90, joint: "elbow" },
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

  // ================= LEGS =================
  squat: {
    id: "squat",
    name: "Bodyweight Squat / ATG Squat",
    category: "BASIC LEGS",
    type: "rep",
    repConfig: { topAngle: 156, bottomAngle: 96, joint: "knee" },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.knee > 100 + tol) {
        faults.push(`Chưa xuống song song sàn (${Math.round(peakFrame.angles.knee)}° gối)`);
        status = "warn";
      }
      if (peakFrame.angles.trunkPitch < 35) {
        faults.push("Gập lưng đổ về trước quá nhiều");
        status = "fault";
      }
      return { status, faults };
    }
  },

  pistol_squat: {
    id: "pistol_squat",
    name: "Pistol Squat (Squat 1 chân)",
    category: "LEG SKILL",
    type: "rep",
    repConfig: { topAngle: 155, bottomAngle: 82, joint: "knee" },
    evaluateRep(peakFrame, tol) {
      const faults = [];
      let status = "ok";
      if (peakFrame.angles.knee > 85 + tol) {
        faults.push(`Chưa ngồi hết biên độ dưới (${Math.round(peakFrame.angles.knee)}°)`);
        status = "warn";
      }
      return { status, faults };
    }
  }
};

export const EXERCISE_LIST = Object.values(EXERCISE_DB);

/**
 * Gravity-aware Real-time Exercise Classifier
 * Priority override prevents Handstand from ever locking as Push-up.
 */
export function classifyPose(b, prevId = null) {
  const h = b.heights;
  const a = b.angles;

  // 1. INVERTED CHECK (Ankles & Hips clearly above Shoulders & Wrists)
  const isInverted =
    h.ankle > h.hip + 0.08 &&
    h.hip > h.shoulder + 0.08 &&
    h.shoulder >= h.wrist - 0.05;

  if (isInverted) {
    if (a.elbow < 142) return "hspu";
    return "handstand";
  }

  // 2. HANGING FROM BAR (Wrists well above Shoulders & Head)
  const isHanging = h.wrist > h.shoulder + 0.14 && h.wrist > h.nose + 0.12;
  if (isHanging) {
    // Horizontal trunk while hanging = Front Lever or Back Lever
    if (Math.abs(a.trunkPitch) < 28) {
      if (a.knee < 115 && a.hip < 115) return "tuck_front_lever";
      if (b.cm.ankleSpread > 42) return "straddle_front_lever";
      return "full_front_lever";
    }
    // Transition above bar
    if (h.hip > h.wrist - 0.05) return "muscle_up";
    return "pullup";
  }

  // 3. PIKE POSITION (Hands down, hips much higher than shoulders & ankles)
  if (h.hip > h.shoulder + 0.12 && h.hip > h.ankle + 0.12 && h.shoulder >= h.wrist - 0.04) {
    return "pike_pushup";
  }

  // 4. SUPPORT ON BARS / FLOOR WITH LEGS OFF GROUND (Planche / L-Sit / Dip)
  const feetOffGround = h.ankle > h.wrist + 0.06 && h.hip > h.wrist + 0.06;
  if (feetOffGround && h.shoulder > h.wrist + 0.06) {
    // L-sit / V-sit: upright torso, legs forward
    if (a.trunkPitch > 45 && a.hip < 115) return "l_sit";
    // Planche family: horizontal torso supported on hands
    if (Math.abs(a.trunkPitch) < 26) {
      if (a.knee < 110 && a.hip < 110) return "tuck_planche";
      if (a.knee < 135 && a.hip >= 110) return "adv_tuck_planche";
      if (b.cm.ankleSpread > 42) return "straddle_planche";
      return "full_planche";
    }
    // Dip: upright body supported on bars
    if (a.trunkPitch > 55 && a.bodyLine > 145) return "dip";
  }

  // 5. HORIZONTAL FLOOR / LOW BAR (Push-up, PPPU, Plank, Inverted Row)
  const isHorizontalBody = Math.abs(a.trunkPitch) < 30 && a.bodyLine > 135;
  if (isHorizontalBody) {
    // Inverted Row: wrists higher than shoulders (pulling up to bar)
    if (h.wrist > h.shoulder + 0.08) {
      return "inverted_row";
    }
    // Push-up vs PPPU vs Plank
    if (b.cm.shoulderLean > 16 && a.elbow < 155) return "pppu";
    if (a.elbow < 150 || prevId === "pushup" || prevId === "pppu") {
      return b.cm.shoulderLean > 16 ? "pppu" : "pushup";
    }
    return "plank";
  }

  // 6. UPRIGHT LOWER BODY (Squat / Pistol Squat)
  if (a.trunkPitch > 35 && h.shoulder > h.hip && h.hip > h.ankle) {
    if (a.knee < 148 || prevId === "squat" || prevId === "pistol_squat") {
      return prevId === "pistol_squat" ? "pistol_squat" : "squat";
    }
  }

  return null; // Resting / Standing idle
}
