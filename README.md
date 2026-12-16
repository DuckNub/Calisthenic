# CaliLab Biomechanics AI — Hướng Dẫn Sử Dụng (Không Cần Biết Code)

## 1. Cấu trúc thư mục đã chia gọn
- `index.html` — Giao diện chính (Phòng tập khung xương + Đo Body Fat).
- `css/style.css` — Giao diện tối tối ưu cho cả điện thoại và máy tính.
- `js/oneEuroFilter.js` — Bộ lọc chuyển động thích ứng One-Euro (chống rung khi giữ tĩnh, không trễ khi tập nhanh).
- `js/biomechanics.js` — Tính toán trọng tâm cơ thể (Center of Mass), quy đổi từng cm theo chiều cao người dùng & trục hướng mặt đất.
- `js/exerciseLibrary.js` — Thư viện hơn 20+ nhóm bài tập & skill Calisthenics (Handstand, Planche, Front/Back Lever, Tuck/Adv Tuck/Straddle, L-Sit, V-Sit, Muscle-up, Dip, Pull-up, Inverted Row, Pike Push-up, PPPU, Squat, Pistol Squat...).
- `js/skeletonRecorder.js` — Bộ ghi hình khung xương trên RAM (0 MB bộ nhớ máy) & trình phát lại có tua chậm 0.25x, tô đỏ khớp lỗi và vẽ quỹ đạo vi dao động.
- `js/poseEngine.js` — Tự động nhận diện lúc bắt đầu tập và tự động chốt set khi đứng dậy nghỉ.
- `js/bodyFat.js` — Tính tỷ lệ mỡ, khối lượng cơ nạc và cân nặng vàng cho từng chiều cao.
- `js/aiAnalyzer.js` — Tổng hợp báo cáo cơ sinh học (chạy sẵn Offline hoặc kết nối thêm Gemini API Key).

## 2. Cách mở lên dùng ngay (10 giây, miễn phí)
Vì trình duyệt chặn chạy file module JS nếu bấm đúp trực tiếp (`file://`), bạn chỉ cần đưa thư mục này lên web miễn phí trong 10 giây:
1. Giải nén file `cali-biomechanics-ai.zip`.
2. Truy cập **https://app.netlify.com/drop** (hoặc Vercel / GitHub Pages).
3. Kéo thả nguyên thư mục `cali-biomechanics-ai` vào khung thả trên trang web.
4. Nhận ngay đường link HTTPS mở trên điện thoại hoặc laptop để bật Camera tập luyện!
