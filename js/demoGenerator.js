function createBaseSkeleton(poseType, phase, swayOffset = 0) {
  const pts = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.98 }));

  if (poseType === "handstand") {
    const sag = phase > 0.65 ? (phase - 0.65) * 0.16 : 0;
    pts[15] = pts[16] = { x: 0.48, y: 0.85, visibility: 0.99 };
    pts[13] = pts[14] = { x: 0.48, y: 0.71, visibility: 0.99 };
    pts[11] = pts[12] = { x: 0.48, y: 0.57, visibility: 0.99 };
    pts[0] = { x: 0.46, y: 0.62, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.48 + sag, y: 0.37, visibility: 0.99 };
    pts[25] = pts[26] = { x: 0.48 + sag * 0.7 + swayOffset * 0.5, y: 0.23, visibility: 0.99 };
    pts[27] = pts[28] = { x: 0.48 + swayOffset, y: 0.10, visibility: 0.99 };
  } else if (poseType === "pushup_floor") {
    // Reps 1-6 good, Reps 7-8 hip sags low, Reps 9-10 collapses onto the floor (y = 0.85)!
    const collapse = phase > 0.78;
    const dip = collapse ? 1.0 : Math.sin((phase * 10 % 1) * Math.PI);
    const hipY = collapse ? 0.83 : (0.63 + dip * 0.09 + (phase > 0.55 ? 0.05 : 0));
    const shoulderY = collapse ? 0.82 : (0.55 + dip * 0.16);
    pts[15] = pts[16] = { x: 0.28, y: 0.85, visibility: 0.99 };
    pts[13] = pts[14] = { x: 0.24 - dip * 0.04, y: 0.72 + dip * 0.09, visibility: 0.99 };
    pts[11] = pts[12] = { x: 0.30, y: shoulderY, visibility: 0.99 };
    pts[0] = { x: 0.22, y: shoulderY - 0.01, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.54, y: hipY, visibility: 0.99 };
    pts[25] = pts[26] = { x: 0.70, y: collapse ? 0.84 : (0.74 + dip * 0.04), visibility: 0.99 };
    pts[27] = pts[28] = { x: 0.85, y: 0.85, visibility: 0.99 };
  } else {
    const drop = phase > 0.6 ? (phase - 0.6) * 0.18 : 0;
    pts[15] = pts[16] = { x: 0.32, y: 0.20, visibility: 0.99 };
    pts[13] = pts[14] = { x: 0.33, y: 0.33, visibility: 0.99 };
    pts[11] = pts[12] = { x: 0.34, y: 0.46, visibility: 0.99 };
    pts[0] = { x: 0.26, y: 0.45, visibility: 0.95 };
    pts[23] = pts[24] = { x: 0.56, y: 0.47 + drop, visibility: 0.99 };
    pts[25] = { x: 0.72, y: 0.44 + drop * 1.2, visibility: 0.99 };
    pts[26] = { x: 0.72, y: 0.51 + drop * 1.2, visibility: 0.99 };
    pts[27] = { x: 0.86, y: 0.42 + drop * 1.4, visibility: 0.99 };
    pts[28] = { x: 0.86, y: 0.54 + drop * 1.4, visibility: 0.99 };
  }
  return pts;
}

export function buildDemoSet(type) {
  const defaultFloor = { p1: { x: 0.06, y: 0.86 }, p2: { x: 0.94, y: 0.86 }, normal: { x: 0, y: -1 } };

  if (type === "pushup_floor") {
    const frames = [];
    const commentaryLog = [];
    const chips = [
      { label: "R1 (86°)", type: "ok" },
      { label: "R2 (85°)", type: "ok" },
      { label: "R3 (87°)", type: "ok" },
      { label: "R4 (88°)", type: "ok" },
      { label: "R5 (104°)", type: "warn" },
      { label: "R6 (Chạm sàn)", type: "bad" }
    ];

    for (let i = 0; i < 100; i++) {
      const t = +(i * 0.1).toFixed(1);
      const prog = i / 100;
      const pts = createBaseSkeleton("pushup_floor", prog);
      const isCollapse = prog > 0.78;
      const isWarn = prog > 0.55 && !isCollapse;
      const hipCm = isCollapse ? 4 : isWarn ? 17 : 34;
      const status = isCollapse ? "fault" : isWarn ? "warn" : "ok";
      const verdict = isCollapse ? "CHẠM SÀN" : isWarn ? "TẠM ĐƯỢC" : "CHUẨN FORM";
      const faults = isCollapse
        ? ["Thân chạm sàn (Hông cách sàn 4cm) — Dừng tính rep"]
        : isWarn
        ? ["Lưng hơi võng 8°, hông hạ thấp còn 17cm"]
        : [];

      frames.push({
        t,
        pts,
        com: { x: 0.48, y: isCollapse ? 0.82 : 0.66 },
        floor: defaultFloor,
        floorCm: { hip: hipCm, shoulder: isCollapse ? 6 : 38, ankle: 2 },
        angles: { elbow: isCollapse ? 62 : 95, shoulder: 68, hip: isWarn ? 166 : 177, knee: 178, bodyLine: isWarn ? 166 : 177 },
        swayCm: 0.6,
        status,
        verdict,
        faults
      });
    }

    commentaryLog.push(
      { t: 0.5, frameIdx: 5, status: "ok", verdict: "CHUẨN FORM", message: "Rep 1–2: Khóa trục 177°, hông cách sàn 34cm ổn định." },
      { t: 3.2, frameIdx: 32, status: "ok", verdict: "CHUẨN FORM", message: "Rep 3–4: Độ sâu khuỷu 86°, kiểm soát tốt." },
      { t: 5.8, frameIdx: 58, status: "warn", verdict: "TẠM ĐƯỢC", message: "Rep 5: Lưng hơi võng 8°, hông sệ còn 17cm cách sàn." },
      { t: 8.0, frameIdx: 80, status: "fault", verdict: "CHẠM SÀN", message: "Hông và ngực hạ chạm sàn (4cm) — Bắt lỗi nằm sàn!" }
    );

    return {
      id: Date.now(),
      exerciseId: "pushup",
      exerciseName: "Push-up (Hít đất chuẩn)",
      category: "ĐẨY • BASIC",
      type: "rep",
      score: 6.4,
      metricsText: "6 Reps (4 chuẩn, 1 tạm được, 1 lỗi chạm sàn)",
      chips,
      diagnosis: "Giây 0–5.5s: Trục thân chuẩn (hông cách sàn 34cm). Giây 5.8s: Lưng hơi võng 8°. Từ giây 8.0s: Nằm chạm sàn (4cm) nên hệ thống ngắt điểm chuẩn.",
      recording: { duration: 10.0, frames, commentaryLog }
    };
  }

  if (type === "handstand") {
    const frames = [];
    const chips = [{ label: "Thử #1: Rớt 0.9s", type: "attempt" }];
    for (let i = 0; i < 120; i++) {
      const t = +(i * 0.1).toFixed(1);
      const prog = i / 120;
      const sway = Math.sin(i * 0.35) * (prog > 0.65 ? 0.032 : 0.008);
      const pts = createBaseSkeleton("handstand", prog, sway);
      const isFault = prog > 0.65;
      frames.push({
        t,
        pts,
        com: { x: 0.48 + sway * 0.4, y: 0.48 },
        floor: defaultFloor,
        floorCm: { hip: 86, shoulder: 48, ankle: 138 },
        angles: { elbow: 178, shoulder: isFault ? 158 : 174, hip: isFault ? 161 : 177, knee: 179, bodyLine: isFault ? 159 : 176 },
        swayCm: isFault ? 4.6 : 1.1,
        status: isFault ? "fault" : "ok",
        verdict: isFault ? "LỖI KỸ THUẬT" : "CHUẨN FORM",
        faults: isFault ? ["Ưỡn lưng Banana lệch 21° & sway 4.6cm"] : []
      });
      if (i % 10 === 0) chips.push({ label: `${i / 10 + 1}s (${isFault ? "4.6cm" : "1.1cm"})`, type: isFault ? "bad" : "ok" });
    }
    const commentaryLog = [
      { t: 1.0, frameIdx: 10, status: "ok", verdict: "CHUẨN FORM", message: "Mở vai 174°, trục thẳng 176°, chân cách sàn 138cm." },
      { t: 5.5, frameIdx: 55, status: "ok", verdict: "CHUẨN FORM", message: "Giữ thăng bằng tốt, vi dao động trọng tâm chỉ 1.1cm." },
      { t: 8.2, frameIdx: 82, status: "fault", verdict: "LỖI KỸ THUẬT", message: "Mỏi core: Lưng ưỡn Banana lệch 21°, dao động tăng lên 4.6cm." }
    ];
    return {
      id: Date.now(),
      exerciseId: "handstand",
      exerciseName: "Handstand (Trồng chuối thẳng)",
      category: "CORE & THĂNG BẰNG • SKILL",
      type: "static",
      score: 7.2,
      metricsText: "Giữ 12.0s (7.8s chuẩn form) • Thử 1 lần (0.9s)",
      chips,
      diagnosis: "Giây 1–7.8s: Mở vai 174° và giữ trục thẳng vững. Từ giây 8s: Lưng ưỡn Banana 21° và cổ chân lắc 4.6cm.",
      recording: { duration: 12.0, frames, commentaryLog }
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
      floor: { p1: { x: 0.06, y: 0.90 }, p2: { x: 0.94, y: 0.90 }, normal: { x: 0, y: -1 } },
      floorCm: { hip: isFault ? 68 : 79, shoulder: 80, ankle: isFault ? 58 : 78 },
      angles: { elbow: 175, shoulder: 88, hip: isFault ? 161 : 176, knee: 176, bodyLine: isFault ? 161 : 177 },
      swayCm: isFault ? 3.5 : 0.9,
      status: isFault ? "fault" : "ok",
      verdict: isFault ? "LỖI KỸ THUẬT" : "CHUẨN FORM",
      faults: isFault ? ["Sệ hông khỏi trục ngang 19°"] : []
    });
    if (i % 10 === 0) chips.push({ label: `${i / 10 + 1}s`, type: isFault ? "bad" : "ok" });
  }
  const commentaryLog = [
    { t: 1.0, frameIdx: 10, status: "ok", verdict: "CHUẨN FORM", message: "Khóa thẳng khuỷu 175°, hông ngang vai cách sàn 79cm." },
    { t: 6.5, frameIdx: 65, status: "fault", verdict: "LỖI KỸ THUẬT", message: "Sệ hông 19° (tụt từ 79cm xuống 68cm) do mỏi cơ xô." }
  ];
  return {
    id: Date.now(),
    exerciseId: "straddle_front_lever",
    exerciseName: "Straddle Front Lever (Giữ tĩnh)",
    category: "KÉO • FRONT LEVER",
    type: "static",
    score: 7.3,
    metricsText: "Giữ 10.0s (6.0s chuẩn form)",
    chips,
    diagnosis: "Giây 1–6s: Khóa khuỷu 175° và giữ hông ngang chuẩn. Từ giây 6.5s: Sệ hông 19°.",
    recording: { duration: 10.0, frames, commentaryLog }
  };
}
