/**
 * Phase 0 Adversarial Security Test Suite for Firestore Rules
 * Verifies the "Dirty Dozen" payloads against multi-teacher tenant isolation.
 * Intended to run with @firebase/rules-unit-testing + Firebase Emulator Suite.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Cross-Tenant Read/Write Spoof',
    actorUid: 'teacherB',
    path: 'users/teacherA/students/std-001',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'OwnerId Impersonation on Create',
    actorUid: 'teacherB',
    path: 'users/teacherB/classes/cls-1',
    payload: { ownerId: 'teacherA', id: 'cls-1', name: 'X-1', level: 'X' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Bypass',
    actorUid: 'teacherA',
    emailVerified: false,
    path: 'users/teacherA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Orphan Subcollection Write Without Parent User Doc',
    actorUid: 'teacherA',
    path: 'users/teacherA/students/std-001',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Ghost / Shadow Field Injection (isAdmin: true)',
    actorUid: 'teacherA',
    path: 'users/teacherA',
    payloadPatch: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Document ID Poisoning (>128 chars or invalid chars)',
    actorUid: 'teacherA',
    path: `users/teacherA/classes/${'x'.repeat(150)}`,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client Timestamp Backdating (createdAt != request.time)',
    actorUid: 'teacherA',
    path: 'users/teacherA/journals/jr-1',
    payloadPatch: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immortal Field Mutation (changing ownerId or createdAt on update)',
    actorUid: 'teacherA',
    path: 'users/teacherA/journals/jr-1',
    operation: 'update',
    payloadPatch: { ownerId: 'teacherB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Type & Range Poisoning (score > 100 or invalid enum)',
    actorUid: 'teacherA',
    path: 'users/teacherA/knowledge_assessments/kn-1',
    payloadPatch: { score: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Array Exhaustion / Invalid Element Type in Settings',
    actorUid: 'teacherA',
    path: 'users/teacherA/settings/config',
    payloadPatch: { skillIndicators: [123, 456] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'PII / Profile Cross-User Blanket List & Read',
    actorUid: 'teacherB',
    path: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-Tenant Subcollection List',
    actorUid: 'teacherB',
    path: 'users/teacherA/mentoring',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
] as const;

export function describeSecurityAssertions(): string[] {
  return DIRTY_DOZEN_CASES.map(
    (c) => `[Case ${c.id}] ${c.name} (${c.path}) => MUST FAIL (${c.expected})`
  );
}
