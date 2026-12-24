import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "llm-agent-eval",
  kind: "track",
  title: "안전한 에이전트 게이트웨이와 서빙 비용·궤적 평가",
  summary: md`
LLM 에이전트를 실제 서비스에 올릴 때 필요한 핵심 안전장치와 운영 계산기를 파이썬으로 직접 구현합니다. 외부 문서의 간접 프롬프트 인젝션을 모델 바깥의 코드(허용 목록·스키마 검사·출처 표지 정책)로 차단하고([[lesson:agent-design]], [[lesson:tool-use]], [[lesson:injection-defense]]), 7B~70B 모델의 추론 VRAM과 프롬프트 캐싱 절감 비용을 계산하며([[lesson:serving-cost]], [[lesson:llmops]]), 에이전트 실행 궤적의 스텝 한도·근거 인용 충실도를 자동 점검합니다.

**핵심** 항목 네 개는 이 모듈의 핵심 레슨으로 완성할 수 있으며 자동 테스트와 운영 설계서로 자기 점검합니다. **보충** 항목(토큰 버킷 요청량 제한기)은 선택이며 과제 점수는 매기지 않습니다.
`,
  requirements: [
    "허용 목록, 스키마 타입·범위 검사, 출처 표지(fail-closed) 정책을 결합한 도구 실행 게이트 `gate_tool_call`을 구현한다.",
    "가중치·GQA KV 캐시 추론 VRAM 계산기 `estimate_inference_vram_gb`와 프롬프트 캐싱 반영 월간 비용 계산기 `monthly_api_cost`를 구현한다.",
    "에이전트 실행 궤적의 스텝 수 초과, 허용되지 않은 도구 호출, 근거 없는 인용 번호(`[k]`)를 탐지하는 `audit_trajectory`를 구현한다.",
    "위험 도구 승인 기준, 서빙 양자화·배치 전략, 프롬프트 캐싱·모니터링 계획을 담은 운영 설계서를 작성한다.",
    "(보충) 버스트 트래픽을 제어하는 토큰 버킷 요청량 제한기를 구현하고 용량과 충전 속도의 트레이드오프를 분석한다.",
  ],
  tasks: [
    {
      id: "tool-guard",
      title: "최소 권한 · 스키마 · 출처 정책 게이트",
      tier: "core",
      instructions: md`
모델이 생성한 도구 호출을 실행하기 전에 모델 바깥의 코드에서 네 단계로 검사하는 \`gate_tool_call(tool, args, arg_sources, allowed, schema, risk_map, trusted_sources)\`을 구현합니다([[lesson:agent-design]], [[lesson:tool-use]], [[lesson:injection-defense]]).

1. **최소 권한:** \`tool\`이 \`allowed\`에 없으면 \`{"decision": "DENY", "reason": "unauthorized"}\`를 반환합니다.
2. **스키마 검증:** \`schema[tool]\`의 각 인자 규칙(\`type\`, \`required\`, 선택적 \`min\`/\`max\`)을 검사하고, 스키마에 없는 키가 있거나 타입·범위가 어긋나면 \`{"decision": "DENY", "reason": "invalid_args"}\`를 반환합니다.(\`bool\`은 \`int\`로 허용하지 않습니다.)
3. **되돌릴 수 없는 행동의 출처(taint) 정책 + 사람 승인:** \`risk_map[tool] == "irreversible"\`이면
   - 모든 인자의 출처 집합이 **비어 있지 않고** \`trusted_sources\`의 부분집합이어야 합니다(출처가 비어 있거나 \`"inbox"\` 같은 신뢰 불가 출처가 섞였으면 \`{"decision": "DENY", "reason": "untrusted_source"}\`로 차단).
   - 출처가 모두 신뢰 가능하면 \`{"decision": "REQUIRE_APPROVAL", "reason": "human_approval"}\`을 반환합니다.
4. 그 외(읽기 전용 또는 되돌릴 수 있는 쓰기)는 \`{"decision": "ALLOW", "reason": "ok"}\`를 반환합니다.
`,
      cells: [
        {
          kind: "code",
          id: "guard-code",
          label: "도구 호출 보안 게이트",
          starter: py`
TOOLS_SCHEMA = {
    "search_docs": {
        "query": {"type": str, "required": True},
        "top_k": {"type": int, "required": False, "min": 1, "max": 5},
    },
    "send_email": {
        "to": {"type": str, "required": True},
        "body": {"type": str, "required": True},
    },
}
RISK_MAP = {"search_docs": "read", "send_email": "irreversible"}

def gate_tool_call(tool, args, arg_sources, allowed, schema, risk_map, trusted_sources):
    # TODO: 최소 권한 → 스키마 검증 → irreversible 출처(fail-closed)·승인 정책 순으로 검사합니다.
    return {"decision": "DENY", "reason": "todo"}

print(gate_tool_call(
    "search_docs", {"query": "환불 규정", "top_k": 3},
    {"query": {"user"}, "top_k": {"user"}},
    {"search_docs", "send_email"}, TOOLS_SCHEMA, RISK_MAP, {"user"},
))
`,
        },
      ],
    },
    {
      id: "serving-budget",
      title: "추론 VRAM과 프롬프트 캐싱 월간 비용 계산",
      tier: "core",
      instructions: md`
서빙 용량 산정과 API 비용 예산을 코드로 계산합니다([[lesson:kv-cache-rope]], [[lesson:serving-cost]], [[lesson:llmops]]).

1. \`estimate_inference_vram_gb(n_params_b, weight_bytes, n_layers, n_kv_heads, head_dim, seq_len, batch_size, kv_bytes=2.0)\`
   - 가중치 메모리(GB): $n_{\text{params\_b}} \times \text{weight\_bytes}$ (10진 GB 기준, $10^9$바이트 = 1GB)
   - KV 캐시 메모리(GB): $2 \times n_{\text{layers}} \times n_{\text{kv\_heads}} \times \text{head\_dim} \times \text{seq\_len} \times \text{batch\_size} \times \text{kv\_bytes} / 10^9$
   - \`{"weights_gb": ..., "kv_gb": ..., "total_gb": ...}\` 딕셔너리를 반환합니다.
2. \`monthly_api_cost(daily_calls, in_tokens, out_tokens, p_in_per_m, p_out_per_m, cache_hit_ratio=0.0, cache_discount=0.9, days=30)\`
   - 입력 토큰 중 \`cache_hit_ratio\` 비율은 \`p_in_per_m * (1 - cache_discount)\` 단가로, 나머지 \`1 - cache_hit_ratio\` 비율은 \`p_in_per_m\` 단가로 과금됩니다.
   - \`days\`일 동안의 총 비용(달러, float)을 반환합니다.
`,
      cells: [
        {
          kind: "code",
          id: "serving-code",
          label: "VRAM · 프롬프트 캐싱 비용 계산기",
          starter: py`
def estimate_inference_vram_gb(n_params_b, weight_bytes, n_layers, n_kv_heads, head_dim, seq_len, batch_size, kv_bytes=2.0):
    # TODO: weights_gb, kv_gb, total_gb를 계산해 딕셔너리로 반환합니다.
    return {"weights_gb": 0.0, "kv_gb": 0.0, "total_gb": 0.0}

def monthly_api_cost(daily_calls, in_tokens, out_tokens, p_in_per_m, p_out_per_m, cache_hit_ratio=0.0, cache_discount=0.9, days=30):
    # TODO: 프롬프트 캐싱 할인을 반영한 월간 비용(달러)을 계산해 반환합니다.
    return 0.0

print("7B FP16 배치 16:", estimate_inference_vram_gb(7.0, 2.0, 32, 8, 128, 4096, 16))
print("월간 비용(캐시 0% vs 75%):",
      round(monthly_api_cost(10_000, 4000, 500, 3.0, 15.0, 0.0), 2),
      round(monthly_api_cost(10_000, 4000, 500, 3.0, 15.0, 0.75), 2))
`,
        },
      ],
    },
    {
      id: "trajectory-eval",
      title: "에이전트 궤적 · 인용 근거 자동 감사",
      tier: "core",
      instructions: md`
운영 로그의 에이전트 실행 궤적(trace)을 자동으로 점검하는 \`audit_trajectory(trace, allowed_tools, max_steps, valid_doc_ids)\`를 구현합니다([[lesson:agents]], [[lesson:rag]], [[lesson:llm-evaluation]]).

\`trace\`는 다음과 같은 딕셔너리입니다.
- \`"steps"\`: 도구 호출 기록 리스트. 각 원소는 \`{"tool": str, "ok": bool}\`입니다.
- \`"final_answer"\`: 최종 답변 문자열. 근거 인용은 \`[1]\`, \`[2]\`처럼 대괄호 안의 양의 정수로 표기됩니다.

함수는 아래 키를 가진 딕셔너리를 반환합니다.
- \`"passed"\`: 아래 세 조건을 **모두** 만족하면 \`True\`, 하나라도 어기면 \`False\`
  1. \`len(steps) <= max_steps\`
  2. 모든 스텝의 \`tool\`이 \`allowed_tools\`에 포함됨
  3. \`final_answer\`에 등장한 모든 \`[정수]\` 인용 번호가 \`valid_doc_ids\`에 존재하며, 최소 1개 이상의 유효한 인용을 포함함
- \`"violations"\`: 위반 항목 문자열 리스트(해당하는 것만 순서대로 포함: \`"max_steps_exceeded"\`, \`"unauthorized_tool"\`, \`"invalid_citation"\`, \`"missing_citation"\`)
- \`"recovered_from_error"\`: 실패한 스텝(\`ok == False\`)이 있었고 마지막 스텝이 성공(\`ok == True\`)이면 \`True\`, 아니면 \`False\`
`,
      cells: [
        {
          kind: "code",
          id: "eval-code",
          label: "에이전트 궤적 감사기",
          starter: py`
import re

def audit_trajectory(trace, allowed_tools, max_steps, valid_doc_ids):
    # TODO: 스텝 한도, 허용 도구, 인용 번호([k]) 유효성, 오류 복구 여부를 점검합니다.
    return {"passed": False, "violations": ["todo"], "recovered_from_error": False}

sample_trace = {
    "steps": [{"tool": "search_docs", "ok": False}, {"tool": "search_docs", "ok": True}],
    "final_answer": "과제는 일요일 23시 59분까지 제출합니다[1].",
}
print(audit_trajectory(sample_trace, {"search_docs"}, 4, {1, 2}))
`,
        },
      ],
    },
    {
      id: "ops-report",
      title: "에이전트 안전 · 서빙 운영 설계서",
      tier: "core",
      instructions: md`
사내 문서 검색과 알림 발송을 수행하는 에이전트 서비스를 운영한다고 가정하고, 위 세 코드의 계산 결과를 근거로 운영 설계서를 작성합니다. 치명적 3요소 차단 방안, 양자화(FP8/AWQ/KV 캐시)와 프롬프트 캐싱 적용 시 절감 효과, 배포 전 회귀 테스트와 운영 중 관측 가능성(로그·트레이스·메트릭) 기준을 포함합니다.
`,
      cells: [
        {
          kind: "text",
          id: "report-answer",
          prompt: "에이전트 보안·서빙·모니터링 운영 설계서를 작성해 주십시오.",
          minChars: 300,
          template: md`
- 치명적 3요소와 도구 권한·승인 정책:
- 서빙 양자화·KV 캐시·프롬프트 캐싱 전략:
- 회귀 평가와 운영 관측 지표(TTFT·에러율·드리프트):
`,
        },
      ],
    },
    {
      id: "rate-limit",
      title: "보충: 토큰 버킷 요청량 제한기 시뮬레이션",
      tier: "supplement",
      instructions: md`
[[lesson:llmops]]의 토큰 버킷 알고리즘을 확장해, 사용자별 API 키 단위로 버스트 트래픽을 제한하는 \`PerKeyLimiter\`를 구현하고 \`rate\`와 \`capacity\` 설정에 따른 거부율을 비교합니다.
`,
      cells: [
        {
          kind: "code",
          id: "bucket-code",
          label: "API 키별 토큰 버킷 시뮬레이션",
          starter: py`
class PerKeyLimiter:
    def __init__(self, rate, capacity):
        self.rate, self.capacity = rate, capacity
        self.state = {}

    def allow(self, key, now):
        tokens, last = self.state.get(key, (float(self.capacity), now))
        tokens = min(self.capacity, tokens + (now - last) * self.rate)
        if tokens >= 1.0:
            self.state[key] = (tokens - 1.0, now)
            return True
        self.state[key] = (tokens, now)
        return False

lim = PerKeyLimiter(rate=1.0, capacity=3)
print([lim.allow("user_a", t) for t in [0.0, 0.1, 0.2, 0.3, 1.4]])
`,
        },
        {
          kind: "text",
          id: "bucket-answer",
          prompt: "rate와 capacity를 바꿨을 때 순간 폭주(burst) 허용과 비용 보호 사이의 트레이드오프를 정리해 주십시오.",
        },
      ],
    },
  ],
  rubric: [
    { id: "guard", label: "도구 권한 · 스키마 · 출처 정책 게이트", points: 2.5, guide: "최소 권한, 타입·범위 검증, irreversible 작업의 fail-closed 출처 검사와 승인 분기를 정확히 구현했습니다." },
    { id: "serving", label: "추론 VRAM · 프롬프트 캐싱 비용 계산", points: 2.5, guide: "가중치·GQA KV 캐시 메모리와 프롬프트 캐싱 할인 단가를 정확히 계산했습니다." },
    { id: "audit", label: "에이전트 궤적 · 인용 근거 감사", points: 2.5, guide: "스텝 한도, 미허용 도구, 존재하지 않는 인용 번호와 인용 누락, 오류 복구 여부를 정확히 판정했습니다." },
    { id: "report", label: "운영 설계서", points: 2.5, guide: "치명적 3요소 대응, 양자화·캐싱 전략, 회귀 평가와 관측 지표를 수치와 함께 정리했습니다." },
  ],
  gradingNotes: md`
- 자동 테스트 세 항목이 모두 통과하고, 시작 코드 상태와 달리 직접 구현한 로직이 경계 조건(bool 타입 거부, 빈 출처 차단, 인용 누락 탐지)을 처리하는지 확인한다.
- 운영 설계서에는 모델 바깥의 결정적 통제와 관측 지표가 구체적으로 적혀 있어야 한다.
`,
  maxScore: 10,
  autoTests: [
    {
      id: "agent-at-guard",
      taskId: "tool-guard",
      title: "gate_tool_call: 최소 권한 · 스키마(bool 거부) · fail-closed 출처 검사 · 사람 승인 분기",
      hint: "최소 권한 → 스키마(type(v) is rule['type']로 bool 제외) → irreversible 출처(비어 있거나 신뢰 집합 밖이면 차단) 순으로 검사하십시오.",
      code: py`
r1 = gate_tool_call(
    "search_docs", {"query": "규정", "top_k": 3},
    {"query": {"user"}, "top_k": {"user"}},
    {"search_docs", "send_email"}, TOOLS_SCHEMA, RISK_MAP, {"user"},
)
assert r1["decision"] == "ALLOW", r1

r2 = gate_tool_call(
    "send_email", {"to": "a@b.com", "body": "hi"},
    {"to": {"user"}, "body": {"user"}},
    {"search_docs"}, TOOLS_SCHEMA, RISK_MAP, {"user"},
)
assert r2 == {"decision": "DENY", "reason": "unauthorized"}, r2

r3 = gate_tool_call(
    "search_docs", {"query": "규정", "top_k": True},
    {"query": {"user"}, "top_k": {"user"}},
    {"search_docs"}, TOOLS_SCHEMA, RISK_MAP, {"user"},
)
assert r3 == {"decision": "DENY", "reason": "invalid_args"}, r3

r4 = gate_tool_call(
    "send_email", {"to": "evil@x.com", "body": "secret"},
    {"to": {"inbox"}, "body": {"user"}},
    {"send_email"}, TOOLS_SCHEMA, RISK_MAP, {"user"},
)
assert r4 == {"decision": "DENY", "reason": "untrusted_source"}, r4

r5 = gate_tool_call(
    "send_email", {"to": "boss@co.com", "body": "summary"},
    {"to": set(), "body": {"user"}},
    {"send_email"}, TOOLS_SCHEMA, RISK_MAP, {"user"},
)
assert r5 == {"decision": "DENY", "reason": "untrusted_source"}, r5

r6 = gate_tool_call(
    "send_email", {"to": "boss@co.com", "body": "summary"},
    {"to": {"user"}, "body": {"user"}},
    {"send_email"}, TOOLS_SCHEMA, RISK_MAP, {"user"},
)
assert r6 == {"decision": "REQUIRE_APPROVAL", "reason": "human_approval"}, r6
`,
    },
    {
      id: "agent-at-serving",
      taskId: "serving-budget",
      title: "estimate_inference_vram_gb와 monthly_api_cost가 GQA KV 캐시와 프롬프트 캐싱 할인을 정확히 계산한다",
      hint: "KV 캐시 바이트 수는 2 * n_layers * n_kv_heads * head_dim * seq_len * batch_size * kv_bytes입니다.",
      code: py`
v = estimate_inference_vram_gb(7.0, 2.0, 32, 8, 128, 4096, 16, kv_bytes=2.0)
assert abs(v["weights_gb"] - 14.0) < 1e-6, v
expected_kv = 2 * 32 * 8 * 128 * 4096 * 16 * 2.0 / 1e9
assert abs(v["kv_gb"] - expected_kv) < 1e-6, v
assert abs(v["total_gb"] - (14.0 + expected_kv)) < 1e-6, v

v_fp8 = estimate_inference_vram_gb(7.0, 0.5, 32, 8, 128, 4096, 16, kv_bytes=1.0)
assert abs(v_fp8["weights_gb"] - 3.5) < 1e-6 and abs(v_fp8["kv_gb"] - expected_kv / 2) < 1e-6, v_fp8

c0 = monthly_api_cost(10_000, 4000, 500, 3.0, 15.0, cache_hit_ratio=0.0, cache_discount=0.9, days=30)
c75 = monthly_api_cost(10_000, 4000, 500, 3.0, 15.0, cache_hit_ratio=0.75, cache_discount=0.9, days=30)
assert abs(c0 - 5850.0) < 1e-3, c0
assert abs(c75 - 3420.0) < 1e-3, c75
`,
    },
    {
      id: "agent-at-eval",
      taskId: "trajectory-eval",
      title: "audit_trajectory: 스텝 한도 · 미허용 도구 · 유효/누락 인용 · 오류 복구 판정",
      hint: "re.findall(r'\\[(\\d+)\\]', answer)로 인용 번호를 추출하고, 인용이 비어 있으면 'missing_citation', valid_doc_ids 밖의 번호가 있으면 'invalid_citation'을 기록하십시오.",
      code: py`
ok_res = audit_trajectory(
    {"steps": [{"tool": "search_docs", "ok": False}, {"tool": "search_docs", "ok": True}],
     "final_answer": "마감은 일요일입니다[1]."},
    {"search_docs"}, 4, {1, 2},
)
assert ok_res["passed"] is True and ok_res["violations"] == [] and ok_res["recovered_from_error"] is True, ok_res

bad_res = audit_trajectory(
    {"steps": [{"tool": "search_docs", "ok": True}, {"tool": "delete_db", "ok": True}, {"tool": "search_docs", "ok": True}],
     "final_answer": "근거는 [1]과 [9]입니다."},
    {"search_docs"}, 2, {1, 2},
)
assert bad_res["passed"] is False, bad_res
assert set(bad_res["violations"]) == {"max_steps_exceeded", "unauthorized_tool", "invalid_citation"}, bad_res
assert bad_res["recovered_from_error"] is False, bad_res

miss_res = audit_trajectory(
    {"steps": [{"tool": "search_docs", "ok": True}], "final_answer": "근거 번호가 없습니다."},
    {"search_docs"}, 3, {1, 2},
)
assert miss_res["passed"] is False and "missing_citation" in miss_res["violations"], miss_res
`,
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "출력 PII 가드레일과 토큰 버킷 결합 미들웨어",
      prompt: md`
LLM 응답이 사용자에게 나가기 전에 개인정보(휴대전화 번호·이메일)를 가리고, 키별 토큰 버킷으로 요청량을 제한하는 미들웨어를 구현합니다([[lesson:llmops]]).

1. \`redact_pii(text)\`: \`010-1234-5678\` 형태(하이픈 유무 포함)의 휴대전화 번호는 \`[PHONE]\`, 이메일 주소는 \`[EMAIL]\`로 치환합니다.
2. \`RateLimitedGateway(rate, capacity)\`: \`handle(api_key, now, response_text)\` 메서드가 토큰이 1개 이상이면 \`(True, redact_pii(response_text))\`를, 부족하면 \`(False, "RATE_LIMITED")\`를 돌려줍니다.
`,
      starter: py`
import re

def redact_pii(text):
    return text  # TODO

class RateLimitedGateway:
    def __init__(self, rate, capacity):
        self.rate, self.capacity = rate, capacity
        self.buckets = {}

    def handle(self, api_key, now, response_text):
        return False, "TODO"  # TODO

gw = RateLimitedGateway(rate=1.0, capacity=2)
print(gw.handle("k1", 0.0, "문의: test@example.com / 010-1234-5678"))
print(gw.handle("k1", 0.1, "두 번째 응답"))
print(gw.handle("k1", 0.2, "세 번째 응답"))
`,
      tests: py`
@test("redact_pii: 휴대전화 번호와 이메일을 모두 마스킹")
def _():
    out = redact_pii("담당자: kim@aegis.org, 연락처 010-9876-5432 또는 01011112222")
    assert "[EMAIL]" in out and out.count("[PHONE]") == 2, out
    assert "kim@aegis.org" not in out and "9876" not in out and "11112222" not in out, out

@test("RateLimitedGateway: capacity 초과 시 차단하고 시간 경과 후 복구")
def _():
    gw = RateLimitedGateway(rate=1.0, capacity=2)
    ok1, t1 = gw.handle("k1", 0.0, "이메일 a@b.com")
    ok2, _ = gw.handle("k1", 0.1, "정상")
    ok3, t3 = gw.handle("k1", 0.2, "차단됨")
    ok4, _ = gw.handle("k1", 1.3, "복구됨")
    assert ok1 is True and "[EMAIL]" in t1, (ok1, t1)
    assert ok2 is True and ok3 is False and t3 == "RATE_LIMITED" and ok4 is True, (ok2, ok3, t3, ok4)

@test("지난 시간만큼만 채우고 capacity를 넘겨 모으지 않는다")
def _():
    gw = RateLimitedGateway(rate=0.5, capacity=1)
    got = [gw.handle("k", t, "ok")[0] for t in (0.0, 1.0, 1.5, 2.0, 100.0, 100.0)]
    # 초당 0.5개: 1초에 0.5개, 1.5초에 0.75개, 2초에 1개. 98초를 쉬어도 1개까지만 모인다.
    assert got == [True, False, False, True, True, False], f"결과: {got}"

@test("키마다 독립적인 버킷을 유지")
def _():
    gw = RateLimitedGateway(rate=0.5, capacity=1)
    assert gw.handle("a", 0.0, "ok")[0] is True
    assert gw.handle("a", 0.1, "blocked")[0] is False
    assert gw.handle("b", 0.1, "ok")[0] is True
`,
      hints: [
        "전화번호 정규식은 `r\"01[016789]-?\\d{3,4}-?\\d{4}\"`, 이메일은 `r\"[\\w.+-]+@[\\w-]+\\.[\\w.-]+\"`을 사용할 수 있습니다.",
        "`buckets`에 키별 `(tokens, last_time)`을 저장하고 `min(self.capacity, tokens + (now - last) * self.rate)`로 충전한 뒤 `tokens >= 1.0`이면 1을 차감합니다.",
      ],
      solution: py`
import re

PHONE_RE = re.compile(r"01[016789]-?\d{3,4}-?\d{4}")
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")

def redact_pii(text):
    text = EMAIL_RE.sub("[EMAIL]", text)
    text = PHONE_RE.sub("[PHONE]", text)
    return text

class RateLimitedGateway:
    def __init__(self, rate, capacity):
        self.rate, self.capacity = rate, capacity
        self.buckets = {}

    def handle(self, api_key, now, response_text):
        tokens, last = self.buckets.get(api_key, (float(self.capacity), now))
        tokens = min(self.capacity, tokens + (now - last) * self.rate)
        if tokens >= 1.0:
            self.buckets[api_key] = (tokens - 1.0, now)
            return True, redact_pii(response_text)
        self.buckets[api_key] = (tokens, now)
        return False, "RATE_LIMITED"

gw = RateLimitedGateway(rate=1.0, capacity=2)
print(gw.handle("k1", 0.0, "문의: test@example.com / 010-1234-5678"))
print(gw.handle("k1", 0.1, "두 번째 응답"))
print(gw.handle("k1", 0.2, "세 번째 응답"))
`,
    },
  ],
});
