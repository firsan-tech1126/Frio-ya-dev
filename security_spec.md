# FrioYa Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Net**: Any path not explicitly matched is denied (`allow read, write: if false;`).
2. **Identity Integrity**: `users/{userId}` and `users/{userId}/private/info` require `uid == userId == request.auth.uid`. Orders require `ownerId == request.auth.uid` on create and remain immutable.
3. **Verified Identity**: Every client write requires `request.auth.token.email_verified == true`.
4. **Admin Bootstrapping**: Admin privileges are granted ONLY when `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` OR (`request.auth.token.email_verified == true && request.auth.token.email == 'ca.rosania.cto@firsan.co'`). Client cannot write to `/admins/{adminId}`.
5. **PII Isolation (Split Collection)**: Customer delivery address and phone live in `users/{userId}/private/info` and are readable only by the owner or an admin. Orders contain delivery PII and are strictly restricted to `ownerId == request.auth.uid || isAdmin()` on both `get` and `list`.
6. **Subcollection Scalability**: Cart items (`users/{userId}/cart/{cartItemId}`) and order line items (`orders/{orderId}/items/{itemId}`) live in subcollections rather than unbounded arrays.
7. **Temporal Integrity**: `createdAt`, `updatedAt`, and `statusUpdatedAt` must equal `request.time`.
8. **Terminal State Locking**: Once an order reaches `status == 'entregado'`, no non-admin updates are permitted. Customers cannot change order status at all; only admins can transition status via explicit action branches.
9. **Path Hardening**: Single-document operations validate document IDs with `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
10. **Strict Blueprint Keys**: Create operations enforce `hasAll` and `hasOnly` keys matching `firebase-blueprint.json`. Update operations begin with `isValid[Entity](incoming())` and constrain mutations with `incoming().diff(existing()).affectedKeys().hasOnly([...])`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Order**: Authenticated user `alice` creates `/orders/FY-9001` with `ownerId: "bob"`. -> **DENY**
2. **Privilege Escalation (Self-Admin)**: Authenticated user `alice` writes `/admins/alice` with `{ uid: "alice", role: "admin" }`. -> **DENY**
3. **Shadow Field Injection on User Profile**: `alice` updates `/users/alice` with extra ghost field `isAdmin: true`. -> **DENY**
4. **Email Spoofing Attack**: Unverified token (`email: "ca.rosania.cto@firsan.co"`, `email_verified: false`) tries to update `/products/aguila-original-six`. -> **DENY**
5. **Cross-User PII Read**: `bob` calls `get` on `/users/alice/private/info`. -> **DENY**
6. **Blanket Order List Scraping**: `bob` calls `list` on `/orders` without `where('ownerId', '==', 'bob')`. -> **DENY**
7. **Order Status Shortcut by Customer**: `alice` updates her own order `/orders/FY-9001` setting `status: "entregado"`. -> **DENY**
8. **Terminal State Re-open by Non-Admin**: Non-admin attempts to update an order already at `status: "entregado"`. -> **DENY**
9. **Client Timestamp Forgery**: `alice` creates `/orders/FY-9002` with `createdAt: "1999-01-01T00:00:00Z"` instead of `serverTimestamp()`. -> **DENY**
10. **ID Poisoning**: Attacker creates `/orders/bad$id;drop` or a 1,500-char document ID. -> **DENY**
11. **Value Poisoning on Catalog**: Admin or attacker writes `/products/p1` with `price: -5000` or `name` of 2,000 characters. -> **DENY**
12. **Orphaned Subcollection Item**: `alice` writes `/users/alice/cart/item1` before `/users/alice` exists, or writes `/orders/nonexistent/items/i1`. -> **DENY**
