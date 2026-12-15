/**
 * AI Biomechanics & Body Composition Analyzer
 * - Works out-of-the-box with built-in biomechanical rule synthesis
 * - Upgrades automatically to Gemini Vision/Text API when user provides an API key
 */

export function getSavedApiKey() {
  return sessionStorage.getItem("calilab_gemini_key") || "";
}

export function saveApiKey(key) {
  if (key && key.trim()) sessionStorage.setItem("calilab_gemini_key", key.trim());
  else sessionStorage.removeItem("calilab_gemini_key");
}

export async function generateFullSessionReport(sets, anthro) {
  const apiKey = getSavedApiKey();

  const summaryPayload = sets.map((s, idx) => ({
    set: idx + 1,
    exercise: s.exerciseName,
    score: s.score,
    metrics: s.metricsText,
    diagnosis: s.diagnosis
  }));

  if (!apiKey) {
    return buildOfflineBiomechanicalReport(sets, anthro);
  }

  const prompt = `Bạn là chuyên gia cơ sinh học (Biomechanics) & HLV Calisthenics quốc tế.
Hồ sơ người tập: Cao ${anthro.height}cm, Nặng ${anthro.weight}kg (Mục tiêu ${anthro.targetWeight}kg), Body Fat ~${anthro.bodyFat}%.
Dữ liệu cảm biến khung xương toàn buổi tập:
${JSON.stringify(summaryPayload, null, 2)}

Hãy phân tích ngắn gọn, sắc bén theo 3 mục:
1. Đánh giá tổng quan kỹ thuật & độ ổn định trọng tâm qua từng Set.
2. Chỉ ra điểm gãy kỹ thuật lớn nhất (mốc giây hoặc rep bắt đầu hỏng form) và nguyên nhân giải phẫu (cơ yếu, thiếu mở vai, hay mất khóa xương chậu).
3. Gợi ý 3 bài bổ trợ (drills) khắc phục trực tiếp lỗi vừa mắc phải.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }
    );
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) return text;
  } catch (err) {
    console.warn("Gemini fallback to offline engine:", err);
  }

  return buildOfflineBiomechanicalReport(sets, anthro);
}

function buildOfflineBiomechanicalReport(sets, anthro) {
  const avgScore = (sets.reduce((a, s) => a + s.score, 0) / sets.length).toFixed(1);
  const lines = [
    `• Điểm kỹ thuật trung bình buổi tập: ${avgScore}/10 (${sets.length} Set hoàn thành) — Thể trạng hiện tại: ${anthro.height}cm / ${anthro.weight}kg (~${anthro.bodyFat}% mỡ).`,
    `• Diễn biến từng Set:`
  ];

  sets.forEach((s, i) => {
    lines.push(`  - Set ${i + 1} [${s.exerciseName}]: ${s.metricsText} → Điểm ${s.score}/10. (${s.diagnosis})`);
  });

  const leverageGain = (((anthro.weight - anthro.targetWeight) / anthro.weight) * 100).toFixed(1);
  if (anthro.weight > anthro.targetWeight) {
    lines.push(`• Tác động đòn bẩy (Leverage): Giảm từ ${anthro.weight}kg xuống ${anthro.targetWeight}kg sẽ giảm ~${leverageGain}% mô-men xoắn tại khớp vai, giúp giữ Planche / Front Lever lâu hơn rõ rệt.`);
  }
  lines.push(`• Khuyến nghị: Bấm nút "🦴 Xem lại khung xương" ở từng Set và chỉnh tốc độ 0.25x–0.5x để soi các đoạn xương tô đỏ & đường quỹ đạo trọng tâm (CoM).`);
  return lines.join("\n");
}

export async function analyzeBodyFatPhoto(base64DataUrl, anthro) {
  const apiKey = getSavedApiKey();
  if (!apiKey) {
    return [
      `• Phân tích theo chỉ số nhân trắc (${anthro.height}cm, ${anthro.weight}kg, eo ${anthro.waist}cm):`,
      `  - Tỷ lệ mỡ ước tính: ~${anthro.bodyFat}% | Khối lượng cơ nạc (LBM): ${anthro.lbm} kg.`,
      `  - Mức độ sẵn sàng Calisthenics: Ở ngưỡng ${anthro.bodyFat}%, tỷ lệ sức mạnh/trọng lượng đang ở mức khá. Khi siết về ${anthro.targetWeight}kg (giảm ~${(anthro.weight - anthro.targetWeight).toFixed(1)}kg mỡ thừa), áp lực lên cổ tay và cơ delta trước khi tập Planche/Handstand sẽ giảm đáng kể.`,
      `• Mẹo: Nhập thêm Gemini API Key ở góc trên nếu bạn muốn AI quét trực tiếp độ nét từng nhóm cơ trên tấm ảnh này.`
    ].join("\n");
  }

  const base64Clean = base64DataUrl.split(",")[1];
  const mimeType = base64DataUrl.substring(base64DataUrl.indexOf(":") + 1, base64DataUrl.indexOf(";"));

  const prompt = `Bạn là chuyên gia thể hình & Calisthenics. Người dùng cao ${anthro.height}cm, nặng ${anthro.weight}kg, vòng eo ${anthro.waist}cm.
Hãy quan sát ảnh vóc dáng này và đánh giá ngắn gọn:
1. Ước tính khoảng % Body Fat thực tế từ độ nét cơ bụng, vai, tay.
2. Nhận xét tỷ lệ cơ bắp thân trên (vai, lưng xô, core) phục vụ cho các skill Calisthenics (Handstand, Front Lever, Planche, Muscle-up).
3. Gợi ý mức cân nặng tối ưu nhất cho người cao ${anthro.height}cm để đạt đòn bẩy tốt nhất.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Clean } }
            ]
          }]
        })
      }
    );
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) return text;
  } catch (err) {
    console.warn("Vision API error:", err);
  }
  return "Không thể kết nối Gemini Vision. Vui lòng kiểm tra lại API Key.";
}
