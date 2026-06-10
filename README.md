# Sign Language Translator 3D

Chuyển văn bản tiếng Anh thành ký hiệu ngôn ngữ ký hiệu ASL (Finger Spelling) với mô hình 3D tương tác, xây dựng bằng Three.js.

---

## Tính năng

- **Nhập văn bản** → tự động tách thành từng ký tự A–Z
- **Mô hình 3D bàn tay** cho từng ký tự (OrbitControls: xoay, zoom, pan)
- **Điều hướng**: nút Previous / Next + Swipe trái/phải + phím mũi tên
- **Auto Play**: phát tự động với tốc độ điều chỉnh (0.5s – 3s/ký tự)
- **Chế độ học tập**: hiển thị mô tả & mẹo ghi nhớ cho từng chữ cái
- **Dark / Light mode**: lưu localStorage
- **Responsive**: Desktop, Tablet, Mobile
- **Alphabet view**: bảng 26 chữ cái để nhấn xem nhanh

---

## Cài đặt & Chạy

### Yêu cầu
- Node.js ≥ 18
- npm ≥ 9

### 1. Cài dependencies

```bash
cd sign-language-translator
npm install
```

### 2. Lấy mô hình 3D (quan trọng!)

Xem mục **"Getting 3D Models"** bên dưới.  
Đặt file `A.glb` → `Z.glb` vào `frontend/models/`.

Để kiểm tra:
```bash
node generate-placeholders.js
```

### 3. Chạy server

```bash
npm start
# hoặc watch mode:
npm run dev
```

Mở trình duyệt: **http://localhost:3000**

---

## Getting 3D Models

Ứng dụng cần 26 file `.glb` (một per chữ cái A–Z) trong `frontend/models/`.

### Nguồn miễn phí

| Nguồn | Link | Ghi chú |
|---|---|---|
| Sketchfab | https://sketchfab.com/search?q=ASL+finger+spelling&type=models | Tìm "free" + "downloadable" |
| Poly Pizza | https://poly.pizza | Search "hand sign" |
| Kenney.nl | https://kenney.nl/assets | Various hand packs |
| GitHub ASL datasets | Search "asl glb 3d hand" | Nhiều dataset mở |

### Đặt tên file

File phải đặt tên chính xác: `A.glb`, `B.glb`, ..., `Z.glb`  
Đặt vào: `frontend/models/`

### Tạo bằng Blender (nâng cao)

1. Download pose tham khảo từ Lifeprint.com (ảnh ASL)
2. Tạo rig bàn tay trong Blender
3. Đặt pose từng chữ cái
4. Export → `.glb` (File > Export > glTF 2.0)

---

## Cấu trúc thư mục

```
sign-language-translator/
├── frontend/
│   ├── index.html          ← Trang chính
│   ├── css/
│   │   ├── style.css       ← Base styles, layout, typography
│   │   ├── viewer.css      ← 3D viewer, overlays, controls
│   │   ├── responsive.css  ← Tablet / mobile breakpoints
│   │   └── darkmode.css    ← Light mode overrides
│   ├── js/
│   │   ├── app.js          ← Orchestrator chính
│   │   ├── viewer.js       ← Three.js 3D viewer class
│   │   ├── translator.js   ← Text → character tokens
│   │   ├── controls.js     ← Prev/Next + swipe + keyboard
│   │   ├── autoplay.js     ← Auto-play timer logic
│   │   └── theme.js        ← Dark/light mode
│   └── models/             ← Đặt A.glb … Z.glb tại đây
│
├── backend/
│   ├── server.js           ← Express server
│   └── routes/
│       └── api.js          ← REST API endpoints
│
├── package.json
├── generate-placeholders.js ← Kiểm tra model files
└── README.md
```

---

## API Endpoints

| Method | URL | Mô tả |
|---|---|---|
| GET | `/api/health` | Server health check |
| GET | `/api/translate?text=HELLO` | Dịch text thành array ký tự |
| GET | `/api/letters` | Danh sách 26 chữ cái + mô tả |
| POST | `/api/translate/word` | *(Phase 2 – chưa có)* |
| POST | `/api/translate/sentence` | *(Phase 3 – chưa có)* |

Ví dụ:
```
GET /api/translate?text=HI
→ {
    "original": "HI",
    "characters": [
      { "char": "H", "type": "letter", "modelPath": "/models/H.glb", "description": "..." },
      { "char": "I", "type": "letter", "modelPath": "/models/I.glb", "description": "..." }
    ]
  }
```

---

## Keyboard Shortcuts

| Phím | Hành động |
|---|---|
| `→` / `↓` | Ký tự tiếp theo |
| `←` / `↑` | Ký tự trước |
| `Enter` (trong input) | Dịch |

---

## Roadmap

```
Phase 1 (hiện tại) — Finger Spelling
  ✅ Text → A-Z model sequence
  ✅ 3D viewer với OrbitControls
  ✅ Auto-play
  ✅ Learning mode

Phase 2 — Word-level Signs
  📋 Mỗi từ phổ biến có animation riêng (e.g. HELLO, THANKS, YES)
  📋 API: POST /api/translate/word

Phase 3 — Sentence Translation
  📋 NLP để tách câu thành từ/ký hiệu
  📋 Timeline animation cho cả câu

Phase 4 — AI Sign Language
  📋 MediaPipe Hands để phân tích ảnh/video
  📋 TensorFlow model chuyển text → bộ pose bàn tay
  📋 LLM để hiểu ngữ cảnh câu
```

---

## Công nghệ

- **Frontend**: HTML5, CSS3, JavaScript ES Modules
- **3D**: [Three.js r160](https://threejs.org) + GLTFLoader + OrbitControls + DRACOLoader
- **Backend**: Node.js + Express.js
- **Font**: Syne (display) + DM Sans (body) — Google Fonts

---

## License

MIT
