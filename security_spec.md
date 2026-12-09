# Security Specification & Payload-First TDD (`lostItems`)

## 1. Data Invariants
1. **Identity & Ownership**: Every `lostItems/{itemId}` document must belong to an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`), and `ownerId` must strictly equal `request.auth.uid`.
2. **Initial State Integrity**: Newly created documents must always start with `status == '보관중'`, must not contain `returnedAt`, and must set both `createdAt` and `updatedAt` to `request.time`.
3. **Terminal State Locking**: Once `status` becomes `'반환 완료'`, no further updates are permitted. Transitioning from `'보관중'` to `'반환 완료'` may only modify `['status', 'updatedAt', 'returnedAt']`, with `updatedAt == request.time` and `returnedAt == request.time`.
4. **Immutable Fields**: `ownerId` and `createdAt` cannot be changed after creation.
5. **Strict Keys & Volumetric Bounds**: Shadow fields are rejected via `hasAll` / `hasOnly` and `affectedKeys().hasOnly(...)`. Every string field has strict `.size()` bounds (`imageDataUrl` if present is strictly bounded to `<= 50000` chars matching `^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$`) and document IDs match `^[a-zA-Z0-9_\-]+$` up to 128 chars.
6. **Query Isolation**: `allow list` and `allow get` enforce `resource.data.ownerId == request.auth.uid`, preventing cross-user data scraping.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Create**: Creating a `lostItems` doc with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: Creating a doc with `email_verified == false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: Creating a doc with `ownerId: "victim-uid"` while signed in as `"attacker-uid"` -> `PERMISSION_DENIED`.
4. **Initial Status Bypass**: Creating a doc directly with `status: "반환 완료"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Creating a doc with an extra field `{ isAdmin: true }` -> `PERMISSION_DENIED`.
6. **Timestamp Forgery (Create)**: Creating a doc with a client-backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating a doc with a 200-char or invalid-character `itemId` (`bad/id!`) -> `PERMISSION_DENIED`.
8. **Payload Bloat (Denial of Wallet)**: Creating a doc with a 10KB `itemName` (> 120 chars) -> `PERMISSION_DENIED`.
9. **Cross-User Read/List**: Listing or getting another user's `lostItems` doc -> `PERMISSION_DENIED`.
10. **Cross-User Update**: Marking another user's item as `'반환 완료'` -> `PERMISSION_DENIED`.
11. **Terminal State Revert**: Updating a doc whose `existing().status == '반환 완료'` back to `'보관중'` -> `PERMISSION_DENIED`.
12. **Update Field Hijack**: Updating `itemName` or `ownerId` during a return transition (`affectedKeys` outside `['status', 'updatedAt', 'returnedAt']`) -> `PERMISSION_DENIED`.
