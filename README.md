# CaliLab Biomechanics AI (v2)

## Thay đổi chính trong bản v2
1. **Bỏ toàn bộ bài tập chân** (`Squat`, `Pistol Squat`).
2. **Mở rộng 45 bài Skill & bổ trợ thân trên** chia theo 5 nhóm, sắp xếp từ cơ bản → nâng cao:
   - **Planche & Bổ trợ:** Planche Lean, Frog Stand, Scapular Push-up, PPPU, Tuck Planche, Tuck Planche Push-up, Advanced Tuck Planche, Straddle Planche, Straddle Planche Push-up, Planche Press, Full Planche.
   - **Front Lever & Bổ trợ:** Scapular Pull-up, Tuck FL, Tuck FL Pull-up/Row, Advanced Tuck FL, Advanced Tuck FL Pull-up/Row, Front Lever Raise, Front Lever Negatives, Ice Cream Maker, Straddle FL, Straddle FL Pull-up/Row, Full FL.
   - **Handstand & 1-Arm Handstand (OAHS):** Wall Drill/Heel Pulls, Handstand, Straddle HS, Stag HS, Pike Push-up, Shoulder Taps, OAHS Weight Shift, HSPU, OAHS Finger Assist, One-Arm Handstand.
   - **Pull / Push / Skill khác:** Inverted Row, Push-up, Diamond Push-up, Dip, Pull-up, Archer Pull-up, Back Lever, Bar Muscle-Up.
   - **Core & Compression:** Plank/Hollow Body, Hanging Leg Raise/Toes-to-Bar, L-Sit/V-Sit, Dragon Flag, Human Flag.
3. **Tối ưu giao diện điện thoại (ngang & dọc) + ẩn thanh địa chỉ/search:**
   - Topbar thu gọn 1 dòng mỏng, tắt sticky trên điện thoại để cuộn xuống là thanh địa chỉ Chrome tự thu gọn.
   - Thêm nút **⛶ Full** (Fullscreen API) để ẩn hoàn toàn thanh search/URL của trình duyệt.
   - Hỗ trợ **PWA (`manifest.json` + `sw.js`)**: bấm **Cài App** hoặc menu trình duyệt → *Thêm vào màn hình chính* để mở full màn hình như app thật.
   - Chuyển toàn bộ bộ điều khiển (hướng đất, độ khắt khe, lọc nhóm, sắp xếp, chọn bài) vào **Drawer trượt `⚙ Chỉnh`** bấm bằng ngón tay cực gọn.
   - Ẩn HUD chữ mờ khi chưa bật camera, thêm cờ chống treo khung hình (`isProcessingFrame`) và tự giữ sáng màn hình (`Wake Lock`).

## Cách cập nhật lên GitHub
1. Giải nén file zip này.
2. Upload toàn bộ file/thư mục bên trong (gồm `index.html`, `manifest.json`, `sw.js`, `css/`, `js/`, `icons/`, `README.md`) lên **thư mục gốc** của repo `Calisthenic` (ghi đè file cũ).
3. Commit & chờ GitHub Pages build khoảng 30–60 giây.
