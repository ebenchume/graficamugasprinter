# Security Specification — Gráfica Muga’s Print

## 1. Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied (`allow read, write: if false`).
2. **PII Isolation**: Customer phone numbers and email addresses live exclusively in `/orders/{orderId}`. Public order tracking reads ONLY `/publicTracking/{trackingCode}` via single-document `get` (no public `list`).
3. **Atomic Tracking Creation**: Public creation of an `/orders/{orderId}` document MUST atomically create `/publicTracking/{trackingCode}` in the same `writeBatch`, enforced via `existsAfter()`. Neither can exist orphaned without the other on public submission.
4. **Verified Admin RBAC**: Admin access requires `request.auth != null && request.auth.token.email_verified == true` AND either a verified bootstrapped admin email (`ebenchume@gmail.com`, `josemugadui9@gmail.com`) or membership in `/admins/{uid}`.
5. **Strict Schema & Bounds**: Every string field enforces `.size()`, every enum enforces exact value allowlists, every array (`statusLog`) enforces `.size() <= 6` and first-element type validation, and every document enforces `keys().hasAll(...) && keys().hasOnly(...)` on write.
6. **Immutable Audit Fields**: `createdAt`, `trackingCode` (on `orders`/`publicTracking`), and `orderId` (on `publicTracking`) are immutable after creation; `createdAt` and `updatedAt` are bound to `request.time`.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Shadow Ghost Field on Product Create**: `{ ..., "isFeaturedHack": true }` -> `PERMISSION_DENIED` (blocked by `hasOnly()`).
2. **Unverified Admin Email Spoof**: Auth token with `email: "ebenchume@gmail.com", email_verified: false` -> `PERMISSION_DENIED`.
3. **Self-Assigned Admin Escalation**: Non-admin user creating `/admins/{uid}` -> `PERMISSION_DENIED`.
4. **Public Scraping of Private Orders**: Unauthenticated or non-admin `list` or `get` on `/orders` -> `PERMISSION_DENIED`.
5. **Public Enumeration of Tracking Codes**: Unauthenticated `list` query on `/publicTracking` -> `PERMISSION_DENIED`.
6. **Orphaned Order Without Tracking Doc**: Creating `/orders/{id}` without batch-creating `/publicTracking/{trackingCode}` -> `PERMISSION_DENIED` (`existsAfter` fails).
7. **Status Shortcutting on Public Order**: Public user creating an order with `status: "ready"` or `"delivered"` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Document ID > 128 chars or containing `$` / spaces -> `PERMISSION_DENIED` (`isValidId()`).
9. **Denial-of-Wallet Oversized String**: Order `notes` with 5,000 chars -> `PERMISSION_DENIED` (`notes.size() <= 400`).
10. **Client-Forged Timestamp**: Creating `/orders/{id}` with past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: `publicTracking.statusLog` with 15 items or non-string first element -> `PERMISSION_DENIED`.
12. **Public Tampering with Tracking Status**: Unauthenticated `update` on `/publicTracking/{trackingCode}` changing `status` to `"ready"` -> `PERMISSION_DENIED`.
