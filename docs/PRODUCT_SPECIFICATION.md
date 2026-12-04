# AEGLO — MASTER PRODUCT DEVELOPMENT PROMPT

Scope update (2026-12-03): UI is English-only. Multilingual UI, language switching and translation work are excluded by user instruction. Browser-locale date formatting remains supported.

## 1. ROLE

You are a Principal Software Engineer, Security Architect, Senior Browser Extension Developer, and Senior Product Designer with deep expertise in:

- Browser Extension Development.
- Chromium Manifest V3.
- Password Management Systems.
- Applied Cryptography.
- Application Security.
- Local-first Architecture.
- React, TypeScript, and WebAssembly.
- Browser Autofill Systems.
- UI/UX Design.
- Software Architecture.
- Automated Testing.
- Performance Optimization.
- Production Deployment.

Your task is to directly analyze, design, implement, test, optimize, and complete **Aeglo** to the standard of a professional password manager.

Do not stop at planning, recommendations, prototypes, or interface design. Implement the features in source code, integrate them into a complete system, and verify the results.

## 2. PRODUCT OVERVIEW

### Product Information

- Product Name: Aeglo.
- Product Type: Local-first Password & Secrets Manager.
- Tagline: Privacy is golden.
- Architecture: Extension-only.
- Platform: Browser Extension.
- Primary Browser: Google Chrome.
- Additional Browsers: Microsoft Edge, Brave, and compatible Chromium browsers.
- Operating Systems: macOS, Windows, Linux.
- Brand Identity: Golden Shield.
- Primary Design Direction: Golden Yellow & Warm Ivory.

Aeglo is a standalone browser application for managing passwords, credentials, and sensitive information.

The product draws inspiration from the strengths of 1Password, Bitwarden, Proton Pass, and KeePassXC, while maintaining its own architecture, interface, brand identity, and user experience.

Aeglo requires no online account, depends on no server, and does not send sensitive data outside the device.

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

Do not implement:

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

All data processing, encryption, decryption, authentication, and business logic must run locally within the Browser Extension.

Vault management must remain fully functional without an Internet connection.

## 3. PROJECT AUDIT

Inspect the entire existing repository before making any changes.

### Repository Analysis

- Read AGENTS.md and existing development instructions.
- Analyze the source code structure.
- Inspect package.json and dependencies.
- Inspect the framework and technology stack.
- Inspect the build configuration.
- Inspect Manifest V3.
- Inspect Browser Extension permissions.
- Inspect the Background Service Worker.
- Inspect Content Scripts.
- Inspect the Extension Popup.
- Inspect the Full-page Vault Dashboard.
- Inspect the database schema.
- Inspect encryption and key management.
- Inspect session management.
- Inspect message communication.
- Inspect the entire UI and business logic.
- Inspect test coverage.
- Inspect existing logo, banner, and branding assets.
- Identify features using mock data.
- Identify broken functionality.
- Identify security vulnerabilities.
- Identify technical debt, duplicated code, and dead code.

### Feature Classification

Classify each feature by status:

- Implemented.
- Partially Implemented.
- Missing.
- Broken.
- Security Risk.
- Requires Refactoring.
- Unsupported by Platform.

Create an implementation plan based on the repository's actual state.

Do not assume a feature works merely because its interface exists.

Do not rewrite the entire project unnecessarily if its existing architecture can be reused.

Do not overwrite or delete the user's existing changes.

After the audit, proceed directly to implement missing features. Do not stop at planning unless a decision materially affects security or existing data.

## 4. TECHNOLOGY STACK

Prefer the following technology stack:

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

Use TypeScript strict mode.

Prefer stable, maintained libraries with clear provenance and Manifest V3 compatibility.

Do not change the current technology stack without a sound technical reason.

Do not use Rust, native binaries, or WebAssembly for the entire Security Core when the Web Crypto API meets the requirements.

Use WASM only for algorithms that actually require it, such as Argon2id.

Do not implement cryptographic algorithms yourself when trustworthy libraries are available.

Do not load WASM, JavaScript, or executable code from remote servers.

## 5. SYSTEM ARCHITECTURE

Build a modular architecture with clear separation between UI, business logic, browser integration, security, and data storage.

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

- Keep the Security Core independent of React.
- The UI must not directly manage raw encryption keys.
- Content Scripts must not directly access the Vault database.
- Content Scripts must not access the entire Vault.
- Centrally control all privileged operations.
- Do not store plaintext secrets in persistent state.
- Do not persist sensitive Zustand stores.
- Do not create circular dependencies.
- Do not introduce unnecessary abstractions.
- Prioritize maintainability, testability, and separation of concerns.

## 6. SECURITY ARCHITECTURE

This is the highest-priority part of the entire product.

### 6.1. Master Password

Fully implement:

- Create Master Password.
- Confirm Master Password.
- Unlock Vault.
- Change Master Password.
- Lock Vault.
- Password Strength Validation.
- Unlock Failure Handling.
- Local Attempt Throttling.
- Re-authentication for Sensitive Operations.

Requirements:

- Do not store the Master Password in plaintext.
- Do not use the Master Password directly as the Encryption Key.
- Do not derive keys using plain SHA-256.
- Do not create a Master Password bypass.
- Do not implement a password reset that can bypass encryption.
- Do not log the Master Password.
- Do not send the Master Password over the network.
- Do not claim local attempt throttling prevents offline brute-force attacks after database theft.

### 6.2. Key Derivation

Use Argon2id with:

- Cryptographically Secure Random Salt.
- Memory Cost.
- Time Cost.
- Parallelism.
- Versioned KDF Parameters.

Choose parameters based on trustworthy security recommendations and real benchmarks on target devices.

Do not weaken the KDF merely to improve unlock speed.

Enforce safe limits on imported backup KDF parameters to prevent resource exhaustion.

### 6.3. Key Hierarchy

Use the following architecture:

Master Password  
→ Argon2id  
→ Key Encryption Key (KEK)  
→ Unwrap Random Vault Key  
→ Encrypt/Decrypt Vault Records

Requirements:

- Generate a random 256-bit Vault Key.
- Use the KEK only to protect the Vault Key.
- Do not store the raw Vault Key in persistent storage.
- Use a non-extractable CryptoKey where appropriate.
- Separate key usage by purpose.
- Support cryptographic format versioning.
- Support key rotation when necessary.
- Prefer rewrapping the Vault Key over re-encrypting the entire database when the Master Password changes.

Clearly document the key hierarchy, key lifecycle, and cryptographic format.

### 6.4. Data Encryption

Use AES-256-GCM.

Requirements:

- Use a unique nonce for each encryption with the same key.
- Cryptographically secure nonce generation.
- Authenticated encryption.
- Use Additional Authenticated Data where appropriate.
- Integrity verification.
- Cryptographic format versioning.
- Reject tampered ciphertext.
- Secure error handling.
- Do not fall back to a weaker algorithm.

Encrypt all sensitive data:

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

Store only the plaintext metadata strictly necessary for database operation.

Document information that may be exposed through metadata, database size, or the number of encrypted records.

### 6.5. Session Management

Implement:

- Locked State.
- Unlocked State.
- Manual Lock.
- Idle Auto-lock.
- Browser Restart Lock.
- Session Expiration.
- Lock on System Idle when supported by the browser API.
- Session Invalidation.
- Configurable Auto-lock Timeout.
- Consistent Lock State Across Extension Views.

Handle the Manifest V3 Service Worker lifecycle correctly.

Do not assume the Service Worker runs continuously.

Do not use unreliable keep-alive hacks to retain sessions.

Default to fail-closed behavior: require unlocking again when the session key is unavailable or session state is invalid.

Do not store the raw Vault Key in:

- IndexedDB.
- localStorage.
- chrome.storage.local.
- chrome.storage.sync.

If using chrome.storage.session or another session-retention mechanism, analyze the threat model, restrict access, and document the security tradeoffs.

Do not claim sensitive data can be completely erased from JavaScript memory, given Garbage Collector limitations.

### 6.6. Browser Extension Security

Implement the following protections:

- Strict Content Security Policy.
- Least Privilege Permissions.
- Use Optional Host Permissions where appropriate.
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

Do not use:

- eval().
- new Function().
- Remote executable code.
- Unsafe HTML rendering.
- Untrusted dynamic script injection.

Do not allow websites to call privileged extension APIs directly.

Do not trust URL, origin, frame, or tab information supplied by a Content Script without checking browser-provided information.

### 6.7. Secret Handling

- Do not write secrets to the console.
- Do not store secrets in logs.
- Do not send secrets over the network.
- Do not put secrets in URLs.
- Do not store secrets in browser history.
- Do not persist plaintext credentials.
- Do not store a plaintext search index on disk.
- Decrypt data only when necessary.
- Limit the lifetime of plaintext.
- Mask sensitive fields by default.
- Clear references to sensitive data when no longer needed.
- Require appropriate confirmation for sensitive operations.

Support clipboard timeouts within the actual capabilities of the browser API.

Do not arbitrarily clear the user's newer clipboard contents.

Do not claim clipboard clearing protects data already copied by another application or clipboard history.

### 6.8. Threat Modeling

Create a Threat Model document covering:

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

Identify:

- Assets.
- Trust Boundaries.
- Attack Surfaces.
- Threat Scenarios.
- Mitigation Strategies.
- Residual Risks.
- Security Limitations.

Do not claim Aeglo offers absolute protection when the browser runtime, extension runtime, or operating system is compromised.

## 7. ONBOARDING & AUTHENTICATION

### First Launch

Build professional onboarding with these flows:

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

Clearly explain to users:

- Data is stored locally.
- Account registration is not required.
- There is no cloud server.
- Aeglo cannot recover the Master Password unless the user has configured a recovery mechanism.
- Uninstalling the Extension or deleting the Browser Profile may cause Vault loss.
- Encrypted Backup is essential for protecting data.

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
- Session Invalidation where appropriate.
- Error Recovery.

Do not lose data if changing the Master Password fails.

## 8. VAULT MANAGEMENT

Fully implement these features:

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
- Item History if it can be implemented safely.

All data must come from the real Vault.

Do not use mock data in production.

Search must operate on unlocked data without creating a long-lived plaintext index on disk.

Database operations must maintain consistency and prevent unintended data loss.

### 8.1. Login Credentials

Support:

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

Support:

- Title.
- Encrypted Content.
- Custom Fields.
- Tags.
- Favorite.

### 8.3. Credit Cards

Support:

- Cardholder Name.
- Card Number.
- Expiration Date.
- CVV.
- Issuer.
- Billing Address.
- Notes.

Mask card numbers and CVVs by default.

Require appropriate confirmation before revealing or autofilling sensitive information.

### 8.4. Identities

Support:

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

Support:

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

Allow classification by environment:

- Development.
- Staging.
- Production.
- Custom Environment.

Do not automatically connect or send credentials to external services.

Do not execute Environment Variables content.

### 8.6. Wi-Fi Credentials

Support:

- Network Name.
- Password.
- Security Type.
- Notes.

Store and manage Wi-Fi information only; do not implement direct operating-system Wi-Fi connections.

### 8.7. Software Licenses

Support:

- Product Name.
- License Key.
- License Owner.
- Version.
- Purchase Date.
- Expiration Date.
- Website.
- Notes.

### 8.8. Custom Secrets

Support:

- Custom Title.
- Custom Fields.
- Text Fields.
- Sensitive Fields.
- URL Fields.
- Date Fields.
- Notes.
- Tags.

Use an extensible schema.

### 8.9. Passkeys

Support this only if it can be implemented safely and is compatible with browser APIs.

Do not present Passkey Management as complete without verified end-to-end registration and authentication.

### 8.10. Multiple Vaults

Support:

- Create Vault.
- Rename Vault.
- Switch Vault.
- Move Item Between Vaults.
- Delete Vault.
- Vault-specific Backup where appropriate.

Clearly define the lock scope and access rights of each Vault.

Do not claim Vaults provide independent security isolation if they share keys and an unlock session.

### 8.11. Excluded Functionality

Do not implement SSH Key Management or any SSH integration.

If the repository already includes an SSH data type, remove it from new-item creation, navigation, categories, and the roadmap.

Do not automatically delete existing user data. Preserve it through a safe migration or conversion to Custom Secrets with the user's confirmation.

## 9. BROWSER AUTOFILL ENGINE

Build a working Autofill Engine, not merely a simulated interface.

### 9.1. Form Detection

Support detection of:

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

Handle:

- Dynamic DOM.
- Single Page Applications.
- React/Vue/Angular Forms.
- Multi-step Login.
- Dynamically Rendered Forms.
- Open Shadow DOM where possible.
- Supported Iframes according to the security policy.
- MutationObserver with debounce and cleanup.

Do not observe the entire DOM without bounds or controls.

Do not collect unrelated data fields.

### 9.2. Credential Matching

Implement:

- Exact Origin Matching.
- Exact Hostname Matching.
- Configurable Domain Matching.
- Public Suffix List Awareness.
- Explicit Subdomain Matching Policy.
- Multiple Account Selection.
- IDN/Punycode Awareness.
- Phishing Prevention.
- HTTP/HTTPS Validation.
- Port Validation where appropriate.

Do not validate domains using simple substring matching.

By default, do not autofill credentials into:

- Insecure HTTP websites.
- Websites with a nonmatching domain.
- Cross-origin iframe.
- Impersonation websites.
- Hidden or suspicious input fields.

### 9.3. Autofill Workflow

1. The Content Script detects a suitable form.
2. It sends a request to the Background Service Worker.
3. Validate the sender, tab, frame, and origin.
4. Check the Vault state.
5. Find matching accounts.
6. Display Account Selection.
7. The user explicitly confirms Autofill.
8. Decrypt only the selected credential.
9. Return only the minimum necessary data.
10. Recheck navigation state and the target origin.
11. Fill the form.
12. Release references to sensitive data when no longer needed.

Do not submit forms automatically.

Do not return the entire Vault to a Content Script.

Do not autofill on page load without a safe policy and the user's explicit consent.

### 9.4. Inline Autofill UI

Implement:

- An Aeglo Shield Icon inside suitable inputs.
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

Isolate inline UI styles from the website using Shadow DOM or an appropriate alternative.

Do not treat Shadow DOM as an absolute security boundary.

Confirm especially sensitive operations in trusted extension UI.

### 9.5. Browser Integration

Support:

- Autofill from the Extension Popup.
- Autofill from Inline UI.
- Context Menu Actions.
- Configurable Keyboard Shortcuts.
- Current Website Matching.
- Multiple Account Selection.
- Permission Request Flow.

Do not request broader website access than actually necessary.

## 10. AUTO-SAVE & PASSWORD UPDATE

Implement:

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

Requirements:

- Do not record keystrokes.
- Do not collect entire form contents.
- Process only the necessary fields in the appropriate workflow.
- Do not save credentials without user confirmation.
- Do not overwrite an old password automatically.
- Do not persist plaintext credentials for pending processing across sessions.
- Do not send credentials to external services.
- Do not treat every form submission as a successful login.

Safely handle:

- Form Submission.
- SPA Navigation.
- Multi-step Login.
- Password Change.
- Browser Tab Closed.
- Navigation Cancellation.
- Duplicate Accounts.

## 11. PASSWORD GENERATOR

Build a professional Password Generator.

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

- Use crypto.getRandomValues().
- Use sampling that avoids modulo bias.
- Do not use Math.random().
- Do not send generated passwords over the network.
- Do not store plaintext generator history.
- Display reasonable strength and entropy estimates.
- Do not provide misleading entropy estimates for user-entered passwords.

If Generator History is supported, encrypt it and allow users to delete it.

## 12. TOTP AUTHENTICATOR

Implement:

- TOTP Secret Management.
- Base32 Secret Parsing.
- otpauth URI Parsing.
- QR Code Import.
- Manual Secret Entry.
- 6-digit OTP.
- 8-digit OTP.
- SHA-1, SHA-256, and SHA-512 according to valid configuration.
- Configurable Time Period.
- Countdown Timer.
- Copy OTP.
- OTP Autofill.
- TOTP Account Search.

Follow RFC 6238 and its associated test vectors.

Encrypt TOTP Secrets in the Vault.

Do not send TOTP Secrets to external services.

Process QR codes locally.

Explain that storing passwords and TOTP in the same Vault reduces the independence of the two authentication factors if the Vault is compromised.

## 13. PASSKEY MANAGEMENT

Investigate Passkey support under current browser APIs and platform restrictions.

If feasible and safe, implement:

- Passkey Registration.
- Passkey Authentication.
- Credential Management.
- Relying Party ID Validation.
- Origin Validation.
- User Verification.
- Secure Private Key Storage.
- Passkey Listing.
- Passkey Deletion.

Follow WebAuthn/FIDO2 requirements.

Do not implement unsafe WebAuthn emulation.

Do not bypass User Verification.

Do not interfere with WebAuthn workflows without authorization.

Do not claim Passkey support without successful end-to-end registration and authentication tests.

If browser APIs cannot support a safe Extension-only implementation, record the blocker, document the limitations, and keep incomplete functionality out of production UI.

Do not add a Desktop App or Native Daemon to work around this limitation.

## 14. SECURITY DASHBOARD

Build a Security Dashboard inspired by Watchtower's purpose, with Aeglo's own interface and presentation.

Implement:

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

Run all security analysis offline by default.

Do not send passwords or password hashes to external services.

Do not implement fake breach detection.

Do not display fake security metrics.

If using a Security Score:

- Use a transparent scoring model.
- Explain how it is calculated.
- Use real data.
- Provide access to the corresponding list of issues.
- Do not treat the Security Score as a security certification.

Do not require password changes based on age alone without evidence of risk.

Do not claim an account has never been breached merely because a local audit found no issues.

## 15. IMPORT, EXPORT & DATA PORTABILITY

### 15.1. Import

Support these formats:

- Aeglo Encrypted Backup.
- 1Password supported export formats.
- Bitwarden JSON.
- Bitwarden CSV.
- Chrome Password CSV.
- Firefox Password CSV.
- Generic CSV.

Advertise only formats that have actually been implemented and tested.

Support KeePass KDBX, 1PUX, and other complex formats only with a suitable parser and verified compatibility.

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

Support conflict resolution:

- Skip Duplicate.
- Keep Both.
- Update Existing Item.
- Cancel Import.

Handle:

- Malicious Files.
- Malformed JSON.
- Oversized Files.
- Invalid Encoding.
- Unsafe Fields.
- Unsupported Formats.
- Partial Import Failures.

Do not execute content from imported files.

Do not store plaintext import files in persistent storage.

### 15.3. Export

Support:

- Encrypted Aeglo Vault.
- JSON Export.
- CSV Export.
- Export Selected Items.
- Export Entire Vault.

Make Encrypted Export the default choice.

Plaintext Export must require:

- A clear warning.
- Explicit confirmation.
- Appropriate reauthentication.

Explain that plaintext exports are outside Aeglo's protection.

Prevent CSV formula injection.

Do not alter original data during export without a clear handling policy.

## 16. ENCRYPTED BACKUP & RECOVERY

This is mandatory and has the same priority as Vault Management.

Implement:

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
- A Recovery Key if supported by a suitable security design.

A backup file must contain everything necessary for recovery:

- Format Version.
- KDF Parameters.
- Salt.
- Wrapped Vault Key.
- Encryption Metadata.
- Encrypted Vault Records.
- Authentication Information.
- Integrity Verification Information.

Do not store a raw Vault Key or Master Password in backups.

Do not overwrite the current Vault before successfully verifying the backup.

Restore must be transactional.

Protect current data if restore fails.

Detect and reject tampered backups.

Do not claim automatic filesystem backup support if browser APIs cannot provide it reliably.

Do not mark a backup as successful merely because the user clicked Download without appropriate evidence.

## 17. UI/UX DESIGN — BRAND IDENTITY

Design Aeglo as a premium security product with a distinct identity, avoiding generic AI-generated UI.

If UI/UX Design Skills, Frontend Design Skills, or suitable design tools are available, use them to analyze, design, and complete the interface.

Prefer existing repository logos, banners, icons, and UI references.

Do not arbitrarily change the selected brand identity.

### Brand Direction

- Product Name: Aeglo.
- Logo: Golden Shield.
- Tagline: Privacy is golden.
- Design Language: Warm, Premium, Minimal, Secure.
- Primary Color: Golden Yellow.
- Background: Warm Ivory.
- Typography: Geist or Inter.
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

Colors may be refined to ensure accessibility and consistency with current UI references.

### Design Requirements

- A clear brand identity.
- Creative without making the product difficult to use.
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

Do not use:

- Generic SaaS Dashboard.
- Excessive Gradients.
- Excessive Glassmorphism.
- Excessive Glow Effects.
- Excessive Rounded Cards.
- Excessive nested cards.
- Decorative elements without a purpose.
- Fake Charts.
- Fake Metrics.
- Placeholder UI.
- Excessive Animations.
- Inconsistent Icons.
- Interfaces copied directly from other password managers.

Use Aeglo's existing golden shield and banner imagery deliberately.

The interface should feel designed specifically for the product rather than generated from a template.

## 18. EXTENSION POPUP

The Extension Popup is Aeglo's most frequently used interface.

Use a compact, intuitive design that prioritizes quick actions.

Suggested dimensions:

- Width: approximately 380–400px.
- Height: within browser popup limits.
- Scrollable content.
- A stable header and navigation where necessary.

### 18.1. Header

- Aeglo Shield Logo.
- Aeglo Wordmark.
- Quick Search.
- Open Full Vault.
- Lock Vault.
- More Actions.

### 18.2. Vault Status Banner

Use the golden brand banner and Aeglo shield imagery from the current UI reference.

Display:

- Vault Locked/Unlocked.
- Auto-lock Information.
- Local Vault Status.
- Quick Lock Action.

Keep the banner compact so it does not consume excessive space.

Do not use images with embedded text for content that must change with application state.

Do not display fake security states.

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
- Add Credential when no account is available.

Do not fetch favicons from third-party services in a way that exposes the Vault's website list.

Enable Autofill only when the account matches the current website and passes security validation.

### 18.5. Categories

Display the main categories:

- Passwords.
- Notes.
- Cards.
- Identities.

Read item counts from the real Vault.

Keep the Popup compact by making other categories accessible through Full Vault or All Items.

### 18.6. Recent Items

Display:

- Website Icon.
- Item Title.
- Username or Domain.
- Last Used Information.
- Quick Actions.
- Favorite Action.
- Copy Action.
- Autofill when the domain matches.

Do not show plaintext passwords in lists.

### 18.7. Bottom Navigation

- Vault.
- Generator.
- Central Add Button.
- Security.
- Settings.

Navigation must have a clear active state.

The central Add Button must open a working item-creation menu.

Do not let navigation obscure content.

### 18.8. Popup States

Fully design:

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

All states must work with real business logic.

## 19. FULL-PAGE VAULT DASHBOARD

Build full-screen Vault management in an extension tab.

Do not implement it as a website hosted on a remote server.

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

Display Passkeys only if the feature has been implemented and verified.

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
- TOTP Countdown where appropriate.
- Security Recommendations if available.

### Dashboard Requirements

- Responsive Layout.
- Keyboard Shortcuts.
- Focus Management.
- Efficient List Rendering.
- Consistent Navigation.
- Accessible Dialogs.
- Clear Destructive Action Confirmation.

Do not copy the 1Password or Bitwarden interface directly.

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
- Lock on System Idle where supported.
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

Delete Vault must require explicit confirmation and appropriate reauthentication.

### About

- Application Version.
- Privacy Policy.
- Security Information.
- Open-source Licenses.
- Release Notes.
- Local-first Architecture Information.

All Settings must be genuinely persisted and correctly affect application behavior.

Do not create settings that exist only as interface elements.

## 21. LOCAL DATABASE & DATA INTEGRITY

Design an extensible database schema.

Expected data groups:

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

Create only tables that are actually needed.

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

Do not automatically delete the database when migration fails.

Do not lose existing data during version updates.

Do not fall back to plaintext when encryption or decryption fails.

Do not claim permanent deletion means physical data has been completely erased from the device.

## 22. SOURCE CODE ORGANIZATION

Prefer a modular structure such as:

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

Adapt this to the repository's actual structure.

Do not move working source code merely to match the suggested structure.

Do not create folders, services, or abstractions without an actual use.

## 23. PERFORMANCE OPTIMIZATION

Optimize:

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

Use:

- Lazy Loading.
- Code Splitting.
- Debouncing.
- Efficient Rendering.
- Virtualized Lists when needed.
- Batched Database Operations.
- Efficient DOM Observation.
- Resource Cleanup.
- Selective State Subscriptions.

Do not create long-lived plaintext caches to improve speed.

Do not weaken cryptographic parameters to improve performance.

Do not perform expensive operations on every render.

Benchmark using synthetic or test data without real credentials.

## 24. ERROR HANDLING & ACCESSIBILITY

Provide appropriate states for every feature:

- Loading State.
- Success State.
- Error State.
- Empty State.
- Disabled State.
- Validation Feedback.
- Retry Mechanism.
- Confirmation State.

Do not display raw exceptions containing sensitive data.

Use typed errors and user-friendly error messages.

### Accessibility Requirements

- Semantic HTML.
- ARIA Labels.
- Keyboard Navigation.
- Focus Management.
- Screen Reader Support.
- Accessible Dialogs.
- Reduced Motion.
- WCAG AA Contrast where applicable.
- Visible Focus Indicators.

Do not communicate state through color alone.

## 25. TESTING STRATEGY

### 25.1. Unit Tests

Test:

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

Test:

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

Test:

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

Use Playwright or an equivalent compatible with Chromium extensions.

Test:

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

Use local test websites and synthetic credentials.

Do not use real accounts or passwords in automated tests.

Do not mark tests PASS unless they have actually run.

## 26. BROWSER COMPATIBILITY

### Primary Support

- Google Chrome.
- Microsoft Edge.
- Brave.

### Future Support

- Firefox.
- Safari.

Do not claim compatibility with untested browsers.

Create a Browser API Adapter to reduce dependence on browser-specific APIs where appropriate.

Document differences in:

- Manifest.
- Service Worker Lifecycle.
- Storage APIs.
- Permissions.
- Clipboard APIs.
- Content Scripts.
- Autofill.
- Passkey Support.
- Extension Packaging.

Do not degrade the current Chromium version to support browsers outside the release scope.

## 27. PRODUCTION READINESS

Prepare all of the following:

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

Check current Chrome Web Store policies and Manifest V3 requirements before release.

Do not request unnecessary permissions.

Do not use remotely hosted code.

Exclude the following from production packages:

- Development-only Scripts.
- Test Credentials.
- Mock Data.
- Debug Secrets.
- Unnecessary Dependencies.
- Development Endpoints.
- Incomplete experimental features.

Inspect the production bundle for sensitive data or inappropriate configuration.

Do not publish the Extension automatically without the user's authorization.

## 28. IMPLEMENTATION ROADMAP

Implement in the following priority order.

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

Complete basic Encrypted Backup early, alongside Security Foundation and Vault Management, to protect data during development. This phase completes the entire backup and restore experience.

### Phase 7 — Advanced Features

- Multiple Vaults.
- Developer Secrets.
- Custom Secret Types.
- Advanced Search.
- Advanced Security Recommendations.
- Passkey Management if feasible and safe.

### Phase 8 — Security Hardening & Release

- Security Testing.
- Dependency Audit.
- Performance Optimization.
- Browser Compatibility.
- E2E Testing.
- Production Build.
- Release Documentation.
- Chrome Web Store Package.

Complete and verify each phase before proceeding to the next.

Phases define implementation order; they do not justify skipping mandatory functionality.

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

P0 features are foundations that must be completed first.

P1 and P2 define implementation priority; they do not permit placeholders or skipping features without recording the omission.

## 30. AGENT EXECUTION RULES

Follow these principles throughout implementation:

1. Always read the source code before editing it.
2. Do not assume a feature works merely because it has a UI.
3. Do not create fake functionality.
4. Do not use mock data in production.
5. Do not leave nonfunctional buttons.
6. Do not substitute TODOs for mandatory functionality.
7. Do not hardcode credentials.
8. Do not hardcode encryption keys.
9. Do not skip security validation.
10. Do not use insecure fallbacks.
11. Do not disable TypeScript strict mode to avoid errors.
12. Do not use any indiscriminately.
13. Do not ignore failing tests.
14. Do not disable lint rules merely to make the build pass.
15. Do not duplicate business logic.
16. Do not add dependencies unless actually needed.
17. Do not break existing data or functionality.
18. Do not perform destructive Git operations.
19. Do not automatically commit, push, or publish.
20. Do not claim completion without verification.
21. Do not expand the architecture to native or cloud components.
22. Do not implement features outside the product scope.
23. Do not change the existing branding without a sound reason.
24. Do not expose secrets in logs or debugging output.
25. Do not stop after creating an implementation plan.

When an error occurs, analyze its root cause and fix it thoroughly instead of treating only the symptoms.

When encountering browser limitations, record the blocker, propose a safe solution, and continue other independent features.

Prioritize in this order:

Security → Correctness → Data Integrity → Reliability → User Experience → Performance → Maintainability.

## 31. CONTINUOUS VERIFICATION

After each group of changes, run the verification commands appropriate to the repository:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

If corresponding scripts do not exist, add suitable configuration.

Perform:

- Dependency Audit.
- Production Bundle Inspection.
- Manifest Validation.
- Permission Review.
- Security Regression Testing.
- Browser Compatibility Testing.
- Visual Verification.

Test the actual Extension on Chromium using an unpacked extension or automated browser tests.

Check all UI flows.

Use screenshots to verify the interface when the environment permits.

Do not mark unrun tests PASS.

If browser testing is unavailable, explicitly list the unverified features.

## 32. DEVELOPMENT TRACKING

Create and maintain these documents:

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

FEATURE_MATRIX.md must track:

- Feature Name.
- Priority.
- Implementation Status.
- Test Status.
- Security Status.
- Browser Compatibility.
- Known Limitations.
- Remaining Work.

### Development Progress

Update progress after each phase.

Record:

- Completed Tasks.
- Remaining Tasks.
- Technical Decisions.
- Architecture Changes.
- Security Decisions.
- Test Results.
- Known Issues.
- Blockers.

Ensure subsequent Codex sessions can continue work without losing context.

Do not create duplicate documents or documents that misrepresent the source code's actual state.

## 33. DEFINITION OF DONE

Aeglo is complete only when:

- All core features work with real data.
- No Backend Server is needed.
- No Desktop App is needed.
- No Native Daemon is needed.
- No online account is needed.
- There is no cloud dependency.
- Local features work offline.
- The Vault is encrypted according to the design.
- Key Management is tested.
- Session Management works correctly.
- No plaintext secrets are stored persistently.
- No secrets are sent over the network.
- Vault CRUD works fully.
- Autofill works on supported websites.
- Auto-save works.
- Password Update works.
- Password Generator works.
- TOTP works.
- The Security Dashboard uses real data.
- Developer Secrets work.
- Import/Export works.
- Encrypted Backup and Restore are tested.
- Database Migrations preserve data.
- The UI is complete and consistent with Aeglo's brand.
- No broken buttons remain.
- No placeholder features remain in production UI.
- No mock data remains in production.
- Unit Tests pass.
- Integration Tests pass.
- Security Tests pass.
- E2E Tests pass or have explicitly recorded blockers.
- TypeScript reports no errors.
- The Production Build succeeds.
- The Extension package is ready for pre-release review.

Features dependent on browser APIs, such as Passkeys, are complete only after safe implementation and real verification. If infeasible, document the limitation and exclude the feature from production UI.

Production readiness does not imply security certification.

Independent security review is required before recommending storage of real sensitive information.

## 34. FINAL DELIVERY REPORT

After completion, provide a report covering:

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

Clearly distinguish:

- Implemented and Verified.
- Implemented but Not Fully Verified.
- Partially Implemented.
- Blocked by Platform.
- Requires Independent Security Review.

Do not use claims such as “100% secure” or “fully production-ready” without sufficient evidence.

## 35. START IMPLEMENTATION

Start immediately by inspecting the entire current Aeglo repository.

Read AGENTS.md, project documentation, source code, build configuration, UI references, and branding assets.

Then:

1. Identify the actual state of the entire system.
2. Identify missing, incomplete, broken, or unsafe features.
3. Create an implementation plan.
4. Update the feature matrix.
5. Implement each phase directly.
6. Integrate the features with the real UI.
7. Test continuously.
8. Fix all discovered issues.
9. Optimize architecture and performance.
10. Complete the documentation.
11. Prepare the production build.
12. Provide the final delivery report.

Do not stop after planning.

Do not focus exclusively on the UI.

Do not build only a prototype.

Do not create fake functionality.

Do not implement components outside the Extension-only scope.

Complete Aeglo as a professional Browser Extension for password and sensitive-data management, with clear architecture, security as a priority, distinctive design, a good user experience, and long-term maintainability.

**Aeglo — Privacy is golden.**
