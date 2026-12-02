# Musica Newsletter Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **PII Isolation (`newsletterSubscribers`)**: Subscriber email addresses are PII. Only verified administrators (`isAdmin()`) may `get` or `list` subscriber documents. Public visitors and unauthenticated/non-admin users can NEVER read, update, or delete subscriber records.
2. **Public Opt-In Scope**: Public visitors may ONLY `create` a document in `newsletterSubscribers/{subscriberId}` with `status == 'active'`, `source == 'newsletter-form'`, a valid email matching the blueprint pattern (5–254 chars), valid document ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars), exact allowed keys (`hasAll` + `hasOnly`), and server-enforced timestamps (`subscribedAt == request.time`, `updatedAt == request.time`).
3. **Admin-Only Campaigns (`newsletterCampaigns`)**: Only verified administrators (`isAdmin()`) may `get`, `list`, `create`, `update`, or `delete` newsletter campaigns. Every created campaign must bind `createdByUid == request.auth.uid`, `createdByEmail == request.auth.token.email`, and `sentAt == request.time`.
4. **Admin Privilege Protection (`admins`)**: Only the bootstrapped verified owner (`rhyskavanagh56@gmail.com` with `email_verified == true`) can create, update, or delete records in `/admins/{adminId}`. Regular users cannot self-promote or read other admins' records.
5. **Immutability & Temporal Integrity**: `subscribedAt`, `email`, and `source` on subscribers, and `createdByUid`, `createdByEmail`, and `sentAt` on campaigns are immutable after creation. Updates must explicitly declare allowed changed fields via `affectedKeys().hasOnly(...)` and update `updatedAt == request.time`.
6. **Verified Identity Enforcement**: Every `isAdmin()` / `isBootstrappedAdmin()` check requires `request.auth != null && request.auth.token.email_verified == true`.
7. **Public Aggregate Counter Isolation (`newsletterStats`)**: Public landing page visitors may only `get` `/newsletterStats/public` (containing non-PII `activeCount`, `totalCount`, and `updatedAt`), never `/newsletterSubscribers`. Public writes to `/newsletterStats/public` are bounded to single-step `+/- 1` transitions with `totalCount >= activeCount` and server timestamps; authoritative reconciliation is restricted to verified admins.

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads below MUST result in `PERMISSION_DENIED`:

1. **Unauthenticated Subscriber Read (PII Leak)**: `GET /newsletterSubscribers/sub_1` with `auth = null`.
2. **Non-Admin Authenticated Subscriber List (PII Blanket Scrape)**: `LIST /newsletterSubscribers` with `auth = { uid: 'user1', email: 'fan@example.com', email_verified: true }`.
3. **Unverified Email Admin Spoof**: `LIST /newsletterSubscribers` with `auth = { uid: 'spoof', email: 'rhyskavanagh56@gmail.com', email_verified: false }`.
4. **Shadow Field Injection on Public Signup**: `CREATE /newsletterSubscribers/sub_2` with `{ email: 'a@b.com', status: 'active', source: 'newsletter-form', subscribedAt: SERVER_TIME, updatedAt: SERVER_TIME, isAdmin: true }`.
5. **Public Signup Spoofing Admin Source**: `CREATE /newsletterSubscribers/sub_3` with `{ email: 'a@b.com', status: 'active', source: 'admin-added', subscribedAt: SERVER_TIME, updatedAt: SERVER_TIME }` and `auth = null`.
6. **Public Signup Creating Unsubscribed Record**: `CREATE /newsletterSubscribers/sub_4` with `{ email: 'a@b.com', status: 'unsubscribed', source: 'newsletter-form', subscribedAt: SERVER_TIME, updatedAt: SERVER_TIME }` and `auth = null`.
7. **Forged Client Timestamp on Signup**: `CREATE /newsletterSubscribers/sub_5` with `{ email: 'a@b.com', status: 'active', source: 'newsletter-form', subscribedAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' }`.
8. **ID Poisoning on Document Path**: `CREATE /newsletterSubscribers/invalid$id!with..badchars` or >128 chars.
9. **Oversized Email / Body Payload (Denial of Wallet)**: `CREATE /newsletterSubscribers/sub_6` with 500-character email or `CREATE /newsletterCampaigns/camp_1` with >20,000-character body or >500 recipients array.
10. **Non-Admin Privilege Escalation**: `CREATE /admins/attacker_uid` with `{ uid: 'attacker_uid', email: 'attacker@evil.com', role: 'admin', grantedBy: 'attacker_uid', createdAt: SERVER_TIME }` as non-owner user.
11. **Campaign Identity Spoofing**: `CREATE /newsletterCampaigns/camp_2` by admin with `createdByUid: 'different_uid'`.
12. **Immutable Field Tampering on Subscriber Update**: `UPDATE /newsletterSubscribers/sub_1` by admin attempting to mutate `subscribedAt` or `email` or inject an invalid `status: 'vip'`.
