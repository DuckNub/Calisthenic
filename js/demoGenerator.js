/**
 * Realistic Biomechanical Demo Generator
 * Creates multi-frame 33-landmark skeleton recordings so users can test
 * the Skeleton Replay Player, Micro-Sway Trail & Fault Highlighting immediately.
 */

function createBaseSkeleton(poseType, phase, swayOffset = 0) {
  const pts = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.98 }));

  if (poseType === "handstand") {
    // Inverted vertical alignment with subtle micro-sway at ankles
    const sag = phase > 0.65 ? (phase - 0.65) * 0.16 : 0; // Back arches after 65% of hold
    pts[15] = pts[16] = { x: 0.48, y: 0.86, visibility: 0.99 }; // Wrists on floor
    pts[13] = pts[14] = { x: 0.48, y: 0.72, visibility: 0.99 }; // Elbows
    pts[11] = pts[12] = { x: 0.48, y: 0.58, visibility: 0.99 }; // Shoulders
    pts[0] = { x: 0.46, y: 0.63, visibility: 0.95 }; // Head
    pts[23] = pts[24] = { x: 0.48 + sag, y: 0.38, visibility: 0.99 }; // Hips
    pts[25] = pts[26] = { x: 0.48 + sag * 0.7 + swayOffset * 0.5, y: 0.24, visibility: 0.99 }; // Knees
    pts[27] = pts[28] = { x: 0.48 + swayOffset, y: 0.11, visibility: 0.99 }; // Ankles
  } else if (poseType === "pushup") {
    // Horizontal push-up motion
    const dip = Math.sin(phase * Math.PI); // 0 -> 1 -> 0
    const sag = phase > 0.75 ? 0.06 : 0;
    pts[15] = pts[16] = { x: 0.28, y: 0.75, visibility: 0.99 }; // Hands
    pts[13] = pts[14] = { x: 0.24 - dip * 0.04, y: 0.63 + dip * 0.09, visibility: 0.99 }; // Elbows
    pts[11] = pts[12] = { x: 0.30, y: 0.52 + dip * 0.16, visibility: 0.99 }; // Shoulders
    pts[0] = { x: 0.22, y: 0.50 + dip * 0.16, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.54, y: 0.61 + dip * 0.09 + sag, visibility: 0.99 }; // Hips
    pts[25] = pts[26] = { x: 0.70, y: 0.68 + dip * 0.04, visibility: 0.99 }; // Knees
    pts[27] = pts[28] = { x: 0.85, y: 0.75, visibility: 0.99 }; // Ankles
  } else {
    // Straddle Front Lever hanging under bar
    const drop = phase > 0.6 ? (phase - 0.6) * 0.18 : 0;
    pts[15] = pts[16] = { x: 0.32, y: 0.20, visibility: 0.99 }; // Hands on bar
    pts[13] = pts[14] = { x: 0.33, y: 0.33, visibility: 0.99 }; // Straight arms
    pts[11] = pts[12] = { x: 0.34, y: 0.46, visibility: 0.99 }; // Shoulders
    pts[0] = { x: 0.26, y: 0.45, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.56, y: 0.47 + drop, visibility: 0.99 }; // Hips
    pts[25] = { x: 0.72, y: 0.44 + drop * 1.2, visibility: 0.99 };
    pts[26] = { x: 0.72, y: 0.51 + drop * 1.2, visibility: 0.99 };
    pts[27] = { x: 0.86, y: 0.42 + drop * 1.4, visibility: 0.99 };
    pts[28] = { x: 0.86, y: 0.54 + drop * 1.4, visibility: 0.99 };
  }
  return pts;
}

export function buildDemoSet(type) {
  if (type === "handstand") {
    const frames = [];
    const chips = [
      { label: "Thử #1: Rớt 0.8s", type: "attempt" },
      { label: "Thử #2: Rớt 1.4s", type: "attempt" }
    ];
    for (let i = 0; i < 140; i++) {
      const t = +(i * 0.1).toFixed(1);
      const prog = i / 140;
      const sway = Math.sin(i * 0.35) * (prog > 0.65 ? 0.032 : 0.008);
      const pts = createBaseSkeleton("handstand", prog, sway);
      const isFault = prog > 0.65;
      frames.push({
        t,
        pts,
        com: { x: 0.48 + sway * 0.4, y: 0.48 },
        angles: {
          elbow: 178,
          shoulder: isFault ? 158 : 174,
          hip: isFault ? 161 : 177,
          knee: 179,
          bodyLine: isFault ? 159 : 176
        },
        swayCm: isFault ? 4.8 : 1.1,
        status: isFault ? "fault" : "ok",
        faults: isFault ? ["Lưng bắt đầu ưỡn Banana (lệch 21°) & dao động 4.8cm"] : []
      });
      if (i % 10 === 0) {
        const sec = i / 10 + 1;
        chips.push({
          label: `${sec}s (${isFault ? "4.8cm" : "1.1cm"})`,
          type: isFault ? "bad" : "ok"
        });
      }
    }
    return {
      id: Date.now(),
      exerciseId: "handstand",
      exerciseName: "Handstand (Trồng chuối thẳng)",
      category: "STATIC SKILL",
      type: "static",
      score: 7.8,
      metricsText: "Giữ 14.0s (9.0s chuẩn form) • Đá thử 2 lần (0.8s, 1.4s)",
      chips,
      diagnosis: "Giây 1–9s: Khóa trục & mở vai rất vững (vi dao động 1.1cm). Từ giây 10s: Mỏi cơ lõi khiến lưng võng 21° và cổ chân lắc 4.8cm.",
      recording: { duration: 14.0, frames }
    };
  }

  if (type === "pushup") {
    const frames = [];
    const chips = [];
    for (let r = 1; r <= 20; r++) {
      const isLate = r >= 17;
      chips.push({
        label: `R${r} (${isLate ? "104°" : "86°"})`,
        type: r >= 19 ? "bad" : isLate ? "warn" : "ok"
      });
    }
    for (let i = 0; i < 160; i++) {
      const t = +(i * 0.1).toFixed(1);
      const repIdx = Math.floor(i / 8);
      const localPhase = (i % 8) / 8;
      const pts = createBaseSkeleton("pushup", localPhase + (repIdx > 16 ? 0.3 : 0));
      const isFault = repIdx >= 18;
      frames.push({
        t,
        pts,
        com: { x: 0.48, y: 0.58 + Math.sin(localPhase * Math.PI) * 0.08 },
        angles: {
          elbow: Math.round(170 - Math.sin(localPhase * Math.PI) * (repIdx >= 16 ? 66 : 84)),
          shoulder: 72,
          hip: isFault ? 162 : 176,
          knee: 178,
          bodyLine: isFault ? 161 : 176
        },
        swayCm: 0.6,
        status: isFault ? "fault" : repIdx >= 16 ? "warn" : "ok",
        faults: isFault ? ["Võng hông cuối set (lệch 19°)"] : []
      });
    }
    return {
      id: Date.now(),
      exerciseId: "pushup",
      exerciseName: "Push-up (Hít đất chuẩn)",
      category: "BASIC PUSH",
      type: "rep",
      score: 8.6,
      metricsText: "20 Reps (16 chuẩn, 2 nông cuối set, 2 lỗi võng hông)",
      chips,
      diagnosis: "Rep 1–16: Tốc độ & biên độ khuỷu tay 86° rất đều. Rep 17–18: Xuống hơi nông (104°). Rep 19–20: Bắt đầu võng lưng dưới.",
      recording: { duration: 16.0, frames }
    };
  }

  // Straddle Front Lever
  const frames = [];
  const chips = [];
  for (let i = 0; i < 100; i++) {
    const t = +(i * 0.1).toFixed(1);
    const prog = i / 100;
    const isFault = prog > 0.6;
    const pts = createBaseSkeleton("front_lever", prog);
    frames.push({
      t,
      pts,
      com: { x: 0.52, y: 0.47 + (isFault ? 0.04 : 0) },
      angles: {
        elbow: 175,
        shoulder: 88,
        hip: isFault ? 162 : 176,
        knee: 176,
        bodyLine: isFault ? 161 : 177
      },
      swayCm: isFault ? 3.4 : 0.9,
      status: isFault ? "fault" : "ok",
      faults: isFault ? ["Rớt hông dưới trục xà 19°"] : []
    });
    if (i % 10 === 0) {
      chips.push({ label: `${i / 10 + 1}s`, type: isFault ? "bad" : "ok" });
    }
  }
  return {
    id: Date.now(),
    exerciseId: "straddle_front_lever",
    exerciseName: "Straddle Front Lever",
    category: "FRONT LEVER PROGRESSION",
    type: "static",
    score: 8.0,
    metricsText: "Giữ 10.0s (6.0s ngang chuẩn)",
    chips,
    diagnosis: "Giây 1–6s: Khóa thẳng khuỷu tay 175° và giữ hông ngang hoàn hảo. Từ giây 7s: Cơ xô mỏi khiến hông hạ thấp 19°.",
    recording: { duration: 10.0, frames }
  };
}
