# Aeglo — Báo cáo bàn giao 0.2.0

Ngày 03/12/2026. Theo yêu cầu mới, loại phần triển khai đa ngôn ngữ khỏi phạm vi; giao diện dùng English. Không thêm i18n hoặc locale switcher.

## Những phần đã triển khai tiếp

- Import CSV nghiêm ngặt, giới hạn kích thước/số dòng, từ chối UTF-8 hỏng; hỗ trợ header vendor và mapping. Bitwarden JSON nhận login/note/card/identity, custom fields, folder/tag và thời gian nguồn; preview nêu dữ liệu không hỗ trợ. Linked fields giữ ID tham chiếu, không giả lập giá trị động. KDBX/1PUX vẫn ngoài định dạng được hỗ trợ.
- Bảo toàn dữ liệu khi quota/write/transaction/rewrap/restore thất bại; kiểm tra revision và wrapped key trước ghi/xóa, tránh phiên cũ ghi đè sau đổi master password. Giữ format mã hóa và schema v1.
- Autofill gắn với document ID do browser cấp sau probe không chứa secret; kiểm tra lại tab/origin/session. Từ chối trường ẩn/offscreen/mơ hồ; kiểm thử React, SPA, username-only, open Shadow DOM và iframe khác origin.
- Chặn response nhạy cảm trả muộn sau khóa phiên; xóa capture tạm khi thu hồi quyền/tắt autosave/ignore site. Cấp quyền thật qua hộp thoại native vẫn cần kiểm tra thủ công.
- Sửa chọn Vault sau xóa, trạng thái import bất đồng bộ và thông báo thu hồi quyền. Bổ sung nhãn truy cập và semantic main. Vault/security list phân trang 100 dòng; search/bulk vẫn áp dụng toàn bộ kết quả.
- Thêm test UI cho tám editor, đổi master password, nhiều Vault/move/delete, import/export, ba restore mode, preference qua browser restart và bulk qua nhiều trang.
- Thêm benchmark và CI manual cho Ubuntu/Windows/macOS với Chromium/Chrome/Edge tùy chọn. Chưa upload source hoặc chạy workflow từ xa.

## Bằng chứng kiểm tra

- TypeScript, ESLint và project source formatting: đạt.
- Vitest: **79/79 test**, sáu file; gồm crypto, RFC 6238, import, storage faults, transport và document-bound fill.
- Kết quả E2E và phiên bản trình duyệt thực tế: [BROWSER_RESULTS.json](BROWSER_RESULTS.json). Mỗi channel chạy 30 scenario bằng profile tạm và dữ liệu tổng hợp trên macOS arm64.
- Production build, manifest/bundle check và ZIP inspection: đạt; 23 file, 1.419.523 byte unpacked, ZIP khoảng 556 KiB. Không đóng gói test source/credential.
- Full dependency audit tại lần kiểm tra cuối: **0 advisory** ở mọi mức. Đây không phải kiểm toán provenance/malware.
- Benchmark 10.000 item: create 251 ms, unlock 348 ms, mutation 109 ms, audit 11 ms; ciphertext 4.743.011 byte. Đây là một lượt synthetic trên Node/macOS arm64, không chứng nhận thiết bị yếu hoặc hiệu năng browser. Xem [PERFORMANCE_RESULTS.json](PERFORMANCE_RESULTS.json).
- Review mã nội bộ bổ sung đã sửa việc mất linked-field ID; lượt rà soát cuối không phát hiện P1/P2 mới trong phạm vi thay đổi. Không thay thế security review độc lập.

## Artifact và cài đặt

ZIP: `.output/aeglo-0.2.0-chrome.zip`.

SHA-256: `3250a8d3e5e3c43aa7fb7c619b46f0144bf8185667cdafcaac151fed6e6914bf`.

Mở `chrome://extensions`, bật Developer mode, chọn Load unpacked và thư mục `.output/chrome-mv3`. Hướng dẫn chi tiết ở README và USER_GUIDE.md.

## Giới hạn và điều kiện phát hành

Các phần có thể triển khai/kiểm tra cục bộ trong đợt này đã thực hiện. **Chưa duyệt public release**: còn review bảo mật độc lập, Windows/Linux/Edge/Brave thực tế, real-site và export vendor thật, native permission consent/revocation, full screen-reader/WCAG, low-memory/physical disk failure và quyết định license/publisher/privacy URL của chủ dự án. CI được chuẩn bị không đồng nghĩa các nền tảng đó đã pass.

Passkeys, closed Shadow DOM/cross-origin iframe filling, lịch sử secret, clipboard auto-clear và container KDBX/1PUX không được quảng bá là hỗ trợ. Những khả năng nền tảng chưa có giải pháp được kiểm chứng không được thay bằng placeholder hoặc bypass bảo mật. Không có schema lịch sử để chạy migration nâng cấp.

Không commit, push, khởi tạo Git hay publish. Không dùng dữ liệu người dùng thật trong test. Danh sách đầy đủ: [FEATURE_MATRIX.md](FEATURE_MATRIX.md), [TESTING.md](TESTING.md), [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

## Cập nhật form và selectors

Các select trong editor, Settings, import/restore, filter/sort và chọn Vault đã chuyển sang shadcn/Radix. Form gọn với URL từng dòng, nút Add another website, phần TOTP/Custom fields/Notes/Organization thu gọn, nút QR riêng, folder selector/tạo folder, tag chips và favorite star. Phần đã có dữ liệu tự mở khi edit; đóng phần không xóa dữ liệu. Test mới xác minh ở popup 400×600, keyboard/Escape focus, dropdown bounds và lưu/mở lại dữ liệu.

Ảnh mới: [compact editor](screenshots/compact-editor.png), [dropdown](screenshots/compact-dropdown.png). Các dependency UI mới: radix-ui, cn và class-variance-authority; inventory/license notices đã được tạo lại. Chrome stable và Chromium đều đạt 23/23 E2E, không skip.

## Header và scrollbar

Header cố định khi cuộn trong popup/dashboard, cụm logo/tên Vault/chuyển Vault gọn hơn, các nút Search/Open full vault/Lock có nền và viền đồng bộ theme. Scrollbar mảnh, bo tròn, màu theo theme cho các vùng cuộn. Đã sửa flex sizing popup để sticky không bị giới hạn trong khung 600px. Bộ E2E Chromium mới nhất đạt 24/24, gồm cuộn sâu ở hai theme và xác minh Search/Switch/Lock.

Chrome stable: dedicated header-scroll scenario passed (1/1) in popup/dashboard and both themes. Screenshots: `screenshots/header-popup-light.png`, `screenshots/header-popup-dark.png`.

## Detail, action menu, footer và autofill

Detail mới có identity card, nhóm thông tin, các nút copy/reveal, metadata thu gọn và vùng autofill hiển thị website đích. Mỗi dòng item có menu shadcn Edit/Delete; Trash dùng Delete forever và modal xác nhận. Footer cong ôm nút + theo ảnh mẫu; padding/scroll detail được điều chỉnh để không che action cuối. Autofill có nút riêng, website context và marker shield không chứa secret trên trang.

Core 79/79; full E2E 26/26 trên Chromium và Chrome stable; build/bundle, typecheck, lint, formatting và ZIP integrity đạt. Ảnh: `screenshots/item-detail-popup.png`, `screenshots/item-detail-popup-dark.png`, `screenshots/autofill-list.png`, `screenshots/autofill-detail.png`, `screenshots/item-actions.png`.

## Tách vùng cuộn khỏi header/footer

Thay cách cuộn root/sticky trước đó bằng layout ba phần: header, `.workspace-content` cuộn độc lập, footer. Root/window không cuộn khi Vault mở; scrollbar chỉ nằm trong vùng giữa, màu vàng trầm theo theme. Detail giữ vùng cuộn riêng. Select bỏ border, dùng shadow và focus ring. Hai cung bên footer được hạ thấp; vùng lõm giữa vẫn ôm nút +. Cả Chromium và Chrome stable đạt 26/26 E2E; typecheck, lint, formatting, build/bundle và ZIP integrity đạt.

## Tinh chỉnh footer, action menu và form

Bỏ vạch active ở footer, hạ hàng menu, giữ aria-current và focus indicator trung tính khi dùng bàn phím. Dropdown Menu của item đã bỏ border riêng, không chỉ Select. Count của danh sách dùng badge vàng rõ hơn. Form tạo item có input đồng bộ và custom fields thành các khối hai hàng: name/type/remove trên, value dưới, với label và validation giữ nguyên. Cả Chromium và Chrome stable đạt 26/26 E2E; typecheck, lint, formatting, build/bundle và ZIP integrity đạt. Ảnh mới: `screenshots/create-card-fields.png`, `screenshots/item-actions.png`.

## Copy, Generator, Security và thanh master password

Toàn bộ nút copy dùng chung CopyButton: Check khoảng 2 giây rồi trở lại Copy, không hiện text thành công; có xử lý lỗi, hủy timer và bỏ kết quả async cũ khi unmount/đổi value. Screen reader vẫn có thông báo ẩn. Generator có thẻ kết quả và bộ chọn ba chế độ shadcn; autofill không bị nhầm thành copy. Security có tổng quan và counts thật theo severity. Người dùng đã xác nhận thanh master password chia nấc; triển khai 5 nấc hướng dẫn chiều dài, không giả định entropy.

Core 79/79, full E2E 29/29 trên cả Chromium và Chrome stable, không skip/flaky; typecheck, lint, format, build/bundle và ZIP integrity đạt. Ảnh: `screenshots/generator-redesign.png`, `screenshots/security-redesign.png`, `screenshots/master-password-segments.png`.

## Favorites và hiển thị danh sách

Popup có All items/Favorites ngay trên danh sách, kèm số item đang gắn sao. Title lớn/đậm hơn, dòng phụ chỉ hiển thị loại item; username vẫn giữ trong detail và tìm kiếm. Empty state Favorites hướng dẫn gắn sao. Test kiểm tra star/unstar, count, lọc, mở lại và không lộ username trong danh sách. 30/30 E2E đạt trên Chromium và Chrome stable; typecheck, lint, formatting, build/bundle và ZIP integrity đạt. Ảnh: `screenshots/favorites-popup.png`.

## Autofill — chỉ mục ưu tiên 1, 2 và 4

Popup trên website HTTPS ưu tiên login active khớp chính xác origin, có All items và trạng thái không có kết quả, username vẫn ẩn. Nút Enable Aeglo on this site quản lý quyền/đăng ký script; không sửa tùy chọn autosave. Manage autosave mở Settings. FillButton dùng chung hiển thị pending/disabled, Check + Filled khoảng 2 giây rồi trở lại, hoặc lỗi cụ thể. Login, OTP, card/identity đã xác nhận và mật khẩu Generator đều có phản hồi; không tự submit. Khi đổi tab/origin, hộp thoại chia sẻ cũ được đóng.

Không khôi phục dropdown iframe, protocol mới, phím chọn tài khoản hoặc ngữ cảnh launch từ đợt đã hủy. Manifest/CSP, message schema và core autofill guards được giữ nguyên. Core 79/79; Chromium full suite 33 đạt rồi test bổ sung và final-focused 4/4 đạt; Chrome full suite 34/34 và final-focused 4/4 đạt sau guard UI cuối. Typecheck/lint/format/build/bundle/ZIP integrity đạt. Kết quả đầy đủ trong BROWSER_RESULTS.json. Ảnh: `screenshots/autofill-matches.png`, `screenshots/autofill-success.png`, `screenshots/autofill-error.png`.

## Advanced autofill — manual ID/name mapping

Đã thêm Advanced autofill cho Login: chọn origin HTTPS từ Website URLs, cấu hình Username/Password bằng ID hoặc Name, hoặc giữ Automatic cho trường còn lại. Test mapping chỉ highlight trong khoảng 2.5 giây, không gửi credentials hay thay đổi input. Rule sai, trùng, input ẩn/readonly/sai loại, khác form hoặc scan vượt giới hạn đều bị từ chối trước khi fill. Mapping được lưu trong encrypted snapshot và giữ qua Aeglo JSON/backup; CSV không giữ mapping. Không thêm direct input picker hay khôi phục inline dropdown đã hủy.

Các phần thay đổi: schema/messages/autofill/browser-fill/background, ItemEditor và AutofillMappings mới, styles, core/E2E tests. Review không phát hiện lỗi P1/P2 cụ thể. 87/87 core tests; full 38/38 E2E trên Chromium và Chrome stable, zero skipped/flaky. TypeScript, ESLint, formatting, build/bundle và ZIP integrity đạt. Fixture UI tắt host OS-idle locking; production defaults giữ nguyên, native idle vẫn thuộc manual release gate.

Ảnh: `screenshots/advanced-autofill-mapping.png`. Gói `.output/aeglo-0.2.0-chrome.zip`: 571816 bytes; tổng kích thước giải nén 1429163 bytes. SHA-256: `695e0027f3b226f28d0779a7261dfa3fe29fdc4608d22e7003bba0089b9cd1a8`. Hướng dẫn: USER_GUIDE.md, mục Advanced autofill. Kết quả browser hiện tại: BROWSER_RESULTS.json.

## Settings và chọn file — 2026-12-04

Settings có summary vault, nhóm cài đặt kèm icon/mô tả, công tắc checkbox giữ nguyên ngữ nghĩa và select hiện có. Dashboard hai cột, popup một cột; hỗ trợ theme sáng/tối. FilePicker dùng chung cho Import, Restore và TOTP QR, nút chọn file bằng bàn phím, tên file rút gọn, hint định dạng, trạng thái đang đọc và chọn lại cùng file. Input file ẩn bằng hidden để CSS input chung không gây tràn ngang. Không đổi core, schema hay dependencies.

Thay đổi tại ui/Settings.tsx, ui/FilePicker.tsx, ui/DataManager.tsx, ui/ItemEditor.tsx, ui/styles.css; test mới tests/e2e/settings-design.spec.ts. 16/16 E2E liên quan đạt trên Chromium: Settings, Import/Restore/export, QR, CRUD và regression liên quan. Typecheck, ESLint, formatting, build/bundle và ZIP integrity đạt. Không chạy lại toàn bộ suite hoặc Chrome stable trong đợt UI này. Review tĩnh không phát hiện P1/P2.

Ảnh: screenshots/settings-popup-light.png, settings-popup-dark.png, settings-dashboard-light.png, settings-dashboard-dark.png và file-picker-import.png. ZIP mới .output/aeglo-0.2.0-chrome.zip: 573811 bytes, SHA-256 fed9cd71920a7fd1a000c57387c9fce36d6000ba91f9c0a0d7fd6adfb9b86921; thay thế artifact của các đợt trước.

## Vault expansion — 2026-12-04

Settings theo cấu trúc ảnh tham khảo: section heading, action rows có mô tả, Data & Backup summary và Back up now. Inline Autofill dùng iframe extension riêng, menu tối đa 8 tài khoản, Alt+ArrowDown/Up/Down/Home/End/Enter/Escape; context gắn tab/origin/document/session và hết hạn sau hai phút. Chỉ titles/IDs vào iframe; password chỉ đi qua guarded injection sau lựa chọn. Menu ẩn/che, context cũ và session khóa không được fill. OTP/new-password giữ popup workflow.

Browser Side Panel dùng private entrypoint và mở từ Settings. Xóa item vĩnh viễn kiểm tra master password ở background; Developer view/edit/quick-copy xác minh lại cho từng view. Export/change giữ verification hiện có. Security Activity có tối đa 200 enum/timestamp, mã hóa trong vault, không ghi secrets, titles, URLs hay usernames; không phải audit log bất biến. Integrity Check xác thực ciphertext đã lưu và schema của active vault, không tự sửa hay phát hiện rollback sang backup cũ hợp lệ.

Developer Vault có sáu template (API Key, Access Token, Database Credentials, Environment Variables, JSON Secrets, Recovery Codes), Project/Environment filters, expiry labels, nút tạo trực tiếp và copy có xác minh. Fields cũ được giữ khi đổi template. Không thêm dependency, shell execution, cloud sync hoặc quản lý provider.

97/97 core tests (9 files), full 44/44 E2E trên Chromium và Chrome stable đạt. Sau tinh chỉnh riêng UI Developer cuối, 5/5 scenario mở rộng đạt lại trên cả hai browser. Type/lint/format/build/bundle/ZIP integrity đạt. Review tĩnh không phát hiện P1/P2 cụ thể. Một lượt Chrome trước đó gặp race giữa WXT zip rebuild và fixture copy; chạy lại riêng sau đóng gói đạt đầy đủ, không thêm retry. Native Side Panel chrome/open gesture, native permissions và OS-idle vẫn là manual gate. Developer verification là bước xác minh người dùng bên trong trusted UI đã unlock, không phải encryption boundary riêng.

Files chính: core/{schema,crypto,database,vault-service,messages,developer,inline-background,inline-controller,autofill,browser-fill}; entrypoints/{background,capture.content,inline,sidepanel}; UI Settings, SecurityTools, VerifyDeveloper, DeveloperFields/Filters/QuickCopy, App/ItemEditor/FilePicker và styles; config/check-bundle và focused tests. Ảnh: data-backup-reference.png, developer-vault.png, security-integrity-activity.png, browser-sidepanel.png, inline-autofill-menu.png trong docs/screenshots.

Artifact mới: `.output/aeglo-0.2.0-chrome.zip`, 584548 bytes; giải nén 1470407 bytes. SHA-256 `41e2707aa8bb0401878d1d498ae590aade5a4109342747a93b23ad99039ed845`. Thay thế checksum của các artifact trước; không publish/commit. Hướng dẫn: USER_GUIDE.md; bằng chứng: BROWSER_RESULTS.json.

## Item lifecycle — 2026-12-04

Đã bỏ riêng Developer khỏi hàng shortcut popup; sidebar/category filter giữ nguyên. Vault Timeline lưu snapshot phiên bản không lồng nhau trong encrypted item, mô tả loại thay đổi/thời gian, không render secrets cũ trong danh sách. Restore version xác minh master password, giữ ID/createdAt/lifecycle hiện tại và lưu nội dung hiện tại thành phiên bản trước khi thay thế. Last-used-only không tạo phiên bản. Mặc định 10 phiên bản/90 ngày; Settings có 5/10/20 và 30/90/180 ngày. Không khôi phục được các thay đổi trước khi có feature.

Custom Item Templates lưu cấu trúc tên/loại trường mã hóa; tạo/sửa/xóa trong Settings, áp dụng khi tạo Custom secret. Không lưu default secret values; áp dụng giữ giá trị đã nhập; sửa/xóa definition không tự đổi instances. Backup/move giữ version/definition; merge xử lý trùng template ID/name. JSON item export giữ history/instance fields, không giữ vault-wide definitions; CSV không giữ history/templates. JSON plaintext export đã được cảnh báo bao gồm secrets cũ.

Trash có mốc backend-owned, không gia hạn khi favorite/edit/repeated Trash. Restore trong 30 ngày hoặc Delete permanently có verification. Sau 30 ngày, cleanup chạy khi unlock/đang unlocked qua serialized alarm queue/writes; xóa kèm history. Legacy Trash dùng updatedAt ban đầu. Data vẫn mã hóa; locked vault chờ unlock; old backups/journals/media không bị xóa bởi logical delete. Ghi lỗi không tự bỏ state cũ.

Files chính: core/schema.ts, item-lifecycle.ts, vault-service.ts, messages.ts; background maintenance/actions; ItemTimeline, TemplateManager, ItemEditor, ItemDetail, Settings, App, DataManager, styles; lifecycle tests và cập nhật test truy cập Developer qua filter. Không thêm dependency hay thay cryptographic envelope/IndexedDB version. Read-only review không phát hiện P1/P2 cụ thể.

105/105 core tests (10 files), full 47/47 E2E trên cả Chromium và Chrome stable, zero skipped/flaky/global errors. Type/lint/format/build/bundle/ZIP integrity đạt. Một test mới ban đầu giả định Save từ Settings tự mở detail; đã sửa test để điều hướng qua All items đúng flow hiện có. Native release gates trước đó giữ nguyên. Ảnh: item-timeline.png, custom-item-templates.png, trash-retention.png trong docs/screenshots.

Artifact cuối `.output/aeglo-0.2.0-chrome.zip`: 589067 bytes; SHA-256 `33f1b23cd73a754a6c5e7e77af5b121d23635cf3f3fb96a77a7e3f0609aa5a49`. Thay thế các checksum trước. Chưa commit/publish. Hướng dẫn: USER_GUIDE.md; exact browser runs: BROWSER_RESULTS.json.

## Custom tile và Item type icons

Thêm tile + Custom cạnh bốn category trên Vault, mở thẳng emptyItem(custom) với Item template. AppSelect nhận optionIcons tùy chọn; ItemEditor cấp icon Lucide cho cả tám Item types, giữ nguyên text labels/value/typeahead. Menu và selected value đều có icon màu vàng, aria-hidden; CSS 5 cột phù hợp popup 400px và panel 360px. Files: ui/App.tsx, AppSelect.tsx, ItemEditor.tsx, styles.css; test mới tests/e2e/custom-tile.spec.ts.

4/4 E2E liên quan trên Chromium đạt: layout bounds, icon cả tám type và selected value, keyboard focus/Home/Enter/Escape, tạo Custom item, compact editor, templates và persistence cả tám categories. Type/lint/format/build/bundle/ZIP integrity đạt. Review tĩnh không phát hiện P1/P2. Không chạy lại core/full suite/Chrome trong đợt UI nhỏ này. Ảnh: custom-tile-light.png, custom-tile-dark.png, item-type-icons.png trong docs/screenshots. ZIP mới 589306 bytes, SHA-256 `238239f100658d810f9b1988838e3c8471ac19a663088b44b2c1b8377f755972`; thay artifact checksum trước.
