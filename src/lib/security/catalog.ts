// 보안 시스템의 공용 사전: 신호 종류·위험 가중치·위협 계열·화면 문구와 입력 정리 규칙.
// 서버와 화면이 함께 쓰므로 서버 전용 모듈을 가져오지 않는다. 요청 본문·쿠키·토큰·쿼리 문자열은 어디에도 저장하지 않는다.

export type EventSeverity = "info" | "warning" | "high";
export type IncidentSeverity = "warning" | "high" | "critical";

/**
 * 위협 계열. 같은 IP의 신호는 계열별 점수로 쌓이고(반감기 감쇠), 정책이 계열마다 상한을 둔다.
 * soft 계열은 IP 하나를 여럿이 쓰는 학교·회사의 정상 사용자도 만들 수 있는 신호다(만료된 쿠키, 깨진 링크의 404,
 * 많은 사람의 동시 접속으로 생기는 429, 궁금해서 열어 본 운영 화면). 균형 정책은 soft 계열의 합에 상한을 둬서
 * 그것만으로는 IP를 차단하지 않고, 도구만 만드는 신호(민감 경로 탐색·비정상 요청·SSH 대입)가 있어야 차단한다.
 */
export const THREAT_FAMILIES = {
  probe: { label: "민감 경로 탐색", short: "경로 탐색", soft: false },
  auth: { label: "로그인·세션 위조/실패", short: "인증 실패", soft: true },
  access: { label: "권한 없는 접근", short: "권한 위반", soft: true },
  request: { label: "비정상 요청(출처·메서드)", short: "비정상 요청", soft: false },
  scan: { label: "존재하지 않는 주소 반복 요청", short: "주소 훑기", soft: true },
  flood: { label: "요청 폭주(웹 서버 제한 초과)", short: "요청 폭주", soft: true },
  ssh: { label: "SSH 무차별 대입", short: "SSH 대입", soft: false },
  abuse: { label: "계정의 과도한 요청", short: "계정 남용", soft: true },
  // 다른 사이트가 방문자 브라우저로 보내게 했을 수 있는 요청(Sec-Fetch-Site: cross-site·same-site).
  // 이 헤더는 공격 도구도 붙일 수 있으므로 빼지 않고 이 계열로 센다. soft라 균형 정책에서는 이것만으로 차단하지 않고, 상한이 없는 엄격 정책에서는 차단한다.
  induced: { label: "다른 사이트가 유도한 요청", short: "유도 요청", soft: true },
} as const;
export type ThreatFamily = keyof typeof THREAT_FAMILIES;

/** 신호 하나가 위험 점수에 더하는 값. novel은 처음 보는 경로일 때 더하는 값이다. */
export interface SignalWeight {
  family: ThreatFamily;
  weight: number;
  novel?: number;
}

interface KindDef {
  label: string;
  severity: EventSeverity;
  advice: string;
  signal?: SignalWeight;
  /** 운영자가 보는 "자동화·변경" 묶음에 넣는다 */
  change?: boolean;
  /** 탐지 결과(자동 대응이 만든 기록) 묶음에 넣는다 */
  detection?: boolean;
}

export const SECURITY_KINDS = {
  login_success: { label: "로그인 성공", severity: "info", advice: "본인과 운영자의 로그인 시각·위치를 확인합니다." },
  login_failure: { label: "로그인 실패", severity: "warning", advice: "취소·만료로도 생깁니다. 같은 IP에서 반복되면 점수가 올라 자동 차단됩니다.", signal: { family: "auth", weight: 8 } },
  invalid_session: { label: "위조·만료된 세션", severity: "warning", advice: "서명이 맞지 않는 로그인 쿠키입니다. 쿠키는 즉시 지우므로 정상 사용자는 한 번만 남습니다.", signal: { family: "auth", weight: 10 } },
  session_revoked: { label: "세션 종료", severity: "info", advice: "로그아웃·기기 로그아웃·권한 변경으로 세션을 끝냈습니다.", change: true },
  auth_required: { label: "로그인 없이 운영 화면 접근", severity: "info", advice: "만료된 로그인에서도 생깁니다.", signal: { family: "access", weight: 2 } },
  forbidden: { label: "권한 없는 접근", severity: "high", advice: "학습자 계정이 운영자 기능에 접근했습니다. 반복되면 계정 검토가 필요합니다.", signal: { family: "access", weight: 15 } },
  rate_limited: { label: "요청 한도 초과", severity: "warning", advice: "같은 계정·IP의 반복 요청을 잠시 거절했습니다.", signal: { family: "abuse", weight: 3 } },
  probe: { label: "민감 경로 탐색", severity: "high", advice: "환경 파일·Git·관리 도구를 찾는 요청입니다. 해당 경로는 항상 404이며 반복하면 자동 차단됩니다.", signal: { family: "probe", weight: 10, novel: 15 } },
  csrf_rejected: { label: "외부 출처 변경 요청 거절", severity: "high", advice: "다른 사이트에서 보낸 변경 요청을 거절했습니다.", signal: { family: "request", weight: 15 } },
  request_rejected: { label: "비허용 HTTP 메서드", severity: "warning", advice: "서비스가 쓰지 않는 메서드를 거절했습니다.", signal: { family: "request", weight: 12 } },
  auth_rate_limited: { label: "로그인 요청 한도 초과", severity: "warning", advice: "같은 IP의 로그인 요청이 한도를 넘었습니다.", signal: { family: "auth", weight: 6 } },
  oauth_replayed: { label: "로그인 응답 재사용 거절", severity: "warning", advice: "이미 처리한 로그인 응답이 다시 왔습니다. 정상 사용자는 새로 로그인하면 됩니다.", signal: { family: "auth", weight: 12 } },
  ip_blocked: { label: "차단 IP 요청 거절", severity: "info", advice: "활성 차단 규칙으로 거절했습니다. 거절해도 만료 시각은 늘어나지 않습니다." },
  geo_blocked: { label: "해외 접속 거절", severity: "info", advice: "한국에 할당된 IP 대역 밖에서 온 요청을 거절했습니다. 자동화 설정에서 끌 수 있고, 허용 규칙에 넣은 IP와 로그인한 관리자는 통과합니다." },
  ip_banned: { label: "IP 차단", severity: "info", advice: "자동 대응 또는 운영자가 IP를 차단했습니다.", change: true },
  ip_allowed: { label: "IP 허용", severity: "info", advice: "허용 목록 IP는 차단하지 않고 기록만 남깁니다.", change: true },
  ip_rule_removed: { label: "IP 규칙 해제", severity: "info", advice: "운영자가 차단·허용 규칙을 해제했습니다.", change: true },
  security_policy_changed: { label: "자동 방어 정책 변경", severity: "info", advice: "자동 대응 수준을 바꿨습니다.", change: true },
  defense_level_changed: { label: "방어 단계 변경", severity: "warning", advice: "공격 규모에 따라 차단 기준을 자동으로 조였거나 풀었습니다.", change: true, detection: true },
  threat_detected: { label: "위협 감시 시작", severity: "warning", advice: "위험 점수가 감시 기준을 넘었습니다. 더 오르면 자동 차단합니다.", detection: true },
  threat_contained: { label: "위협 자동 차단", severity: "high", advice: "위험 점수가 차단 기준을 넘어 자동으로 차단했습니다. 재범이면 차단 기간이 늘어납니다.", detection: true },
  incident_reviewed: { label: "사건 검토", severity: "info", advice: "운영자가 사건을 확인·종료했습니다.", change: true },
  admin_change: { label: "운영 설정 변경", severity: "info", advice: "운영자의 설정·회원 변경입니다.", change: true },
  ssh_failure: { label: "SSH 인증 실패", severity: "warning", advice: "서버 SSH 인증 실패입니다. 반복되면 같은 IP의 웹 접근도 차단합니다.", signal: { family: "ssh", weight: 10 } },
  ssh_login: { label: "SSH 로그인", severity: "info", advice: "승인된 서버 관리 접속인지 시각과 출발지를 확인합니다." },
  ssh_root_login: { label: "root SSH 로그인", severity: "warning", advice: "root 접속은 본인 작업인지 확인이 필요합니다." },
  // 이전 버전이 남긴 기록을 읽기 위한 이름(새로 만들지 않는다)
  scan_detected: { label: "반복 경로 탐색 감지(이전)", severity: "high", advice: "이전 탐지 방식의 기록입니다.", detection: true },
  auth_attack_detected: { label: "반복 인증 실패 감지(이전)", severity: "warning", advice: "이전 탐지 방식의 기록입니다.", detection: true },
  traffic_detected: { label: "반복 요청 제한 감지(이전)", severity: "warning", advice: "이전 탐지 방식의 기록입니다.", detection: true },
  request_attack_detected: { label: "반복 비정상 요청 감지(이전)", severity: "warning", advice: "이전 탐지 방식의 기록입니다.", detection: true },
  ssh_attack_detected: { label: "반복 SSH 실패 감지(이전)", severity: "high", advice: "이전 탐지 방식의 기록입니다.", detection: true },
  case_reviewed: { label: "탐지 검토(이전)", severity: "info", advice: "이전 대응 방식의 기록입니다.", change: true },
} as const satisfies Record<string, KindDef>;
export type SecurityKind = keyof typeof SECURITY_KINDS;

export function kindDef(kind: string): KindDef | undefined {
  return Object.hasOwn(SECURITY_KINDS, kind) ? (SECURITY_KINDS as Record<string, KindDef>)[kind] : undefined;
}
export const CHANGE_KINDS = (Object.keys(SECURITY_KINDS) as SecurityKind[]).filter((k) => kindDef(k)?.change);
export const DETECTION_KINDS = (Object.keys(SECURITY_KINDS) as SecurityKind[]).filter((k) => kindDef(k)?.detection);

/** 엔진만 쓰는 신호(웹 서버 로그). 줄마다 보안 기록을 남기지 않고 점수에만 반영한다. */
export const EDGE_SIGNALS = {
  not_found: { family: "scan", weight: 0.5, novel: 4 },
  rate_limited: { family: "flood", weight: 2 },
} as const satisfies Record<string, SignalWeight>;

export const SEVERITY_LABEL: Record<EventSeverity, string> = { info: "정보", warning: "주의", high: "높음" };
export const INCIDENT_SEVERITY_LABEL: Record<IncidentSeverity, string> = { warning: "주의", high: "높음", critical: "긴급" };
export const INCIDENT_STATUS = {
  active: "감시 중",
  contained: "자동 차단됨",
  resolved: "종료",
  dismissed: "오탐 처리",
} as const;
export type IncidentStatus = keyof typeof INCIDENT_STATUS;

export const DEFENSE_LEVELS = {
  normal: { label: "평상", detail: "기본 기준으로 자동 차단합니다." },
  elevated: { label: "경계", detail: "여러 IP에서 공격이 감지돼 차단 기준을 20% 낮췄습니다." },
  high: { label: "공격 대응", detail: "대규모 공격으로 차단 기준을 40% 낮추고 로그인 요청 한도를 절반으로 줄였습니다." },
} as const;
export type DefenseLevel = keyof typeof DEFENSE_LEVELS;

export const POLICY_MODES = {
  monitor: { label: "감시만", detail: "자동 차단하지 않습니다. 차단 기준을 넘은 IP는 운영자 확인 목록에 올립니다." },
  balanced: { label: "균형(권장)", detail: "민감 경로 탐색·비정상 요청·SSH 대입처럼 공격 도구만 만드는 신호가 있으면 자동 차단합니다. 404·요청 폭주·로그인 실패·권한 위반만으로는 감시까지만 합니다(IP를 함께 쓰는 학교·회사 보호). 재범은 15분→1시간→6시간→1일→7일로 늘립니다." },
  strict: { label: "엄격", detail: "차단 기준을 30% 낮추고 모든 위협 계열로 차단합니다(공유 IP의 정상 사용자가 막힐 수 있음). 재범은 1시간→6시간→1일→7일→30일로 늘립니다." },
} as const;
export type PolicyMode = keyof typeof POLICY_MODES;

export function cleanLogText(value: string | undefined | null, max = 240): string {
  return (value ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, "").slice(0, max);
}

/** 경로만 남긴다. 쿼리·해시에는 토큰·개인 정보가 실릴 수 있다. */
export function logPath(value: string): string {
  return cleanLogText(value.split(/[?#]/, 1)[0], 240);
}

export type PathSignal = { category: "traversal" | "private_file" | "admin_probe"; reason: string };

const PRIVATE_FILE = /(?:^|\/)(?:\.env(?:[.\/]|$)|\.(?:git|svn|hg|ssh|aws|docker|kube)(?:\/|$)|\.(?:npmrc|pypirc|netrc|htpasswd|DS_Store)(?:$|\.)|(?:id_rsa|id_ecdsa|id_ed25519)(?:$|\.)|(?:aegis|database|sqlite|db)\.(?:db|sqlite3?)(?:$|[.-])|(?:dump|backup|db)\.sql(?:$|[.-]|\.gz)|(?:web|wp-config|config)\.(?:php|config)\.?(?:bak|old|save|swp|orig)?$|\.(?:bak|old|swp|orig)$)/i;
const ADMIN_PROBE = /(?:^|\/)(?:wp-admin(?:\/|$)|wp-login\.php$|wp-content\/|wp-includes\/|xmlrpc\.php$|phpmyadmin(?:\/|$)|pma(?:\/|$)|adminer(?:\.php)?$|vendor\/phpunit(?:\/|$)|actuator(?:\/|$)|server-status$|cgi-bin(?:\/|$)|boaform(?:\/|$)|HNAP1(?:\/|$)|\.well-known\/(?:security\.txt\.php|.*\.php)$|(?:shell|cmd|eval|config|info|phpinfo|test)\.php$|solr\/admin|jenkins\/|manager\/html|console\/(?:login|j_security_check))/i;

/** 경로만 최대 3번 디코딩해 확인한다. 학습자 코드·본문·쿼리 값은 절대 보지 않는다. */
export function inspectRequestPath(raw: string): PathSignal | null {
  let value = raw.split(/[?#]/, 1)[0].slice(0, 4096);
  for (let i = 0; i <= 3; i++) {
    const normalized = value.replace(/\\/g, "/");
    if (/(?:^|\/)\.\.(?:\/|$)/.test(normalized) || /[\u0000-\u001f\u007f]/.test(value)) return { category: "traversal", reason: "상위 디렉터리 이동 또는 제어문자 경로" };
    if (PRIVATE_FILE.test(normalized)) return { category: "private_file", reason: "환경·저장소·인증키·DB·백업 파일 탐색" };
    if (ADMIN_PROBE.test(normalized)) return { category: "admin_probe", reason: "이 서비스에 없는 관리 도구·취약 스크립트 탐색" };
    if (i === 3) break;
    try {
      const decoded = decodeURIComponent(value);
      if (decoded === value) break;
      value = decoded;
    } catch {
      break;
    }
  }
  return null;
}
export function isProbePath(raw: string): boolean {
  return inspectRequestPath(raw) !== null;
}

/** 배포 직후 옛 HTML이 부르는 정적 파일 404는 공격이 아니므로 점수에 넣지 않는다. */
export function isStaticAssetPath(path: string): boolean {
  return /^\/(?:_next|vendor|sprites|images)\//.test(path) || /\.(?:js|mjs|css|map|png|jpe?g|gif|svg|ico|webp|avif|woff2?|ttf|txt|json|webmanifest)$/i.test(path);
}
