# Security Specification (`security_spec.md`)

## 1. Data Invariants (Multi-Teacher Zero-Trust Tenant Isolation)
1. **Strict Multi-Teacher Ownership**: Every teacher's workspace lives strictly under `/users/{userId}/...`. No teacher can read, list, create, update, or delete another teacher's profile, school settings, student rosters, grades, attendance, mentoring journals, or reflection cards.
2. **Verified Email Requirement**: Unauthenticated requests and tokens with `email_verified != true` are rejected for all operations.
3. **Master Gate Parent Existence**: No subcollection record (`settings`, `periods`, `classes`, `students`, `schedules`, `attendance`, `journals`, `knowledge_assessments`, `skill_assessments`, `attitude_assessments`, `mentoring`, `reflections`) may be created or updated unless `/users/{userId}` exists (`exists(...)`) and `incoming().ownerId == request.auth.uid == userId`.
4. **Immutable Ownership & Temporal Integrity**: `ownerId` and `createdAt` are immutable once created. `createdAt == request.time` on creation and `updatedAt == request.time` on creation and update.
5. **Path Variable Hardening & Resource Bounds**: Every single-document ID (`userId`, `settingId`, `periodId`, `classId`, etc.) must satisfy `isValidId()` (`1..128` chars matching `^[a-zA-Z0-9_\-]+$`). Every string field and array enforces strict upper bounds to prevent 1MB document exhaustion or Denial-of-Wallet attacks.
6. **Zero Shadow / Ghost Fields**: All creates validate `keys().hasAll(...) && keys().hasOnly(...)`. All updates validate `isValid[Entity](incoming())` first and restrict modified fields via `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
7. **Query Enforcer**: All `allow list` rules on subcollections explicitly check `isOwner(userId) && resource.data.ownerId == request.auth.uid`, never delegating authorization to client query filters. List queries on `/users/{userId}` are forbidden (`allow list: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads
Each payload below MUST return `PERMISSION_DENIED`:

1. **Cross-Tenant Read/Write Spoof**: User `teacherB` attempts to read or write `/users/teacherA/students/std-001` with `ownerId: "teacherB"`.
2. **OwnerId Impersonation on Create**: User `teacherB` writes `/users/teacherB/classes/cls-1` with `ownerId: "teacherA"`.
3. **Unverified Email Bypass**: Authenticated token with `email_verified: false` attempts to create `/users/teacherA`.
4. **Orphan Subcollection Write (Bypassing Master Gate)**: User `teacherA` attempts to create `/users/teacherA/students/std-001` before `/users/teacherA` exists.
5. **Ghost / Shadow Field Injection**: Authenticated owner attempts to inject `isAdmin: true` or `extraSecret: "x"` onto `/users/teacherA` or `/users/teacherA/classes/cls-1`.
6. **Document ID Poisoning**: Authenticated owner attempts to create `/users/teacherA/classes/${"a".repeat(200)}` or `/users/teacherA/classes/bad.id$char`.
7. **Temporal Backdating (`createdAt` / `updatedAt` Tampering)**: Authenticated owner passes a client timestamp `new Date("2020-01-01")` instead of `serverTimestamp()`.
8. **Immortal Field Mutation**: Authenticated owner attempts to update `ownerId` or `createdAt` on an existing `/users/teacherA/journals/jr-1`.
9. **Value Type & Range Poisoning**: Authenticated owner writes `score: 150` (out of `[0..100]`) or `score: "seratus"` in `knowledge_assessments`, or `semester: "Triwulan"` in `attendance`.
10. **Array Exhaustion / Element Type Spoof**: Authenticated owner writes `skillIndicators: [123, 456]` or an oversized array (>20 items) in `settings/config`.
11. **PII / Profile Cross-User Blanket List**: User `teacherB` runs `collection(db, "users")` query or `getDoc(doc(db, "users", "teacherA"))`.
12. **Cross-Tenant Collection-Group / Unfiltered Subcollection List**: User `teacherB` queries `collection(db, "users/teacherA/mentoring")`.
