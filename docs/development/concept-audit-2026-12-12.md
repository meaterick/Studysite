# 학습자료 전문가 전수 검토 및 전면 보완 — 2026-12-12

[문서 홈](../README.md) · [편집 안내](../contributing/content-authoring.md) · [커리큘럼 목차](../curriculum/README.md) · [집계표](../curriculum/coverage.md)

저장소의 9개 학습 분야(36개 모듈) 전체를 **도메인 전문가 관점**(정확성·현대성·구조적 정합성·평가 타당도)과 **완전 초보자 관점**(선수 지식 공백·직관·시각화·점진적 실습 스캐폴딩)에서 전수 검토하고, 콘텐츠·다이어그램·실습·과제·UI·라우팅을 일괄 수정·보완했다. 기존 SQLite 학습 기록을 보존하기 위해 기존의 모든 `module.slug`, `lesson.id`, `check.key`, `check.answer`(정답 인덱스), `exercise.key`, `assignment.key`, `cell.id`, `recall.key`는 변경하지 않았다.

## 검토 범위와 방법

- **전수 감사**: 9개 분야(Python, 수학 기초, 개발 도구, 데이터 처리, 머신러닝, 딥러닝, 생성형 AI·LLM, 전자기학, 임베디드 시스템) 36개 모듈과 웹 UI·라우팅·검증 스크립트 전체를 점검했다.
- **자동 검증 게이트**: `npm run validate:content`(0 오류 · 0 경고), `npm run check:labs`(전체 36개 모듈 Python 실행 검증), `npm run audit:comments`(코드 주석과 실제 실행 출력 대조), `npm run audit:content`(가독성·오개념 콜아웃·블룸 분포), `npm run docs:check`(로컬 링크 및 생성 문서 정합성), `npm run test:curriculum`, `npm run test:companion`, `npm run test:security`, `npm run test:security:python`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run bundle:standalone`, `npm run test:security:http`.

## 전후 정량 변화

| 지표 | 개선 전 (`main`) | 개선 후 | 변화 |
| --- | ---: | ---: | ---: |
| 모듈 | 36 | 36 | 0 (분류·순서 재배치) |
| 레슨 (핵심 / 보충 / 심화) | 182 (125 / 29 / 28) | 185 (130 / 28 / 27) | +3 (핵심 +5) |
| 확인 문제 | 952 | 979 | +27 |
| 출력 예측 | 198 | 216 | +18 |
| 서술형 | 253 | 256 | +3 |
| 코딩 실습 | 217 | 243 | +26 |
| 실행 코드 셀 | 531 | 562 | +31 |
| SVG 다이어그램 | 341 | 356 | +15 |
| 프로젝트 과제 (과제 단계) | 10 (64) | 14 (81) | +4 (+17) |
| 예상 핵심 학습 시간 | 5,180분 | 5,630분 | +450분 |

## 1. 구조·분류·UI·라우팅 개편

1. **확정적 선택지 셔플로 정답 위치 편중 해소** (`src/components/lesson/CheckQuestion.tsx`): 기존 확인 문제의 정답이 앞쪽 선택지(0·1번)에 편중돼 있었으나, DB 호환성을 위해 원본 `answer` 인덱스를 유지해야 했다. 문제 키와 레슨 식별자를 시드로 하는 결정적 FNV-1a 셔플을 UI 렌더링 계층에 적용하고, 채점·오답 저장(`wrong: number[]`)은 원본 인덱스로 역매핑해 DB 호환성과 평가 타당도를 동시에 확보했다.
2. **모듈·레슨 재배치와 선수 체계 정합화**:
   - `course-overview`를 머신러닝 첫 모듈(`ML-1`)로 정비하고, `loss-likelihood`를 `linear-models` → `generalization`으로, `multimodal`을 `vision-generative` → `llm-systems`로, `transformer-params`를 `llm-agents-ops` → `transformers`로 재배치했다.
   - `deep-training`에서 `pytorch` 레슨을 맨 앞으로 이동해 이후 PyTorch 코드(초기화·정규화·전이학습)의 선수 지식을 먼저 익히도록 순서를 바로잡았다.
   - `capstone-design`에 명시적 앵커 `{#capstone-plan}`을 부여하고 `CAPSTONE_PLAN_HREF`를 `/learn/llm/capstone-project/capstone-design#capstone-plan`으로 복구해 끊겨 있던 `/curriculum/details#capstone-plan` 리다이렉트 문제를 해결했다.
   - `src/lib/routes.ts`의 `FIELD_MODULES`와 `src/content/catalog.ts`의 `FIELDS` 간 단일 원천 동기화를 강화하고 단위 테스트(`tests/content/curriculum.test.ts`)로 회귀를 방지했다.
3. **분야 UI 및 용어 통일**:
   - `src/app/fields/[field]/page.tsx` 및 `FieldModulesView`에서 각 분야의 학습 안내, 추천 선수 분야 배지, 모듈·프로젝트 접근 흐름을 정비했다.
   - 본문·과제·모듈 소개·다이어그램에 남아 있던 구 16주 부트캠프 표현(`트랙 N`, `확장 모듈`, `W1~W8`)을 분야 기반 용어로 통일했다.

## 2. 분야별 핵심 개선 내용

### 개발 도구 (`DT-1 git-jupyter`) — 독립 입문 분야 완성

- **독립 분야 승격**: `devtools` 트랙을 `standalone: true`로 전환해 입문자가 별도 선수 지식 없이 터미널·Git·재현성 워크플로우를 단계별로 이수할 수 있게 했다.
- **신규 레슨·실습·과제 추가**:
  - `terminal-cli-basics`(+ 실습): 셸 프롬프트, 절대·상대 경로, 파일 조작, 파이프·리다이렉션, 가상환경(`venv`) 입문.
  - `git-branches-github`(+ 실습): 브랜치 생성·병합, 충돌 해결, 원격 저장소(`push`/`pull`), Pull Request와 코드 리뷰 절차.
  - 기존 `git-basics`, `notebooks-reproducibility`를 핵심(`core`)으로 승격하고 순차 선수 관계를 연결했다.
  - 신규 프로젝트 과제 `git-workflow-repro`: 재현 가능한 실험 저장소 구성, `.gitignore` 설계, 브랜치·커밋 로그 검증 자동 테스트.

### 전자기학 (`EM-1`~`EM-3`) — 전 레슨 실습화·시각화·과제 신설

- **13개 전 레슨 보강**: 완전 초보자를 위한 일상 단위 감각, 단계별 손 계산, `:::warn 흔한 실수` 보강, 부정형 문항 개선.
- **신규 코딩 실습 8개 추가**: 기존에 실습이 비어 있던 전자기학 모듈 전체에 Python 계산·시뮬레이션 실습을 추가해 3개 모듈 모두 이론-실험-실습 구조를 완성했다.
- **인터랙티브 실험 및 다이어그램 강화**: `OhmsLawExperiment.tsx`를 확장하고, `ElectromagnetismExtraDiagrams.tsx`에 전압 분배기(`voltage-divider-circuit`)와 로렌츠 힘·모터 원리(`lorentz-motor-force`) SVG를 추가했다.
- **신규 프로젝트 과제 `dc-circuit-design`** (`dc-circuit-basics`): LED 전류 제한 저항과 정격 전력 선정, 부하가 연결된 전압 분배기 강하 분석, RC 시정수·차단 주파수 설계.

### 임베디드 시스템 (`ES-1`~`ES-4`) — 기술적 P0 버그 6건 수정 및 C 입문 브리지 신설

- **P0 기술 정확성 수정 6건**:
  1. `protocol-selection-checksum`: SHT3x CRC-8 다항식(`0x31`)·초기값(`0xFF`) 계산식과 예제 출력 일치화.
  2. `response-time-analysis-edf`: 고정점 반복 응답 시간 분석(RTA)에서 마감 초과 판정(`nxt > d`) 순서 교정.
  3. `uart-async-serial`: 링 버퍼 경계·오버플로 처리 로직 교정.
  4. `AdcQuantizationExperiment`: 양자화 오차·LSB 계산 표시 교정.
  5. `spi-sync-bus`: SPI Mode 0(CPOL=0, CPHA=0) 샘플링/시프트 에지 설명 일치화.
  6. 조사·용어 오기 정정.
- **신규 핵심 레슨 `embedded-c-pointers-structs`**(+ 실습): Python만 알던 학습자가 MMIO 레지스터(`volatile uint32_t *`)로 넘어가기 전에 포인터, 주소 연산, 구조체 메모리 레이아웃·패딩을 익히는 브리지 레슨을 `binary-fixed-width-bits`와 `mmio-registers-volatile` 사이에 추가했다.
- **실습·과제 보강**: `adc-sampling-sensors`, `superloop-fsm-rtos` 코딩 실습 추가 및 신규 프로젝트 과제 `embedded-sensor-rtos`(MMIO 비트필드, SHT3x CRC-8+고정소수점 필터, RTA·워치독 체크인).

### Python (`PY-1`~`PY-4`) 및 수학 기초 (`MA-1`~`MA-6`)

- **초보자 워밍업(`ex0`)과 PyTorch 브리지**: `operators`, `conditionals`, `loops`, `collections` 등에 난이도 완충용 워밍업 실습(`ex0`)을 추가하고, `classes-objects`에 상속(`super().__init__()`)과 `__call__`/`__getitem__` 설명을 보강해 이후 PyTorch `nn.Module`/`Dataset`과의 단절을 없앴다.
- **초보자용 신규 SVG 다이어그램 8종** (`BeginnerPythonMathDiagrams.tsx`): 변수 참조·복사, 함수 호출 스택, 빅오 성장 곡선(`big-o-growth`), 함수 기계·합성(`function-machine-composition`), 지수-로그 대칭(`exp-log-mirror`), 시그마 해부(`sigma-anatomy`), 텐서 축·형상(`tensor-axes-shapes`), PMF/PDF/CDF 비교(`pmf-pdf-cdf-compare`).
- **수학 기호·직관·평가 보강**: `functions-composition` 기호 읽기 표, `dot-product` 노름 표기(`\lVert \cdot \rVert`)와 코사인 각도 표, `linear-maps-basis`의 $Ax=b$·행렬식 면적 배율 직관, `gradient` 3차원 곡면 단면 설명, `distributions`의 `~`·$n!$·$\binom{n}{k}$ 명시, `entropy-kl`의 평가 수준 문항(`c7`) 및 오답 해설 보강.

### 데이터 처리 (`DA-1`~`DA-3`) 및 머신러닝 (`ML-1`~`ML-5`)

- **신규 초보자 SVG 다이어그램 4종** (`DataBeginnerDiagrams.tsx`): NumPy 1D/2D 배열 형상, Pandas DataFrame/Series 해부, `.loc`/`.iloc` 슬라이싱 차이, `groupby`/`merge` 흐름. `w1.tsx`의 `NumpyAxis` 라벨 불일치도 바로잡았다.
- **실무 누락 보강**: `numpy-arrays` 배열 결합(`concatenate`/`vstack`/`column_stack`), `data-types` 문자열 접근자(`.str`)와 시계열 `shift()`/`rolling().mean()`, `ml-terms` scikit-learn API 치트시트, `cross-validation`의 `ColumnTransformer`+`SimpleImputer`+`Pipeline`+`cross_validate`+`RandomizedSearchCV`, `boosting`의 `HistGradientBoostingClassifier`, `kmeans-pca-pipeline`의 실루엣 점수·회귀/분류 체크리스트 및 PCA 실습(`ex3`) 추가.
- **문항·스캐폴딩 개선**: `linear-regression`/`logistic-regression` 워밍업 `ex0` 추가, `eda` 부정형 문항 `c4` 긍정형 재작성(원본 정답 인덱스 보존), `model-evaluation-stats`에 실행 가능한 Python t-검정·McNemar 검증 코드 추가.

### 딥러닝 (`DL-1`~`DL-4`) 및 생성형 AI·LLM (`LM-1`~`LM-6`)

- **최신 아키텍처·서빙·추론 기법 반영**:
  - `deep-training`: `pytorch` 레슨 선행 배치, `pytorch-practice` 코딩 실습 3개 신설, `RMSNorm` 추가.
  - `vision-generative`: CFG(Classifier-Free Guidance), DiT, Flow Matching 보강 및 `labs/generative-math.ts` 중복 실습을 `vae_neg_elbo`·`eps_to_score`로 차별화.
  - `transformers`: `self-attention`에서 선행 개념 위반이던 `causal mask` 조기 언급 제거, `transformer-block`에 Pre-LN·RMSNorm·SwiGLU 보강, `tokenization` 중복 문단 통합.
  - `llm-training`: `llm-architectures`에 MoE(Mixture of Experts) 보강, `test-time-compute`에 추론 모델·RLVR·GRPO 보강.
  - `llm-systems`: `rag`에 구조 기반(재귀적) 청킹 추가 및 본문·예측 코드(`p1`) 청킹 루프 일치화, `contrastive-learning`의 부정확한 CLIP 교차 참조 수정, `llm-evaluation` 부정형 문항 `c3` 긍정형 재작성.
  - `llm-agents-ops`: `agent-design`에 컨텍스트 엔지니어링과 MCP JSON-RPC(`tools/list`, `tools/call`) 예시 추가, `serving-cost`·`llmops`에 FP8/AWQ/GGUF·KV 캐시 양자화·프롬프트 캐싱 보강, `injection-defense` 부정형 문항 `c1` 긍정형 재작성 및 평가 문항 `c6` 추가.
  - **신규 프로젝트 과제 `llm-agent-eval`** (`llm-agents-ops`): 최소 권한·스키마·fail-closed 출처 정책 게이트, GQA KV 캐시·프롬프트 캐싱 비용 계산기, 에이전트 궤적·인용 근거 감사기, PII 가드레일·토큰 버킷 심화 과제.
  - `responsible-ai` & `capstone-project`: `risk-map` 선수 레슨 보강, `bias-mitigation` 부정형 문항 `c3` 긍정형 재작성, `research-methods`에 Keshav 3단계 논문 읽기법 추가, `capstone-design`에 `{#capstone-plan}` 앵커와 "브라우저 밖으로(로컬 PC·Google Colab·GitHub)" 실전 이행 가이드를 신설했다.
- **오개념 방지(`:::warn 흔한 실수`) 전면 확대**: 누락돼 있던 보충·심화·핵심 레슨에 실수 콜아웃을 체계적으로 추가해 전체 185개 레슨 중 주의 콜아웃 미보유 레슨을 16개까지 줄였다.

## 검증 결과 요약

- `npm run validate:content`: 오류 0건, 경고 0건 (트랙 12 · 모듈 36 · 레슨 185 · 개념 78 · 확인 문제 979 · 실습 243 · 과제 14)
- `npm run check:labs`: 전체 36개 모듈 본문 코드·출력 예측·실습·과제 참조 노트북·시작 코드 미통과 검사 모두 실패 0건
- `npm run audit:comments`: 코드 주석-출력 불일치 0건
- `npm run docs:check`: 생성 문서 39개 일치, 58개 마크다운 파일의 로컬 링크 1,163건 오류 0건
- 단위·보안·빌드 검증: `test:curriculum`, `test:companion`, `test:security`, `test:security:python`, `typecheck`, `lint`, `build`, `bundle:standalone`, `test:security:http` 전원 통과
