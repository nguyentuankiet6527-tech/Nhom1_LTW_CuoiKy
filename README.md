# BếpNhà — Sổ tay công thức nấu ăn (MERN Stack)

Dự án web hoàn chỉnh cho **Đề 3: Sổ tay công thức nấu ăn**, xây dựng theo kiến trúc MERN (**MongoDB + Express + React + Node.js**) đáp ứng đầy đủ các tiêu chí ES6, React Hooks, React Router SPA, Context API, Redux Toolkit, REST API, MongoDB Aggregation Pipeline và xác thực JWT + phân quyền role.

- **Bản demo trực tuyến:** https://bep-nha-nhom1.netlify.app/

## 1. Cấu trúc thư mục

```text
so-tay-cong-thuc/
├── package.json              # Script tiện ích ở root
├── server/                   # Backend Node.js + Express + Mongoose (ES Modules)
│   ├── .env.example          # Mẫu biến môi trường (copy thành .env)
│   ├── uploads/              # Thư mục lưu ảnh người dùng tải lên
│   └── src/
│       ├── config/db.js      # Kết nối MongoDB
│       ├── models/           # 6 collections: User, Category, Recipe, Review, Favorite, MealPlan
│       ├── middleware/       # JWT auth, authorize role, validate, multer upload, error handler
│       ├── utils/            # AppError, asyncHandler, jwt, normalize (tiếng Việt + đơn vị)
│       ├── controllers/      # Business logic tách riêng từng resource
│       ├── routes/           # Express Router theo danh từ số nhiều
│       ├── app.js
│       ├── server.js
│       └── seed.js           # Dữ liệu mẫu (3 user, 6 loại món, 12 công thức, 15 review, thực đơn tuần)
└── client/                   # Frontend React 18 + Vite + Tailwind CSS v3
    ├── public/
    │   ├── _redirects        # SPA fallback cho Netlify (/* /index.html 200)
    │   └── images/           # 16 ảnh SVG minh họa sẵn (chạy offline không lỗi 404)
    └── src/
        ├── services/         # Axios instance + 8 service module
        ├── hooks/            # 4 custom hooks: useFetch, useDebounce, useLocalStorage, useAuth
        ├── context/          # AuthContext, ThemeContext (Dark/Light), ToastContext
        ├── store/            # Redux Toolkit: favoritesSlice, mealPlanSlice
        ├── utils/            # constants, formatters, validators, shoppingList
        ├── components/       # 28 component tái sử dụng (ui, layout, recipe, mealplan)
        └── pages/            # 14 trang (khách, thành viên, admin nested routes gồm phân quyền user, 404)
```

## 2. Yêu cầu môi trường

- Node.js **>= 18** và npm
- Tài khoản MongoDB Atlas (đã cho phép IP truy cập ở mục **Network Access**, ví dụ thêm `0.0.0.0/0` khi phát triển cục bộ)

## 3. Hướng dẫn cài đặt & chạy nhanh

### Bước 1: Cấu hình biến môi trường Backend
Sao chép `server/.env.example` thành `server/.env`:
- **Windows (PowerShell):** `copy server\.env.example server\.env`
- **macOS / Linux:** `cp server/.env.example server/.env`

Mở `server/.env` và cập nhật:
```env
MONGODB_URI=mongodb+srv://<DB_USER>:<MAT_KHAU_THAT>@<CLUSTER_URL>.mongodb.net/recipe_notebook?retryWrites=true&w=majority
JWT_SECRET=<CHUOI_BI_MAT_IT_NHAT_32_KY_TU>
PRIMARY_ADMIN_EMAIL=admin@recipebook.vn
```
> **Lưu ý:** Nếu mật khẩu MongoDB có ký tự đặc biệt (`@`, `#`, `:`, `/`, `%`, ...), cần mã hóa URL (ví dụ `@` → `%40`). Không commit file `.env` lên Git.

### Bước 2: Cài đặt thư viện
```bash
cd server && npm install
cd ../client && npm install
```

### Bước 3: Nạp dữ liệu mẫu (seed)
```bash
cd server
npm run seed
```

### Bước 4: Chạy song song Backend & Frontend (2 terminal)

Terminal 1 (Backend — cổng `5000`):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend — cổng `5173`):
```bash
cd client
npm run dev
```

Mở trình duyệt tại: **http://localhost:5173**

> Vite dev server đã cấu hình proxy `/api` và `/uploads` sang `http://localhost:5000`, nên không cần tạo `client/.env` khi chạy local.

## 4. Tài khoản thử nghiệm (sau khi chạy `npm run seed`)

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| **Admin** | `admin@recipebook.vn` | `Password@123` |
| **Thành viên** | `member@recipebook.vn` | `Password@123` |
| **Thành viên** | `linh@recipebook.vn` | `Password@123` |

## 5. Tổng hợp tính năng & API chính

### Khách (không cần đăng nhập)
- `GET /api/recipes` — Danh sách công thức đã duyệt, tìm theo tên (`$regex`), lọc theo loại món, thời gian (`$lte`), độ khó, phân trang server-side (`page`, `limit`).
- `GET /api/recipes?ingredients=trứng,cà chua,tỏi` — Tìm theo nhiều nguyên liệu (hỗ trợ cả có dấu & không dấu), dùng `$in` + **Aggregation Pipeline** sắp xếp món khớp nhiều nhất lên đầu và trả danh sách nguyên liệu có sẵn / còn thiếu.
- `GET /api/recipes/:id` — Chi tiết công thức, nguyên liệu (hỗ trợ nhân/chia khẩu phần), các bước làm kèm ảnh và **Chế độ nấu từng bước có hẹn giờ** (`CookingModeModal`).
- `GET /api/recipes/:id/reviews` — Xem đánh giá 1–5 sao & bình luận đang hiển thị.
- `GET /api/categories` — Danh sách loại món kèm số lượng công thức (Aggregation `$group`).

### Thành viên (`role: member` hoặc `admin`)
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` — JWT (`sub`, `role`, có hạn `JWT_EXPIRES_IN`), mật khẩu băm `bcryptjs`.
- `POST /api/recipes`, `PUT /api/recipes/:id`, `DELETE /api/recipes/:id`, `GET /api/recipes/my` — Đăng/sửa/xóa công thức (form động thêm/bớt nguyên liệu & bước làm kèm ảnh URL hoặc upload `/api/uploads`). Kiểm tra quyền sở hữu ở backend.
- `POST /api/recipes/:id/reviews`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id` — Đánh giá 1–5 sao (compound unique index `{ recipe: 1, user: 1 }` đảm bảo 1 lần/người/món; tự động tính lại `averageRating` & `reviewCount`).
- `GET /api/favorites`, `POST /api/favorites`, `DELETE /api/favorites/:recipeId` — Quản lý yêu thích (đồng bộ qua Redux Toolkit `favoritesSlice`).
- `GET /api/meal-plans?weekStart=YYYY-MM-DD`, `PUT /api/meal-plans/slot`, `DELETE /api/meal-plans` — Lập thực đơn tuần 7 ngày × 3 bữa (Redux Toolkit `mealPlanSlice`).
- `GET /api/meal-plans/shopping-list?weekStart=YYYY-MM-DD` — Sinh danh sách đi chợ bằng **MongoDB Aggregation Pipeline** gộp trùng nguyên liệu + chuẩn hóa đơn vị (`gam/gr` → `g`, `trái` → `quả`, `muỗng canh` → `thìa canh`, ...), cộng dồn số lượng và hỗ trợ tick đã mua (lưu `localStorage`), sao chép và in.

### Quản trị viên (`role: admin`)
- `GET /api/admin/recipes`, `PATCH /api/admin/recipes/:id/status` — Duyệt hoặc từ chối công thức mới kèm lý do.
- `GET /api/reviews`, `PATCH /api/reviews/:id/visibility` — Ẩn/hiện bình luận vi phạm (tự động tính lại điểm trung bình món ăn).
- `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` — CRUD loại món (chặn xóa nếu còn công thức đang dùng).
- `GET /api/admin/users`, `PATCH /api/admin/users/:id/role` — Danh sách người dùng (lọc theo vai trò, tìm theo tên/email, phân trang) và cấp/hạ quyền Quản trị viên (bảo vệ tài khoản Quản trị gốc và chặn tự thay đổi quyền chính mình).
- `GET /api/admin/stats/top-rated` & `GET /api/admin/stats/overview` — Thống kê món được đánh giá cao nhất và tổng quan bằng **MongoDB Aggregation Pipeline**.

## 6. Ghi chú kỹ thuật
- **Quy chuẩn ES6:** Không dùng `var`, sử dụng arrow function, destructuring, spread/rest, template string, `async/await`, cập nhật state bất biến trong React & Redux Toolkit.
- **Bảo mật:** Mật khẩu băm bằng `bcryptjs` (`select: false` + xóa khỏi `toJSON`), payload JWT chỉ chứa `{ sub, role }`, phân quyền & kiểm tra sở hữu tại middleware/controller backend, tách hoàn toàn biến nhạy cảm trong `.env`.

## 7. Phân công thành viên Nhóm 01

| Thành viên | GitHub | Phần việc chính phụ trách |
| --- | --- | --- |
| **Nguyễn Tuấn Kiệt** *(Nhóm trưởng)* | `nguyentuankiet6527-tech` | Khởi tạo kiến trúc MERN, kết nối MongoDB, xác thực JWT, layout/UI chung, cấu hình deploy, review & tích hợp PR, tài liệu |
| **Đoàn Viết Sỹ** | `sy31052007-crypto` | CRUD công thức, form động nguyên liệu/bước làm, chế độ nấu ăn (`CookingModeModal`), duyệt bài admin |
| **Lê Hoàng Bảo Linh** | `lehoanhbaolinh-beep` | Trang chủ, bộ lọc, phân trang, tìm kiếm đa nguyên liệu (`normalize`, `IngredientSearchBox`) |
| **Bùi Thanh Nga** | `tnga2001` | Thực đơn tuần 7×3 (`MealPlan`), gộp danh sách đi chợ (`Aggregation Pipeline`, `shoppingList`), in ấn |
| **Đỗ Nguyễn Mạnh Dũng** | `dungdnm07082007-web` | Đánh giá sao & bình luận (`Review`), yêu thích (`Favorite`, Redux `favoritesSlice`), kiểm duyệt bình luận |
| **Đào Duy Hiếu Anh** | `dduyhieuanh` | Quản lý danh mục (`Category`), phân quyền người dùng (`/admin/users`), thống kê admin, dữ liệu mẫu (`seed.js`), bảo mật tải ảnh (`Multer` + magic bytes) |