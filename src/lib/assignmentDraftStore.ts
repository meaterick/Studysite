import "server-only";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { DATA_DIR } from "./dataDir";
import type { AssignmentDraft } from "./notebook";

// 과제 작업 공간의 자동 저장 초안: (userId, key) 단위 비동기 락 + fs.promises 비동기 쓰기 + 탈퇴 삭제 장벽으로
// 이벤트 루프 차단·동시 패치 Lost Update·탈퇴 직후 파일 부활을 모두 방지한다.

const DRAFT_DIR = path.join(DATA_DIR, "drafts");
const SAFE = /^[A-Za-z0-9_-]{1,80}$/;

const keyLocks = new Map<string, Promise<unknown>>();
const deletingUsers = new Set<string>();

function draftPath(userId: string, key: string): string {
  if (!SAFE.test(userId) || !SAFE.test(key)) throw new Error("INVALID_DRAFT_KEY");
  return path.join(DRAFT_DIR, userId, `${key}.json`);
}

function lockKey(userId: string, key: string): string {
  return `${userId}:${key}`;
}

export function withDraftLock<T>(userId: string, key: string, fn: () => Promise<T>): Promise<T> {
  const lk = lockKey(userId, key);
  const prev = keyLocks.get(lk) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  const cleanup = next.finally(() => {
    if (keyLocks.get(lk) === cleanup) keyLocks.delete(lk);
  });
  keyLocks.set(lk, cleanup);
  return next;
}

export function readDraft(userId: string, key: string): AssignmentDraft | undefined {
  const file = draftPath(userId, key);
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return parsed && typeof parsed === "object" && parsed.tasks ? (parsed as AssignmentDraft) : undefined;
  } catch {
    return undefined;
  }
}

export async function readDraftAsync(userId: string, key: string): Promise<AssignmentDraft | undefined> {
  const file = draftPath(userId, key);
  try {
    const raw = await fsp.readFile(file, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && parsed.tasks ? (parsed as AssignmentDraft) : undefined;
  } catch {
    return undefined;
  }
}

async function writeDraftUnlocked(userId: string, key: string, draft: AssignmentDraft): Promise<void> {
  if (deletingUsers.has(userId)) return;
  const file = draftPath(userId, key);
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(draft), "utf8");
  if (deletingUsers.has(userId)) {
    await fsp.rm(tmp, { force: true }).catch(() => undefined);
    return;
  }
  await fsp.rename(tmp, file);
}

export function writeDraft(userId: string, key: string, draft: AssignmentDraft): Promise<void> {
  return withDraftLock(userId, key, () => writeDraftUnlocked(userId, key, draft));
}

/** 읽기·병합·저장을 동일 키 비동기 락 안에서 수행해 동시 패치 Lost Update를 막는다. */
export function updateDraftAtomically<T>(
  userId: string,
  key: string,
  fn: (stored: AssignmentDraft | undefined) => { draft?: AssignmentDraft; result: T }
): Promise<T> {
  return withDraftLock(userId, key, async () => {
    const stored = await readDraftAsync(userId, key);
    const { draft, result } = fn(stored);
    if (draft) await writeDraftUnlocked(userId, key, draft);
    return result;
  });
}

export async function deleteUserDrafts(userId: string): Promise<void> {
  if (!SAFE.test(userId)) return;
  deletingUsers.add(userId);
  try {
    const prefix = `${userId}:`;
    const pending: Promise<unknown>[] = [];
    for (const [k, p] of keyLocks) {
      if (k.startsWith(prefix)) pending.push(p.catch(() => undefined));
    }
    if (pending.length > 0) await Promise.all(pending);
    await fsp.rm(path.join(DRAFT_DIR, userId), { recursive: true, force: true });
  } finally {
    deletingUsers.delete(userId);
  }
}
