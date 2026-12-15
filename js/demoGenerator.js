function createBaseSkeleton(poseType, phase, swayOffset = 0) {
  const pts = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.98 }));

  if (poseType === "handstand") {
    const sag = phase > 0.65 ? (phase - 0.65) * 0.16 : 0;
    pts[15] = pts[16] = { x: 0.48, y: 0.86, visibility: 0.99 };
    pts[13] = pts[14] = { x: 0.48, y: 0.72, visibility: 0.99 };
    pts[11] = pts[12] = { x: 0.48, y: 0.58, visibility: 0.99 };
    pts[0] = { x: 0.46, y: 0.63, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.48 + sag, y: 0.38, visibility: 0.99 };
    pts[25] = pts[26] = { x: 0.48 + sag * 0.7 + swayOffset * 0.5, y: 0.24, visibility: 0.99 };
    pts[27] = pts[28] = { x: 0.48 + swayOffset, y: 0.11, visibility: 0.99 };
  } else if (poseType === "pushup") {
    const dip = Math.sin(phase * Math.PI);
    const sag = phase > 0.75 ? 0.06 : 0;
    pts[15] = pts[16] = { x: 0.28, y: 0.75, visibility: 0.99 };
    pts[13] = pts[14] = { x: 0.24 - dip * 0.04, y: 0.63 + dip * 0.09, visibility: 0.99 };
    pts[11] = pts[12] = { x: 0.30, y: 0.52 + dip * 0.16, visibility: 0.99 };
    pts[0] = { x: 0.22, y: 0.50 + dip * 0.16, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.54, y: 0.61 + dip * 0.09 + sag, visibility: 0.99 };
    pts[25] = pts[26] = { x: 0.70, y: 0.68 + dip * 0.04, visibility: 0.99 };
    pts[27] = pts[28] = { x: 0.85, y: 0.75, visibility: 0.99 };
  } else {
    const drop = phase > 0.6 ? (phase - 0.6) * 0.18 : 0;
    pts[15] = pts[16] = { x: 0.32, y: 0.20, visibility: 0.99 };
    pts[13] = pts[14] = { x: 0.33, y: 0.33, visibility: 0.99 };
    pts[11] = pts[12] = { x: 0.34, y: 0.46, visibility: 0.99 };
    pts[0] = { x: 0.26, y: 0.45, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.56, y: 0.47 + drop, visibility: 0.99 };
    pts[25] = pts[26] = { x: 0.72, y: 0.44 + drop * 1.2, visibility: 0.99 };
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
        faults: isFault ? ["Ưỡn lưng Banana lệch 21° & dao động 4.8cm"] : []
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
      category: "CORE & THĂNG BẰNG • SKILL",
      type: "static",
      score: 7.1,
      metricsText: "Giữ 14.0s (9.0s chuẩn tuyệt đối) • Đá thử 2 lần (0.8s, 1.4s)",
      chips,
      diagnosis: "Giây 1–9s: Khóa trục & mở vai vững (dao động 1.1cm). Từ giây 10s: Mỏi cơ lõi khiến lưng ưỡn Banana 21° và cổ chân lắc 4.8cm.",
      recording: { duration: 14.0, frames }
    };
  }

  if (type === "pushup") {
    const frames = [];
    const chips = [];
    for (let r = 1; r <= 12; r++) {
      const isShallow = r >= 9 && r <= 10;
      const isSag = r >= 11;
      chips.push({
        label: `R${r} (${isShallow ? "108°" : "86°"})`,
        type: isSag ? "bad" : isShallow ? "warn" : "ok"
      });
    }
    for (let i = 0; i < 120; i++) {
      const t = +(i * 0.1).toFixed(1);
      const repIdx = Math.floor(i / 10);
      const localPhase = (i % 10) / 10;
      const pts = createBaseSkeleton("pushup", localPhase + (repIdx >= 10 ? 0.35 : 0));
      const isFault = repIdx >= 10;
      const isWarn = repIdx >= 8 && repIdx < 10;
      frames.push({
        t,
        pts,
        com: { x: 0.48, y: 0.58 + Math.sin(localPhase * Math.PI) * 0.08 },
        angles: {
          elbow: Math.round(170 - Math.sin(localPhase * Math.PI) * (isWarn ? 62 : 84)),
          shoulder: 72,
          hip: isFault ? 160 : 176,
          knee: 178,
          bodyLine: isFault ? 160 : 176
        },
        swayCm: 0.6,
        status: isFault ? "fault" : isWarn ? "warn" : "ok",
        faults: isFault ? ["Võng lưng/hông lệch 20° (7.5cm)"] : isWarn ? ["Xuống nông (khuỷu 108° > 92°)"] : []
      });
    }
    return {
      id: Date.now(),
      exerciseId: "pushup",
      exerciseName: "Push-up (Hít đất chuẩn)",
      category: "ĐẨY • CƠ BẢN",
      type: "rep",
      score: 7.4,
      metricsText: "12 Reps (8 chuẩn, 2 xuống nông, 2 lỗi võng hông)",
      chips,
      diagnosis: "Rep 1–8: Khuỷu 86° & trục lưng 176° chuẩn. Rep 9–10: Xuống nông (108° > 92°). Rep 11–12: Võng hông 20° khi đẩy lên.",
      recording: { duration: 12.0, frames }
    };
  }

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
        hip: isFault ? 161 : 176,
        knee: 176,
        bodyLine: isFault ? 161 : 177
      },
      swayCm: isFault ? 3.5 : 0.9,
      status: isFault ? "fault" : "ok",
      faults: isFault ? ["Sệ hông khỏi trục ngang 19°"] : []
    });
    if (i % 10 === 0) {
      chips.push({ label: `${i / 10 + 1}s`, type: isFault ? "bad" : "ok" });
    }
  }
  return {
    id: Date.now(),
    exerciseId: "straddle_front_lever",
    exerciseName: "Straddle Front Lever (Giữ tĩnh)",
    category: "KÉO • FRONT LEVER",
    type: "static",
    score: 7.2,
    metricsText: "Giữ 10.0s (6.0s chuẩn tuyệt đối)",
    chips,
    diagnosis: "Giây 1–6s: Khóa thẳng khuỷu 175° và giữ hông ngang chuẩn. Từ giây 7s: Mỏi cơ xô làm sệ hông 19°.",
    recording: { duration: 10.0, frames }
  };
}
