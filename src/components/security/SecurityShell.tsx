import Link from "next/link";
import type { ReactNode } from "react";
import { formatDateTime } from "@/lib/datetime";
import type { SecurityView } from "@/lib/security/dashboard";
import styles from "./security.module.css";

const NAV: { key: SecurityView; label: string; path: string; badge?: "review" | "deny" | "failing" }[] = [
  { key: "overview", label: "현황", path: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" },
  { key: "incidents", label: "사건", path: "M12 3 2 21h20L12 3Zm0 6v5m0 3v1", badge: "review" },
  { key: "rules", label: "IP 규칙", path: "M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7l-9-4ZM8 12h8", badge: "deny" },
  { key: "events", label: "기록", path: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" },
  { key: "posture", label: "보안 점검", path: "M4 4h16v6H4zM4 14h16v6H4zM7 7h1m-1 10h1m5-10h4m-4 10h4", badge: "failing" },
  { key: "automation", label: "자동화 설정", path: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1" },
];

export default function SecurityShell({ view, counts, checkedAt, refreshHref, children }: {
  view: SecurityView; counts: { review: number; deny: number; failing: number }; checkedAt: string; refreshHref: string; children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>운영자 / SECURITY</p>
          <h1 className={styles.title}>보안 센터</h1>
          <p className={styles.description}>탐지·차단·재범 연장·해제·사건 종료는 시스템이 스스로 합니다. 운영자는 ‘확인이 필요한 일’만 보면 됩니다.</p>
        </div>
        <div className="shrink-0 text-right">
          <Link href={refreshHref} prefetch={false} className="btn btn-secondary btn-sm">새로고침</Link>
          <p className="mt-2 hidden text-[10px] text-ink-muted sm:block">{formatDateTime(checkedAt)} 조회</p>
        </div>
      </header>
      <div className={styles.workspace}>
        <aside className={styles.rail}>
          <nav aria-label="보안 센터 메뉴" className={styles.navigation}>
            {NAV.map((item) => {
              const badge = item.badge ? counts[item.badge] : 0;
              return (
                <Link key={item.key} href={`/operator/security?view=${item.key}`} prefetch={false} aria-current={view === item.key ? "page" : undefined} className={styles.navItem}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={styles.navIcon}><path d={item.path} strokeLinejoin="round" strokeLinecap="round" /></svg>
                  <span>{item.label}</span>
                  {badge > 0 && <span className={`${styles.badge} ${item.badge !== "deny" ? styles.badgeAlert : ""}`} aria-label={`${badge}건`}>{badge}</span>}
                </Link>
              );
            })}
          </nav>
          <div className={styles.railNote}>
            <strong className="text-ink-secondary">자동 처리 흐름</strong>
            <p className="mt-2">신호 → 위험 점수 → 자동 차단 → 만료·재범 연장 → 사건 자동 종료</p>
            <p className="mt-3">시스템이 끝낼 수 없는 일만 ‘확인 필요’로 올라옵니다.</p>
          </div>
        </aside>
        <section className={styles.content} aria-label="보안 센터 작업 영역">
          {children}
          <p className={styles.footer}>
            탐지·사건은 침해 성공 판정이 아닙니다. 웹 IP 차단은 이 사이트(nginx 뒤 앱)에만 적용되며 SSH·서버 방화벽·OCI 보안 목록과는 범위가 다릅니다.
            비상시 SECURITY_IP_ENFORCEMENT=0으로 다시 배포하면 규칙은 남긴 채 차단 적용만 멈춥니다.
          </p>
        </section>
      </div>
    </div>
  );
}
