import "server-only";
import fs from "node:fs";
import { getMeta, setMeta, tx } from "../db";
import { cleanLogText, isProbePath, isStaticAssetPath, logPath } from "./catalog";
import { observeEdge } from "./engine";
import { normalizeIp } from "./ip";

// nginx 보안 로그(JSON 한 줄씩, 4xx·5xx만)를 10초마다 이어 읽어 위험 점수에 반영한다.
// 줄마다 보안 기록을 남기지 않는다: 반복 404는 "주소 훑기", 429는 "요청 폭주" 점수로만 쌓인다.
// 읽는 위치(커서)는 DB에 두어 겹친 두 프로세스가 같은 줄을 두 번 세지 않는다.

const KEY = "security_edge_cursor";
const READ_BYTES = 256 * 1024;
const TAIL_BYTES = 512 * 1024;

/** induced: 다른 사이트가 방문자의 브라우저로 보내게 한 요청(nginx 로그의 Sec-Fetch-Site가 cross-site·same-site). */
export interface EdgeEvent { at: string; ip: string; method: string; path: string; status: number; limited: boolean; probe: boolean; induced: boolean }
interface Cursor { file: string; inode: string; offset: number; checkedAt: string; processed: number }
interface Health { file: string; checkedAt: string; failed: boolean; backlogBytes: number; serverErrors: number }
const holder = globalThis as unknown as { __aegisEdgeHealth?: Health };

/** 서버 설정의 파일만 읽는다(요청이 경로를 고를 수 없다). 엄격하게 검사한 줄만 쓴다. */
export function parseEdgeLine(line: string): EdgeEvent | null {
  try {
    const r = JSON.parse(line);
    const at = typeof r.at === "string" ? new Date(r.at) : new Date(NaN);
    const ip = normalizeIp(r.ip);
    if (!Number.isFinite(at.getTime()) || !ip || typeof r.path !== "string" || typeof r.method !== "string" ||
      !Number.isInteger(r.status) || r.status < 100 || r.status > 599) return null;
    return { at: at.toISOString(), ip, method: cleanLogText(r.method, 12), path: logPath(r.path), status: r.status, limited: r.status === 429, probe: isProbePath(r.path),
      induced: r.site === "cross-site" || r.site === "same-site" };
  } catch {
    return null;
  }
}

/** 화면 표시용: 현재 파일 끝 512KB에서 최근 100줄. */
export function recentEdgeEvents(): { state: "disabled" | "ready" | "unavailable"; events: EdgeEvent[]; truncated: boolean } {
  const file = process.env.SECURITY_NGINX_LOG?.trim();
  if (!file) return { state: "disabled", events: [], truncated: false };
  let fd: number | undefined;
  try {
    fd = fs.openSync(file, "r");
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) throw new Error("not a regular file");
    const start = Math.max(0, stat.size - TAIL_BYTES);
    const buffer = Buffer.alloc(Math.min(stat.size, TAIL_BYTES));
    const bytes = fs.readSync(fd, buffer, 0, buffer.length, start);
    const lines = buffer.subarray(0, bytes).toString("utf8").split("\n");
    if (start > 0) lines.shift();
    lines.pop();
    const events = lines.flatMap((line) => parseEdgeLine(line) ?? []);
    return { state: "ready", events: events.slice(-100).reverse(), truncated: start > 0 || events.length > 100 };
  } catch {
    return { state: "unavailable", events: [], truncated: false };
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

export function edgeCursor(): Cursor | null {
  try {
    const v = JSON.parse(getMeta(KEY) ?? "null");
    return v && typeof v.file === "string" && typeof v.inode === "string" && Number.isSafeInteger(v.offset) && v.offset >= 0
      && typeof v.checkedAt === "string" && Number.isSafeInteger(v.processed) && v.processed >= 0 ? v : null;
  } catch {
    return null;
  }
}

export function edgeHealth(): { state: "ready" | "disabled" | "unavailable" | "stale"; checkedAt: string; backlogBytes: number; serverErrors: number } {
  const file = process.env.SECURITY_NGINX_LOG?.trim(), h = holder.__aegisEdgeHealth;
  const state = !file ? "disabled" : !h || h.file !== file || h.failed ? "unavailable" : Date.now() - Date.parse(h.checkedAt) > 45_000 ? "stale" : "ready";
  const same = !!h && h.file === file;
  return { state, checkedAt: same ? h.checkedAt : "", backlogBytes: same ? h.backlogBytes : 0, serverErrors: same ? h.serverErrors : 0 };
}

/** 읽기·해석은 쓰기 잠금 밖에서, 커서 비교와 반영은 트랜잭션 안에서 한다. */
export function pollEdgeLog(): number {
  const file = process.env.SECURITY_NGINX_LOG?.trim();
  if (!file) return 0;
  let fd: number | undefined;
  try {
    fd = fs.openSync(file, "r");
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) throw new Error("not a regular file");
    const inode = `${stat.dev}:${stat.ino}`, old = edgeCursor();
    const offset = !old || old.file !== file ? stat.size : old.inode !== inode || stat.size < old.offset ? 0 : old.offset;
    const buffer = Buffer.alloc(Math.min(READ_BYTES, Math.max(0, stat.size - offset)));
    const read = buffer.length ? fs.readSync(fd, buffer, 0, buffer.length, offset) : 0;
    const end = buffer.subarray(0, read).lastIndexOf(10);
    const consumed = end >= 0 ? end + 1 : read === READ_BYTES ? read : 0;
    const now = Date.now();
    const events = end < 0 ? [] : buffer.subarray(0, end).toString("utf8").split("\n").flatMap((line) => {
      const e = parseEdgeLine(line);
      return e && now - Date.parse(e.at) <= 300_000 && Date.parse(e.at) <= now + 60_000 ? [e] : [];
    });
    const serverErrors = events.filter((e) => e.status >= 500).length;
    const previous = holder.__aegisEdgeHealth;
    holder.__aegisEdgeHealth = { file, checkedAt: new Date().toISOString(), failed: false, backlogBytes: Math.max(0, stat.size - offset - consumed),
      serverErrors: (previous && previous.file === file && now - Date.parse(previous.checkedAt) < 120_000 ? Math.floor(previous.serverErrors / 2) : 0) + serverErrors };
    if (old?.file === file && old.inode === inode && old.offset === offset && consumed === 0) return 0;
    return tx(() => {
      const current = edgeCursor();
      if (JSON.stringify(current) !== JSON.stringify(old)) return 0;
      for (const e of events) {
        // 남의 사이트가 방문자 브라우저로 보내게 한 요청은 점수에 넣지 않는다(무고한 IP 차단 유도 방지).
        if (e.induced) continue;
        // 민감 경로 탐색은 Proxy가 이미 셌다. 배포 직후의 정적 파일 404는 공격이 아니다.
        if (e.status === 404 && !e.probe && !isStaticAssetPath(e.path)) observeEdge("not_found", { ip: e.ip, path: e.path, method: e.method, status: e.status });
        if (e.status === 429) observeEdge("rate_limited", { ip: e.ip, path: e.path, method: e.method, status: e.status });
      }
      setMeta(KEY, JSON.stringify({ file, inode, offset: offset + consumed, checkedAt: new Date().toISOString(), processed: (old?.processed ?? 0) + events.length } satisfies Cursor));
      return events.length;
    });
  } catch (error) {
    holder.__aegisEdgeHealth = { file, checkedAt: new Date().toISOString(), failed: true, backlogBytes: 0, serverErrors: 0 };
    throw error;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

export function startEdgeMonitor(): void {
  if (!process.env.SECURITY_NGINX_LOG) return;
  const poll = () => {
    try { pollEdgeLog(); } catch { /* 상태 화면이 실패를 보여 준다. 로그 내용은 출력하지 않는다. */ }
    const timer = setTimeout(poll, edgeHealth().backlogBytes >= READ_BYTES ? 1000 : 10_000);
    timer.unref();
  };
  poll();
}
