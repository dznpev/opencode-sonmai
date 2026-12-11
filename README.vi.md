# Sơn Mài

[English](https://github.com/dznpev/opencode-sonmai/blob/master/README.md) · **Tiếng Việt**

Bộ tuỳ biến cho [OpenCode Desktop](https://opencode.ai): năm theme màu tuyển sẵn, kiểu chữ,
chuyển động và cảm giác con trỏ — gói trong một trang cài đặt và một preset mang đi được.

> **Trạng thái:** pre-release `0.1.0`. Đã build và kiểm thử với OpenCode Desktop 2.5.0 trên
> Windows. Chưa publish lên npm; hiện cài từ chính repo này.

## Vì sao có plugin này

OpenCode Desktop cho bạn một danh sách theme và ba ô nhập font trống. Như vậy còn vài khoảng
trống:

- **Chọn font là đoán.** Gõ một font chưa cài thì app lặng lẽ rơi về font dự phòng. Không có
  gì cho biết font nào hỗ trợ tiếng Việt, hay chuỗi font sẽ trông ra sao.
- **Theme chỉ có danh sách.** Không xem trước được, và muốn thêm theme thì phải viết JSON.
- **Chuyển động và con trỏ không có tuỳ chỉnh nào.**

Sơn Mài lấp những chỗ đó mà không patch bundle của app.

## Tính năng

Năm tab trên cùng một preset:

| Tab | Điều khiển |
| --- | --- |
| Giao diện | Năm theme màu dưới dạng thẻ xem trước; bấm một thẻ là áp dụng |
| Chữ | Ba vai trò UI, code và terminal trên một danh mục: nhận diện font đã cài, tải font Google khi cần, ô mẫu xem trước tự sửa được, lọc theo trạng thái và ngôn ngữ, kèm độ đậm, giãn dòng, giãn chữ, tỉ lệ cỡ chữ |
| Hiệu ứng | Nền chuyển động, hiệu ứng xuất hiện tin nhắn, phản hồi rê chuột, chuyển panel, một núm cường độ chung |
| Con trỏ | Đèn theo con trỏ, con trỏ tự tạo hoặc tải lên, vệt con trỏ |
| Chung | Ngôn ngữ của riêng trang cài đặt, xuất và nhập preset |

Search có sẵn của Settings index các dòng ở trên: chọn một kết quả sẽ mở đúng tab và làm nổi
dòng đó.

Năm theme là **Lacquer**, **Ink**, **Jade**, **Cinnabar** và **Mist**, mỗi theme có bảng màu
sáng và tối. Chúng được đăng ký vào danh sách theme của app, nên dùng được ở mọi nơi theme
mặc định dùng được.

## Yêu cầu

- **OpenCode Desktop 2.5.0.** API plugin GUI còn thử nghiệm (`./gui-experimental` trong
  package) và có thể thay đổi giữa các bản app.
- **Node.js 24+** để build và chạy test. Không cần khi chỉ dùng plugin.

Đã kiểm trên Windows 11. Code không dùng API riêng của nền tảng, nhưng macOS và Linux chưa
được xác minh.

## Cài đặt

### Từ npm (sau lần publish đầu tiên)

Thêm plugin vào `opencode.json` toàn cục:

```jsonc
{
  "plugins": ["opencode-sonmai"]
}
```

### Từ repo này (hiện tại)

Clone, build một lần, rồi trỏ config vào thư mục:

```bash
git clone https://github.com/dznpev/opencode-sonmai.git
cd opencode-sonmai
npm install
npm run build
```

```jsonc
{
  "plugins": ["C:/Users/you/src/opencode-sonmai"]
}
```

Trên Windows dùng đường dẫn tuyệt đối với dấu `/`. File config nằm ở:

| Hệ điều hành | Đường dẫn |
| --- | --- |
| Windows | `%USERPROFILE%\.config\opencode\opencode.json` |
| macOS / Linux | `~/.config/opencode/opencode.json` |

Khởi động lại app, rồi mở **Settings › Sơn Mài**. Nếu không thấy, kiểm tra
**Settings › Extensions › Plugins** và mục [Xử lý sự cố](#xử-lý-sự-cố).

## Cách hoạt động

- **Theme.** Mỗi theme là một theme bình thường của app, do plugin đóng góp, nên xuất hiện
  trong Settings › Appearance. Bấm một thẻ sẽ ghi key `localStorage["opencode-theme-id"]` của
  app và bắn đúng `storage` event mà app vốn dùng để đồng bộ giữa các cửa sổ. Nhờ vậy một cú
  bấm là đủ, không cần khởi động lại. Nếu bị chặn ghi, thẻ báo rõ và chỉ sang Appearance.
- **Kiểu chữ.** Ghi đè bằng CSS custom property kèm `!important`, vì app tự set font bằng
  inline style. Font đã cài được nhận diện bằng cách đo mẫu chữ; danh mục hiển thị preview
  thật bằng chính đoạn mẫu bạn gõ, thay vì khẳng định font có sẵn. Font hệ thống không có
  thì có thể tải khi bạn yêu cầu: server lấy CSS từ Google Fonts, nhúng file thành data URL,
  renderer cache vào IndexedDB rồi inject `@font-face`. Lúc khởi động, font đã cache được
  khôi phục mà không cần mạng; font hệ thống luôn thắng bản tải về.
- **Hiệu ứng.** CSS sinh ra bám theo data attribute của app, và tự tắt theo thiết lập Reduce
  motion của app.
- **Con trỏ.** Một listener `pointermove`, gộp qua `requestAnimationFrame`; vị trí ghi bằng
  transform nên không rời compositor. Con trỏ hiện chưa tôn trọng Reduce motion; xem
  [Hạn chế](#hạn-chế).
- **Ngôn ngữ.** Picker chỉ đổi phần chữ của Sơn Mài. Ngôn ngữ giao diện OpenCode vẫn nằm ở
  nơi app đặt nó.
- **Preset.** Xem [Preset](#preset) bên dưới.

## Preset

Preset là một file JSON chứa các thiết lập hiển thị. Export ghi file vào nơi bạn chọn;
Import hiện tên preset, cảnh báo và gợi ý theme trước khi áp dụng.

- File preset giới hạn 256 KiB; ảnh con trỏ bên trong giới hạn 32 KiB.
- Ảnh con trỏ được vẽ từ nguồn không quá 512×512 thành 32×32.
- Preset có `version` lớn hơn 1 bị từ chối; bản này hiểu version 1.
- `recommends.theme` chỉ là gợi ý, không tự áp dụng — màn hình import hiện link sang
  Appearance.
- Ngôn ngữ giao diện đi theo preset.

## Quyền riêng tư và an toàn

- **Không có mạng ngầm.** Plugin không gọi mạng cho tới khi bạn xác nhận tải một font; lần
  gọi đó đi tới Google Fonts và kết quả được cache trong IndexedDB. Không telemetry, không
  analytics, không tải preset từ xa.
- **Đọc:** store của chính nó (`plugin.opencode-sonmai.preset`), các key
  `opencode-theme-id`/`data-theme` của app để hiển thị theme đang chọn, chỉ những file bạn
  chọn để import hoặc làm ảnh con trỏ, cùng cache font IndexedDB của chính nó
  (`opencode-sonmai`/`fonts`) và cờ đồng ý tải font
  (`localStorage["opencode-sonmai:font-consent"]`).
- **Ghi:** store của chính nó, tab cài đặt cuối (`localStorage["opencode-sonmai:tab"]`), cờ
  đồng ý tải font sau khi bạn xác nhận, cache font IndexedDB, file preset bạn chọn để export,
  và key `opencode-theme-id` của app chỉ khi bạn bấm một thẻ theme — không bao giờ ghi ngầm.
- Không patch bundle của app, không sửa config của app.
- Không upload đi đâu; ảnh con trỏ nằm trong store cục bộ.

## Hạn chế

- **Font terminal chỉ copy được.** Terminal đọc cấu hình trong code chứ không qua CSS, nên
  Sơn Mài đưa chuỗi font để bạn dán vào Settings › General, không giả vờ áp dụng được.
- **Thẻ theme phụ thuộc storage của app.** Nếu cửa sổ chặn ghi, hãy chọn theme trong
  Settings › Appearance.
- **Nhận diện font là phép đo, không phải bằng chứng.** Một font có thể bị gắn nhãn "chưa
  cài" khi font thay thế có cùng số đo. Preview mới là thứ đáng tin.
- **Font tải về nằm trong cache của app.** Chúng được lưu trong IndexedDB, không cài vào hệ
  thống, và mất khi cache bị xoá hoặc cửa sổ chạy trong profile chặn storage. Khi đó font
  lại hiện nút tải. Chỉ tải được các font trong danh mục, ở độ đậm 400, 500 và 700.
- **Mỗi vai trò một font.** UI và code mỗi bên áp một stack, và ô mẫu chỉ để xem trước:
  không được lưu vào preset và không phải typography theo từng thành phần.
- **API còn thử nghiệm.** CSS theme và bố cục bám vào thuộc tính nội bộ của app. Bản app mới
  có thể làm một phần hiển thị ngừng chạy; khi đó nó "không có tác dụng", không crash.
- **Không có bảng màu tuỳ ý.** Cố ý: năm theme hoàn chỉnh tốt hơn năm theme cộng một
  colour-picker còn phải kiểm contrast.
- **Con trỏ chưa tôn trọng Reduce motion.** Hiệu ứng dừng, nhưng đèn và vệt con trỏ vẫn bám
  theo chuột. Đây là khoảng trống đã biết, không phải một thiết lập.

## Xử lý sự cố

| Hiện tượng | Thử |
| --- | --- |
| Không thấy Sơn Mài trong Settings | Kiểm tra đường dẫn trong `opencode.json`, khởi động lại app, và xem Settings › Extensions › Plugins |
| Bấm thẻ theme không đổi | Cửa sổ chặn ghi storage; chọn theme trong Settings › Appearance |
| Font bị gắn "chưa cài" | Cài font, tải ngay trên dòng đó, hoặc mở lại tab để chạy lại nhận diện |
| Tải font thất bại | Yêu cầu đi tới Google Fonts: kiểm tra kết nối rồi thử lại; link trang font mở site của hãng |
| Font đã tải biến mất | Cache IndexedDB bị xoá hoặc bị chặn; mở tab và tải lại |
| Hiệu ứng không chạy | Kiểm tra công tắc tổng và thiết lập Reduce motion của app |
| Kết quả search không mở đúng | Chỉ các dòng được index mới có trong search; trang vẫn mở ở tab cuối |
| App trông lạ sau khi cập nhật | Tắt plugin trong Extensions; selector nội bộ có thể đã đổi |

## Phát triển

```bash
npm install
npm run build      # vite build + kiểm tra bundle
npm test           # node --test cho các module thuần
npm run typecheck
npm run dev        # vite build --watch
```

Trước mỗi lần release, chạy [`docs/manual-checklist.md`](https://github.com/dznpev/opencode-sonmai/blob/master/docs/manual-checklist.md). Đây là
cổng kiểm tra tay cho một GUI plugin.

Font tải về đi qua RPC `loadWebFont` (`src/server/font-css.ts`). Nó chỉ nhận các font Google
có trong danh mục, độ đậm `400`/`500`/`700`, và host `fonts.googleapis.com` /
`fonts.gstatic.com`; giới hạn CSS 200 KiB, mỗi file 512 KiB và cả họ font 2 MiB, rồi trả về
một chuỗi CSS với file font nhúng dạng data URL. Phía renderer, `ensureWebFont` kiểm tra cache
IndexedDB trước (`src/gui/settings/font-cache.ts`) và chỉ gọi RPC khi người dùng đã đồng ý.

Cấu trúc mã nguồn:

```text
src/index.ts            entry phía server
src/gui.tsx             entry GUI: đóng góp theme/style, lớp con trỏ
src/gui/settings/       trang cài đặt, tab và các section
src/gui/css/            stylesheet sinh ra (typography, effects, cursor)
src/gui/preset.ts       schema, mặc định và parser của preset
src/gui/themes/         năm file JSON theme
src/server/read-file.ts RPC dùng cho import preset và upload con trỏ
src/server/font-css.ts  RPC loadWebFont: allowlist Google Fonts, giới hạn, data URL
scripts/verify-bundle.mjs  kiểm tra sau build
```

## Quy ước tên

| Thứ | Giá trị |
| --- | --- |
| Dự án / repository | `opencode-sonmai` |
| Package npm | `opencode-sonmai` |
| Plugin id | `opencode-sonmai` |
| Theme key | `opencode-sonmai:<theme-id>` |
| Store của plugin | `plugin.opencode-sonmai.preset` |
| Trạng thái tab cài đặt | `opencode-sonmai:tab` |
| Key theme của app (chỉ ghi khi bấm) | `opencode-theme-id` |
| Tác giả | Dizeno ([@dznpev](https://github.com/dznpev)) |

Plugin id phải giữ nguyên `opencode-sonmai` sau khi publish: nó nằm trong theme key, đổi id
sẽ làm mọi preset đã chia sẻ mất liên kết.

## Tài liệu

- Thiết kế hiện tại (tab cài đặt): [`docs/superpowers/specs/2026-12-10-sonmai-settings-tabs-design.md`](https://github.com/dznpev/opencode-sonmai/blob/master/docs/superpowers/specs/2026-12-10-sonmai-settings-tabs-design.md)
- Checklist kiểm tra tay: [`docs/manual-checklist.md`](https://github.com/dznpev/opencode-sonmai/blob/master/docs/manual-checklist.md)
- Ghi chú lịch sử: [thiết kế ban đầu](https://github.com/dznpev/opencode-sonmai/blob/master/docs/superpowers/specs/2026-12-10-sonmai-design.md)
  và [kế hoạch triển khai](https://github.com/dznpev/opencode-sonmai/blob/master/docs/superpowers/plans/2026-12-10-sonmai-implementation.md)
  được viết trước đợt tách tab và trước khi đổi tên thành `opencode-sonmai`. Giữ lại để tra
  lý do thiết kế, không phải mô tả bản đang chạy.

## Đóng góp

Xem [CONTRIBUTING.md](https://github.com/dznpev/opencode-sonmai/blob/master/CONTRIBUTING.md)
để biết cách cài, các cổng kiểm tra trước PR và quy ước code. Trước mỗi lần release, chạy
[checklist kiểm tra tay](https://github.com/dznpev/opencode-sonmai/blob/master/docs/manual-checklist.md).

## Lịch sử thay đổi

Xem [CHANGELOG.md](https://github.com/dznpev/opencode-sonmai/blob/master/CHANGELOG.md).

## Giấy phép

MIT © 2026 Dizeno. Xem [LICENSE](https://github.com/dznpev/opencode-sonmai/blob/master/LICENSE).
