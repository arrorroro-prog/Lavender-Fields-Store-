# Security Specification & Payload-First Security TDD

## 1. Data Invariants
1. **Product Integrity (`/products/{productId}`)**:
   - Only verified store admins (`isAdmin() && isVerifiedEmail()`) can create, update, or delete products.
   - Every product document must have valid `id` matching `{productId}`, positive numeric `price` (`> 0`), bounded `availableColors` (`1..16` items with `availableColors[0] is string`), valid enum `category` / `fabricType` / `source`, immutable `createdAt`, and server timestamp `updatedAt == request.time`.
   - Public `list` queries are explicitly enforced by `resource.data.isActive == true || isAdmin()`.
2. **Store Metadata Integrity (`/storeMeta/{docId}`)**:
   - Only verified store admins can update catalog sync metadata (`sheetUrl`, `sheetTitle`, `productCount`, `updatedBy`, `updatedAt`). No PII allowed.
3. **Wishlist Isolation (`/users/{userId}/wishlists/{wishlistId}`)**:
   - Strictly owner-only (`request.auth.uid == userId`), verified email for writes, bounded `pieceIds` array (`<= 40`), immutable `userId` and `createdAt`, server timestamp `updatedAt == request.time`.
4. **Order & Line-Item Integrity (`/orders/{orderId}` & `/orders/{orderId}/items/{itemId}`)**:
   - `Order` contains `customerEmail` (PII), so `get` and `list` are strictly restricted to `resource.data.userId == request.auth.uid || isAdmin()`.
   - Orders must be created with `status == 'submitted'`, `incoming().userId == request.auth.uid`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
   - Terminal states (`fulfilled`, `cancelled`) are locked against non-admin updates. Customers may only transition their own `submitted` order to `cancelled`.
   - `OrderItem` documents live in the `/orders/{orderId}/items/{itemId}` subcollection (never unbounded arrays) and enforce the Master Gate + Atomicity Guarantee via `getAfter(/databases/$(database)/documents/orders/$(orderId))` on create and `get(...)` on read.
5. **Admin Directory Isolation (`/admins/{userId}`)**:
   - Client writes are completely denied (`allow write: if false`). Bootstrapped admin is verified via `request.auth.token.email == 'a.r.r.orroro@gmail.com' && request.auth.token.email_verified == true` alongside `/admins/$(request.auth.uid)` lookup.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Tampering**: Anonymous request attempts `setDoc('/products/str-01', { price: 0.01 })` -> `PERMISSION_DENIED`.
2. **Customer Product Price Poisoning**: Signed-in non-admin customer attempts `updateDoc('/products/str-01', { price: 1 })` -> `PERMISSION_DENIED`.
3. **Spoofed Unverified Admin Email**: User token has `email: 'a.r.r.orroro@gmail.com'` with `email_verified: false` attempting `setDoc('/products/str-01', ...)` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Product Create**: Admin payload includes ghost key `{ ..., isFeaturedHack: true }` -> `PERMISSION_DENIED`.
5. **Admin Self-Promotion**: Signed-in user attempts `setDoc('/admins/' + uid, { email: user.email, role: 'admin' })` -> `PERMISSION_DENIED`.
6. **Cross-User Wishlist Theft**: User A attempts `getDoc('/users/' + userB + '/wishlists/default')` -> `PERMISSION_DENIED`.
7. **Unbounded Wishlist Array Exhaustion**: User attempts to write 41 items in `pieceIds` -> `PERMISSION_DENIED`.
8. **Cross-User Order PII Read**: User A attempts `getDoc('/orders/' + orderOwnedByUserB)` -> `PERMISSION_DENIED`.
9. **Blanket Order List Scraping**: User A queries `/orders` without `where('userId', '==', userA)` -> `PERMISSION_DENIED`.
10. **Order Identity Spoofing**: User A attempts to create `/orders/ord-1` with `userId: userB` -> `PERMISSION_DENIED`.
11. **Order State Shortcutting**: User A attempts to create `/orders/ord-1` with `status: 'fulfilled'` or update a `fulfilled` order -> `PERMISSION_DENIED`.
12. **Orphaned OrderItem Injection & Path ID Poisoning**: User A attempts to create `/orders/nonexistent-order/items/item-1` or uses a 200-char/invalid-char ID `'../../bad'` -> `PERMISSION_DENIED`.
