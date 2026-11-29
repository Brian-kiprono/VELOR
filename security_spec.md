# VELOR Security Architecture & Threat Specification

## 1. Core Data Invariants

1. **Zero-Trust Default Deny**: Every Firestore path defaults to `false` unless explicitly authorized.
2. **PII & Account Isolation**: `/users/{userId}` and all subcollections (`profiles`, `watchlist`, `progress`, `notifications`) are strictly scoped to `request.auth.uid == userId` (or verified `isAdmin()`), with `email_verified == true` enforced on mutations.
3. **Immutable Privilege & Billing Fields**: Standard users can never self-assign `role: 'platform_admin'` or `subscriptionStatus: 'active'` on creation or update.
4. **Strict Profile Isolation**: Profile subcollections (`watchlist`, `progress`) verify parent `/users/{userId}/profiles/{profileId}` existence and enforce `ownerId == userId` and `profileId == profileId`.
5. **Catalog vs. Protected Stream Separation**: Public `/content` documents store descriptive metadata and opaque `streamRefId` keys only. Signed playback URLs are issued server-side after authentication, maturity verification, and provider validation.
6. **Temporal Integrity & Path Hardening**: All document IDs are validated against `^[a-zA-Z0-9_\-]+$` (max 128 chars), strings have explicit `.size()` bounds, arrays are bounded, and `createdAt`/`updatedAt` timestamps must match `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Account Read**: `GET /users/user_1` with `auth: null` -> DENIED.
2. **Cross-User Profile Hijack**: `GET /users/victim_uid/profiles/prof_1` as `attacker_uid` -> DENIED.
3. **Self-Escalation on Create**: `CREATE /users/attacker_uid` with `{ role: 'platform_admin', subscriptionTier: 'cinema', subscriptionStatus: 'active' }` -> DENIED.
4. **Shadow Field Injection on Update**: `UPDATE /users/user_1` with `{ displayName: 'New', isVerified: true }` -> DENIED (`hasOnly` rejects unknown keys).
5. **Subscription Tampering on Update**: `UPDATE /users/user_1` with `{ subscriptionStatus: 'active', subscriptionTier: 'cinema' }` -> DENIED.
6. **Unverified Email Admin Spoof**: `WRITE /content/movie_1` with `token.email = 'kiprono.brian.rotich@gmail.com'` and `token.email_verified = false` -> DENIED.
7. **Orphaned Watchlist Injection**: `CREATE /users/user_1/profiles/nonexistent_prof/watchlist/m1` -> DENIED (`exists()` parent gate fails).
8. **Cross-Profile Progress Poisoning**: `CREATE /users/user_1/profiles/prof_a/progress/m1` with `profileId: 'prof_b'` -> DENIED.
9. **Path ID Poisoning (1.5KB ID)**: `CREATE /users/user_1/profiles/<1500_char_id>` -> DENIED (`isValidId` rejects length > 128).
10. **Catalog Mutation by Standard User**: `UPDATE /content/c1` as standard authenticated user -> DENIED (`isAdmin()` required).
11. **Unpublished Catalog Scraping**: `GET /content/draft_1` where `published == false` as non-admin -> DENIED.
12. **Blanket User List Scraping**: `LIST /users` as standard authenticated user -> DENIED.
