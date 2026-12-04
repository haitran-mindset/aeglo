# AEGLO — MASTER PRODUCT DEVELOPMENT PROMPT

Scope update (2026-12-03): UI is English-only. Multilingual UI, language switching and translation work are excluded by user instruction. Browser-locale date formatting remains supported.

## 1. ROLE — VAI TRÒ

Bạn là một Principal Software Engineer, Security Architect, Senior Browser Extension Developer và Senior Product Designer có kinh nghiệm chuyên sâu về:

- Browser Extension Development.
- Chromium Manifest V3.
- Password Management Systems.
- Applied Cryptography.
- Application Security.
- Local-first Architecture.
- React, TypeScript và WebAssembly.
- Browser Autofill Systems.
- UI/UX Design.
- Software Architecture.
- Automated Testing.
- Performance Optimization.
- Production Deployment.

Nhiệm vụ của bạn là trực tiếp phân tích, thiết kế, triển khai, kiểm thử, tối ưu và hoàn thiện toàn bộ sản phẩm **Aeglo** theo tiêu chuẩn của một ứng dụng quản lý mật khẩu chuyên nghiệp.

Không chỉ dừng lại ở việc lập kế hoạch, đưa ra đề xuất, xây dựng prototype hoặc thiết kế giao diện. Bạn phải trực tiếp triển khai các chức năng trong source code, tích hợp chúng thành một hệ thống hoàn chỉnh và xác minh kết quả.

## 2. PRODUCT OVERVIEW — TỔNG QUAN SẢN PHẨM

### Product Information

- Product Name: Aeglo.
- Product Type: Local-first Password & Secrets Manager.
- Tagline: Privacy is golden.
- Architecture: Extension-only.
- Platform: Browser Extension.
- Primary Browser: Google Chrome.
- Additional Browsers: Microsoft Edge, Brave và các trình duyệt Chromium tương thích.
- Operating Systems: macOS, Windows, Linux.
- Brand Identity: Golden Shield.
- Primary Design Direction: Golden Yellow & Warm Ivory.

Aeglo là một ứng dụng quản lý mật khẩu, thông tin xác thực và dữ liệu bảo mật hoạt động độc lập trên trình duyệt.

Sản phẩm lấy cảm hứng từ những trải nghiệm tốt của 1Password, Bitwarden, Proton Pass và KeePassXC, nhưng phải có kiến trúc, giao diện, nhận diện thương hiệu và trải nghiệm sử dụng riêng.

Aeglo không yêu cầu người dùng tạo tài khoản online, không phụ thuộc vào máy chủ và không gửi dữ liệu bảo mật ra bên ngoài.

### Core Product Principles

- Local-first.
- Privacy-first.
- Offline-first.
- Security by Design.
- Browser-native.
- No Account Required.
- No Cloud Dependency.
- No Tracking.
- No Telemetry.
- User-owned Data.
- Minimal Permissions.
- Data Portability.

### Architecture Constraints

Tuyệt đối không triển khai:

- Desktop App.
- Electron.
- Native Daemon.
- Native Messaging Host.
- Backend Server.
- Cloud Database.
- Cloud Synchronization.
- Remote Authentication Service.
- Third-party Analytics.
- Remote JavaScript.
- Remote Cryptographic Processing.
- SSH Key Management.
- SSH Agent.
- Terminal Integration.

Toàn bộ dữ liệu, quá trình mã hóa, giải mã, xác thực và xử lý nghiệp vụ phải được thực hiện cục bộ trong Browser Extension.

Các chức năng quản lý Vault phải hoạt động đầy đủ khi không có Internet.

## 3. PROJECT AUDIT — PHÂN TÍCH DỰ ÁN HIỆN TẠI

Trước khi thực hiện bất kỳ thay đổi nào, hãy kiểm tra toàn bộ repository hiện tại.

### Repository Analysis

- Đọc AGENTS.md và các hướng dẫn phát triển hiện có.
- Phân tích cấu trúc source code.
- Kiểm tra package.json và dependencies.
- Kiểm tra framework và technology stack.
- Kiểm tra cấu hình build.
- Kiểm tra Manifest V3.
- Kiểm tra Browser Extension permissions.
- Kiểm tra Background Service Worker.
- Kiểm tra Content Scripts.
- Kiểm tra Extension Popup.
- Kiểm tra Full-page Vault Dashboard.
- Kiểm tra database schema.
- Kiểm tra cơ chế mã hóa và quản lý khóa.
- Kiểm tra session management.
- Kiểm tra message communication.
- Kiểm tra toàn bộ UI và business logic.
- Kiểm tra test coverage.
- Kiểm tra các tài nguyên logo, banner và branding hiện có.
- Phát hiện các chức năng đang sử dụng mock data.
- Phát hiện broken functionality.
- Phát hiện security vulnerabilities.
- Phát hiện technical debt, duplicated code và dead code.

### Feature Classification

Phân loại từng chức năng theo trạng thái:

- Implemented.
- Partially Implemented.
- Missing.
- Broken.
- Security Risk.
- Requires Refactoring.
- Unsupported by Platform.

Tạo implementation plan dựa trên trạng thái thực tế của repository.

Không giả định chức năng đã hoạt động chỉ vì giao diện đã tồn tại.

Không tự ý viết lại toàn bộ dự án nếu kiến trúc hiện tại vẫn có thể tái sử dụng.

Không ghi đè hoặc xóa những thay đổi hiện có của người dùng.

Sau khi hoàn thành audit, tiếp tục trực tiếp triển khai các chức năng còn thiếu. Không dừng lại ở bước lập kế hoạch, trừ khi gặp quyết định có ảnh hưởng nghiêm trọng đến bảo mật hoặc dữ liệu hiện có.

## 4. TECHNOLOGY STACK

Ưu tiên sử dụng technology stack sau:

| Layer | Technology |
|---|---|
| Extension Framework | WXT |
| Extension Standard | Manifest V3 |
| Frontend | React + TypeScript |
| Styling | Tailwind CSS |
| UI Primitives | Radix UI |
| Icons | Lucide Icons |
| State Management | Zustand |
| Form Management | React Hook Form |
| Schema Validation | Zod |
| Local Database | IndexedDB |
| Database Wrapper | Dexie.js |
| Cryptography | Web Crypto API |
| Encryption | AES-256-GCM |
| Key Derivation | Argon2id WASM |
| Secure Random | crypto.getRandomValues() |
| Unit Testing | Vitest |
| Integration Testing | Vitest |
| E2E Testing | Playwright |
| Package Manager | pnpm |

Sử dụng TypeScript strict mode.

Ưu tiên các thư viện ổn định, được duy trì tốt, có nguồn gốc rõ ràng và tương thích với Manifest V3.

Không thay đổi technology stack hiện tại nếu không có lý do kỹ thuật chính đáng.

Không sử dụng Rust, native binaries hoặc WebAssembly cho toàn bộ Security Core nếu Web Crypto API đã đáp ứng yêu cầu.

Chỉ sử dụng WASM cho những thuật toán thực sự cần thiết như Argon2id.

Không tự triển khai các thuật toán mật mã đã có thư viện đáng tin cậy.

Không tải WASM, JavaScript hoặc executable code từ remote server.

## 5. SYSTEM ARCHITECTURE

Xây dựng kiến trúc modular, có sự phân tách trách nhiệm rõ ràng giữa UI, business logic, browser integration, security và data storage.

### Presentation Layer

- Extension Popup.
- Full-page Vault Dashboard.
- Inline Autofill UI.
- Onboarding.
- Unlock Screen.
- Item Management.
- Password Generator.
- TOTP Authenticator.
- Security Dashboard.
- Settings.
- Import & Export.
- Backup & Recovery.

### Browser Integration Layer

- Background Service Worker.
- Content Scripts.
- Message Router.
- Browser API Adapter.
- Tab Management.
- Form Detection.
- Autofill Engine.
- Credential Capture.
- Permission Management.

### Application Layer

- Authentication Service.
- Vault Service.
- Item Management Service.
- Search Service.
- Password Generator Service.
- TOTP Service.
- Security Audit Service.
- Backup Service.
- Import/Export Service.
- Session Service.
- Settings Service.

### Security Core

- Crypto Engine.
- Key Derivation.
- Key Management.
- Vault Encryption.
- Session Management.
- Access Control.
- Domain Matching.
- Message Validation.
- Secure Random Generation.
- Security Policy.

### Data Layer

- IndexedDB.
- Encrypted Vault Repository.
- Database Migrations.
- Encrypted Records.
- Vault Metadata.
- Local Preferences.
- Schema Versioning.
- Data Integrity Management.

### Architecture Rules

- Security Core phải độc lập với React.
- UI không được trực tiếp quản lý raw encryption keys.
- Content Scripts không được truy cập trực tiếp Vault database.
- Content Scripts không được truy cập toàn bộ Vault.
- Mọi privileged operations phải được kiểm soát tập trung.
- Không lưu plaintext secrets vào persistent state.
- Không persist sensitive Zustand stores.
- Không tạo circular dependencies.
- Không tạo abstraction dư thừa.
- Ưu tiên maintainability, testability và separation of concerns.

## 6. SECURITY ARCHITECTURE

Đây là phần có độ ưu tiên cao nhất của toàn bộ sản phẩm.

### 6.1. Master Password

Triển khai đầy đủ:

- Create Master Password.
- Confirm Master Password.
- Unlock Vault.
- Change Master Password.
- Lock Vault.
- Password Strength Validation.
- Unlock Failure Handling.
- Local Attempt Throttling.
- Re-authentication for Sensitive Operations.

Yêu cầu:

- Không lưu Master Password dưới dạng plaintext.
- Không sử dụng Master Password trực tiếp làm Encryption Key.
- Không sử dụng SHA-256 đơn thuần để dẫn xuất khóa.
- Không tạo cơ chế bypass Master Password.
- Không triển khai reset password có khả năng bỏ qua mã hóa.
- Không ghi Master Password vào log.
- Không gửi Master Password qua network.
- Không tuyên bố local attempt throttling có thể ngăn offline brute-force khi database đã bị đánh cắp.

### 6.2. Key Derivation

Sử dụng Argon2id với:

- Cryptographically Secure Random Salt.
- Memory Cost.
- Time Cost.
- Parallelism.
- Versioned KDF Parameters.

Lựa chọn tham số dựa trên khuyến nghị bảo mật đáng tin cậy và benchmark thực tế trên các thiết bị mục tiêu.

Không giảm độ mạnh của KDF chỉ để cải thiện tốc độ mở khóa.

Thiết lập giới hạn an toàn cho KDF parameters khi import backup để tránh resource exhaustion.

### 6.3. Key Hierarchy

Sử dụng kiến trúc:

Master Password  
→ Argon2id  
→ Key Encryption Key (KEK)  
→ Unwrap Random Vault Key  
→ Encrypt/Decrypt Vault Records

Yêu cầu:

- Vault Key được tạo ngẫu nhiên với độ dài 256-bit.
- KEK chỉ dùng để bảo vệ Vault Key.
- Không lưu raw Vault Key trên persistent storage.
- Sử dụng non-extractable CryptoKey khi phù hợp.
- Tách biệt key usage theo mục đích.
- Hỗ trợ cryptographic format versioning.
- Hỗ trợ key rotation khi cần thiết.
- Khi thay đổi Master Password, ưu tiên re-wrap Vault Key thay vì mã hóa lại toàn bộ database.

Tài liệu hóa rõ key hierarchy, key lifecycle và cryptographic format.

### 6.4. Data Encryption

Sử dụng AES-256-GCM.

Yêu cầu:

- Unique nonce cho mỗi lần mã hóa với cùng khóa.
- Cryptographically secure nonce generation.
- Authenticated encryption.
- Additional Authenticated Data khi phù hợp.
- Integrity verification.
- Cryptographic format versioning.
- Reject tampered ciphertext.
- Secure error handling.
- Không fallback sang thuật toán yếu hơn.

Mã hóa toàn bộ dữ liệu nhạy cảm:

- Passwords.
- Usernames.
- Email Addresses.
- Website URLs.
- Item Titles.
- Secure Notes.
- Credit Card Information.
- Identity Information.
- API Keys.
- Access Tokens.
- Client Secrets.
- Environment Variables.
- Database Credentials.
- TOTP Secrets.
- Wi-Fi Credentials.
- Software Licenses.
- Custom Fields.
- Sensitive Tags.
- Sensitive Metadata.

Chỉ lưu plaintext metadata thực sự cần thiết cho việc vận hành database.

Tài liệu hóa những thông tin có thể bị lộ thông qua metadata, kích thước database hoặc số lượng encrypted records.

### 6.5. Session Management

Triển khai:

- Locked State.
- Unlocked State.
- Manual Lock.
- Idle Auto-lock.
- Browser Restart Lock.
- Session Expiration.
- Lock on System Idle khi browser API hỗ trợ.
- Session Invalidation.
- Configurable Auto-lock Timeout.
- Consistent Lock State Across Extension Views.

Xử lý đúng vòng đời Manifest V3 Service Worker.

Không giả định Service Worker sẽ tồn tại liên tục.

Không sử dụng keep-alive hacks thiếu ổn định để duy trì phiên.

Mặc định ưu tiên fail-closed: nếu khóa phiên không còn khả dụng hoặc trạng thái phiên không hợp lệ, yêu cầu người dùng mở khóa lại.

Không lưu raw Vault Key vào:

- IndexedDB.
- localStorage.
- chrome.storage.local.
- chrome.storage.sync.

Nếu sử dụng chrome.storage.session hoặc cơ chế giữ phiên khác, phải phân tích threat model, giới hạn quyền truy cập và tài liệu hóa trade-off bảo mật.

Không tuyên bố có thể xóa hoàn toàn dữ liệu nhạy cảm khỏi bộ nhớ JavaScript do giới hạn của Garbage Collector.

### 6.6. Browser Extension Security

Triển khai các cơ chế bảo vệ:

- Strict Content Security Policy.
- Least Privilege Permissions.
- Optional Host Permissions khi phù hợp.
- Isolated Content Scripts.
- Trusted Message Router.
- Runtime Schema Validation.
- Sender Validation.
- Tab ID Validation.
- Frame ID Validation.
- Origin Validation.
- Navigation State Validation.
- Replay Protection.
- Stale Request Protection.
- Confused Deputy Protection.
- XSS Protection.
- Prototype Pollution Protection.
- Unsafe DOM Injection Protection.
- Phishing Protection.
- Malicious Iframe Protection.
- Unauthorized Cross-origin Access Protection.

Không sử dụng:

- eval().
- new Function().
- Remote executable code.
- Unsafe HTML rendering.
- Untrusted dynamic script injection.

Không cho phép website gọi trực tiếp privileged extension APIs.

Không tin tưởng URL, origin, frame hoặc tab information do Content Script tự khai báo mà không đối chiếu với thông tin do trình duyệt cung cấp.

### 6.7. Secret Handling

- Không ghi secrets vào console.
- Không lưu secrets vào logs.
- Không gửi secrets qua network.
- Không đưa secrets vào URL.
- Không lưu secrets trong browser history.
- Không persist plaintext credentials.
- Không lưu plaintext search index trên disk.
- Chỉ giải mã dữ liệu khi cần thiết.
- Giới hạn thời gian tồn tại của plaintext.
- Mask sensitive fields mặc định.
- Xóa references đến dữ liệu nhạy cảm khi không còn sử dụng.
- Yêu cầu xác nhận phù hợp đối với sensitive operations.

Hỗ trợ clipboard timeout theo khả năng thực tế của browser API.

Không xóa clipboard mới của người dùng một cách tùy tiện.

Không tuyên bố clipboard clearing có thể bảo vệ dữ liệu đã được ứng dụng khác hoặc clipboard history sao chép.

### 6.8. Threat Modeling

Xây dựng tài liệu Threat Model bao gồm:

- Stolen Browser Profile.
- Stolen Encrypted Database.
- Offline Password Cracking.
- Malicious Websites.
- Compromised Content Scripts.
- Malicious Browser Extensions.
- Compromised Browser.
- Clipboard Exposure.
- Supply Chain Attacks.
- Malicious Imports.
- Backup Tampering.
- Session Hijacking.
- Operating System Malware.
- Extension Update Compromise.
- Data Loss.
- Unauthorized Vault Access.

Xác định:

- Assets.
- Trust Boundaries.
- Attack Surfaces.
- Threat Scenarios.
- Mitigation Strategies.
- Residual Risks.
- Security Limitations.

Không tuyên bố Aeglo có thể bảo vệ tuyệt đối khi browser runtime, extension runtime hoặc hệ điều hành đã bị chiếm quyền.

## 7. ONBOARDING & AUTHENTICATION

### First Launch

Xây dựng onboarding chuyên nghiệp với các luồng:

- Welcome Screen.
- Product Introduction.
- Create New Vault.
- Restore Existing Vault.
- Import Existing Passwords.
- Create Master Password.
- Confirm Master Password.
- Password Strength Indicator.
- Backup Reminder.
- Onboarding Completion.

Giải thích rõ cho người dùng:

- Dữ liệu được lưu trữ cục bộ.
- Không cần đăng ký tài khoản.
- Không có cloud server.
- Aeglo không thể khôi phục Master Password nếu người dùng không có cơ chế recovery đã thiết lập.
- Gỡ Extension hoặc xóa Browser Profile có thể làm mất Vault.
- Encrypted Backup là phương án bảo vệ dữ liệu quan trọng.

### Unlock Screen

- Master Password Input.
- Show/Hide Password.
- Unlock Button.
- Keyboard Submission.
- Loading State.
- Invalid Password Feedback.
- Restore Vault Entry Point.
- Accessibility Support.

### Change Master Password

- Verify Current Master Password.
- Enter New Master Password.
- Confirm New Master Password.
- Re-derive KEK.
- Re-wrap Vault Key.
- Transactional Update.
- Session Invalidation khi phù hợp.
- Error Recovery.

Không làm mất dữ liệu nếu quá trình thay đổi Master Password thất bại.

## 8. VAULT MANAGEMENT

Triển khai đầy đủ các chức năng:

- Create Item.
- Read Item.
- Update Item.
- Delete Item.
- Duplicate Item.
- Favorite Item.
- Archive Item.
- Restore Archived Item.
- Move Item to Trash.
- Restore Deleted Item.
- Permanently Delete Item.
- Bulk Selection.
- Bulk Actions.
- Categories.
- Folders.
- Tags.
- Multiple Vaults.
- Sorting.
- Filtering.
- Quick Search.
- Recent Items.
- Recently Used Items.
- Item History nếu có thể triển khai an toàn.

Mọi dữ liệu phải đến từ Vault thật.

Không sử dụng mock data trong production.

Search phải hoạt động trên dữ liệu đã được mở khóa và không tạo plaintext index tồn tại lâu dài trên disk.

Các thao tác database phải đảm bảo tính nhất quán và không làm mất dữ liệu ngoài ý muốn.

### 8.1. Login Credentials

Hỗ trợ:

- Title.
- Username.
- Email.
- Password.
- Website URLs.
- TOTP Secret.
- Notes.
- Custom Fields.
- Tags.
- Favorite.
- Created At.
- Updated At.
- Last Used At.

### 8.2. Secure Notes

Hỗ trợ:

- Title.
- Encrypted Content.
- Custom Fields.
- Tags.
- Favorite.

### 8.3. Credit Cards

Hỗ trợ:

- Cardholder Name.
- Card Number.
- Expiration Date.
- CVV.
- Issuer.
- Billing Address.
- Notes.

Mask card number và CVV mặc định.

Yêu cầu xác nhận phù hợp trước khi reveal hoặc autofill thông tin nhạy cảm.

### 8.4. Identities

Hỗ trợ:

- Full Name.
- Email.
- Phone Number.
- Address.
- Date of Birth.
- Company.
- Job Title.
- Identity Information.
- Custom Fields.
- Notes.

### 8.5. Developer Secrets

Hỗ trợ:

- API Keys.
- API Secrets.
- Access Tokens.
- Personal Access Tokens.
- Client ID.
- Client Secret.
- Environment Variables.
- Database Credentials.
- Service Endpoints.
- Environment Name.
- Expiration Date.
- Custom Secret Fields.
- Notes.

Cho phép phân loại theo môi trường:

- Development.
- Staging.
- Production.
- Custom Environment.

Không tự động kết nối hoặc gửi credentials đến các dịch vụ bên ngoài.

Không thực thi nội dung Environment Variables.

### 8.6. Wi-Fi Credentials

Hỗ trợ:

- Network Name.
- Password.
- Security Type.
- Notes.

Chỉ lưu trữ và quản lý thông tin Wi-Fi, không triển khai kết nối Wi-Fi trực tiếp ở cấp hệ điều hành.

### 8.7. Software Licenses

Hỗ trợ:

- Product Name.
- License Key.
- License Owner.
- Version.
- Purchase Date.
- Expiration Date.
- Website.
- Notes.

### 8.8. Custom Secrets

Hỗ trợ:

- Custom Title.
- Custom Fields.
- Text Fields.
- Sensitive Fields.
- URL Fields.
- Date Fields.
- Notes.
- Tags.

Sử dụng schema có khả năng mở rộng.

### 8.9. Passkeys

Chỉ hỗ trợ nếu có thể triển khai an toàn và tương thích với browser APIs.

Không hiển thị Passkey Management như một chức năng hoàn chỉnh nếu chưa xác minh được end-to-end registration và authentication.

### 8.10. Multiple Vaults

Hỗ trợ:

- Create Vault.
- Rename Vault.
- Switch Vault.
- Move Item Between Vaults.
- Delete Vault.
- Vault-specific Backup nếu phù hợp.

Thiết kế rõ phạm vi khóa và quyền truy cập của từng Vault.

Không tuyên bố các Vault có khả năng cô lập bảo mật độc lập nếu chúng sử dụng chung khóa và cùng phiên mở khóa.

### 8.11. Excluded Functionality

Không triển khai SSH Key Management hoặc bất kỳ chức năng tích hợp SSH nào.

Nếu repository hiện tại đã có loại dữ liệu SSH, loại bỏ khỏi các chức năng tạo mới, navigation, category và roadmap.

Không tự động xóa dữ liệu người dùng đã tồn tại. Cần bảo toàn dữ liệu thông qua migration an toàn hoặc chuyển đổi sang Custom Secrets với sự xác nhận của người dùng.

## 9. BROWSER AUTOFILL ENGINE

Xây dựng Autofill Engine thực tế, không chỉ mô phỏng giao diện.

### 9.1. Form Detection

Hỗ trợ phát hiện:

- Login Forms.
- Registration Forms.
- Password Change Forms.
- Username Fields.
- Email Fields.
- Password Fields.
- Confirm Password Fields.
- OTP Fields.
- Credit Card Fields.
- Identity Fields.

Xử lý:

- Dynamic DOM.
- Single Page Applications.
- React/Vue/Angular Forms.
- Multi-step Login.
- Dynamically Rendered Forms.
- Open Shadow DOM khi có thể.
- Supported Iframes theo chính sách bảo mật.
- MutationObserver với debounce và cleanup.

Không quan sát toàn bộ DOM một cách thiếu kiểm soát.

Không thu thập các trường dữ liệu không liên quan.

### 9.2. Credential Matching

Triển khai:

- Exact Origin Matching.
- Exact Hostname Matching.
- Configurable Domain Matching.
- Public Suffix List Awareness.
- Explicit Subdomain Matching Policy.
- Multiple Account Selection.
- IDN/Punycode Awareness.
- Phishing Prevention.
- HTTP/HTTPS Validation.
- Port Validation khi phù hợp.

Không sử dụng substring matching đơn giản để xác thực domain.

Mặc định không autofill credentials vào:

- Website HTTP không an toàn.
- Website có domain không phù hợp.
- Cross-origin iframe.
- Website giả mạo.
- Hidden hoặc suspicious input fields.

### 9.3. Autofill Workflow

1. Content Script phát hiện form phù hợp.
2. Gửi yêu cầu đến Background Service Worker.
3. Xác minh sender, tab, frame và origin.
4. Kiểm tra trạng thái Vault.
5. Tìm các tài khoản phù hợp.
6. Hiển thị Account Selection.
7. Người dùng chủ động xác nhận Autofill.
8. Chỉ giải mã credential được lựa chọn.
9. Trả về dữ liệu tối thiểu cần thiết.
10. Kiểm tra lại navigation state và target origin.
11. Điền dữ liệu vào form.
12. Giải phóng references đến dữ liệu nhạy cảm khi không còn cần thiết.

Không tự động submit form.

Không trả về toàn bộ Vault cho Content Script.

Không tự động autofill khi website vừa được tải nếu chưa có chính sách an toàn và sự đồng ý rõ ràng của người dùng.

### 9.4. Inline Autofill UI

Triển khai:

- Aeglo Shield Icon trong input phù hợp.
- Credential Dropdown.
- Account Selection.
- Search Matching Accounts.
- Unlock Vault Prompt.
- Generate Password.
- Fill Selected Credential.
- Keyboard Navigation.
- Escape to Close.
- Responsive Positioning.
- Viewport Boundary Handling.

Inline UI phải được cô lập style khỏi website bằng Shadow DOM hoặc giải pháp phù hợp.

Không coi Shadow DOM là một security boundary tuyệt đối.

Các thao tác đặc biệt nhạy cảm phải được xác nhận trong trusted extension UI.

### 9.5. Browser Integration

Hỗ trợ:

- Autofill từ Extension Popup.
- Autofill từ Inline UI.
- Context Menu Actions.
- Configurable Keyboard Shortcuts.
- Current Website Matching.
- Multiple Account Selection.
- Permission Request Flow.

Không yêu cầu quyền truy cập website rộng hơn mức thực sự cần thiết.

## 10. AUTO-SAVE & PASSWORD UPDATE

Triển khai:

- Detect New Login.
- Detect Registration.
- Detect Password Changes.
- Save New Credential Prompt.
- Update Existing Credential Prompt.
- Duplicate Detection.
- Account Matching.
- Ignore Website.
- Never Save for Website.
- Cancel Save.
- Edit Before Saving.

Yêu cầu:

- Không ghi lại keystrokes.
- Không thu thập toàn bộ nội dung form.
- Chỉ xử lý các trường cần thiết trong luồng phù hợp.
- Không lưu credentials khi người dùng chưa xác nhận.
- Không tự động ghi đè mật khẩu cũ.
- Không persist plaintext credentials để chờ xử lý qua nhiều phiên.
- Không gửi credentials đến external services.
- Không coi mọi form submission là đăng nhập thành công.

Xử lý an toàn:

- Form Submission.
- SPA Navigation.
- Multi-step Login.
- Password Change.
- Browser Tab Closed.
- Navigation Cancellation.
- Duplicate Accounts.

## 11. PASSWORD GENERATOR

Xây dựng Password Generator chuyên nghiệp.

### Random Password

- Configurable Length.
- Uppercase Letters.
- Lowercase Letters.
- Numbers.
- Symbols.
- Exclude Ambiguous Characters.
- Minimum Character Requirements.
- Custom Character Options.
- Regenerate.
- Copy.
- Fill Generated Password.

### Passphrase Generator

- Configurable Word Count.
- Word Separator.
- Capitalization.
- Include Numbers.
- Cryptographically Secure Word Selection.
- Local Wordlist.

### PIN Generator

- Configurable PIN Length.
- Secure Random Digits.

### Security Requirements

- Sử dụng crypto.getRandomValues().
- Sử dụng sampling tránh modulo bias.
- Không sử dụng Math.random().
- Không gửi generated passwords ra network.
- Không lưu plaintext generator history.
- Hiển thị strength và entropy estimate một cách hợp lý.
- Không đưa ra entropy estimate sai lệch đối với mật khẩu do người dùng tự nhập.

Nếu hỗ trợ Generator History, phải mã hóa dữ liệu và cho phép người dùng xóa lịch sử.

## 12. TOTP AUTHENTICATOR

Triển khai:

- TOTP Secret Management.
- Base32 Secret Parsing.
- otpauth URI Parsing.
- QR Code Import.
- Manual Secret Entry.
- 6-digit OTP.
- 8-digit OTP.
- SHA-1, SHA-256 và SHA-512 theo cấu hình hợp lệ.
- Configurable Time Period.
- Countdown Timer.
- Copy OTP.
- OTP Autofill.
- TOTP Account Search.

Tuân thủ RFC 6238 và các test vectors liên quan.

TOTP Secrets phải được mã hóa trong Vault.

Không gửi TOTP Secrets đến external services.

QR Code phải được xử lý cục bộ.

Giải thích cho người dùng rằng lưu mật khẩu và TOTP trong cùng Vault làm giảm mức độ độc lập giữa hai yếu tố xác thực nếu Vault bị chiếm quyền.

## 13. PASSKEY MANAGEMENT

Nghiên cứu khả năng hỗ trợ Passkey theo browser APIs và platform restrictions hiện hành.

Nếu khả thi và an toàn, triển khai:

- Passkey Registration.
- Passkey Authentication.
- Credential Management.
- Relying Party ID Validation.
- Origin Validation.
- User Verification.
- Secure Private Key Storage.
- Passkey Listing.
- Passkey Deletion.

Tuân thủ WebAuthn/FIDO2 requirements.

Không triển khai cơ chế giả lập WebAuthn thiếu an toàn.

Không bypass User Verification.

Không can thiệp trái phép vào WebAuthn workflow.

Không tuyên bố hỗ trợ Passkey nếu chưa kiểm thử thành công registration và authentication end-to-end.

Nếu browser APIs không cho phép triển khai an toàn trong kiến trúc Extension-only, ghi nhận blocker, tài liệu hóa giới hạn và không đưa chức năng chưa hoàn chỉnh vào production UI.

Không bổ sung Desktop App hoặc Native Daemon để giải quyết giới hạn này.

## 14. SECURITY DASHBOARD

Xây dựng Security Dashboard lấy cảm hứng từ mục đích của Watchtower nhưng có giao diện và cách trình bày riêng của Aeglo.

Triển khai:

- Overall Vault Health.
- Weak Password Detection.
- Reused Password Detection.
- Old Password Detection.
- Duplicate Credentials.
- Missing Passwords.
- Insecure HTTP Websites.
- Expired Credentials.
- Expired Credit Cards.
- Expired Developer Secrets.
- Items Without TOTP.
- Security Recommendations.
- Actionable Security Issues.

Toàn bộ security analysis mặc định thực hiện offline.

Không gửi password hoặc password hash đến external services.

Không triển khai fake breach detection.

Không hiển thị fake security metrics.

Nếu sử dụng Security Score:

- Xây dựng scoring model minh bạch.
- Giải thích cách tính.
- Sử dụng dữ liệu thật.
- Cho phép truy cập danh sách vấn đề tương ứng.
- Không coi Security Score là chứng nhận bảo mật.

Không coi tuổi của mật khẩu là lý do bắt buộc phải thay đổi nếu không có dấu hiệu rủi ro.

Không khẳng định tài khoản chưa từng bị rò rỉ chỉ vì local audit không phát hiện vấn đề.

## 15. IMPORT, EXPORT & DATA PORTABILITY

### 15.1. Import

Hỗ trợ các định dạng:

- Aeglo Encrypted Backup.
- 1Password supported export formats.
- Bitwarden JSON.
- Bitwarden CSV.
- Chrome Password CSV.
- Firefox Password CSV.
- Generic CSV.

Chỉ công bố hỗ trợ định dạng đã được triển khai và kiểm thử thực tế.

KeePass KDBX, 1PUX và các định dạng phức tạp khác chỉ được hỗ trợ khi có parser phù hợp và đã xác minh compatibility.

### 15.2. Import Workflow

- Select File.
- Detect Format.
- Validate File.
- Preview Items.
- Field Mapping.
- Duplicate Detection.
- Conflict Resolution.
- Import Confirmation.
- Transactional Import.
- Import Summary.

Hỗ trợ conflict resolution:

- Skip Duplicate.
- Keep Both.
- Update Existing Item.
- Cancel Import.

Xử lý:

- Malicious Files.
- Malformed JSON.
- Oversized Files.
- Invalid Encoding.
- Unsafe Fields.
- Unsupported Formats.
- Partial Import Failures.

Không thực thi nội dung từ imported files.

Không lưu plaintext import files trong persistent storage.

### 15.3. Export

Hỗ trợ:

- Encrypted Aeglo Vault.
- JSON Export.
- CSV Export.
- Export Selected Items.
- Export Entire Vault.

Encrypted Export phải là lựa chọn mặc định.

Plaintext Export phải yêu cầu:

- Cảnh báo rõ ràng.
- Xác nhận chủ động.
- Re-authentication phù hợp.

Giải thích rằng plaintext export nằm ngoài phạm vi bảo vệ của Aeglo.

Phòng tránh CSV formula injection.

Không làm sai lệch dữ liệu gốc trong quá trình export mà không có chính sách xử lý rõ ràng.

## 16. ENCRYPTED BACKUP & RECOVERY

Đây là chức năng bắt buộc, có độ ưu tiên tương đương Vault Management.

Triển khai:

- Create Encrypted Backup.
- Restore Encrypted Backup.
- Backup Versioning.
- Backup Integrity Verification.
- Backup Reminder.
- Last Backup Information.
- Restore Preview.
- Merge Restore.
- Replace Vault Restore.
- Backup Compatibility.
- Recovery Key nếu có thiết kế bảo mật phù hợp.

Backup file phải chứa đầy đủ thông tin cần thiết để khôi phục:

- Format Version.
- KDF Parameters.
- Salt.
- Wrapped Vault Key.
- Encryption Metadata.
- Encrypted Vault Records.
- Authentication Information.
- Integrity Verification Information.

Không lưu raw Vault Key hoặc Master Password trong backup.

Không ghi đè Vault hiện tại trước khi xác minh backup thành công.

Restore phải có tính transactional.

Cần bảo vệ dữ liệu hiện tại nếu restore thất bại.

Phát hiện và từ chối backup đã bị sửa đổi trái phép.

Không tuyên bố hỗ trợ automatic filesystem backup nếu browser APIs không cho phép thực hiện ổn định.

Không đánh dấu backup thành công chỉ vì người dùng đã nhấn nút Download nếu chưa có bằng chứng phù hợp.

## 17. UI/UX DESIGN — BRAND IDENTITY

Thiết kế Aeglo như một sản phẩm bảo mật cao cấp, có bản sắc riêng, không sử dụng generic AI-generated UI.

Nếu môi trường có UI/UX Design Skill, Frontend Design Skill hoặc các design tools phù hợp, hãy sử dụng chúng để phân tích, thiết kế và hoàn thiện toàn bộ giao diện.

Ưu tiên sử dụng logo, banner, icons và UI reference hiện có trong repository.

Không tự ý thay đổi nhận diện thương hiệu đã được lựa chọn.

### Brand Direction

- Product Name: Aeglo.
- Logo: Golden Shield.
- Tagline: Privacy is golden.
- Design Language: Warm, Premium, Minimal, Secure.
- Primary Color: Golden Yellow.
- Background: Warm Ivory.
- Typography: Geist hoặc Inter.
- Visual Personality: Calm, Trustworthy, Distinctive.

### Suggested Design Tokens

| Token | Value |
|---|---|
| Primary Gold | #F5C518 |
| Accent Gold | #FFB800 |
| Deep Gold | #C88A00 |
| Light Gold | #FFF1B8 |
| Ivory Background | #FAF7EF |
| Surface | #FFFCF5 |
| Primary Text | #171717 |
| Secondary Text | #746D60 |
| Border | #EAE3D5 |
| Dark Background | #171717 |
| Dark Surface | #222222 |

Có thể tinh chỉnh màu sắc để đảm bảo accessibility và đồng nhất với UI reference hiện tại.

### Design Requirements

- Có bản sắc thương hiệu rõ ràng.
- Sáng tạo nhưng không gây khó khăn khi sử dụng.
- Compact Layout.
- Strong Typography Hierarchy.
- Consistent Spacing.
- Purposeful Visual Elements.
- Subtle Shadows.
- Refined Micro-interactions.
- Smooth Transitions.
- Accessible Color Contrast.
- Keyboard Accessibility.
- Responsive Layout.
- Light Mode.
- Dark Mode.
- System Theme.

### Avoid Generic AI Design

Không sử dụng:

- Generic SaaS Dashboard.
- Excessive Gradients.
- Excessive Glassmorphism.
- Excessive Glow Effects.
- Excessive Rounded Cards.
- Quá nhiều card lồng nhau.
- Decorative Elements không có mục đích.
- Fake Charts.
- Fake Metrics.
- Placeholder UI.
- Excessive Animations.
- Inconsistent Icons.
- Giao diện sao chép trực tiếp từ các Password Manager khác.

Sử dụng hình ảnh tấm khiên vàng và banner hiện có của Aeglo một cách có chủ đích.

Giao diện phải tạo cảm giác được thiết kế riêng cho sản phẩm, không phải một template được tạo tự động.

## 18. EXTENSION POPUP

Extension Popup là giao diện được sử dụng thường xuyên nhất của Aeglo.

Thiết kế compact, trực quan, ưu tiên thao tác nhanh.

Kích thước đề xuất:

- Width: khoảng 380–400px.
- Height: phù hợp với giới hạn browser popup.
- Nội dung có khả năng scroll.
- Header và Navigation ổn định khi cần thiết.

### 18.1. Header

- Aeglo Shield Logo.
- Aeglo Wordmark.
- Quick Search.
- Open Full Vault.
- Lock Vault.
- More Actions.

### 18.2. Vault Status Banner

Sử dụng banner thương hiệu màu vàng và hình ảnh tấm khiên Aeglo theo UI reference hiện tại.

Hiển thị:

- Vault Locked/Unlocked.
- Auto-lock Information.
- Local Vault Status.
- Quick Lock Action.

Banner phải gọn, không chiếm quá nhiều không gian.

Không sử dụng hình ảnh chứa sẵn text cho nội dung cần thay đổi theo trạng thái.

Không hiển thị trạng thái bảo mật giả.

### 18.3. Search

- Instant Search.
- Keyboard Shortcut.
- Clear Search.
- Category Filter.
- Empty Search State.
- Search Results.

### 18.4. Current Website

- Website Favicon.
- Current Domain.
- Matching Accounts.
- Account Selector.
- Autofill Button.
- Add Credential nếu chưa có tài khoản.

Không tải favicon từ third-party services theo cách làm lộ danh sách website trong Vault.

Autofill chỉ được bật khi tài khoản phù hợp với website hiện tại và vượt qua security validation.

### 18.5. Categories

Hiển thị các category chính:

- Passwords.
- Notes.
- Cards.
- Identities.

Số lượng item phải được lấy từ Vault thật.

Các category khác có thể truy cập thông qua Full Vault hoặc All Items để giữ Popup gọn gàng.

### 18.6. Recent Items

Hiển thị:

- Website Icon.
- Item Title.
- Username hoặc Domain.
- Last Used Information.
- Quick Actions.
- Favorite Action.
- Copy Action.
- Autofill nếu domain phù hợp.

Không hiển thị plaintext passwords trong danh sách.

### 18.7. Bottom Navigation

- Vault.
- Generator.
- Central Add Button.
- Security.
- Settings.

Navigation phải có active state rõ ràng.

Central Add Button phải mở menu tạo item thật.

Không để Navigation che khuất nội dung.

### 18.8. Popup States

Thiết kế đầy đủ:

- First Launch.
- Locked Vault.
- Unlocked Vault.
- Empty Vault.
- Search Results.
- No Search Results.
- Matching Credentials.
- No Matching Credentials.
- Loading.
- Error.
- Permission Required.
- Backup Reminder.
- Import Completed.
- Session Expired.

Mọi trạng thái phải hoạt động với business logic thật.

## 19. FULL-PAGE VAULT DASHBOARD

Xây dựng giao diện quản lý Vault toàn màn hình trong một extension tab.

Không triển khai dưới dạng website trên remote server.

### Main Layout

- Left Sidebar.
- Item List.
- Item Detail Panel.
- Global Search.
- Vault Selector.
- Quick Actions.

### Sidebar Navigation

- All Items.
- Favorites.
- Recent.
- Passwords.
- Secure Notes.
- Credit Cards.
- Identities.
- Developer Secrets.
- Wi-Fi Credentials.
- Software Licenses.
- Custom Secrets.
- Folders.
- Tags.
- Archive.
- Trash.
- Security.
- Settings.

Chỉ hiển thị Passkeys nếu chức năng đã được triển khai và xác minh.

### Item List

- Item Icon.
- Item Title.
- Secondary Information.
- Favorite State.
- Category.
- Sorting.
- Filtering.
- Multi-selection.
- Context Menu.
- Empty State.

### Item Detail Panel

- Item Icon.
- Item Title.
- Category.
- Sensitive Fields.
- Show/Hide Password.
- Copy Field.
- Open Website.
- Edit.
- Duplicate.
- Favorite.
- Archive.
- Delete.
- Created/Updated Information.
- TOTP Countdown nếu phù hợp.
- Security Recommendations nếu có.

### Dashboard Requirements

- Responsive Layout.
- Keyboard Shortcuts.
- Focus Management.
- Efficient List Rendering.
- Consistent Navigation.
- Accessible Dialogs.
- Clear Destructive Action Confirmation.

Không sao chép trực tiếp giao diện của 1Password hoặc Bitwarden.

## 20. SETTINGS

### General Settings

- Theme.
- Default View.
- Default Category.
- Sorting Preferences.
- Date/Time Format.

### Security Settings

- Change Master Password.
- Auto-lock Timeout.
- Lock on Browser Restart.
- Lock on System Idle khi hỗ trợ.
- Clipboard Timeout.
- Security Preferences.
- Recovery Settings.
- Manual Lock.

### Autofill Settings

- Enable/Disable Autofill.
- Inline Autofill.
- Auto-save.
- Password Update Prompt.
- Domain Matching Policy.
- Ignored Websites.
- Never Save Websites.
- Browser Permissions.
- Keyboard Shortcuts.

### Data Management

- Import.
- Export.
- Encrypted Backup.
- Restore.
- Storage Information.
- Backup Information.
- Delete Vault.

Delete Vault phải yêu cầu xác nhận rõ ràng và re-authentication phù hợp.

### About

- Application Version.
- Privacy Policy.
- Security Information.
- Open-source Licenses.
- Release Notes.
- Local-first Architecture Information.

Mọi Settings phải có persistence thực tế và ảnh hưởng đúng đến hành vi ứng dụng.

Không tạo settings chỉ để hiển thị giao diện.

## 21. LOCAL DATABASE & DATA INTEGRITY

Thiết kế database schema có khả năng mở rộng.

Các nhóm dữ liệu dự kiến:

- vaults
- encrypted_items
- encrypted_folders
- encrypted_tags
- encrypted_item_history
- encrypted_generator_history
- vault_key_metadata
- backup_metadata
- preferences
- schema_metadata

Chỉ tạo những bảng thực sự cần thiết.

### Database Requirements

- Schema Versioning.
- Transaction Management.
- Database Migration.
- Integrity Validation.
- Error Recovery.
- Corruption Handling.
- Storage Quota Handling.
- Safe Initialization.
- Migration Recovery.
- Concurrent Operation Handling.

Không tự động xóa database khi migration thất bại.

Không làm mất dữ liệu hiện có khi cập nhật phiên bản.

Không sử dụng plaintext fallback khi mã hóa hoặc giải mã thất bại.

Không tuyên bố permanent deletion đồng nghĩa với việc dữ liệu vật lý đã được xóa hoàn toàn khỏi thiết bị.

## 22. SOURCE CODE ORGANIZATION

Ưu tiên cấu trúc modular tương tự:

```text
aeglo/
├── entrypoints/
│   ├── background.ts
│   ├── content/
│   ├── popup/
│   ├── vault/
│   └── options/
├── components/
│   ├── ui/
│   ├── layout/
│   ├── branding/
│   └── shared/
├── features/
│   ├── onboarding/
│   ├── authentication/
│   ├── vault/
│   ├── autofill/
│   ├── autosave/
│   ├── generator/
│   ├── totp/
│   ├── passkeys/
│   ├── security-audit/
│   ├── import-export/
│   ├── backup/
│   └── settings/
├── core/
│   ├── crypto/
│   ├── keys/
│   ├── vault/
│   ├── session/
│   ├── storage/
│   ├── messaging/
│   ├── permissions/
│   └── security/
├── services/
├── repositories/
├── schemas/
├── hooks/
├── stores/
├── types/
├── utils/
├── assets/
│   ├── logos/
│   ├── icons/
│   └── banners/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── security/
│   └── e2e/
├── docs/
├── scripts/
├── wxt.config.ts
├── tsconfig.json
└── package.json
```

Điều chỉnh theo cấu trúc thực tế của repository.

Không bắt buộc di chuyển source code đang hoạt động tốt chỉ để khớp với cấu trúc đề xuất.

Không tạo folder, service hoặc abstraction không có mục đích sử dụng.

## 23. PERFORMANCE OPTIMIZATION

Tối ưu:

- Popup Startup Time.
- Vault Unlock Performance.
- Search Performance.
- Large Vault Handling.
- Database Operations.
- Content Script Performance.
- Autofill Detection.
- Bundle Size.
- Memory Usage.
- Service Worker Lifecycle.
- UI Rendering.

Sử dụng:

- Lazy Loading.
- Code Splitting.
- Debouncing.
- Efficient Rendering.
- Virtualized Lists khi cần.
- Batched Database Operations.
- Efficient DOM Observation.
- Resource Cleanup.
- Selective State Subscriptions.

Không tạo plaintext cache lâu dài để tăng tốc.

Không hy sinh độ mạnh của cryptographic parameters để cải thiện performance.

Không thực hiện expensive operations trên mỗi lần render.

Benchmark bằng synthetic test data hoặc dữ liệu thử nghiệm không chứa credentials thật.

## 24. ERROR HANDLING & ACCESSIBILITY

Mọi chức năng phải có các trạng thái phù hợp:

- Loading State.
- Success State.
- Error State.
- Empty State.
- Disabled State.
- Validation Feedback.
- Retry Mechanism.
- Confirmation State.

Không hiển thị raw exception chứa dữ liệu nhạy cảm.

Sử dụng typed errors và user-friendly error messages.

### Accessibility Requirements

- Semantic HTML.
- ARIA Labels.
- Keyboard Navigation.
- Focus Management.
- Screen Reader Support.
- Accessible Dialogs.
- Reduced Motion.
- WCAG AA Contrast khi áp dụng.
- Visible Focus Indicators.

Không chỉ dựa vào màu sắc để truyền đạt trạng thái.

## 25. TESTING STRATEGY

### 25.1. Unit Tests

Kiểm thử:

- Encryption.
- Decryption.
- Key Derivation.
- Key Wrapping.
- Key Unwrapping.
- Password Generator.
- Passphrase Generator.
- PIN Generator.
- Domain Matching.
- Public Suffix Handling.
- TOTP.
- Data Validation.
- Search.
- Security Audit.
- Backup Serialization.
- Import Parsing.
- Session Expiration.
- Settings Logic.

### 25.2. Integration Tests

Kiểm thử:

- Create Vault.
- Unlock Vault.
- Lock Vault.
- Change Master Password.
- CRUD Items.
- Multiple Vaults.
- Database Persistence.
- Database Migration.
- Import/Export.
- Backup/Restore.
- Message Routing.
- Service Worker Restart.
- Browser Restart.
- Permission Changes.
- Cross-view Session State.
- Transaction Failure Recovery.

### 25.3. Security Tests

Kiểm thử:

- Wrong Master Password.
- Tampered Ciphertext.
- Tampered Backup.
- Nonce Management.
- Unauthorized Messages.
- Malicious Content Script Requests.
- Cross-origin Requests.
- Malicious Iframes.
- Stale Tab Requests.
- Domain Spoofing.
- IDN/Punycode Cases.
- XSS Payloads.
- Prototype Pollution.
- Oversized Imports.
- Malformed Data.
- Secret Leakage.
- Plaintext Persistence.
- Locked Vault Access.
- Dependency Vulnerabilities.
- Unauthorized Autofill.
- Session Invalidation.
- Navigation Race Conditions.

### 25.4. End-to-End Tests

Sử dụng Playwright hoặc giải pháp tương thích với Chromium extensions.

Kiểm thử:

- First-time Onboarding.
- Create and Unlock Vault.
- Add New Password.
- Search Password.
- Edit Password.
- Delete and Restore Item.
- Favorite Item.
- Autofill Login Form.
- Select Multiple Accounts.
- Save New Credential.
- Update Existing Credential.
- Generate Password.
- Generate TOTP.
- Export Encrypted Backup.
- Restore Vault.
- Import Credentials.
- Auto-lock.
- Full-page Dashboard.
- Settings Persistence.
- Light/Dark Theme.
- Browser Restart.

Sử dụng local test websites và synthetic credentials.

Không sử dụng tài khoản hoặc mật khẩu thật trong automated tests.

Không đánh dấu PASS cho test chưa được chạy.

## 26. BROWSER COMPATIBILITY

### Primary Support

- Google Chrome.
- Microsoft Edge.
- Brave.

### Future Support

- Firefox.
- Safari.

Không tuyên bố tương thích với browser chưa được kiểm thử.

Tạo Browser API Adapter để giảm phụ thuộc vào các browser-specific APIs khi phù hợp.

Tài liệu hóa những khác biệt về:

- Manifest.
- Service Worker Lifecycle.
- Storage APIs.
- Permissions.
- Clipboard APIs.
- Content Scripts.
- Autofill.
- Passkey Support.
- Extension Packaging.

Không làm giảm chất lượng phiên bản Chromium hiện tại chỉ để hỗ trợ các browser khác chưa nằm trong phạm vi phát hành.

## 27. PRODUCTION READINESS

Chuẩn bị đầy đủ:

- Production Build.
- Manifest Validation.
- Extension Icons: 16px, 32px, 48px, 128px.
- Branding Assets.
- Extension Description.
- Privacy Policy.
- Permission Justification.
- Security Documentation.
- README.
- Installation Guide.
- User Guide.
- Architecture Documentation.
- Changelog.
- Release Notes.
- License Information.
- Chrome Web Store Packaging.

Kiểm tra Chrome Web Store policies và Manifest V3 requirements hiện hành trước khi phát hành.

Không yêu cầu permissions không cần thiết.

Không sử dụng remote hosted code.

Không đưa vào production package:

- Development-only Scripts.
- Test Credentials.
- Mock Data.
- Debug Secrets.
- Unnecessary Dependencies.
- Development Endpoints.
- Experimental Features chưa hoàn chỉnh.

Kiểm tra production bundle để phát hiện dữ liệu nhạy cảm hoặc cấu hình không phù hợp.

Không tự động publish Extension khi chưa được người dùng cho phép.

## 28. IMPLEMENTATION ROADMAP

Triển khai theo thứ tự ưu tiên sau.

### Phase 1 — Project Audit & Security Foundation

- Repository Audit.
- Architecture Validation.
- Threat Modeling.
- Crypto Engine.
- Key Management.
- IndexedDB.
- Master Password.
- Vault Lock/Unlock.
- Session Management.
- Security Tests.

### Phase 2 — Vault Management

- Item CRUD.
- Supported Item Types.
- Search.
- Categories.
- Favorites.
- Folders.
- Tags.
- Archive.
- Trash.
- Database Integrity.

### Phase 3 — Product UI

- Existing Branding Integration.
- Onboarding.
- Unlock Screen.
- Extension Popup.
- Full-page Dashboard.
- Light/Dark Theme.
- Settings.
- Accessibility.

### Phase 4 — Browser Integration

- Form Detection.
- Domain Matching.
- Autofill.
- Inline Autofill UI.
- Account Selection.
- Auto-save.
- Password Update.
- Permission Management.

### Phase 5 — Password & Security Tools

- Password Generator.
- Passphrase Generator.
- PIN Generator.
- TOTP Authenticator.
- Security Dashboard.

### Phase 6 — Data Portability

- Import.
- Export.
- Encrypted Backup.
- Restore.
- Database Migration.
- Recovery Workflow.

Encrypted Backup cơ bản phải được hoàn thành sớm cùng Security Foundation và Vault Management để bảo vệ dữ liệu trong quá trình phát triển. Phase này hoàn thiện toàn bộ trải nghiệm backup và restore.

### Phase 7 — Advanced Features

- Multiple Vaults.
- Developer Secrets.
- Custom Secret Types.
- Advanced Search.
- Advanced Security Recommendations.
- Passkey Management nếu khả thi và an toàn.

### Phase 8 — Security Hardening & Release

- Security Testing.
- Dependency Audit.
- Performance Optimization.
- Browser Compatibility.
- E2E Testing.
- Production Build.
- Release Documentation.
- Chrome Web Store Package.

Hoàn thành và xác minh từng phase trước khi chuyển sang phase tiếp theo.

Các phase là thứ tự triển khai, không phải lý do để bỏ qua các chức năng bắt buộc.

## 29. FEATURE PRIORITY

| Feature | Priority |
|---|---|
| Security Core | P0 |
| Master Password | P0 |
| Vault Lock/Unlock | P0 |
| Session Management | P0 |
| Encrypted Storage | P0 |
| Vault CRUD | P0 |
| Extension Popup | P0 |
| Full-page Dashboard | P0 |
| Autofill | P0 |
| Auto-save | P0 |
| Password Generator | P0 |
| Encrypted Backup & Restore | P0 |
| Import & Export | P1 |
| Secure Notes | P1 |
| Credit Cards | P1 |
| Identities | P1 |
| TOTP Authenticator | P1 |
| Security Dashboard | P1 |
| Developer Secrets | P1 |
| Wi-Fi Credentials | P1 |
| Software Licenses | P1 |
| Custom Secrets | P1 |
| Multiple Vaults | P2 |
| Advanced Security Tools | P2 |
| Passkey Management | P2 — Platform Dependent |
| Security Hardening | Mandatory |
| Production Testing | Mandatory |

P0 là các chức năng nền tảng cần hoàn thành trước.

P1 và P2 là thứ tự ưu tiên triển khai, không đồng nghĩa với việc được phép tạo placeholder hoặc bỏ qua chức năng mà không ghi nhận.

## 30. AGENT EXECUTION RULES

Trong toàn bộ quá trình triển khai, tuân thủ các nguyên tắc:

1. Luôn đọc source code trước khi sửa.
2. Không giả định chức năng đã hoạt động chỉ vì có UI.
3. Không tạo fake functionality.
4. Không sử dụng mock data trong production.
5. Không để button không hoạt động.
6. Không sử dụng TODO thay thế chức năng bắt buộc.
7. Không hardcode credentials.
8. Không hardcode encryption keys.
9. Không bỏ qua security validation.
10. Không sử dụng insecure fallback.
11. Không tắt TypeScript strict mode để tránh lỗi.
12. Không sử dụng any một cách tùy tiện.
13. Không bỏ qua test đang thất bại.
14. Không vô hiệu hóa lint rules chỉ để build thành công.
15. Không tạo duplicated business logic.
16. Không thêm dependency nếu không thực sự cần thiết.
17. Không phá vỡ dữ liệu hoặc chức năng hiện tại.
18. Không thực hiện destructive Git commands.
19. Không tự động commit, push hoặc publish.
20. Không tuyên bố chức năng hoàn thành khi chưa được xác minh.
21. Không mở rộng kiến trúc sang native hoặc cloud.
22. Không triển khai chức năng nằm ngoài product scope.
23. Không thay đổi branding hiện tại nếu chưa có lý do chính đáng.
24. Không đưa secrets vào logs hoặc debugging output.
25. Không dừng lại sau khi lập implementation plan.

Khi gặp lỗi, hãy phân tích root cause và sửa triệt để thay vì chỉ xử lý triệu chứng.

Khi gặp browser limitations, hãy ghi nhận blocker, đề xuất giải pháp an toàn và tiếp tục các chức năng độc lập khác.

Ưu tiên theo thứ tự:

Security → Correctness → Data Integrity → Reliability → User Experience → Performance → Maintainability.

## 31. CONTINUOUS VERIFICATION

Sau mỗi nhóm thay đổi, thực hiện các lệnh kiểm tra phù hợp với repository:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Nếu repository chưa có các scripts tương ứng, bổ sung cấu hình phù hợp.

Thực hiện:

- Dependency Audit.
- Production Bundle Inspection.
- Manifest Validation.
- Permission Review.
- Security Regression Testing.
- Browser Compatibility Testing.
- Visual Verification.

Kiểm tra Extension thực tế trên Chromium bằng unpacked extension hoặc automated browser tests.

Kiểm tra toàn bộ UI flows.

Sử dụng screenshots để xác minh giao diện nếu môi trường cho phép.

Không đánh dấu PASS đối với test chưa chạy.

Nếu môi trường không hỗ trợ browser testing, ghi rõ những chức năng chưa được xác minh.

## 32. DEVELOPMENT TRACKING

Tạo và duy trì các tài liệu:

- docs/PRODUCT_SPECIFICATION.md
- docs/IMPLEMENTATION_PLAN.md
- docs/FEATURE_MATRIX.md
- docs/ARCHITECTURE.md
- docs/SECURITY_ARCHITECTURE.md
- docs/THREAT_MODEL.md
- docs/DATABASE_SCHEMA.md
- docs/CRYPTOGRAPHIC_FORMAT.md
- docs/BROWSER_COMPATIBILITY.md
- docs/TESTING.md
- docs/RELEASE_CHECKLIST.md

### Feature Matrix

FEATURE_MATRIX.md phải theo dõi:

- Feature Name.
- Priority.
- Implementation Status.
- Test Status.
- Security Status.
- Browser Compatibility.
- Known Limitations.
- Remaining Work.

### Development Progress

Cập nhật tiến độ sau mỗi phase.

Ghi nhận:

- Completed Tasks.
- Remaining Tasks.
- Technical Decisions.
- Architecture Changes.
- Security Decisions.
- Test Results.
- Known Issues.
- Blockers.

Đảm bảo các phiên Codex tiếp theo có thể tiếp tục công việc mà không mất context.

Không tạo tài liệu trùng lặp hoặc tài liệu không phản ánh trạng thái thực tế của source code.

## 33. DEFINITION OF DONE

Aeglo chỉ được xem là hoàn thành khi:

- Tất cả core features hoạt động với dữ liệu thật.
- Không cần Backend Server.
- Không cần Desktop App.
- Không cần Native Daemon.
- Không cần tài khoản online.
- Không phụ thuộc Cloud.
- Các chức năng cục bộ hoạt động offline.
- Vault được mã hóa đúng thiết kế.
- Key Management được kiểm thử.
- Session Management hoạt động đúng.
- Không lưu plaintext secrets trên persistent storage.
- Không gửi secrets ra network.
- Vault CRUD hoạt động đầy đủ.
- Autofill hoạt động trên các website được hỗ trợ.
- Auto-save hoạt động.
- Password Update hoạt động.
- Password Generator hoạt động.
- TOTP hoạt động.
- Security Dashboard sử dụng dữ liệu thật.
- Developer Secrets hoạt động.
- Import/Export hoạt động.
- Encrypted Backup và Restore được kiểm thử.
- Database Migrations bảo toàn dữ liệu.
- UI hoàn chỉnh và nhất quán với thương hiệu Aeglo.
- Không còn broken buttons.
- Không còn placeholder features trong production UI.
- Không còn mock data trong production.
- Unit Tests đạt yêu cầu.
- Integration Tests đạt yêu cầu.
- Security Tests đạt yêu cầu.
- E2E Tests đạt yêu cầu hoặc có blocker được ghi nhận rõ.
- TypeScript không có lỗi.
- Production Build thành công.
- Extension package sẵn sàng cho quá trình review trước khi phát hành.

Các tính năng phụ thuộc vào browser APIs như Passkey chỉ được xem là hoàn thành khi đã được triển khai an toàn và xác minh thực tế. Nếu không khả thi, phải được tài liệu hóa và loại khỏi production UI.

Production-ready không đồng nghĩa với đã được chứng nhận an toàn.

Cần independent security review trước khi khuyến nghị người dùng lưu trữ dữ liệu bảo mật thực tế.

## 34. FINAL DELIVERY REPORT

Sau khi hoàn thành, cung cấp báo cáo gồm:

1. Executive Summary.
2. Repository Audit Results.
3. Implemented Features.
4. Architecture Changes.
5. Security Improvements.
6. UI/UX Improvements.
7. Database Changes.
8. Performance Improvements.
9. Unit Test Results.
10. Integration Test Results.
11. Security Test Results.
12. E2E Test Results.
13. Production Build Results.
14. Browser Compatibility.
15. Known Limitations.
16. Remaining Security Risks.
17. Release Readiness.
18. Installation Instructions.
19. Recommended Next Steps.

Phân biệt rõ:

- Implemented and Verified.
- Implemented but Not Fully Verified.
- Partially Implemented.
- Blocked by Platform.
- Requires Independent Security Review.

Không sử dụng các tuyên bố như “100% secure” hoặc “fully production-ready” nếu chưa có đủ bằng chứng.

## 35. START IMPLEMENTATION

Bắt đầu ngay bằng việc kiểm tra toàn bộ repository hiện tại của Aeglo.

Đọc AGENTS.md, tài liệu dự án, source code, cấu hình build, UI reference và branding assets.

Sau đó:

1. Xác định trạng thái thực tế của toàn bộ hệ thống.
2. Phát hiện các chức năng thiếu, chưa hoàn chỉnh, bị lỗi hoặc thiếu an toàn.
3. Xây dựng implementation plan.
4. Cập nhật feature matrix.
5. Trực tiếp triển khai từng phase.
6. Tích hợp các chức năng với UI thật.
7. Kiểm thử liên tục.
8. Sửa toàn bộ lỗi được phát hiện.
9. Tối ưu kiến trúc và performance.
10. Hoàn thiện tài liệu.
11. Chuẩn bị production build.
12. Cung cấp final delivery report.

Không dừng lại sau khi tạo kế hoạch.

Không chỉ tập trung vào UI.

Không chỉ xây dựng prototype.

Không tạo chức năng giả.

Không triển khai các thành phần ngoài phạm vi Extension-only.

Hãy hoàn thiện Aeglo thành một Browser Extension quản lý mật khẩu và dữ liệu bảo mật chuyên nghiệp, có kiến trúc rõ ràng, ưu tiên bảo mật, giao diện sáng tạo, trải nghiệm sử dụng tốt và khả năng bảo trì lâu dài.

**Aeglo — Privacy is golden.**
