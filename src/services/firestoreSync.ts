import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  DocumentReference,
  DocumentData,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppSettings,
  AttendanceRecord,
  AttitudeAssessment,
  ClassItem,
  KnowledgeAssessment,
  MentoringJournal,
  PeriodTime,
  ReflectionCard,
  ScheduleItem,
  SkillAssessment,
  Student,
  TeachingJournal,
} from '../types';
import {
  DEFAULT_ATTENDANCE,
  DEFAULT_ATTITUDE_ASSESSMENTS,
  DEFAULT_CLASSES,
  DEFAULT_JOURNALS,
  DEFAULT_KNOWLEDGE_ASSESSMENTS,
  DEFAULT_MENTORING_JOURNALS,
  DEFAULT_PERIODS,
  DEFAULT_REFLECTIONS,
  DEFAULT_SCHEDULE,
  DEFAULT_SETTINGS,
  DEFAULT_SKILL_ASSESSMENTS,
  DEFAULT_STUDENTS,
} from './initialData';
import { STORAGE_KEYS } from './storageKeys';

const DEVICE_ID = `dev-${Math.random().toString(36).slice(2, 10)}`;
const BATCH_CHUNK_SIZE = 380;
const COLLECTION_QUERY_LIMIT = 2000;

// Track known existing Firestore document paths for accurate create vs update semantics
const knownDocPaths = new Set<string>();
let lastKnownSyncNonce: string | null = null;
let lastBootstrapUid: string | null = null;

// ---------------------------------------------------------------------------
// Defensive Sanitization & Validation Helpers (Synced 1:1 with blueprint & rules)
// ---------------------------------------------------------------------------
export function sanitizeFirestoreId(rawId: unknown, fallbackPrefix = 'item'): string {
  const str = typeof rawId === 'string' ? rawId.trim() : String(rawId ?? '').trim();
  const cleaned = str.replace(/[^a-zA-Z0-9_\-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (!cleaned) {
    return `${fallbackPrefix}-${Date.now()}`;
  }
  return cleaned.slice(0, 128);
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (val === undefined || val === null) return fallback;
  return String(val).slice(0, maxLen);
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(n);
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

function sanitizeSemester(val: unknown): 'Ganjil' | 'Genap' {
  return val === 'Genap' ? 'Genap' : 'Ganjil';
}

function sanitizeStringArray(arr: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .slice(0, maxItems)
    .map((item) => clampStr(item, maxItemLen))
    .filter((s) => s.length > 0);
}

function buildSettingsFields(s: AppSettings) {
  return {
    teacherName: clampStr(s.teacherName, 150),
    teacherNip: clampStr(s.teacherNip, 60),
    principalName: clampStr(s.principalName ?? '', 150),
    principalNip: clampStr(s.principalNip ?? '', 60),
    schoolName: clampStr(s.schoolName, 200),
    subject: clampStr(s.subject, 100),
    academicYear: clampStr(s.academicYear, 30),
    semester: sanitizeSemester(s.semester),
    appsScriptUrl: clampStr(s.appsScriptUrl, 500),
    spreadsheetId: clampStr(s.spreadsheetId, 300),
    driveFolderId: clampStr(s.driveFolderId, 300),
    schoolLogo: clampStr(s.schoolLogo, 500000),
    darkMode: Boolean(s.darkMode),
    skillIndicators: sanitizeStringArray(s.skillIndicators, 20, 150),
    attitudeIndicators: sanitizeStringArray(s.attitudeIndicators, 20, 150),
  };
}

function buildPeriodFields(p: PeriodTime) {
  return {
    period: clampInt(p.period, 0, 20, 0),
    name: clampStr(p.name, 120),
    startTime: clampStr(p.startTime, 20),
    endTime: clampStr(p.endTime, 20),
  };
}

function buildClassFields(c: ClassItem) {
  const id = sanitizeFirestoreId(c.id, 'cls');
  const fields: Record<string, unknown> = {
    id,
    name: clampStr(c.name || 'Kelas', 100, 'Kelas') || 'Kelas',
    level: clampStr(c.level || 'X', 20, 'X') || 'X',
  };
  if (c.homeroomTeacher) {
    fields.homeroomTeacher = clampStr(c.homeroomTeacher, 150);
  }
  return fields;
}

function buildStudentFields(s: Student) {
  return {
    id: sanitizeFirestoreId(s.id, 'std'),
    nis: clampStr(s.nis, 40),
    nisn: clampStr(s.nisn, 40),
    name: clampStr(s.name || 'Murid', 150, 'Murid') || 'Murid',
    gender: s.gender === 'P' ? 'P' : 'L',
    classId: clampStr(s.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    academicYear: clampStr(s.academicYear, 30),
    isActive: s.isActive !== false,
  };
}

function buildScheduleFields(item: ScheduleItem) {
  const validDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
  const day = (validDays as readonly string[]).includes(item.day) ? item.day : 'Senin';
  return {
    id: sanitizeFirestoreId(item.id, 'sch'),
    day,
    classId: clampStr(item.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    subject: clampStr(item.subject, 100),
    periodStart: clampInt(item.periodStart, 0, 20, 1),
    periodEnd: clampInt(item.periodEnd, 0, 20, 1),
    startTime: clampStr(item.startTime, 20),
    endTime: clampStr(item.endTime, 20),
    room: clampStr(item.room, 120),
    notes: clampStr(item.notes, 1000),
  };
}

function buildAttendanceFields(rec: AttendanceRecord) {
  const validStatus = ['H', 'S', 'I', 'A', 'T'] as const;
  const status = (validStatus as readonly string[]).includes(rec.status) ? rec.status : 'H';
  return {
    id: sanitizeFirestoreId(rec.id, 'att'),
    date: clampStr(rec.date || new Date().toISOString().slice(0, 10), 30) || '2025-01-01',
    classId: clampStr(rec.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    subject: clampStr(rec.subject, 100),
    period: clampInt(rec.period, 0, 20, 1),
    studentId: clampStr(rec.studentId || 'std-1', 128, 'std-1') || 'std-1',
    studentName: clampStr(rec.studentName, 150),
    status,
    notes: clampStr(rec.notes, 500),
    academicYear: clampStr(rec.academicYear, 30),
    semester: sanitizeSemester(rec.semester),
  };
}

function buildJournalFields(j: TeachingJournal) {
  const fields: Record<string, unknown> = {
    id: sanitizeFirestoreId(j.id, 'jr'),
    date: clampStr(j.date || new Date().toISOString().slice(0, 10), 30) || '2025-01-01',
    day: clampStr(j.day, 30),
    classId: clampStr(j.classId, 500),
    subject: clampStr(j.subject, 100),
    periodStart: clampInt(j.periodStart, 0, 20, 1),
    periodEnd: clampInt(j.periodEnd, 0, 20, 1),
    topic: clampStr(j.topic, 500),
    activities: clampStr(j.activities, 5000),
    method: clampStr(j.method, 300),
    results: clampStr(j.results, 3000),
    obstacles: clampStr(j.obstacles, 3000),
    reflection: clampStr(j.reflection, 3000),
    followUp: clampStr(j.followUp, 3000),
    driveLink: clampStr(j.driveLink, 1000),
    academicYear: clampStr(j.academicYear, 30),
    semester: sanitizeSemester(j.semester),
  };
  if (Array.isArray(j.classIds)) {
    fields.classIds = sanitizeStringArray(j.classIds, 50, 128);
  }
  if (j.className !== undefined) {
    fields.className = clampStr(j.className, 500);
  }
  if (j.learningObjective !== undefined) {
    fields.learningObjective = clampStr(j.learningObjective, 2000);
  }
  return fields;
}

function buildKnowledgeFields(k: KnowledgeAssessment) {
  const validTypes = [
    'Formatif',
    'Sumatif',
    'Tugas',
    'Ulangan Harian',
    'STS',
    'SAS',
    'PTS',
    'PAS',
    'Lainnya',
  ] as const;
  const assessmentType = (validTypes as readonly string[]).includes(k.assessmentType)
    ? k.assessmentType
    : 'Sumatif';
  const fields: Record<string, unknown> = {
    id: sanitizeFirestoreId(k.id, 'kn'),
    date: clampStr(k.date || new Date().toISOString().slice(0, 10), 30) || '2025-01-01',
    classId: clampStr(k.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    subject: clampStr(k.subject, 100),
    topic: clampStr(k.topic, 300),
    assessmentType,
    studentId: clampStr(k.studentId || 'std-1', 128, 'std-1') || 'std-1',
    studentName: clampStr(k.studentName, 150),
    score: clampNum(k.score, 0, 100, 0),
    notes: clampStr(k.notes, 500),
    academicYear: clampStr(k.academicYear, 30),
    semester: sanitizeSemester(k.semester),
  };
  if (k.tpNumber !== undefined && k.tpNumber !== null) {
    fields.tpNumber = clampInt(k.tpNumber, 1, 10, 1);
  }
  return fields;
}

function buildSkillFields(s: SkillAssessment) {
  const indicators = Array.isArray(s.indicators)
    ? s.indicators.slice(0, 30).map((ind) => {
        const clean: Record<string, unknown> = {
          name: clampStr(ind?.name, 200),
          score: clampNum(ind?.score, 0, 1000, 0),
          weight: clampNum(ind?.weight, 0, 100, 1),
        };
        if (typeof ind?.minScore === 'number' && Number.isFinite(ind.minScore)) {
          clean.minScore = ind.minScore;
        }
        if (typeof ind?.maxScore === 'number' && Number.isFinite(ind.maxScore)) {
          clean.maxScore = ind.maxScore;
        }
        return clean;
      })
    : [];
  const fields: Record<string, unknown> = {
    id: sanitizeFirestoreId(s.id, 'sk'),
    date: clampStr(s.date || new Date().toISOString().slice(0, 10), 30) || '2025-01-01',
    classId: clampStr(s.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    subject: clampStr(s.subject, 100),
    topic: clampStr(s.topic, 300),
    practiceType: clampStr(s.practiceType, 200),
    studentId: clampStr(s.studentId || 'std-1', 128, 'std-1') || 'std-1',
    studentName: clampStr(s.studentName, 150),
    indicators,
    finalScore: clampNum(s.finalScore, 0, 100, 0),
    notes: clampStr(s.notes, 1000),
    feedback: clampStr(s.feedback, 1000),
    academicYear: clampStr(s.academicYear, 30),
    semester: sanitizeSemester(s.semester),
  };
  if (s.tpNumber !== undefined && s.tpNumber !== null) {
    fields.tpNumber = clampInt(s.tpNumber, 1, 10, 1);
  }
  return fields;
}

function buildAttitudeFields(a: AttitudeAssessment) {
  const cleanScores: Record<string, number> = {};
  if (a.scores && typeof a.scores === 'object') {
    Object.entries(a.scores)
      .slice(0, 25)
      .forEach(([key, val]) => {
        const cleanKey = clampStr(key, 60);
        if (cleanKey) {
          cleanScores[cleanKey] = clampNum(val, 0, 100, 0);
        }
      });
  }
  return {
    id: sanitizeFirestoreId(a.id, 'at'),
    date: clampStr(a.date || new Date().toISOString().slice(0, 10), 30) || '2025-01-01',
    classId: clampStr(a.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    subject: clampStr(a.subject, 100),
    studentId: clampStr(a.studentId || 'std-1', 128, 'std-1') || 'std-1',
    studentName: clampStr(a.studentName, 150),
    scores: cleanScores,
    behaviorNotes: clampStr(a.behaviorNotes, 1500),
    observationDate: clampStr(a.observationDate, 30),
    resultSummary: clampStr(a.resultSummary, 200),
    academicYear: clampStr(a.academicYear, 30),
    semester: sanitizeSemester(a.semester),
  };
}

function buildMentoringFields(m: MentoringJournal) {
  const validStatus = ['Dalam Pendampingan', 'Perlu Tindak Lanjut', 'Selesai'] as const;
  const status = (validStatus as readonly string[]).includes(m.status)
    ? m.status
    : 'Dalam Pendampingan';

  const fields: Record<string, unknown> = {
    id: sanitizeFirestoreId(m.id, 'mnt'),
    journalNumber: clampStr(m.journalNumber, 60),
    date: clampStr(m.date || new Date().toISOString().slice(0, 10), 30) || '2025-01-01',
    studentId: clampStr(m.studentId || 'std-1', 128, 'std-1') || 'std-1',
    studentName: clampStr(m.studentName, 150),
    classId: clampStr(m.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    problemType: clampStr(m.problemType, 200),
    problemDescription: clampStr(m.problemDescription, 3000),
    identificationResult: clampStr(m.identificationResult, 3000),
    mentoringSteps: clampStr(m.mentoringSteps, 3000),
    mutualAgreement: clampStr(m.mutualAgreement, 3000),
    followUp: clampStr(m.followUp, 3000),
    status,
    nextEvaluationDate: clampStr(m.nextEvaluationDate, 30),
    mentorTeacher: clampStr(m.mentorTeacher, 150),
    teacherSignature: clampStr(m.teacherSignature, 250000),
    studentSignature: clampStr(m.studentSignature, 250000),
  };

  if (m.documentationPhoto !== undefined) {
    const photoStr = String(m.documentationPhoto);
    if (photoStr.length <= 450000) {
      fields.documentationPhoto = photoStr;
    }
  }

  if (
    m.gpsCoordinates &&
    typeof m.gpsCoordinates.latitude === 'number' &&
    typeof m.gpsCoordinates.longitude === 'number'
  ) {
    const gps: Record<string, unknown> = {
      latitude: m.gpsCoordinates.latitude,
      longitude: m.gpsCoordinates.longitude,
    };
    if (typeof m.gpsCoordinates.accuracy === 'number' && Number.isFinite(m.gpsCoordinates.accuracy)) {
      gps.accuracy = m.gpsCoordinates.accuracy;
    }
    if (m.gpsCoordinates.timestamp) {
      gps.timestamp = clampStr(m.gpsCoordinates.timestamp, 64);
    }
    if (m.gpsCoordinates.address) {
      gps.address = clampStr(m.gpsCoordinates.address, 500);
    }
    fields.gpsCoordinates = gps;
  }

  return fields;
}

function buildReflectionFields(r: ReflectionCard) {
  const validEmotions = ['Senang', 'Biasa saja', 'Kesulitan'] as const;
  const emotion = (validEmotions as readonly string[]).includes(r.emotion)
    ? r.emotion
    : 'Senang';
  return {
    id: sanitizeFirestoreId(r.id, 'ref'),
    date: clampStr(r.date || new Date().toISOString().slice(0, 10), 30) || '2025-01-01',
    classId: clampStr(r.classId || 'cls-1', 128, 'cls-1') || 'cls-1',
    studentId: clampStr(r.studentId || 'std-1', 128, 'std-1') || 'std-1',
    studentName: clampStr(r.studentName, 150),
    topic: clampStr(r.topic, 300),
    understood: clampStr(r.understood, 2000),
    difficulties: clampStr(r.difficulties, 2000),
    interestingParts: clampStr(r.interestingParts, 2000),
    improvements: clampStr(r.improvements, 2000),
    emotion,
    teacherNotes: clampStr(r.teacherNotes, 2000),
    followUp: clampStr(r.followUp, 2000),
    academicYear: clampStr(r.academicYear, 30),
    semester: sanitizeSemester(r.semester),
  };
}

// ---------------------------------------------------------------------------
// Local Storage Helpers
// ---------------------------------------------------------------------------
function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed writing ${key} locally:`, err);
  }
}

// ---------------------------------------------------------------------------
// Core Firestore Write & Sync Signal Utilities
// ---------------------------------------------------------------------------
function makeSyncNonce(): string {
  return `${DEVICE_ID}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

async function ensureUserRootExists(user: User): Promise<boolean> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      knownDocPaths.add(userPath);
      return false; // Already existed
    }
    const nonce = makeSyncNonce();
    lastKnownSyncNonce = nonce;
    await setDoc(userRef, {
      ownerId: user.uid,
      email: clampStr(user.email || '', 200),
      displayName: clampStr(user.displayName || 'Guru Pengajar', 150),
      photoURL: clampStr(user.photoURL || '', 1000),
      syncNonce: nonce,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    knownDocPaths.add(userPath);
    return true; // Newly created
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

async function bumpUserSyncSignal(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const nonce = makeSyncNonce();
  lastKnownSyncNonce = nonce;
  try {
    await updateDoc(userRef, {
      syncNonce: nonce,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }
}

async function upsertSingleCloudDoc(
  uid: string,
  collectionName: string,
  docId: string,
  fields: Record<string, unknown>,
  skipBump = false
): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);
  const fullPath = `users/${uid}/${collectionName}/${safeId}`;
  const ref = doc(db, 'users', uid, collectionName, safeId);

  try {
    if (!knownDocPaths.has(fullPath)) {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        knownDocPaths.add(fullPath);
      }
    }

    if (knownDocPaths.has(fullPath)) {
      try {
        await updateDoc(ref, {
          ...fields,
          updatedAt: serverTimestamp(),
        });
      } catch (innerErr: unknown) {
        const code = (innerErr as { code?: string })?.code;
        if (code === 'not-found') {
          knownDocPaths.delete(fullPath);
          await setDoc(ref, {
            ...fields,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          knownDocPaths.add(fullPath);
        } else {
          throw innerErr;
        }
      }
    } else {
      await setDoc(ref, {
        ...fields,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownDocPaths.add(fullPath);
    }

    if (!skipBump) {
      await bumpUserSyncSignal(uid);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, fullPath);
  }
}

interface BatchWriteOp {
  collectionName: string;
  docId: string;
  fields: Record<string, unknown>;
}

async function commitBatchedUpserts(
  uid: string,
  ops: BatchWriteOp[],
  bumpAfter = true
): Promise<void> {
  if (ops.length === 0) return;

  for (let i = 0; i < ops.length; i += BATCH_CHUNK_SIZE) {
    const chunk = ops.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    const chunkPaths: string[] = [];

    for (const op of chunk) {
      const safeId = sanitizeFirestoreId(op.docId);
      const fullPath = `users/${uid}/${op.collectionName}/${safeId}`;
      const ref: DocumentReference<DocumentData> = doc(db, 'users', uid, op.collectionName, safeId);
      chunkPaths.push(fullPath);

      if (knownDocPaths.has(fullPath)) {
        batch.update(ref, {
          ...op.fields,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...op.fields,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const batchPath = `users/${uid}/${chunk[0].collectionName}`;
    try {
      await batch.commit();
      chunkPaths.forEach((p) => knownDocPaths.add(p));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, batchPath);
    }
  }

  if (bumpAfter) {
    await bumpUserSyncSignal(uid);
  }
}

export async function deleteCloudDoc(
  uid: string,
  collectionName: string,
  rawId: string,
  bumpAfter = true
): Promise<void> {
  const safeId = sanitizeFirestoreId(rawId);
  const fullPath = `users/${uid}/${collectionName}/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, collectionName, safeId));
    knownDocPaths.delete(fullPath);
    if (bumpAfter) {
      await bumpUserSyncSignal(uid);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, fullPath);
  }
}

export async function deleteCloudBatch(
  uid: string,
  collectionName: string,
  ids: string[]
): Promise<void> {
  if (ids.length === 0) return;

  for (let i = 0; i < ids.length; i += BATCH_CHUNK_SIZE) {
    const chunk = ids.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    const deletedPaths: string[] = [];

    for (const rawId of chunk) {
      const safeId = sanitizeFirestoreId(rawId);
      const fullPath = `users/${uid}/${collectionName}/${safeId}`;
      deletedPaths.push(fullPath);
      batch.delete(doc(db, 'users', uid, collectionName, safeId));
    }

    const batchPath = `users/${uid}/${collectionName}`;
    try {
      await batch.commit();
      deletedPaths.forEach((p) => knownDocPaths.delete(p));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, batchPath);
    }
  }

  await bumpUserSyncSignal(uid);
}

// ---------------------------------------------------------------------------
// Per-Entity Cloud Sync Exports (Called from storage.ts)
// ---------------------------------------------------------------------------
export async function syncSettingsToCloud(uid: string, settings: AppSettings): Promise<void> {
  await upsertSingleCloudDoc(uid, 'settings', 'config', buildSettingsFields(settings));
}

export async function syncPeriodsToCloud(uid: string, periods: PeriodTime[]): Promise<void> {
  const ops: BatchWriteOp[] = periods.map((p) => ({
    collectionName: 'periods',
    docId: `p-${clampInt(p.period, 0, 20, 0)}`,
    fields: buildPeriodFields(p),
  }));
  await commitBatchedUpserts(uid, ops);
}

export async function syncClassToCloud(uid: string, item: ClassItem): Promise<void> {
  const fields = buildClassFields(item);
  await upsertSingleCloudDoc(uid, 'classes', String(fields.id), fields);
}

export async function syncStudentToCloud(uid: string, student: Student): Promise<void> {
  const fields = buildStudentFields(student);
  await upsertSingleCloudDoc(uid, 'students', String(fields.id), fields);
}

export async function syncStudentsBatchToCloud(uid: string, students: Student[]): Promise<void> {
  const ops: BatchWriteOp[] = students.map((s) => {
    const fields = buildStudentFields(s);
    return { collectionName: 'students', docId: String(fields.id), fields };
  });
  await commitBatchedUpserts(uid, ops);
}

export async function syncScheduleToCloud(uid: string, item: ScheduleItem): Promise<void> {
  const fields = buildScheduleFields(item);
  await upsertSingleCloudDoc(uid, 'schedules', String(fields.id), fields);
}

export async function syncAttendanceBatchToCloud(
  uid: string,
  records: AttendanceRecord[]
): Promise<void> {
  const ops: BatchWriteOp[] = records.map((r) => {
    const fields = buildAttendanceFields(r);
    return { collectionName: 'attendance', docId: String(fields.id), fields };
  });
  await commitBatchedUpserts(uid, ops);
}

export async function syncJournalToCloud(uid: string, journal: TeachingJournal): Promise<void> {
  const fields = buildJournalFields(journal);
  await upsertSingleCloudDoc(uid, 'journals', String(fields.id), fields);
}

export async function syncKnowledgeBatchToCloud(
  uid: string,
  records: KnowledgeAssessment[]
): Promise<void> {
  const ops: BatchWriteOp[] = records.map((k) => {
    const fields = buildKnowledgeFields(k);
    return { collectionName: 'knowledge_assessments', docId: String(fields.id), fields };
  });
  await commitBatchedUpserts(uid, ops);
}

export async function syncSkillToCloud(uid: string, record: SkillAssessment): Promise<void> {
  const fields = buildSkillFields(record);
  await upsertSingleCloudDoc(uid, 'skill_assessments', String(fields.id), fields);
}

export async function syncSkillsBatchToCloud(
  uid: string,
  records: SkillAssessment[]
): Promise<void> {
  const ops: BatchWriteOp[] = records.map((s) => {
    const fields = buildSkillFields(s);
    return { collectionName: 'skill_assessments', docId: String(fields.id), fields };
  });
  await commitBatchedUpserts(uid, ops);
}

export async function syncAttitudeBatchToCloud(
  uid: string,
  records: AttitudeAssessment[]
): Promise<void> {
  const ops: BatchWriteOp[] = records.map((a) => {
    const fields = buildAttitudeFields(a);
    return { collectionName: 'attitude_assessments', docId: String(fields.id), fields };
  });
  await commitBatchedUpserts(uid, ops);
}

export async function syncMentoringToCloud(uid: string, journal: MentoringJournal): Promise<void> {
  const fields = buildMentoringFields(journal);
  await upsertSingleCloudDoc(uid, 'mentoring', String(fields.id), fields);
}

export async function syncReflectionToCloud(uid: string, card: ReflectionCard): Promise<void> {
  const fields = buildReflectionFields(card);
  await upsertSingleCloudDoc(uid, 'reflections', String(fields.id), fields);
}

// ---------------------------------------------------------------------------
// Pull & Push Full Dataset (Cloud <-> LocalStorage)
// ---------------------------------------------------------------------------
async function listUserSubcollection<T>(uid: string, collectionName: string): Promise<T[]> {
  const colPath = `users/${uid}/${collectionName}`;
  try {
    const q = query(
      collection(db, 'users', uid, collectionName),
      where('ownerId', '==', uid),
      limit(COLLECTION_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    const results: T[] = [];
    snap.forEach((docSnap) => {
      knownDocPaths.add(`${colPath}/${docSnap.id}`);
      const data = docSnap.data();
      // Strip Firestore metadata fields when hydrating local entities
      const { ownerId: _o, createdAt: _c, updatedAt: _u, ...clean } = data;
      results.push(clean as T);
    });
    return results;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function pullAllCloudToLocal(uid: string): Promise<void> {
  const [
    settingsDocs,
    periodsDocs,
    classesDocs,
    studentsDocs,
    schedulesDocs,
    attendanceDocs,
    journalsDocs,
    knowledgeDocs,
    skillsDocs,
    attitudesDocs,
    mentoringDocs,
    reflectionsDocs,
  ] = await Promise.all([
    listUserSubcollection<AppSettings>(uid, 'settings'),
    listUserSubcollection<PeriodTime>(uid, 'periods'),
    listUserSubcollection<ClassItem>(uid, 'classes'),
    listUserSubcollection<Student>(uid, 'students'),
    listUserSubcollection<ScheduleItem>(uid, 'schedules'),
    listUserSubcollection<AttendanceRecord>(uid, 'attendance'),
    listUserSubcollection<TeachingJournal>(uid, 'journals'),
    listUserSubcollection<KnowledgeAssessment>(uid, 'knowledge_assessments'),
    listUserSubcollection<SkillAssessment>(uid, 'skill_assessments'),
    listUserSubcollection<AttitudeAssessment>(uid, 'attitude_assessments'),
    listUserSubcollection<MentoringJournal>(uid, 'mentoring'),
    listUserSubcollection<ReflectionCard>(uid, 'reflections'),
  ]);

  const hasCloudSettings = settingsDocs.length > 0;
  if (hasCloudSettings) {
    const mergedSettings = { ...DEFAULT_SETTINGS, ...settingsDocs[0] };
    writeLocalJson(STORAGE_KEYS.SETTINGS, mergedSettings);
  }
  if (periodsDocs.length > 0) {
    const sortedPeriods = [...periodsDocs].sort((a, b) => a.period - b.period);
    writeLocalJson(STORAGE_KEYS.PERIODS, sortedPeriods);
  }
  if (classesDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.CLASSES, classesDocs);
  }
  if (studentsDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.STUDENTS, studentsDocs);
  }
  if (schedulesDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.SCHEDULES, schedulesDocs);
  }
  if (attendanceDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.ATTENDANCE, attendanceDocs);
  }
  if (journalsDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.JOURNALS, journalsDocs);
  }
  if (knowledgeDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.KNOWLEDGE, knowledgeDocs);
  }
  if (skillsDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.SKILLS, skillsDocs);
  }
  if (attitudesDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.ATTITUDES, attitudesDocs);
  }
  if (mentoringDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.MENTORING, mentoringDocs);
  }
  if (reflectionsDocs.length > 0 || hasCloudSettings) {
    writeLocalJson(STORAGE_KEYS.REFLECTIONS, reflectionsDocs);
  }
}

export async function pushAllLocalToCloud(user: User): Promise<void> {
  await ensureUserRootExists(user);
  const uid = user.uid;

  const settings = { ...DEFAULT_SETTINGS, ...readLocalJson(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS) };
  const periods = readLocalJson<PeriodTime[]>(STORAGE_KEYS.PERIODS, DEFAULT_PERIODS);
  const classes = readLocalJson<ClassItem[]>(STORAGE_KEYS.CLASSES, DEFAULT_CLASSES);
  const students = readLocalJson<Student[]>(STORAGE_KEYS.STUDENTS, DEFAULT_STUDENTS);
  const schedules = readLocalJson<ScheduleItem[]>(STORAGE_KEYS.SCHEDULES, DEFAULT_SCHEDULE);
  const attendance = readLocalJson<AttendanceRecord[]>(STORAGE_KEYS.ATTENDANCE, DEFAULT_ATTENDANCE);
  const journals = readLocalJson<TeachingJournal[]>(STORAGE_KEYS.JOURNALS, DEFAULT_JOURNALS);
  const knowledge = readLocalJson<KnowledgeAssessment[]>(
    STORAGE_KEYS.KNOWLEDGE,
    DEFAULT_KNOWLEDGE_ASSESSMENTS
  );
  const skills = readLocalJson<SkillAssessment[]>(STORAGE_KEYS.SKILLS, DEFAULT_SKILL_ASSESSMENTS);
  const attitudes = readLocalJson<AttitudeAssessment[]>(
    STORAGE_KEYS.ATTITUDES,
    DEFAULT_ATTITUDE_ASSESSMENTS
  );
  const mentoring = readLocalJson<MentoringJournal[]>(
    STORAGE_KEYS.MENTORING,
    DEFAULT_MENTORING_JOURNALS
  );
  const reflections = readLocalJson<ReflectionCard[]>(
    STORAGE_KEYS.REFLECTIONS,
    DEFAULT_REFLECTIONS
  );

  const ops: BatchWriteOp[] = [
    { collectionName: 'settings', docId: 'config', fields: buildSettingsFields(settings) },
    ...periods.map((p) => ({
      collectionName: 'periods',
      docId: `p-${clampInt(p.period, 0, 20, 0)}`,
      fields: buildPeriodFields(p),
    })),
    ...classes.map((c) => {
      const f = buildClassFields(c);
      return { collectionName: 'classes', docId: String(f.id), fields: f };
    }),
    ...students.map((s) => {
      const f = buildStudentFields(s);
      return { collectionName: 'students', docId: String(f.id), fields: f };
    }),
    ...schedules.map((s) => {
      const f = buildScheduleFields(s);
      return { collectionName: 'schedules', docId: String(f.id), fields: f };
    }),
    ...attendance.map((a) => {
      const f = buildAttendanceFields(a);
      return { collectionName: 'attendance', docId: String(f.id), fields: f };
    }),
    ...journals.map((j) => {
      const f = buildJournalFields(j);
      return { collectionName: 'journals', docId: String(f.id), fields: f };
    }),
    ...knowledge.map((k) => {
      const f = buildKnowledgeFields(k);
      return { collectionName: 'knowledge_assessments', docId: String(f.id), fields: f };
    }),
    ...skills.map((s) => {
      const f = buildSkillFields(s);
      return { collectionName: 'skill_assessments', docId: String(f.id), fields: f };
    }),
    ...attitudes.map((a) => {
      const f = buildAttitudeFields(a);
      return { collectionName: 'attitude_assessments', docId: String(f.id), fields: f };
    }),
    ...mentoring.map((m) => {
      const f = buildMentoringFields(m);
      return { collectionName: 'mentoring', docId: String(f.id), fields: f };
    }),
    ...reflections.map((r) => {
      const f = buildReflectionFields(r);
      return { collectionName: 'reflections', docId: String(f.id), fields: f };
    }),
  ];

  await commitBatchedUpserts(uid, ops, true);
}

/**
 * Called automatically when a teacher signs in with Google.
 * - New cloud account -> creates /users/{uid} and uploads current device data once.
 * - Existing cloud account -> pulls all cloud data down so HP & Laptop stay synced.
 */
export async function initializeCloudSession(user: User): Promise<'bootstrapped' | 'pulled' | 'skipped'> {
  if (lastBootstrapUid === user.uid) {
    return 'skipped';
  }
  const isNewCloudAccount = await ensureUserRootExists(user);
  lastBootstrapUid = user.uid;

  if (isNewCloudAccount) {
    await pushAllLocalToCloud(user);
    return 'bootstrapped';
  }

  await pullAllCloudToLocal(user.uid);
  return 'pulled';
}

export function resetCloudSessionCache(): void {
  lastBootstrapUid = null;
  lastKnownSyncNonce = null;
  knownDocPaths.clear();
}

/**
 * Attaches 1 lightweight listener on /users/{uid} to detect updates made on another device.
 * Zero writes inside onSnapshot; pulls fresh subcollections only when syncNonce changes from another device.
 */
export function subscribeToRemoteSyncSignal(
  uid: string,
  onRemoteDataPulled: () => void
): () => void {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  return onSnapshot(
    userRef,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      const incomingNonce = typeof data?.syncNonce === 'string' ? data.syncNonce : null;
      if (!incomingNonce) return;

      if (lastKnownSyncNonce === null) {
        lastKnownSyncNonce = incomingNonce;
        return;
      }

      if (incomingNonce !== lastKnownSyncNonce && !incomingNonce.startsWith(`${DEVICE_ID}-`)) {
        lastKnownSyncNonce = incomingNonce;
        void pullAllCloudToLocal(uid).then(() => {
          onRemoteDataPulled();
        });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  );
}
