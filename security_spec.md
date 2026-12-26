# Learn Sphere AI — Security Spec (Phase 0 TDD)

## Data Invariants
1. A user cannot self-assign `role: 'admin'` on `/users/{uid}` creation or update.
2. PII (`email`, notification preferences) is isolated in `/users/{uid}/private/info` and readable only by owner or verified admin.
3. All per-student learning collections live under `/users/{uid}/...` with `ownerUid == request.auth.uid` enforced on create and immutable on update.
4. Collaborative study room messages/resources require current membership in `/studyRooms/{roomId}/members/{request.auth.uid}` (or room ownership/admin).
5. Classroom creation requires authenticated teacher/institution/admin; classroom assignments can only be created/modified by the classroom's `teacherUid` or admin.
6. Every single-document ID path variable enforces `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
7. Every string and list field enforces explicit `.size()` bounds.
8. Admin role verification always requires `email_verified == true` for the bootstrapped admin email (`ishlok.bcs2026100@invertisuniversity.ac.in`) or membership in `/admins/{uid}`.

## Dirty Dozen Test Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1/private/info`.
2. User `u2` reading `/users/u1/private/info` (cross-user PII access).
3. User `u1` creating `/users/u1` with `role: 'admin'` (self-escalation).
4. User `u1` updating `/users/u1` to add shadow field `isVerified: true`.
5. User `u1` creating `/users/u1/notes/n1` with `ownerUid: 'u2'` (identity spoofing).
6. User `u1` creating `/users/u1/notes/` with 200-char junk ID (ID poisoning).
7. User `u1` sending a message to `/studyRooms/r1/messages/m1` without being a member of `r1`.
8. Non-owner user `u2` updating `/studyRooms/r1` title.
9. User `u1` querying `/users` list collection without admin rights (blanket scrape).
10. Unverified email spoofing the admin email reading `/moderationReports`.
11. User `u1` modifying `ownerUid` or `createdAt` during an update of `/users/u1/notes/n1`.
12. Student creating `/classrooms/c1/assignments/a1` for another teacher's classroom.
