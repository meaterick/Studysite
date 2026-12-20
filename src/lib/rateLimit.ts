import "server-only";
import type { SecurityContext } from "./security/context";
import { recordSecurityEvent } from "./security/signals";

// 프로세스 메모리 안의 간단한 요청 빈도 제한(토큰 버킷). 서버는 PM2 단일 프로세스로 돌기 때문에
// (배포 전환 중 몇 초만 두 프로세스가 겹친다) 외부 저장소 없이도 충분하다. 계정 하나가 자동화로
// 채팅·제출·저장을 폭주시켜 CPU·디스크를 고갈시키는 것을 막는 용도다(보안 검토 P0-2).
// nginx의 IP별 제한(deploy.yml)과 함께 두 겹으로 막는다.

interface Bucket {
  tokens: number;
  updatedAt: number;
}

export interface RateRule {
  /** 순간적으로 허용하는 최대 횟수 */
  burst: number;
  /** 초당 다시 채워지는 횟수 */
  perSecond: number;
}

export const RATE_RULES = {
  contentReport: { burst: 5, perSecond: 1 / 20 },
  draftSave: { burst: 10, perSecond: 1 },
  checkAnswer: { burst: 20, perSecond: 1 / 2 },
  learningWrite: { burst: 20, perSecond: 1 / 2 },
  /** 콩 마을에 놓기·옮기기·허물기(꾸미는 동안 잇달아 누른다) */
  townWrite: { burst: 40, perSecond: 2 },
  /** 제출 기록에서 이전 제출본의 작업 공간을 펼쳐 볼 때 */
  notebookRead: { burst: 20, perSecond: 1 },
  /** 공개 검색(로그인 없이 쓰므로 IP별) */
  search: { burst: 30, perSecond: 2 },
} as const satisfies Record<string, RateRule>;

const globalStore = globalThis as unknown as { __aegisRateBuckets?: Map<string, Bucket> };
const buckets = (globalStore.__aegisRateBuckets ??= new Map<string, Bucket>());
const MAX_KEYS = 20_000;

/**
 * key(예: "learn:<사용자 id>")에 대해 한 번 소비한다. 허용되면 true.
 * 거절하면 보안 기록을 남긴다: context가 없으면 key의 뒷부분을 계정 id로 본다(계정 단위 위험 점수).
 */
export function consumeRate(key: string, rule: RateRule, context?: SecurityContext): boolean {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket) {
    if (buckets.size >= MAX_KEYS) sweep(now);
    bucket = { tokens: rule.burst, updatedAt: now };
    buckets.set(key, bucket);
  } else {
    bucket.tokens = Math.min(rule.burst, bucket.tokens + ((now - bucket.updatedAt) / 1000) * rule.perSecond);
    bucket.updatedAt = now;
  }
  if (bucket.tokens < 1) {
    const split = key.indexOf(":");
    const action = split > 0 ? key.slice(0, split) : key;
    recordSecurityEvent("rate_limited", context ?? { userId: split > 0 ? key.slice(split + 1) : "", path: `/actions/${action}`, status: 429 });
    return false;
  }
  bucket.tokens -= 1;
  return true;
}

/** 오래 쓰지 않은 버킷을 정리한다(가득 찬 상태로 돌아갔을 만큼 지난 것). */
function sweep(now: number) {
  for (const [key, b] of buckets) {
    if (now - b.updatedAt > 10 * 60_000) buckets.delete(key);
  }
  // 그래도 너무 많으면 오래된 것부터 버린다.
  if (buckets.size >= MAX_KEYS) {
    const drop = buckets.size - MAX_KEYS / 2;
    let i = 0;
    for (const key of buckets.keys()) {
      if (i++ >= drop) break;
      buckets.delete(key);
    }
  }
}

export class RateLimitError extends Error {
  constructor() {
    super("RATE_LIMITED");
  }
}

export const RATE_LIMIT_MESSAGE = "요청이 너무 잦습니다. 잠시 후 다시 시도해 주십시오.";
