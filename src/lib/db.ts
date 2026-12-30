import "server-only";
import fs from "fs";
import path from "path";
import { DatabaseSync, type SQLInputValue, type StatementSync } from "node:sqlite";
import { DATA_DIR } from "./dataDir";

// 서버 데이터 저장소(SQLite, DATA_DIR/aegis.db).
//
// - 앱 프로세스 안에서 동작해 별도 DB 서버가 필요 없다(서버 RAM 1GB). Node 내장 모듈(node:sqlite)이라
//   빌드 러너와 서버의 Node 버전·CPU가 달라도 네이티브 모듈처럼 깨지지 않는다.
// - WAL 모드: 읽기는 쓰기를 기다리지 않는다. 무중단 배포 중 잠깐 두 프로세스가 같은 파일을 써도
//   쓰기는 파일 잠금으로 한 번에 하나씩 처리된다(busy_timeout 동안 기다린다).
// - 마이그레이션은 버전 순서대로 한 번씩 적용한다. 배포 직후 몇 초는 이전 버전 앱도 같은 DB를 쓰므로
//   마이그레이션은 "더하기"(테이블·열·인덱스 추가)만 한다. 열 삭제·이름 변경은 두 번의 배포로 나눈다.

export const DB_FILE = path.join(DATA_DIR, "aegis.db");

interface Migration {
  version: number;
  name: string;
  sql: string;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: "initial",
    sql: `
      CREATE TABLE meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      ) WITHOUT ROWID;

      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        google_subject TEXT UNIQUE,
        role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
        created_at TEXT NOT NULL
      );

      -- 학습 기록: 단계·백지공부·코딩 실습·퀴즈 항목 하나가 한 행이다. 항목 안의 세부 필드는 JSON(data)이라
      -- 필드가 늘어도 스키마를 바꿀 필요가 없고, 저장할 때는 바뀐 항목의 행만 고쳐 쓴다.
      -- kind: section | worksheet | lab_exercise | lab_quiz | meta(그 밖의 기록 전체 필드)
      CREATE TABLE learning_items (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        week_slug TEXT NOT NULL DEFAULT '',
        item_id TEXT NOT NULL DEFAULT '',
        data TEXT NOT NULL,
        -- 단계(section)의 완료 시각. 운영자 화면이 모든 기록을 읽지 않고 완료 수를 셀 수 있게 따로 둔다.
        completed_at TEXT,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, kind, week_slug, item_id)
      ) WITHOUT ROWID;
      CREATE INDEX learning_items_completed ON learning_items (kind, completed_at) WHERE completed_at IS NOT NULL;

      CREATE TABLE submissions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        week_slug TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('submitted', 'graded', 'revision')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (user_id, week_slug)
      );
      CREATE INDEX submissions_updated ON submissions (updated_at);

      CREATE TABLE submission_versions (
        submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        submitted_at TEXT NOT NULL,
        text TEXT NOT NULL,
        links TEXT NOT NULL,
        notebook_file TEXT,
        PRIMARY KEY (submission_id, version)
      ) WITHOUT ROWID;

      CREATE TABLE submission_files (
        id TEXT PRIMARY KEY,
        submission_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        seq INTEGER NOT NULL,
        name TEXT NOT NULL,
        size INTEGER NOT NULL,
        type TEXT NOT NULL,
        FOREIGN KEY (submission_id, version) REFERENCES submission_versions (submission_id, version) ON DELETE CASCADE
      );
      CREATE INDEX submission_files_version ON submission_files (submission_id, version);

      CREATE TABLE submission_grades (
        submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        seq INTEGER NOT NULL,
        version INTEGER NOT NULL,
        decision TEXT NOT NULL CHECK (decision IN ('graded', 'revision')),
        score REAL,
        max_score REAL NOT NULL,
        criteria TEXT,
        task_comments TEXT,
        feedback TEXT NOT NULL,
        graded_at TEXT NOT NULL,
        graded_by TEXT NOT NULL,
        PRIMARY KEY (submission_id, seq)
      ) WITHOUT ROWID;

      CREATE TABLE conversations (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        member_read_at TEXT,
        admin_read_at TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE chat_messages (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES conversations(user_id) ON DELETE CASCADE,
        author_id TEXT NOT NULL,
        author_name TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('member', 'admin')),
        text TEXT NOT NULL,
        created_at TEXT NOT NULL,
        topic TEXT
      );
      CREATE INDEX chat_messages_conversation ON chat_messages (user_id, created_at);

      CREATE TABLE settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) WITHOUT ROWID;

      -- 운영자 시스템 화면에 보여 줄 최근 서버 오류(오래된 것은 지운다)
      CREATE TABLE server_errors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        at TEXT NOT NULL,
        method TEXT,
        path TEXT,
        route TEXT,
        kind TEXT,
        message TEXT NOT NULL,
        digest TEXT
      );
    `,
  },
  {
    version: 2,
    name: "security-events",
    sql: `
      CREATE TABLE security_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bucket TEXT NOT NULL,
        first_at TEXT NOT NULL,
        last_at TEXT NOT NULL,
        kind TEXT NOT NULL,
        severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'high')),
        ip TEXT NOT NULL DEFAULT '',
        user_id TEXT NOT NULL DEFAULT '',
        method TEXT NOT NULL DEFAULT '',
        path TEXT NOT NULL DEFAULT '',
        status INTEGER NOT NULL DEFAULT 0,
        count INTEGER NOT NULL DEFAULT 1,
        UNIQUE (bucket, kind, ip, user_id, method, path, status)
      );
      CREATE INDEX security_events_time ON security_events (last_at DESC, id DESC);
      CREATE TRIGGER security_events_cap AFTER INSERT ON security_events BEGIN
        DELETE FROM security_events WHERE id IN (
          SELECT id FROM security_events ORDER BY id DESC LIMIT -1 OFFSET 10000
        );
      END;
    `,
  },
  {
    version: 3,
    name: "ip-rules-and-intrusion-detection",
    sql: `
      ALTER TABLE security_events ADD COLUMN detail TEXT NOT NULL DEFAULT '';
      CREATE TABLE security_ip_rules (
        ip TEXT PRIMARY KEY,
        mode TEXT NOT NULL CHECK (mode IN ('allow', 'deny')),
        source TEXT NOT NULL CHECK (source IN ('manual', 'auto')),
        reason TEXT NOT NULL,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at TEXT
      ) WITHOUT ROWID;
      CREATE TABLE security_detection_windows (
        ip TEXT NOT NULL,
        family TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        last_at INTEGER NOT NULL,
        count INTEGER NOT NULL,
        paths TEXT NOT NULL,
        alerted INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (ip, family)
      ) WITHOUT ROWID;
      CREATE INDEX security_detection_time ON security_detection_windows (last_at);
      CREATE TRIGGER security_detection_cap AFTER INSERT ON security_detection_windows BEGIN
        DELETE FROM security_detection_windows WHERE (ip, family) IN (
          SELECT ip, family FROM security_detection_windows ORDER BY last_at DESC, ip, family LIMIT -1 OFFSET 5000
        );
      END;
    `,
  },
  {
    version: 4,
    name: "ip-rule-history",
    sql: `
      CREATE TABLE security_ip_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip TEXT NOT NULL,
        action TEXT NOT NULL CHECK (action IN ('saved', 'removed', 'expired', 'existing')),
        mode TEXT NOT NULL CHECK (mode IN ('allow', 'deny')),
        source TEXT NOT NULL CHECK (source IN ('manual', 'auto')),
        reason TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        at TEXT NOT NULL,
        expires_at TEXT
      );
      CREATE INDEX security_ip_history_ip ON security_ip_history (ip, id DESC);
      CREATE TRIGGER security_ip_history_cap AFTER INSERT ON security_ip_history BEGIN
        DELETE FROM security_ip_history WHERE id IN (
          SELECT id FROM security_ip_history ORDER BY id DESC LIMIT -1 OFFSET 3000
        );
      END;
      INSERT INTO security_ip_history (ip, action, mode, source, reason, actor_id, at, expires_at)
        SELECT ip, 'existing', mode, source, reason, created_by, created_at, expires_at FROM security_ip_rules;
    `,
  },
  {
    version: 5,
    name: "security-cases-and-request-guards",
    sql: `
      CREATE TABLE security_cases (
        id TEXT PRIMARY KEY, family TEXT NOT NULL, ip TEXT NOT NULL, source TEXT NOT NULL,
        severity TEXT NOT NULL, title TEXT NOT NULL, evidence TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'investigating', 'resolved', 'dismissed')),
        first_at TEXT NOT NULL, last_at TEXT NOT NULL, last_window INTEGER NOT NULL,
        windows INTEGER NOT NULL DEFAULT 1, signal_count INTEGER NOT NULL, reopened INTEGER NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT '', reviewed_by TEXT NOT NULL DEFAULT '', reviewed_at TEXT NOT NULL DEFAULT '',
        UNIQUE(family, ip)
      );
      CREATE INDEX security_cases_time ON security_cases(last_at DESC);
      CREATE TABLE security_case_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL REFERENCES security_cases(id) ON DELETE CASCADE,
        status TEXT NOT NULL, note TEXT NOT NULL, actor_id TEXT NOT NULL, at TEXT NOT NULL
      );
      CREATE TRIGGER security_case_history_cap AFTER INSERT ON security_case_history BEGIN
        DELETE FROM security_case_history WHERE id IN (SELECT id FROM security_case_history ORDER BY id DESC LIMIT -1 OFFSET 3000);
      END;
      CREATE TABLE security_request_limits (
        key TEXT PRIMARY KEY, started_at INTEGER NOT NULL, count INTEGER NOT NULL, expires_at INTEGER NOT NULL
      ) WITHOUT ROWID;
      CREATE TABLE security_oauth_used (nonce_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL) WITHOUT ROWID;
      CREATE TABLE security_host_seen (id TEXT PRIMARY KEY, at TEXT NOT NULL) WITHOUT ROWID;
      CREATE TRIGGER security_host_seen_cap AFTER INSERT ON security_host_seen BEGIN
        DELETE FROM security_host_seen WHERE id IN (SELECT id FROM security_host_seen ORDER BY at DESC, id DESC LIMIT -1 OFFSET 5000);
      END;
    `,
  },
];

// Indexes are additive so the previous process can keep serving during deployment.
MIGRATIONS.push({ version: 6, name: "security-query-indexes", sql: `
  CREATE INDEX security_events_ip_time ON security_events(ip, last_at DESC, id DESC);
  CREATE INDEX security_events_kind_time ON security_events(kind, last_at DESC, id DESC);
  CREATE INDEX security_case_history_case ON security_case_history(case_id, id DESC);
  CREATE INDEX security_host_seen_time ON security_host_seen(at DESC, id DESC);
  CREATE INDEX security_request_expiry ON security_request_limits(expires_at);
  CREATE INDEX security_oauth_expiry ON security_oauth_used(expires_at);
` });

// 6-3 "LLM 시스템과 운영"을 6-3 검색·RAG와 평가(llm-systems)와 6-4 에이전트와 운영(llm-agents-ops)으로 나눴다.
// 6-4로 옮긴 백지 복습 문항은 예전 순서 번호를 저장 키("2"·"4")로 쓰므로, 6-3의 복습 기록을 6-4에 그대로 복사하면
// 이미 쓴 답안과 자기평가가 옮긴 문항에 다시 연결된다. 행을 더하기만 하므로 배포 중 이전 버전과 함께 돌아도 안전하다.
MIGRATIONS.push({ version: 7, name: "split-llm-systems-recall", sql: `
  INSERT OR IGNORE INTO learning_items (user_id, kind, week_slug, item_id, data, completed_at, updated_at)
  SELECT user_id, kind, 'llm-agents-ops', item_id, data, completed_at, updated_at
  FROM learning_items
  WHERE kind = 'recall' AND week_slug = 'llm-systems';
` });

// v8: 세션 개별 폐기(session_version)와 경량 콘텐츠 오류 제보/피드백 저장소(content_reports).
MIGRATIONS.push({ version: 8, name: "session-version-and-content-reports", sql: `
  ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 1;
  CREATE TABLE IF NOT EXISTS content_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    field_slug TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('typo', 'code', 'concept', 'other')),
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_content_reports_status ON content_reports (status, created_at DESC);
` });

// v9: learning_items 집계용 복합 인덱스 추가 및 보안 테이블 매 INSERT O(N) 트리거 제거(60초 배치 프루닝으로 이관).
MIGRATIONS.push({ version: 9, name: "learning-indexes-and-batched-security-caps", sql: `
  CREATE INDEX IF NOT EXISTS idx_learning_items_kind_item ON learning_items (kind, item_id);
  CREATE INDEX IF NOT EXISTS idx_learning_items_kind_week ON learning_items (kind, week_slug);
  DROP TRIGGER IF EXISTS security_events_cap;
  DROP TRIGGER IF EXISTS security_detection_cap;
  DROP TRIGGER IF EXISTS security_ip_history_cap;
  DROP TRIGGER IF EXISTS security_case_history_cap;
  DROP TRIGGER IF EXISTS security_host_seen_cap;
` });

// v10: 사용자 선택 분야(user_fields), 도트 캐릭터 성장 상태(character_state), 멱등 보상 원장(reward_events).
MIGRATIONS.push({ version: 10, name: "companion-and-user-fields", sql: `
  CREATE TABLE IF NOT EXISTS user_fields (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    field_slug TEXT NOT NULL,
    pinned INTEGER NOT NULL DEFAULT 1,
    last_lesson TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, field_slug)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS character_state (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    character_id TEXT NOT NULL DEFAULT 'core-bot',
    xp INTEGER NOT NULL DEFAULT 0,
    stage INTEGER NOT NULL DEFAULT 1,
    field_affinity_json TEXT NOT NULL DEFAULT '{}',
    equipped_json TEXT NOT NULL DEFAULT '{}',
    unlocks_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS reward_events (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_kind TEXT NOT NULL,
    source_id TEXT NOT NULL,
    field_slug TEXT NOT NULL,
    xp_delta INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, source_kind, source_id)
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS idx_reward_events_user_time ON reward_events (user_id, created_at DESC);
` });

// v11: 도트 캐릭터 애칭(nickname). 열 추가만 하므로 배포 직후 잠깐 함께 도는 이전 버전 앱과도 호환된다.
MIGRATIONS.push({ version: 11, name: "companion-nickname", sql: `
  ALTER TABLE character_state ADD COLUMN nickname TEXT NOT NULL DEFAULT '';
` });

// v12: 콩알(가상 화폐)과 콩알 상점(간식·마당 꾸미기, 지금은 마을 꾸미기). 모두 새 열·새 표만 더해서, 무중단 배포 중 잠깐 함께 도는 이전 버전도
// 그대로 동작한다. 콩알 잔액은 따로 적어 두지 않고 "번 것(reward_events) − 쓴 것(coin_spends)"으로 계산한다.
// reward_events.coins가 비어 있는 줄(이 기능 전에 푼 문제, 이전 버전이 지급한 보상)은 보상 종류별 기본값으로 센다.
// 지금은 콩알·상점이 없어져 이 열과 표를 쓰지 않는다(무중단 배포 중 이전 버전이 읽을 수 있게 남겨 둔다).
MIGRATIONS.push({ version: 12, name: "companion-coins-and-shop", sql: `
  ALTER TABLE reward_events ADD COLUMN coins INTEGER;

  CREATE TABLE IF NOT EXISTS coin_spends (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    price INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_coin_spends_user ON coin_spends (user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS companion_inventory (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    placed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, item_id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS companion_feedings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    xp_delta INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_companion_feedings_user ON companion_feedings (user_id, created_at DESC);
` });

// 보안 시스템 v2(src/lib/security/). 표를 새로 더하기만 한다: 무중단 배포 중 겹친 이전 버전은 security_cases·
// security_detection_windows를 계속 쓰고, 새 버전은 아래 표를 쓴다(예전 표는 보관 기한 정리로 비워진다).
// - security_incidents: 위험 점수 엔진이 열고 스스로 닫는 사건. 운영자 판단이 필요한 것만 needs_review = 1.
// - security_audit: 자동화와 운영자의 모든 보안 조치(누가·무엇을·왜).
// - auth_sessions: 로그인 세션 등록부. 쿠키(JWT)의 sid는 SHA-256으로만 저장하고, 기기별 로그아웃·유휴 만료에 쓴다.
MIGRATIONS.push({ version: 13, name: "security-shield-v2", sql: `
  CREATE TABLE IF NOT EXISTS security_incidents (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL,
    ip TEXT NOT NULL DEFAULT '',
    user_id TEXT NOT NULL DEFAULT '',
    family TEXT NOT NULL,
    title TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('warning', 'high', 'critical')),
    status TEXT NOT NULL CHECK (status IN ('active', 'contained', 'resolved', 'dismissed')),
    needs_review INTEGER NOT NULL DEFAULT 0,
    review_reason TEXT NOT NULL DEFAULT '',
    suggestion TEXT NOT NULL DEFAULT '',
    score_peak REAL NOT NULL DEFAULT 0,
    signals INTEGER NOT NULL DEFAULT 0,
    evidence TEXT NOT NULL DEFAULT '',
    response TEXT NOT NULL DEFAULT '',
    first_at TEXT NOT NULL,
    last_at TEXT NOT NULL,
    closed_at TEXT NOT NULL DEFAULT '',
    closed_by TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS security_incidents_open ON security_incidents (status, needs_review, last_at DESC);
  CREATE INDEX IF NOT EXISTS security_incidents_review ON security_incidents (needs_review, last_at DESC);
  CREATE INDEX IF NOT EXISTS security_incidents_subject ON security_incidents (subject, last_at DESC);
  CREATE INDEX IF NOT EXISTS security_incidents_time ON security_incidents (last_at DESC);

  CREATE TABLE IF NOT EXISTS security_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT NOT NULL,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL DEFAULT '',
    detail TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS security_audit_time ON security_audit (at DESC, id DESC);

  CREATE TABLE IF NOT EXISTS auth_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    ip TEXT NOT NULL DEFAULT '',
    agent TEXT NOT NULL DEFAULT '',
    revoked_at TEXT NOT NULL DEFAULT '',
    revoked_reason TEXT NOT NULL DEFAULT ''
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions (user_id, last_seen_at DESC);
  CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions (expires_at);
  CREATE INDEX IF NOT EXISTS security_ip_history_time ON security_ip_history (at DESC, id DESC);
` });

// v14: 학습자가 고른 자리에 하나씩 짓는 콩 마을. 마을에 놓인 것(종류·자리)과, 가장 크게 지었던 마을 규모(시대를 정한다)를 적는다.
// town_seq는 마지막으로 매긴 번호다. 허문 것의 번호를 새로 놓은 것에 다시 쓰지 않는다(화면이 번호로 완공 축하를 기억한다).
// 자원 잔액은 따로 적지 않고 "문제로 모은 자원 − 서 있는 것들에 든 자원"으로 계산한다(허물면 그대로 돌아온다).
// 새 표·새 열만 더하므로 무중단 배포 중 잠깐 함께 도는 이전 버전도 그대로 동작한다.
MIGRATIONS.push({ version: 14, name: "town-items", sql: `
  CREATE TABLE IF NOT EXISTS town_items (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id INTEGER NOT NULL,
    kind TEXT NOT NULL,
    x INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, id)
  ) WITHOUT ROWID;

  ALTER TABLE character_state ADD COLUMN town_peak INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE character_state ADD COLUMN town_seq INTEGER NOT NULL DEFAULT 0;` });

// v15: 야생 숲에서 모아 짓기. 학습으로 생긴 기운을 써서 숲의 나무·바위·덤불에서 재료(나무·돌·열매)를 모으고, 그 재료로 짓는다.
// town_wood·town_stone·town_food는 지금까지 모은 재료, town_energy_used는 그러느라 쓴 기운이다(잔액은 계산한다:
// 기운 = 받은 기운 − 쓴 기운, 재료 = 모은 재료 − 서 있는 것들에 든 재료). town_sources는 모은 곳과 그 시각으로,
// 다시 자라는 동안(그루터기·돌 부스러기) 또 모으지 못하게 한다.
// town_legacy = 1인 사용자(v14에서 이미 지은 마을)는 처음 열 때 한 번 옮긴다(companion/engine.ts convertLegacyTown):
// 지은 것은 그대로 두고, 남은 자원은 기운이 되고, 가장 크게 지었던 규모는 새 단위(×3)로 바꾼다.
// 새 표·새 열만 더하므로 무중단 배포 중 잠깐 함께 도는 이전 버전도 그대로 동작한다.
MIGRATIONS.push({ version: 15, name: "town-wild", sql: `
  CREATE TABLE IF NOT EXISTS town_sources (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    taken_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, source)
  ) WITHOUT ROWID;

  ALTER TABLE character_state ADD COLUMN town_wood INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE character_state ADD COLUMN town_stone INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE character_state ADD COLUMN town_food INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE character_state ADD COLUMN town_energy_used INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE character_state ADD COLUMN town_legacy INTEGER NOT NULL DEFAULT 0;

  UPDATE character_state SET town_legacy = 1
   WHERE town_peak > 0 OR user_id IN (SELECT DISTINCT user_id FROM town_items);` });

// v16: 시대를 과제로 연다. town_era는 지금까지 다다른 시대(허물어도 내려가지 않는다)다. 0은 아직 정하지 않은 것으로,
// 처음 열 때 예전 기준(가장 크게 지었던 규모 town_peak)으로 연 시대를 이어 받는다(companion/town.ts legacyEraOf).
// 새 열만 더하므로 무중단 배포 중 잠깐 함께 도는 이전 버전도 그대로 동작한다.
MIGRATIONS.push({ version: 16, name: "town-era", sql: `
  ALTER TABLE character_state ADD COLUMN town_era INTEGER NOT NULL DEFAULT 0;` });

// v17: 옆에서 본 한 줄 들판(x) 대신 섬의 칸에 짓는다. gx·gz는 왼쪽 뒤 칸, rot은 돌린 횟수(0~3)다.
// gx가 비어 있는 것은 섬으로 옮기기 전의 것으로, 그 마을을 처음 열 때 한 번 자리를 정해 적는다(companion/town.ts settleLegacy).
// 예전 x 열에도 비슷한 자리를 함께 적으므로 무중단 배포 중 잠깐 함께 도는 이전 버전도 그대로 동작한다.
MIGRATIONS.push({ version: 17, name: "town-island", sql: `
  ALTER TABLE town_items ADD COLUMN gx INTEGER;
  ALTER TABLE town_items ADD COLUMN gz INTEGER;
  ALTER TABLE town_items ADD COLUMN rot INTEGER NOT NULL DEFAULT 0;` });

export const SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

interface DbState {
  conn: DatabaseSync;
  statements: Map<string, StatementSync>;
  txDepth: number;
  closed: boolean;
}

const MAX_CACHED_STATEMENTS = 256;

// 개발 서버의 모듈 다시 불러오기에도 연결이 하나만 유지되도록 globalThis에 둔다.
const holder = globalThis as unknown as { __aegisDb?: DbState; __aegisDbSignalsBound?: boolean };

export function closeDb(): void {
  const s = holder.__aegisDb;
  if (!s || s.closed) return;
  s.closed = true;
  try {
    s.conn.exec("PRAGMA wal_checkpoint(PASSIVE)");
    s.conn.exec("PRAGMA optimize");
  } catch {
    // 종료 중 체크포인트 실패는 무시하고 연결만 안전하게 닫는다.
  }
  try {
    s.conn.close();
  } catch {
    // 이미 닫혔으면 무시
  }
}

function open(): DbState {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  // 잠금 대기 시간은 가장 먼저 정한다. 두 프로세스(무중단 배포 중 겹친 이전 버전)가 동시에 열 때 WAL 전환 등이
  // 곧바로 "database is locked"로 실패하지 않고 기다리게 한다.
  const conn = new DatabaseSync(DB_FILE, { timeout: 5000 });
  conn.exec("PRAGMA busy_timeout = 5000");
  conn.exec("PRAGMA journal_mode = WAL");
  conn.exec("PRAGMA journal_size_limit = 67108864");
  conn.exec("PRAGMA synchronous = NORMAL");
  conn.exec("PRAGMA foreign_keys = ON");
  migrate(conn);
  const dbState: DbState = { conn, statements: new Map(), txDepth: 0, closed: false };
  // 프로세스가 끝날 때 WAL을 본 파일에 합쳐 둔다(다음 시작이 가벼워진다).
  if (!holder.__aegisDbSignalsBound) {
    holder.__aegisDbSignalsBound = true;
    process.once("exit", closeDb);
    const onSignal = (signal: NodeJS.Signals) => {
      // Next 서버는 같은 신호를 받으면 처리 중인 요청을 마친 뒤 process.exit()로 끝낸다. 먼저 닫으면 그 요청들이 DB를 읽지 못해
      // 로그인이 풀린 화면이나 오류를 받으므로, 종료를 맡은 처리기가 따로 있으면 위의 exit에서 닫는다.
      if (process.listenerCount(signal) > 0) return;
      closeDb();
      process.kill(process.pid, signal);
    };
    process.once("SIGTERM", () => onSignal("SIGTERM"));
    process.once("SIGINT", () => onSignal("SIGINT"));
  }
  return dbState;
}

function migrate(conn: DatabaseSync) {
  conn.exec("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)");
  const applied = new Set(
    (conn.prepare("SELECT version FROM schema_migrations").all() as { version: number }[]).map((r) => r.version)
  );
  const pending = MIGRATIONS.filter((m) => !applied.has(m.version));
  if (pending.length === 0) return;
  for (const m of pending) {
    conn.exec("BEGIN IMMEDIATE");
    try {
      // 다른 프로세스가 먼저 적용했을 수 있다(무중단 배포 중 겹치는 경우).
      const done = conn.prepare("SELECT 1 FROM schema_migrations WHERE version = ?").get(m.version);
      if (!done) {
        conn.exec(m.sql);
        conn.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)").run(m.version, m.name, new Date().toISOString());
      }
      conn.exec("COMMIT");
    } catch (err) {
      try {
        conn.exec("ROLLBACK");
      } catch {}
      throw err;
    }
  }
}

function state(): DbState {
  return (holder.__aegisDb ??= open());
}

/** 연결을 연다(이미 열려 있으면 그대로). 서버 시작 시 마이그레이션을 미리 끝내 두려고 부른다. */
export function ensureDb(): void {
  state();
}

function statement(sql: string): StatementSync {
  const s = state();
  let st = s.statements.get(sql);
  if (!st) {
    if (s.statements.size >= MAX_CACHED_STATEMENTS) {
      const oldest = s.statements.keys().next().value;
      if (oldest !== undefined) s.statements.delete(oldest);
    }
    st = s.conn.prepare(sql);
    s.statements.set(sql, st);
  }
  return st;
}

export type Param = SQLInputValue | boolean | undefined;

function bind(params: Param[]): SQLInputValue[] {
  return params.map((p) => (p === undefined ? null : typeof p === "boolean" ? (p ? 1 : 0) : p));
}

export function all<T>(sql: string, ...params: Param[]): T[] {
  return statement(sql).all(...bind(params)) as T[];
}

export function get<T>(sql: string, ...params: Param[]): T | undefined {
  return statement(sql).get(...bind(params)) as T | undefined;
}

export function run(sql: string, ...params: Param[]): { changes: number } {
  const r = statement(sql).run(...bind(params));
  return { changes: Number(r.changes) };
}

export function exec(sql: string): void {
  state().conn.exec(sql);
}

/**
 * fn 전체를 하나의 트랜잭션으로 실행한다(쓰기 잠금을 먼저 잡는 BEGIN IMMEDIATE).
 * 함수 안의 DB 호출은 모두 동기라 같은 프로세스의 다른 요청이 끼어들 수 없고,
 * 다른 프로세스와는 파일 잠금으로 순서가 정해진다. 안에서 다시 부르면 바깥 트랜잭션에 합쳐진다.
 */
export function tx<T>(fn: () => T): T {
  const s = state();
  if (s.txDepth > 0) return fn();
  s.conn.exec("BEGIN IMMEDIATE");
  s.txDepth++;
  try {
    const result = fn();
    if (result && typeof (result as { then?: unknown }).then === "function") {
      throw new Error("tx() callback must be synchronous");
    }
    s.conn.exec("COMMIT");
    return result;
  } catch (err) {
    // 디스크 가득 참 같은 오류에서는 SQLite가 이미 되돌렸을 수 있다. 원래 오류를 가리지 않는다.
    try {
      s.conn.exec("ROLLBACK");
    } catch {}
    throw err;
  } finally {
    s.txDepth--;
  }
}

export function getMeta(key: string): string | undefined {
  return get<{ value: string }>("SELECT value FROM meta WHERE key = ?", key)?.value;
}

export function setMeta(key: string, value: string): void {
  run("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", key, value);
}

const COUNTED_TABLES = ["users", "learning_items", "character_state", "reward_events", "content_reports", "server_errors"] as const;

/** 운영자 시스템 화면용 테이블별 행 수 */
export function tableCounts(): Record<(typeof COUNTED_TABLES)[number], number> {
  return Object.fromEntries(COUNTED_TABLES.map((t) => [t, get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`)?.n ?? 0])) as Record<
    (typeof COUNTED_TABLES)[number],
    number
  >;
}

/** 운영자 시스템 화면용 DB 파일 크기(본 파일과 WAL) */
export function databaseSize(): { db: number; wal: number } {
  const size = (f: string) => {
    try {
      return fs.statSync(f).size;
    } catch {
      return 0;
    }
  };
  return { db: size(DB_FILE), wal: size(`${DB_FILE}-wal`) };
}

/** 적용된 마지막 마이그레이션 번호 */
export function schemaVersion(): number {
  return get<{ v: number }>("SELECT MAX(version) AS v FROM schema_migrations")?.v ?? 0;
}
