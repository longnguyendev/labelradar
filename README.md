# LabelRadar — B2B Prospecting OS cho ngành tem nhãn

**Đang chạy:** [https://labelradar.privatehub.dev](https://labelradar.privatehub.dev) · **Mã nguồn:** [github.com/longnguyendev/labelradar](https://github.com/longnguyendev/labelradar)

Website nội bộ giúp đội Marketing / B2B Sales tự động hóa việc tìm kiếm khách hàng mới theo quy trình **3 tầng dữ liệu**:

**Thương hiệu → Nhà máy gia công tại Việt Nam → Đầu mối & Cổng hợp tác**

Nền tảng được xây dựng từ skill `label-b2b-monthly-prospecting`, bổ sung phân quyền, dashboard quản lý, import/diff theo tháng, nhật ký outreach và báo cáo có thể xuất CSV.

![Dashboard](docs/screenshots/dashboard.png)

## Tính năng chính

- **Dashboard quản lý**: KPI thương hiệu mới theo tháng, phễu `New Brand → Mapped Factory → Verified Contact → Outreach Sent → Reply → RFQ`, bảng xếp hạng tiến độ nhân sự, cảnh báo follow-up quá hạn, danh sách lead ưu tiên chờ duyệt.
- **Quản lý thương hiệu**: Danh sách làm việc có bộ lọc theo kỳ, ngành, trạng thái, người phụ trách; cập nhật trạng thái ngay trên dòng; drawer chi tiết để xem nhà máy, đầu mối, ghi log tương tác và chỉnh sửa thông tin.
- **Bản đồ nhà máy**: Danh bạ pháp nhân OEM/ODM tại Việt Nam, chứng chỉ, loại tem phù hợp, map N–N với thương hiệu, xác minh nguồn quan hệ.
- **Đầu mối & kênh liên hệ**: Email, điện thoại, LinkedIn, nguồn bằng chứng, mức độ tin cậy, trạng thái xác minh. Không sinh email cá nhân nếu chưa có nguồn.
- **Cổng Partner / Supplier**: Danh sách riêng các thương hiệu có Vendor Onboarding / Responsible Sourcing, checklist hồ sơ năng lực 8 hạng mục, tiến độ hoàn thiện, trạng thái nộp hồ sơ và hạn nộp.
- **Import & Monthly Diff**: Tải CSV/Excel, dán CSV/TSV hoặc bảng Markdown. Hệ thống chuẩn hóa slug/tax_code, so khớp và báo rõ `Mới / Trùng / Cần cập nhật / Lỗi` trước khi ghi.
- **Báo cáo tháng**: Tóm tắt điều hành, bảng hiệu suất, danh sách thương hiệu mới, chốt snapshot vào `monthly_snapshots`, xuất CSV.
- **Đội ngũ & RBAC**: Tạo tài khoản, phân vai trò quản lý / nhân viên, khóa tài khoản, đặt lại mật khẩu.
- **Giao diện**: Next.js App Router + Tailwind, responsive, tối ưu cho desktop và mobile.

## Phân quyền

| Chức năng | Quản lý (`ADMIN`) | Nhân viên (`EXECUTIVE`) |
| --- | --- | --- |
| Xem dashboard, thương hiệu, nhà máy, đầu mối, cổng partner | ✅ | ✅ |
| Tạo thương hiệu / nhà máy / đầu mối, nhập liệu | ✅ | ✅ |
| Cập nhật trạng thái, ghi log, bổ sung thông tin thị trường | ✅ | ✅ |
| Giao việc, sửa tên/slug/kỳ đầu tiên, xóa dữ liệu gốc | ✅ | ❌ |
| Duyệt lead ưu tiên (Direct / Factory-First) | ✅ | ❌ |
| Xác minh / xóa đầu mối | ✅ | ❌ (chỉ xác minh bởi quản lý) |
| Chốt snapshot, xuất báo cáo tháng | ✅ | ❌ |
| Quản lý tài khoản, phân quyền | ✅ | ❌ |

Quyền được kiểm soát ở API bằng JWT guard + role guard; giao diện chỉ ẩn các hành động không được phép.

## Kiến trúc

```
                    ┌──────────────────────────────────────────┐
                    │        Next.js 15 (App Router)           │
                    │  React 19 · Tailwind CSS · Lucide icons  │
                    └───────────────────┬──────────────────────┘
                                        │ /api/* (rewrite nội bộ)
                    ┌───────────────────▼──────────────────────┐
                    │           NestJS 11 REST API             │
                    │  JWT cookie · RBAC · Import/Diff engine  │
                    │  Dashboard aggregator · CSV export       │
                    └───────────────────┬──────────────────────┘
                                        │ Prisma 6
                    ┌───────────────────▼──────────────────────┐
                    │       PostgreSQL 17 (Coolify managed)    │
                    │  brands · factories · contacts · logs    │
                    │  monthly_snapshots · import_batches ...  │
                    └──────────────────────────────────────────┘
```

Một container duy nhất chạy NestJS (port nội bộ `4000`) và Next.js (port `3000`), Next.js rewrite `/api/*` sang API. Database là PostgreSQL standalone được quản lý trên Coolify.

### Công nghệ

- **Frontend**: Next.js 15.5.29, React 19, Tailwind CSS 3.4, TypeScript.
- **Backend**: NestJS 11.1.18, Prisma 6, PostgreSQL 17, JWT trong cookie `HttpOnly`, bcrypt.
- **Import**: `csv-parse` 7, SheetJS 0.20.3, tự viết lớp chuẩn hóa tiêu đề tiếng Việt và diff theo khóa nghiệp vụ.
- **Triển khai**: Node 24, Dockerfile multi-stage, runtime chỉ còn production dependencies (không npm/pnpm/esbuild), health check nội bộ bằng Node, chạy migration tự động khi container khởi động.

## Mô hình dữ liệu

Các bảng chính (ánh xạ snake_case trong PostgreSQL):

| Nhóm | Bảng | Ghi chú |
| --- | --- | --- |
| Danh mục | `brands` | `slug` unique, `first_seen_month` bất biến, `priority_approved`, trạng thái pipeline |
| Danh mục | `factories` | `tax_code` unique (nullable), tỉnh, KCN, chứng chỉ, loại tem phù hợp |
| Liên kết | `brand_factories` | N–N có nguồn quan hệ, role Tier 1/Tier 2, cơ hội tem nhãn |
| Liên kết | `contacts` | Gắn brand hoặc factory, độ tin cậy, trạng thái xác minh, nguồn |
| Nhật ký | `activities` | Kênh, giai đoạn, ghi chú, ngày follow-up, người thực hiện |
| Portal | `partner_portals` | Checklist JSON, trạng thái hồ sơ, hạn nộp |
| Báo cáo | `monthly_snapshots` | Số liệu đóng băng theo tháng |
| Kiểm toán | `import_batches` | Lưu preview và kết quả từng lượt import |
| Tài khoản | `users` | Vai trò `ADMIN` / `EXECUTIVE`, trạng thái hoạt động |

### Quy tắc toàn vẹn dữ liệu

- `first_seen_month` của thương hiệu đã tồn tại **không bao giờ bị ghi đè** khi import lại.
- Thương hiệu vắng mặt trong kỳ mới **không bị xóa**; giữ lại để kiểm chứng kỳ sau.
- Slug thương hiệu bỏ hậu tố pháp lý (`AG`, `Group`, `Vietnam`, `Co., Ltd`...): `Adidas AG` → `adidas`.
- Nhà máy ưu tiên so khớp theo `tax_code`, sau đó theo slug tên pháp nhân.
- Tên thương hiệu gốc không bị đổi bởi import; chỉ cập nhật các trường có thay đổi thực sự.
- Đầu mối mới chỉ được tạo khi có tên và đối tượng liên kết; email chỉ lưu khi có nguồn.
- Không tự suy đoán email/LinkedIn; dữ liệu mẫu dùng tên nhóm chức năng thay cho cá nhân cụ thể.

## Import & so khớp

Định dạng hỗ trợ:

- CSV (phẩy hoặc chấm phẩy), TSV.
- Excel `.xlsx` / `.xls` (sheet đầu tiên).
- Bảng Markdown do agent tạo (dòng bắt đầu bằng `|`).
- Dán trực tiếp vào ô văn bản.

Header tiếng Việt không dấu và tiếng Anh được nhận diện tự động. Một số cột tiêu biểu:

**Brands**

```csv
brand_name,brand_slug,industry,segment,country,vn_presence_type,supplier_portal_url,source_url,priority_track
Acme Activewear,,apparel,Activewear,Việt Nam,OEM/ODM Outsourcing,https://example.com/suppliers,https://example.com/source,Factory-First Pitch
```

**Factories**

```csv
factory_name,tax_code,province,industrial_park,certifications,label_types_fit,brands_served,source_url
TKG Taekwang Vina,,Đồng Nai,KCN Nhơn Trạch 3,"BSCI; ISO 9001; LWG","Tem dệt; Nhãn care",nike;adidas,https://example.com/source
```

**Contacts**

```csv
entity_type,entity_slug,contact_name,role_title,email,phone,linkedin_url,contact_source_url,confidence_level,is_verified,priority_track
BRAND,acme-activewear,Vendor Onboarding Team,Supplier Onboarding,,,,https://example.com/source,Medium,false,Direct Vendor Portal
```

Tải file mẫu trực tiếp trong trang **Nhập liệu** hoặc qua `GET /api/imports/template?type=BRANDS`.

## Chạy local

Yêu cầu: Node.js >= 20 (khuyến nghị 24), pnpm 10.34.5, PostgreSQL 17 (hoặc dùng database Coolify).

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
# Sửa DATABASE_URL trong apps/api/.env cho đúng môi trường
pnpm db:generate
pnpm --filter api exec prisma migrate deploy
pnpm db:seed
pnpm dev
```

Mở `http://localhost:3000`.

Build production:

```bash
pnpm build
pnpm start
```

`pnpm start` chạy `scripts/start.mjs`: migrate → seed (nếu `SEED_DEMO=true`) → NestJS :4000 → Next.js :3000. Next.js rewrite `/api/*` sang API nội bộ.

### Tài khoản seed

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản lý | `admin@labelradar.vn` | `Admin@12345` |
| Nhân viên | `quan@labelradar.vn` | `Demo@12345` |
| Nhân viên | `lan@labelradar.vn` | `Demo@12345` |

> **Chỉ dùng cho local/demo.** Bản production tại `https://labelradar.privatehub.dev` đã được xoay vòng mật khẩu cho cả ba tài khoản và đặt `SEED_DEMO=false`; các mật khẩu trong bảng trên không còn đăng nhập được. Seed tự bỏ qua nếu database đã có thương hiệu. Reset dữ liệu mẫu (xóa toàn bộ nghiệp vụ): `FORCE_RESEED=true pnpm db:seed` — **chỉ dùng ở môi trường demo**.

## Triển khai trên Coolify

Bản deploy hiện tại: project `labelradar`, ứng dụng `labelradar` (Next.js + NestJS trong một container), database `labelradar-db` (PostgreSQL 17), domain `https://labelradar.privatehub.dev` đi qua Cloudflare Tunnel. Image vượt qua bước quét lỗ hổng của Coolify ở chế độ Strict.

### 1. Database

Tạo một **PostgreSQL** standalone trong project mới:

- Name: `labelradar-db`.
- Database: `labelradar`
- User: `labelradar`
- Password: chuỗi ngẫu nhiên mạnh.
- Không cần bật public port; ứng dụng kết nối qua network nội bộ Coolify.

### 2. Application

Tạo application từ GitHub public repository `https://github.com/longnguyendev/labelradar`, branch `main`:

- Build pack: **Dockerfile**
- Dockerfile: `/Dockerfile`
- Port exposes: `3000`
- Tắt **Health check** của Coolify để dùng `HEALTHCHECK` trong Dockerfile. Image cố ý không chứa `curl`/`wget`/npm/pnpm; Dockerfile tự kiểm tra `http://127.0.0.1:3000/api/health` bằng Node.
- Domain: trỏ tới server Coolify đang chạy (ví dụ `https://labelradar.privatehub.dev`).

Environment variables:

```env
# Lấy từ Coolify → database → Internal Database URL, đổi scheme thành postgresql:// và thêm ?schema=public
DATABASE_URL=postgresql://labelradar:<password>@<internal-db-host>:5432/labelradar?schema=public
JWT_SECRET=<chuỗi ngẫu nhiên >= 48 ký tự>
COOKIE_SECURE=true
SEED_DEMO=true
CORS_ORIGINS=https://<domain-cua-ban>
```

Sau lần deploy đầu tiên:

1. Đăng nhập, đổi mật khẩu tài khoản quản lý.
2. Đặt `SEED_DEMO=false` để không seed lại nếu database bị làm trống.
3. Xóa / thay dữ liệu mẫu bằng import thật.

### 3. Cloudflare Tunnel (nếu domain đi qua tunnel)

Thêm Public Hostname trong Cloudflare Zero Trust:

- Subdomain: `labelradar`
- Domain: `privatehub.dev`
- Service: sao chép đúng giá trị đang dùng cho `harness.privatehub.dev` (thường là `http://coolify:80` hoặc `http://localhost:80`).

Kiểm tra: `https://labelradar.privatehub.dev/login` phải trả về trang đăng nhập LabelRadar, không còn trang `503 Site not available`.

### Kiểm tra sau deploy

```bash
curl -fsS https://<domain>/api/health
# {"status":"ok","service":"labelradar-api",...}
```

## API chính

Tất cả endpoint dưới `/api`; xác thực bằng cookie `lp_session` (JWT HttpOnly).

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `POST` | `/auth/login` | Đăng nhập, set cookie phiên |
| `GET` | `/dashboard?month=YYYY-MM` | KPI, phễu, xu hướng, đội ngũ, follow-up quá hạn |
| `GET/POST` | `/brands` | Danh sách / tạo thương hiệu |
| `GET/PATCH/DELETE` | `/brands/:id` | Chi tiết / cập nhật / xóa (admin) |
| `PATCH` | `/brands/:id/assign` | Giao việc (admin) |
| `PATCH` | `/brands/:id/priority-approval` | Duyệt lead ưu tiên (admin) |
| `POST` | `/brands/:id/activities` | Ghi log tương tác |
| `GET/POST/PATCH/DELETE` | `/factories` | Nhà máy & mapping thương hiệu |
| `GET/POST/PATCH/DELETE` | `/contacts` | Đầu mối & xác minh |
| `GET/PATCH` | `/partners` | Cổng Partner, checklist hồ sơ |
| `POST` | `/imports/preview` | Phân tích file/văn bản, trả về diff |
| `POST` | `/imports/:id/commit` | Ghi các dòng hợp lệ |
| `GET` | `/reports/monthly` | Báo cáo tháng (admin) |
| `GET` | `/reports/monthly/export` | Xuất CSV (admin) |
| `POST` | `/dashboard/snapshot` | Chốt số liệu tháng (admin) |
| `GET/POST/PATCH` | `/users` | Quản lý tài khoản (admin) |

## Cấu trúc thư mục

```
apps/
  api/
    prisma/          # schema, migration, seed demo
    src/
      auth/ users/ brands/ factories/ contacts/
      dashboard/ imports/ partners/ reports/
  web/
    app/(workspace)/ # dashboard, brands, factories, contacts,
                     # partners, import, reports, team
    components/      # AppShell, charts, drawers, modals, UI
    lib/             # API client, types, nhãn tiếng Việt
scripts/start.mjs    # chạy API + web + migration trong container
Dockerfile
docs/screenshots/
```

## Ghi chú dữ liệu mẫu

Seed phục vụ trình diễn và kiểm thử luồng. Tên thương hiệu/nhà máy là dữ liệu mẫu lấy cảm hứng từ ngành, **không phải danh sách đã xác minh pháp lý**. Liên kết thương hiệu – nhà máy, chứng chỉ, website nguồn cần được đối chiếu lại trước khi dùng thật. Không có email cá nhân giả được tạo; các “đầu mối” mẫu là tên nhóm chức năng (`Vendor Onboarding Team`, `Phòng Thu mua`...).

## Ảnh giao diện

| Thương hiệu | Nhà máy |
| --- | --- |
| ![Brands](docs/screenshots/brands.png) | ![Factories](docs/screenshots/factories.png) |

| Cổng Partner | Nhập liệu & Diff |
| --- | --- |
| ![Partners](docs/screenshots/partners.png) | ![Import](docs/screenshots/import.png) |

| Báo cáo tháng |
| --- |
| ![Reports](docs/screenshots/reports.png) |

## Giấy phép

MIT
