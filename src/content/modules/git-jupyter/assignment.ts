import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "git-workflow-repro",
  kind: "module",
  title: "재현 가능한 Git·노트북 점검 도구",
  summary: md`

터미널 경로, \`.gitignore\` 비밀값 방어, Git 병합 충돌 해결, 노트북 실행 순서와 재현성 검증을 하나의 자동 점검 도구로 완성합니다. 모든 코드는 브라우저의 Python 표준 라이브러리로 실행됩니다.

**핵심** 단계 세 개(비밀값·무시 규칙 점검, 병합 충돌 해결기, 노트북 재현성 검사기)를 먼저 완료하고, **보충** 단계에서 프로젝트 운영 체크리스트를 정리합니다. 마지막으로 "실행 환경 초기화" 후 "전체 실행"으로 처음부터 같은 결과가 나오는지 스스로 확인합니다.
`,
  requirements: [
    "`filter_staged_files`가 `.gitignore` 규칙에 해당하는 파일과 민감한 비밀 파일(`.env`, `*.pem`, `id_ed25519`)을 안전하게 구분해 경고한다.",
    "`resolve_merge_text`가 충돌 표시(`<<<<<<<`, `=======`, `>>>>>>>`)를 완전히 제거하고 지정한 전략(`ours`/`theirs`)대로 병합 결과를 만든다.",
    "`audit_notebook`이 셀의 `execution_count`가 오름차순인지와 `seed`·데이터 해시 기록 여부를 판정한다.",
    "실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "guard",
      title: "커밋 전 .gitignore와 비밀값 점검",
      tier: "core",
      instructions: md`

\`git add\` 전에 스테이징 후보 파일 목록을 검사하는 \`audit_staged_files(files, ignore_patterns)\`를 완성합니다([[lesson:terminal-cli-basics]], [[lesson:git-basics]]).

- \`ignore_patterns\`의 패턴 중 끝이 \`"/"\`인 항목은 폴더 접두사(예: \`".venv/"\`는 \`".venv/bin/python"\`에 일치)로, 나머지는 \`fnmatch.fnmatch\`(파일 전체 경로 또는 파일명)로 검사합니다.
- \`".env"\`, \`".env.local"\`, \`"id_ed25519"\`이거나 \`".pem"\`으로 끝나는 파일은 \`"blocked_secrets"\` 리스트에 담습니다.
- 비밀 파일이 아니면서 \`ignore_patterns\`에 일치하는 파일은 \`"ignored"\` 리스트에 담습니다.
- 둘 다 아닌 안전한 파일만 \`"safe_to_stage"\` 리스트에 담습니다.
`,
      cells: [
        {
          kind: "code",
          id: "guard-code",
          label: "스테이징 안전 검사",
          starter: py`
import fnmatch
from pathlib import PurePosixPath

SECRET_NAMES = {".env", ".env.local", "id_ed25519"}

def audit_staged_files(files, ignore_patterns):
    """후보 파일 목록을 blocked_secrets, ignored, safe_to_stage로 분류한다."""
    blocked_secrets = []
    ignored = []
    safe_to_stage = []
    # TODO: 각 파일 경로를 비밀 파일 → ignore_patterns → 안전 파일 순서로 분류합니다.
    return {
        "blocked_secrets": blocked_secrets,
        "ignored": ignored,
        "safe_to_stage": safe_to_stage,
    }

patterns = [".venv/", "__pycache__/", "*.pt", "data/"]
candidates = ["src/train.py", ".env", ".venv/bin/python", "models/best.pt", "keys/prod.pem", "README.md"]
print(audit_staged_files(candidates, patterns))
`,
        },
      ],
    },
    {
      id: "conflict",
      title: "병합 충돌 정리와 검증",
      tier: "core",
      instructions: md`

충돌 표시가 들어 있는 설정 파일을 읽어 해결하는 \`resolve_merge_text(text, strategy="theirs")\`를 완성합니다([[lesson:git-branches-github]]).

- \`strategy\`가 \`"ours"\`이면 \`<<<<<<<\`과 \`=======\` 사이의 줄을, \`"theirs"\`이면 \`=======\`과 \`>>>>>>>\` 사이의 줄을 선택합니다.
- 모든 충돌 표시 줄은 결과에서 제거해야 하며, 결과 딕셔너리는 \`{"text": 해결된_문자열, "resolved_count": 해결한_충돌_개수}\` 형식입니다.
`,
      cells: [
        {
          kind: "code",
          id: "conflict-code",
          label: "충돌 해결기",
          starter: py`
def resolve_merge_text(text, strategy="theirs"):
    """충돌 표시 구간을 strategy('ours' 또는 'theirs')에 따라 해결한다."""
    out = []
    resolved_count = 0
    # TODO: 충돌 표시를 파싱해 strategy에 맞는 줄만 out에 남기고 resolved_count를 셉니다.
    return {"text": "\n".join(out), "resolved_count": resolved_count}

sample_cfg = """model = ridge
<<<<<<< HEAD
alpha = 0.1
=======
alpha = 1.0
>>>>>>> feat/reg
seed = 42"""
print(resolve_merge_text(sample_cfg, "theirs"))
`,
        },
      ],
    },
    {
      id: "repro",
      title: "노트북 실행 순서와 재현 기록 검사",
      tier: "core",
      instructions: md`

노트북 JSON 요약 딕셔너리를 받아 재현 가능 여부를 점검하는 \`audit_notebook(nb)\`를 완성합니다([[lesson:notebooks-reproducibility]]).

- \`nb["cells"]\`에서 \`cell_type == "code"\`인 셀의 \`execution_count\`를 순서대로 꺼냅니다.
- 코드 셀이 비어 있지 않고, 모든 \`execution_count\`가 정수이며 **1부터 1씩 증가하는 엄격한 순차 실행**(\`[1, 2, ..., k]\`)일 때만 \`ordered = True\`입니다.
- \`nb.get("outputs_cleared", False)\`가 참이고, \`nb.get("metadata_record", {})\`에 \`"commit"\`, \`"seed"\`, \`"data_sha256"\` 세 키가 모두 비어 있지 않게 들어 있으면 \`metadata_ok = True\`입니다.
- \`{"ordered": bool, "metadata_ok": bool, "ready_to_share": ordered and metadata_ok}\`를 돌려줍니다.
`,
      cells: [
        {
          kind: "code",
          id: "repro-code",
          label: "노트북 재현성 검사",
          starter: py`
def audit_notebook(nb):
    """노트북의 순차 실행 여부와 재현 메타데이터 충족 여부를 판정한다."""
    # TODO: 코드 셀의 execution_count가 [1, 2, ..., k]인지 확인하고 metadata_ok와 ready_to_share를 계산합니다.
    return {"ordered": False, "metadata_ok": False, "ready_to_share": False}

good_nb = {
    "cells": [
        {"cell_type": "markdown"},
        {"cell_type": "code", "execution_count": 1},
        {"cell_type": "code", "execution_count": 2},
    ],
    "outputs_cleared": True,
    "metadata_record": {"commit": "a1b2c3d", "seed": 42, "data_sha256": "9f86d081884c"},
}
print(audit_notebook(good_nb))
`,
        },
      ],
    },
    {
      id: "checklist",
      title: "협업·재현 프로젝트 점검 보고서",
      tier: "supplement",
      instructions: md`

팀 프로젝트 저장소를 처음 세팅할 때 빠뜨리기 쉬운 안전장치(경로, \`.gitignore\`, 브랜치·PR 규칙, 노트북 초기화 실행)를 자신의 프로젝트 기준으로 정리합니다.
`,
      cells: [
        {
          kind: "text",
          id: "checklist-answer",
          prompt: "협업 저장소에서 (1) 비밀값 유출 사고를 예방·대응하는 절차, (2) 브랜치 충돌을 줄이는 커밋·PR 규칙, (3) 노트북 결과를 공유하기 전 확인할 재현성 항목 세 가지를 구체적으로 작성해 주십시오.",
          minChars: 180,
          template: "1. 비밀값 유출 예방 및 대응:\n\n2. 브랜치·PR 운영 규칙:\n\n3. 노트북 공유 전 재현성 점검:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "스테이징·비밀값 점검", points: 35, guide: "비밀 파일(`.env`, `.pem`, `id_ed25519`)과 폴더/와일드카드 `.gitignore` 규칙을 정확히 분리한다." },
    { id: "r2", label: "병합 충돌 해결기", points: 30, guide: "충돌 표시 세 줄을 모두 제거하고 `ours`/`theirs` 선택과 해결 개수를 정확히 반환한다." },
    { id: "r3", label: "노트북 재현성 검사", points: 25, guide: "코드 셀 실행 번호의 `[1..k]` 순차성과 출력 정리·커밋·시드·데이터 해시 기록을 검증한다." },
    { id: "r4", label: "운영 체크리스트 정리", points: 10, guide: "비밀값 대응, 브랜치·PR 규칙, 재현성 점검 항목을 구체적 근거와 함께 정리한다." },
  ],
  autoTests: [
    {
      id: "t-guard",
      taskId: "guard",
      title: "비밀 파일 차단과 .gitignore 폴더·패턴 일치",
      code: py`
res = audit_staged_files(
    ["src/app.py", ".env", "cfg/.env.local", "keys/id_ed25519", "cert.pem", ".venv/bin/python", "data/raw.csv", "weights/model.pt", "README.md"],
    [".venv/", "data/", "*.pt"],
)
assert res["blocked_secrets"] == [".env", "cfg/.env.local", "keys/id_ed25519", "cert.pem"], res
assert res["ignored"] == [".venv/bin/python", "data/raw.csv", "weights/model.pt"], res
assert res["safe_to_stage"] == ["src/app.py", "README.md"], res
`,
      hint: "`PurePosixPath(path).name`으로 파일명을 꺼내 `SECRET_NAMES`와 `.endswith('.pem')`을 먼저 검사한 뒤, `ignore_patterns`의 폴더 접두사(`p.endswith('/')`)와 `fnmatch`를 확인합니다.",
    },
    {
      id: "t-conflict",
      taskId: "conflict",
      title: "다중 충돌 구간 해결 및 표시 제거",
      code: py`
txt = "h = 1\n<<<<<<< HEAD\na = 10\n=======\na = 20\n>>>>>>> b1\nmid\n<<<<<<< HEAD\nb = 1\n=======\nb = 2\n>>>>>>> b2\ntail"
r1 = resolve_merge_text(txt, "ours")
r2 = resolve_merge_text(txt, "theirs")
assert r1 == {"text": "h = 1\na = 10\nmid\nb = 1\ntail", "resolved_count": 2}, r1
assert r2 == {"text": "h = 1\na = 20\nmid\nb = 2\ntail", "resolved_count": 2}, r2
`,
      hint: "상태 변수를 `'normal'`, `'ours'`, `'theirs'`로 전환하며 `>>>>>>>` 줄에서 선택한 버퍼를 `out`에 추가하고 `resolved_count += 1`을 합니다.",
    },
    {
      id: "t-repro",
      taskId: "repro",
      title: "노트북 실행 번호 순차성과 재현 메타데이터 판정",
      code: py`
ok_nb = {
    "cells": [
        {"cell_type": "markdown"},
        {"cell_type": "code", "execution_count": 1},
        {"cell_type": "code", "execution_count": 2},
    ],
    "outputs_cleared": True,
    "metadata_record": {"commit": "f4c1a0", "seed": 0, "data_sha256": "abc123"},
}
bad_order = {
    "cells": [
        {"cell_type": "code", "execution_count": 3},
        {"cell_type": "code", "execution_count": 2},
    ],
    "outputs_cleared": True,
    "metadata_record": {"commit": "f4c1a0", "seed": 42, "data_sha256": "abc123"},
}
missing_meta = {
    "cells": [{"cell_type": "code", "execution_count": 1}],
    "outputs_cleared": False,
    "metadata_record": {"commit": "f4c1a0", "seed": 42, "data_sha256": ""},
}
assert audit_notebook(ok_nb) == {"ordered": True, "metadata_ok": True, "ready_to_share": True}
assert audit_notebook(bad_order) == {"ordered": False, "metadata_ok": True, "ready_to_share": False}
assert audit_notebook(missing_meta) == {"ordered": True, "metadata_ok": False, "ready_to_share": False}
`,
      hint: "`seed`가 `0`일 때도 유효한 값이므로 `meta.get('seed') is not None`으로 검사해야 합니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "실험 메타데이터 해시 지문 생성기",
      prompt: md`

코드 커밋 해시, 시드, 데이터 바이트열을 받아 재현용 지문(SHA-256 앞 16자리)을 만드는 \`experiment_fingerprint(commit, seed, data_bytes)\`를 작성합니다. 같은 입력이면 항상 같은 16자리 16진수 문자열을, 세 값 중 하나라도 다르면 다른 문자열을 돌려줘야 합니다.
`,
      starter: py`
import hashlib, json

def experiment_fingerprint(commit, seed, data_bytes):
    """커밋·시드·데이터 해시를 묶어 16자리 SHA-256 지문을 만든다."""
    # TODO: data_bytes의 SHA-256과 commit, seed를 정렬된 JSON으로 직렬화해 SHA-256 앞 16자리를 돌려줍니다.
    return ""

print(experiment_fingerprint("a1b2c3d", 42, b"x,y\n1,2\n"))
`,
      tests: py`
@test("동일 입력은 항상 같은 16자리 16진수 지문을 만든다")
def _():
    fp1 = experiment_fingerprint("a1b2c3d", 42, b"x,y\n1,2\n")
    fp2 = experiment_fingerprint("a1b2c3d", 42, b"x,y\n1,2\n")
    assert len(fp1) == 16 and fp1 == fp2
    int(fp1, 16)

@test("커밋·시드·데이터 중 하나라도 바뀌면 지문이 달라진다")
def _():
    base = experiment_fingerprint("a1b2c3d", 42, b"x,y\n1,2\n")
    assert experiment_fingerprint("fffffff", 42, b"x,y\n1,2\n") != base
    assert experiment_fingerprint("a1b2c3d", 43, b"x,y\n1,2\n") != base
    assert experiment_fingerprint("a1b2c3d", 42, b"x,y\n1,3\n") != base
`,
      hints: [
        "먼저 `data_hash = hashlib.sha256(data_bytes).hexdigest()`로 데이터의 해시를 구합니다.",
        "`payload = json.dumps({\"commit\": commit, \"seed\": seed, \"data\": data_hash}, sort_keys=True).encode(\"utf-8\")`로 바이트열을 만든 뒤 `hashlib.sha256(payload).hexdigest()[:16]`을 돌려줍니다.",
      ],
      solution: py`
import hashlib, json

def experiment_fingerprint(commit, seed, data_bytes):
    """커밋·시드·데이터 해시를 묶어 16자리 SHA-256 지문을 만든다."""
    data_hash = hashlib.sha256(data_bytes).hexdigest()
    payload = json.dumps(
        {"commit": commit, "seed": seed, "data": data_hash},
        sort_keys=True,
    ).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()[:16]

print(experiment_fingerprint("a1b2c3d", 42, b"x,y\n1,2\n"))
`,
    },
  ],
});
