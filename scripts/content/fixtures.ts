/**
 * 과제 자동 테스트 검증용 참조 노트북(scripts/content/check-labs.ts 전용). 과제 저장 키 → 셀 id → [시작 코드에서 찾을 문자열, 바꿀 문자열].
 * 시작 코드의 TODO를 채운 "모범 답안"이므로 화면에는 쓰지 않는다.
 */
export const ASSIGNMENT_FIXTURES: Record<string, Record<string, [string, string][]>> = {
  "data-card-eda": {
    "load-code": [
      ['    return pd.read_csv(path)  # TODO: na_values로 "N/A"를 결측으로 지정합니다.', '    return pd.read_csv(path, na_values=["N/A"])'],
      ["    # TODO: brand의 앞뒤 공백을 지우고 BRAND_MAP으로 바꿉니다.", '    df["brand"] = df["brand"].str.strip().replace(BRAND_MAP)'],
      ['    # TODO: mileage_km의 쉼표를 지우고 숫자로 바꿉니다(errors="coerce").', '    df["mileage_km"] = pd.to_numeric(df["mileage_km"].str.replace(",", ""), errors="coerce")'],
      ["    # TODO: listed_date를 날짜로 바꿉니다.", '    df["listed_date"] = pd.to_datetime(df["listed_date"], format="%Y-%m-%d")'],
    ],
    "quality-code": [
      ["    # TODO: 결측(있는 열만), 완전 중복, 키 중복, 범위 밖 개수를 셉니다.", `    missing = df.isna().sum()
    out_of_range = {}
    for name, (lo, hi) in ranges.items():
        col = df[name].dropna()
        out_of_range[name] = int(((col < lo) | (col > hi)).sum())
    return {
        "rows": len(df),
        "missing": {k: int(v) for k, v in missing.items() if v > 0},
        "full_duplicates": int(df.duplicated().sum()),
        "key_duplicates": int(df.duplicated(subset=[key]).sum()),
        "out_of_range": out_of_range,
    }`],
      ["    # TODO: 본문의 순서대로 고칩니다.", `    out = out.drop_duplicates()
    out = out.sort_values("listed_date").drop_duplicates(subset=["listing_id"], keep="last").copy()
    out["year"] = out["year"].astype(float)
    out.loc[~out["year"].between(2000, 2025), "year"] = np.nan
    out.loc[out["accidents"].notna() & ~out["accidents"].between(0, 10), "accidents"] = np.nan
    out = out[out["price"].between(1, 20000)]
    out = out.sort_values("listing_id").reset_index(drop=True)`],
    ],
    "features-code": [
      ["    return []  # TODO: 수치형 열의 목표 변수와의 |상관계수|가 threshold보다 큰 열(큰 순서)", `    numeric = df.select_dtypes("number").drop(columns=[target])
    corr = numeric.corrwith(df[target]).abs()
    return corr[corr > threshold].sort_values(ascending=False).index.tolist()`],
      ['        "medians": {},  # TODO: NUMERIC 열마다 학습 데이터의 중앙값(float)', '        "medians": {c: float(train[c].median()) for c in NUMERIC},'],
      ["    # TODO: 결측 표시 → 중앙값 채우기 → age, km_per_year → fuel_·brand_ 원-핫", `    for c in ["mileage_km", "accidents"]:
        X[f"{c}_missing"] = df[c].isna().astype(int)
    for c in NUMERIC:
        X[c] = df[c].fillna(params["medians"][c])
    X["age"] = 2024 - X["year"]
    X["km_per_year"] = X["mileage_km"] / X["age"].clip(lower=1)
    for v in params["fuels"]:
        X[f"fuel_{v}"] = (df["fuel"] == v).astype(int)
    for v in params["brands"]:
        X[f"brand_{v}"] = (df["brand"] == v).astype(int)`],
    ],
  },
  "python-records-report": {
    "load-code": [
      [
        "            pass  # TODO: 열 개수 → 정수 변환 → 점수 범위 순서로 검사하고, 문제가 있으면 (line_no, 사유)를 problems에 추가합니다.",
        `            if len(row) != 3:
                problems.append((line_no, "열 개수 오류"))
                continue
            name, subject, raw = (c.strip() for c in row)
            try:
                score = int(raw)
            except ValueError:
                problems.append((line_no, "점수가 정수가 아님"))
                continue
            if not 0 <= score <= 100:
                problems.append((line_no, "점수 범위 밖"))
                continue
            records.append({"name": name, "subject": subject, "score": score})`,
      ],
    ],
    "summary-code": [
      ["    # TODO: 과목별 점수 리스트를 groups에 모읍니다.", `    for r in records:
        groups.setdefault(r["subject"], []).append(r["score"])`],
      ["    return {}  # TODO: groups로 과목별 요약 딕셔너리를 만듭니다.", `    return {s: {"count": len(v), "mean": round(sum(v) / len(v), 2), "max": max(v)} for s, v in groups.items()}`],
      ["    return {}  # TODO: 학생별 평균을 계산합니다.", `    groups = {}
    for r in records:
        groups.setdefault(r["name"], []).append(r["score"])
    return {n: round(sum(v) / len(v), 2) for n, v in groups.items()}`],
      ["    return []  # TODO: sorted(means.items(), key=...)로 정렬해 이름만 고릅니다.", `    return [name for name, _ in sorted(means.items(), key=lambda kv: (-kv[1], kv[0]))[:n]]`],
    ],
    "class-code": [
      ["        # TODO: 점수가 int가 아니거나 0~100 밖이면 ValueError를 일으킵니다.", `        if not isinstance(score, int) or isinstance(score, bool) or not 0 <= score <= 100:
            raise ValueError(f"잘못된 점수: {score!r}")`],
      ["        # TODO: by_name과 by_subject에 점수를 추가하고 count를 1 늘립니다.", `        self.by_name.setdefault(record["name"], []).append(score)
        self.by_subject.setdefault(record["subject"], []).append(score)
        self.count += 1`],
      ["        return []  # TODO: 복사본을 돌려줍니다.", "        return list(self.by_name.get(name, []))"],
      ["        return 0.0  # TODO: by_subject에서 평균을 계산합니다.", `        scores = self.by_subject[subject]
        return sum(scores) / len(scores)`],
    ],
    "report-code": [
      ['        "sample": [],  # TODO: random.Random(seed).sample(sorted(means), 3)으로 학생 3명을 고릅니다.', '        "sample": random.Random(seed).sample(sorted(means), 3),'],
      ["    pass  # TODO: report를 JSON 파일로 저장합니다.", `    with open(path, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)`],
    ],
    "missing-code": [
      ["    return {}  # TODO: 학생마다 subjects 중 taken에 없는 과목을 순서대로 모읍니다(빠진 것이 있는 학생만).", `    result = {}
    for name, got in taken.items():
        lack = [s for s in subjects if s not in got]
        if lack:
            result[name] = lack
    return result`],
    ],
  },
  "math-gd-bayes": {
    "gd-code": [
      ["dw = 0.0  # TODO: ∂L/∂w", "dw = np.mean(2 * err * x)"],
      ["db = 0.0  # TODO: ∂L/∂b", "db = np.mean(2 * err)"],
    ],
    "bayes-code": [
      ["p_positive = 0.0  # TODO: 전체 확률의 법칙으로 P(양성)", "p_positive = sensitivity * prevalence + false_positive * (1 - prevalence)"],
      ["return 0.0        # TODO", "return sensitivity * prevalence / p_positive"],
    ],
  },
  "ml-model-comparison": {
    "compare-code": [
      [
        `"Logistic Regression": DummyClassifier(strategy="most_frequent"),  # TODO: StandardScaler + LogisticRegression 파이프라인`,
        `"Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=5000)),`,
      ],
    ],
    "leak-code": [
      ["X_scaled_all = Xw  # TODO: StandardScaler().fit_transform(Xw)", "X_scaled_all = StandardScaler().fit_transform(Xw)"],
      ["X_leaky = Xw  # TODO: np.column_stack([Xw, leaky_col])", "X_leaky = np.column_stack([Xw, leaky_col])"],
    ],
    "threshold-code": [["t_star = 0.5  # TODO: 비용으로 정한 임계값 C_FP / (C_FP + C_FN)", "t_star = C_FP / (C_FP + C_FN)"]],
  },
  "autograd-mlp": {
    "extend-code": [
      [
        "pass  # TODO: ∂(a/b)/∂a, ∂(a/b)/∂b 를 유도해 self.grad, o.grad에 누적합니다.",
        "self.grad += out.grad / o.data; o.grad += -self.data / o.data ** 2 * out.grad",
      ],
      ["pass  # TODO: d(e^x)/dx 를 이용해 self.grad에 누적합니다.", "self.grad += e * out.grad"],
    ],
    "mlp-code": [
      ["# TODO ①: 모든 파라미터의 grad를 0으로 초기화합니다.", "for p in model.parameters(): p.grad = 0.0"],
      ["# TODO ②: 경사하강법으로 모든 파라미터의 data를 갱신합니다.", "for p in model.parameters(): p.data -= lr * p.grad"],
    ],
    "gradcheck-code": [
      [
        "num = 0.0  # TODO: p.data를 original ± h로 바꿔 total_loss(model)[0].data를 두 번 계산해 중심차분을 구합니다.",
        "p.data = original + h; lp = total_loss(model)[0].data; p.data = original - h; lm = total_loss(model)[0].data; num = (lp - lm) / (2 * h)",
      ],
    ],
  },
  "cnn-ablation": {
    "ablation-code": [
      ['# "Dropout 제거": dict(dropout=0.0),', '"Dropout 제거": dict(dropout=0.0),'],
      ['# "데이터 증강 제거": dict(augment=False),', '"데이터 증강 제거": dict(augment=False),'],
    ],
    "conv-code": [["return 0  # TODO: 본문의 출력 크기 공식을 직접 써 넣습니다. (정수 나눗셈은 //)", "return (n + 2 * p - k) // s + 1"]],
  },
  "mini-gpt-block": {
    "mha-code": [
      [
        "scores = np.zeros((n_heads, T, T))          # TODO: Qh와 Kh로 점수를 계산하고, scale=True면 √d_k로 나눕니다. shape: ?",
        "scores = Qh @ Kh.transpose(0, 2, 1) / (np.sqrt(d_k) if scale else 1.0)",
      ],
    ],
    "verify-code": [
      [
        "pass\n    return concat @ Wo",
        "s = np.array([Q[i, c0:c0 + d_k] @ K[j, c0:c0 + d_k] / np.sqrt(d_k) for j in range(i + 1)]); a = np.exp(s - s.max()); a /= a.sum(); concat[i, c0:c0 + d_k] = a @ V[:i + 1, c0:c0 + d_k]\n    return concat @ Wo",
      ],
    ],
    "example-code": [["# TODO: 직접 고른 Query를 하나 이상 추가합니다.", '"먹었다의 Key와 같은 Query": [1, 1, 0, -1],']],
  },
  "llm-anatomy": {
    "decoding-code": [["q = p  # TODO: 필터 flt를 적용합니다.", "q = flt(p)"]],
    "scaling-code": [
      ["N = 0.0  # TODO", "N = (C / 120) ** 0.5"],
      ["D = 0.0  # TODO", "D = 20 * N"],
    ],
  },
  "rag-qa-bot": {
    "hybrid-code": [
      [
        "        # TODO: char와 word를 각각 순위(1부터)로 바꿔, 점수가 0보다 큰 조각에만 1 / (self.rrf_k + 순위)를 더합니다.",
        [
          "        for s in (char, word):",
          '            rank = np.argsort(np.argsort(-s, kind="stable"), kind="stable") + 1',
          "            fused += np.where(s > 0, 1 / (self.rrf_k + rank), 0)",
        ].join("\n"),
      ],
    ],
    "golden-code": [
      [
        "# TODO: 나머지 17문항을 추가합니다. (쉬운 질문 10개, 어려운 질문 10개, 자료에 없는 질문 3개 이상)",
        [
          ["perplexity는 무엇을 재는 지표인가?", "llm-training", "perplexity", "easy"],
          ["LoRA는 어떻게 학습 파라미터를 줄이나?", "llm-training", "LoRA", "easy"],
          ["합성곱 층은 무엇을 학습하나?", "cnn-rnn", "합성곱", "easy"],
          ["잔차 연결은 왜 쓰나?", "deep-training", "잔차 연결", "easy"],
          ["역전파는 무엇을 계산하나?", "neural-networks", "역전파", "easy"],
          ["과적합이란 무엇인가?", "generalization", "과적합", "easy"],
          ["Recall@k는 무엇을 재나?", "llm-systems", "Recall@k", "easy"],
          ["사람 승인은 언제 필요한가?", "llm-agents-ops", "사람 승인", "easy"],
          ["데이터 드리프트란 무엇인가?", "llm-agents-ops", "드리프트", "easy"],
          ["학습률이 너무 크면 경사하강법은 어떻게 되나?", "calculus-optimization", "학습률", "hard"],
          ["배치를 키우면 처리량과 지연시간은 어떻게 변하나?", "llm-agents-ops", "처리량", "hard"],
          ["self-attention이 RNN보다 병렬화에 유리한 이유는?", "transformers", "self-attention", "hard"],
          ["CNN에서 과적합을 줄이는 방법 두 가지는?", "cnn-rnn", "과적합", "hard"],
          ["LoRA와 양자화를 함께 쓰면 무엇이 좋아지나?", "llm-training", "LoRA", "hard"],
          ["깊은 신경망의 역전파에서 기울기가 작아지는 이유는?", "neural-networks", "역전파", "hard"],
          ["다음 오프라인 모임 장소는 어디인가?", null, null, "hard"],
          ["동아리 회비는 얼마인가?", null, null, "hard"],
        ]
          .map(([q, src, ev, lv]) =>
            src ? `dict(q="${q}", source="${src}", evidence="${ev}", answer="${ev}", level="${lv}"),` : `dict(q="${q}", source=None, evidence=None, answer=None, level="${lv}"),`,
          )
          .join("\n    "),
      ],
    ],
    "scenario-code": [
      [
        "# TODO: 질문을 두 개 더 추가합니다.",
        '"과적합을 줄이려면 어떻게 해야 하나요?",\n    "RAG에서 청크 크기는 어떻게 정하나요?",',
      ],
      ["after = RAG(docs, chunk_size=500)   # TODO: 개선한 설정으로 바꿉니다.", "after = RAG(docs, chunk_size=300)"],
    ],
  },
  "capstone": {
    "code-experiment": [
      [
        "# 기준 모델(baseline)과 제안 방법을 같은 조건에서 비교합니다.",
        [
          "from sklearn.datasets import load_digits",
          "from sklearn.model_selection import train_test_split",
          "from sklearn.dummy import DummyClassifier",
          "from sklearn.linear_model import LogisticRegression",
          "X, y = load_digits(return_X_y=True)",
          "results = {'baseline': [], '로지스틱 회귀': []}",
          "for s in range(3):",
          "    Xtr, Xte, ytr, yte = train_test_split(X / 16.0, y, test_size=0.3, random_state=SEED + s)",
          "    results['baseline'].append(DummyClassifier().fit(Xtr, ytr).score(Xte, yte))",
          "    results['로지스틱 회귀'].append(LogisticRegression(max_iter=500).fit(Xtr, ytr).score(Xte, yte))",
          "print({k: (round(float(np.mean(v)), 3), round(float(np.std(v, ddof=1)), 3)) for k, v in results.items()})",
        ].join("\n"),
      ],
    ],
  },
  "git-workflow-repro": {
    "guard-code": [
      [
        "    # TODO: 각 파일 경로를 비밀 파일 → ignore_patterns → 안전 파일 순서로 분류합니다.",
        `    for path in files:
        name = PurePosixPath(path).name
        if name in SECRET_NAMES or name.endswith(".pem"):
            blocked_secrets.append(path)
            continue
        is_ignored = any(
            (path.startswith(p) if p.endswith("/") else (fnmatch.fnmatch(path, p) or fnmatch.fnmatch(name, p)))
            for p in ignore_patterns
        )
        if is_ignored:
            ignored.append(path)
        else:
            safe_to_stage.append(path)`,
      ],
    ],
    "conflict-code": [
      [
        "    # TODO: 충돌 표시를 파싱해 strategy에 맞는 줄만 out에 남기고 resolved_count를 셉니다.",
        `    mode = "normal"
    ours, theirs = [], []
    for line in text.splitlines():
        if line.startswith("<<<<<<<"):
            mode, ours, theirs = "ours", [], []
        elif line == "=======" and mode == "ours":
            mode = "theirs"
        elif line.startswith(">>>>>>>") and mode == "theirs":
            out.extend(ours if strategy == "ours" else theirs)
            resolved_count += 1
            mode = "normal"
        elif mode == "ours":
            ours.append(line)
        elif mode == "theirs":
            theirs.append(line)
        else:
            out.append(line)`,
      ],
    ],
    "repro-code": [
      [
        '    # TODO: 코드 셀의 execution_count가 [1, 2, ..., k]인지 확인하고 metadata_ok와 ready_to_share를 계산합니다.\n    return {"ordered": False, "metadata_ok": False, "ready_to_share": False}',
        `    counts = [c.get("execution_count") for c in nb.get("cells", []) if c.get("cell_type") == "code"]
    ordered = bool(counts) and counts == list(range(1, len(counts) + 1))
    meta = nb.get("metadata_record", {})
    metadata_ok = (
        bool(nb.get("outputs_cleared", False))
        and bool(meta.get("commit"))
        and meta.get("seed") is not None
        and bool(meta.get("data_sha256"))
    )
    return {"ordered": ordered, "metadata_ok": metadata_ok, "ready_to_share": ordered and metadata_ok}`,
      ],
    ],
  },
  "dc-circuit-design": {
    "led-code": [
      [
        '    # TODO: r_ohm, power_w, recommended_watt를 계산합니다.\n    return {"r_ohm": 0.0, "power_w": 0.0, "recommended_watt": None}',
        `    v_r = v_supply - v_forward
    current_a = i_target_ma / 1000.0
    r_ohm = v_r / current_a
    power_w = v_r * current_a
    recommended = next((w for w in STANDARD_WATTS if w >= 2.0 * power_w - 1e-12), None)
    return {"r_ohm": r_ohm, "power_w": power_w, "recommended_watt": recommended}`,
      ],
    ],
    "divider-code": [
      [
        '    # TODO: v_unloaded, r2_eff, v_loaded, drop_pct를 계산합니다.\n    return {"v_unloaded": 0.0, "r2_eff": 0.0, "v_loaded": 0.0, "drop_pct": 0.0}',
        `    v_unloaded = v_in * r2 / (r1 + r2)
    r2_eff = (r2 * r_load) / (r2 + r_load)
    v_loaded = v_in * r2_eff / (r1 + r2_eff)
    drop_pct = 100.0 * (v_unloaded - v_loaded) / v_unloaded
    return {"v_unloaded": v_unloaded, "r2_eff": r2_eff, "v_loaded": v_loaded, "drop_pct": drop_pct}`,
      ],
    ],
    "rc-code": [
      [
        '    # TODO: tau_s, cutoff_hz, v_at_1tau, v_at_5tau를 계산합니다.\n    return {"tau_s": 0.0, "cutoff_hz": 0.0, "v_at_1tau": 0.0, "v_at_5tau": 0.0}',
        `    tau_s = r_ohm * c_farad
    cutoff_hz = 1.0 / (2.0 * math.pi * tau_s)
    v_at_1tau = v_supply * (1.0 - math.exp(-1.0))
    v_at_5tau = v_supply * (1.0 - math.exp(-5.0))
    return {"tau_s": tau_s, "cutoff_hz": cutoff_hz, "v_at_1tau": v_at_1tau, "v_at_5tau": v_at_5tau}`,
      ],
    ],
  },
  "embedded-sensor-rtos": {
    "mmio-code": [
      [
        "    # TODO: 마스크로 구간을 지운 뒤 새 값을 OR해 32비트로 마스킹합니다.\n    return 0",
        `    mask = ((1 << width) - 1) << shift
    return ((reg & ~mask) | ((val << shift) & mask)) & 0xFFFFFFFF`,
      ],
      [
        "    # TODO: pending & ~clear_mask를 반환합니다.\n    return 0",
        "    return pending & ~clear_mask",
      ],
    ],
    "sensor-code": [
      [
        "    # TODO: 초기값 0xFF에서 바이트별 8비트 시프트·XOR 계산을 작성합니다.\n    return 0",
        `    crc = 0xFF
    for b in data:
        crc ^= b
        for _ in range(8):
            crc = ((crc << 1) ^ 0x31) & 0xFF if (crc & 0x80) else (crc << 1) & 0xFF
    return crc`,
      ],
      [
        '    # TODO: CRC 통과 샘플을 모으고 dropped 개수와 filtered 리스트를 반환합니다.\n    return {"filtered": [], "dropped": 0}',
        `    valid = []
    dropped = 0
    for msb, lsb, rx_crc in frames:
        if crc8_sht3x([msb, lsb]) == rx_crc:
            valid.append((msb << 8) | lsb)
        else:
            dropped += 1
    if not valid:
        return {"filtered": [], "dropped": dropped}
    acc = valid[0] << shift
    half = 1 << (shift - 1)
    filtered = [valid[0]]
    for x in valid[1:]:
        acc = acc - (acc >> shift) + x
        filtered.append((acc + half) >> shift)
    return {"filtered": filtered, "dropped": dropped}`,
      ],
    ],
    "rta-code": [
      [
        "    # TODO: 각 태스크의 R을 고정점 반복으로 구하고 nxt > d를 먼저 검사합니다.\n    return results",
        `    for i, (name, t, c, d, b) in enumerate(tasks):
        r = c + b
        while True:
            interference = sum(math.ceil(r / tasks[j][1]) * tasks[j][2] for j in range(i))
            nxt = c + b + interference
            if nxt > d:
                results.append((name, nxt, False))
                break
            if nxt == r:
                results.append((name, r, True))
                break
            r = nxt
    return results`,
      ],
      [
        '    # TODO: 비트 마스크 조건을 작성합니다.\n    return "WAIT_RESET"',
        '    return "KICK" if (checkin_mask & required_mask) == required_mask else "WAIT_RESET"',
      ],
    ],
  },
  "llm-agent-eval": {
    "guard-code": [
      [
        '    # TODO: 최소 권한 → 스키마 검증 → irreversible 출처(fail-closed)·승인 정책 순으로 검사합니다.\n    return {"decision": "DENY", "reason": "todo"}',
        `    if tool not in allowed:
        return {"decision": "DENY", "reason": "unauthorized"}
    rules = schema.get(tool, {})
    if any(k not in rules for k in args):
        return {"decision": "DENY", "reason": "invalid_args"}
    for name, rule in rules.items():
        if name not in args:
            if rule.get("required"):
                return {"decision": "DENY", "reason": "invalid_args"}
            continue
        v = args[name]
        if type(v) is not rule["type"]:
            return {"decision": "DENY", "reason": "invalid_args"}
        if "min" in rule and v < rule["min"]:
            return {"decision": "DENY", "reason": "invalid_args"}
        if "max" in rule and v > rule["max"]:
            return {"decision": "DENY", "reason": "invalid_args"}
    if risk_map.get(tool) == "irreversible":
        trusted = set(trusted_sources)
        for k in args:
            src = set(arg_sources.get(k, set()))
            if not src or not (src <= trusted):
                return {"decision": "DENY", "reason": "untrusted_source"}
        return {"decision": "REQUIRE_APPROVAL", "reason": "human_approval"}
    return {"decision": "ALLOW", "reason": "ok"}`,
      ],
    ],
    "serving-code": [
      [
        '    # TODO: weights_gb, kv_gb, total_gb를 계산해 딕셔너리로 반환합니다.\n    return {"weights_gb": 0.0, "kv_gb": 0.0, "total_gb": 0.0}',
        `    weights_gb = float(n_params_b) * float(weight_bytes)
    kv_gb = 2.0 * n_layers * n_kv_heads * head_dim * seq_len * batch_size * kv_bytes / 1e9
    return {"weights_gb": weights_gb, "kv_gb": kv_gb, "total_gb": weights_gb + kv_gb}`,
      ],
      [
        "    # TODO: 프롬프트 캐싱 할인을 반영한 월간 비용(달러)을 계산해 반환합니다.\n    return 0.0",
        `    eff_in_price = p_in_per_m * ((1.0 - cache_hit_ratio) + cache_hit_ratio * (1.0 - cache_discount))
    per_call = (in_tokens * eff_in_price + out_tokens * p_out_per_m) / 1e6
    return float(per_call * daily_calls * days)`,
      ],
    ],
    "eval-code": [
      [
        '    # TODO: 스텝 한도, 허용 도구, 인용 번호([k]) 유효성, 오류 복구 여부를 점검합니다.\n    return {"passed": False, "violations": ["todo"], "recovered_from_error": False}',
        `    steps = trace.get("steps", [])
    answer = trace.get("final_answer", "")
    violations = []
    if len(steps) > max_steps:
        violations.append("max_steps_exceeded")
    if any(s.get("tool") not in allowed_tools for s in steps):
        violations.append("unauthorized_tool")
    cites = [int(m) for m in re.findall(r"\\[(\\d+)\\]", answer)]
    if not cites:
        violations.append("missing_citation")
    elif any(c not in valid_doc_ids for c in cites):
        violations.append("invalid_citation")
    had_err = any(not s.get("ok", False) for s in steps)
    recovered = bool(had_err and steps and steps[-1].get("ok", False))
    return {"passed": len(violations) == 0, "violations": violations, "recovered_from_error": recovered}`,
      ],
    ],
  },
  "mini-os-simulator": {
    "cpu-code": [
      [
        "    # TODO: 도착한 작업을 queue에 추가하고, 맨 앞 작업을 최대 q만큼\n    # 실행하는 과정을 반복합니다.",
        `    while incoming or queue:
        if not queue:
            now = max(now, jobs[incoming[0]][0])
        while incoming and jobs[incoming[0]][0] <= now:
            queue.append(incoming.popleft())
        name = queue.popleft()
        if last not in (None, name):
            now += switch
        run = min(q, left[name])
        slices.append((name, now, now + run))
        now, left[name], last = now + run, left[name] - run, name
        while incoming and jobs[incoming[0]][0] <= now:
            queue.append(incoming.popleft())
        if left[name]:
            queue.append(name)`,
      ],
      [
        "    # TODO: 작업마다 처음 시작한 시각과 마지막으로 끝난 시각을\n    # 구해 세 지표를 계산합니다.\n    return {\"turnaround\": 0.0, \"response\": 0.0, \"cpu\": 0.0}",
        `    first, last = {}, {}
    for name, start, end in slices:
        first.setdefault(name, start)
        last[name] = end
    return {
        "turnaround": sum(last[n] - jobs[n][0] for n in jobs) / len(jobs),
        "response": sum(first[n] - jobs[n][0] for n in jobs) / len(jobs),
        "cpu": sum(burst for _arrival, burst in jobs.values()) / slices[-1][2],
    }`,
      ],
    ],
    "memory-code": [
      [
        "        # TODO: 적중과 폴트를 처리해 프레임 번호를 구하고, 페이지를\n        # self.table의 맨 뒤에 둡니다.\n        frame = 0",
        `        key = (pid, page)
        if key in self.table:
            frame = self.table.pop(key)
        else:
            self.faults += 1
            if self.free:
                frame = self.free.pop(0)
            else:
                victim = next(iter(self.table))
                frame = self.table.pop(victim)
                if victim in self.dirty:
                    self.dirty.discard(victim)
                    self.writebacks += 1
        self.table[key] = frame
        if write:
            self.dirty.add(key)`,
      ],
      [
        "        # TODO: 이 프로세스의 페이지를 self.table과 self.dirty에서\n        # 지우고, 프레임을 self.free에 추가합니다.\n        pass",
        `        for key in [k for k in self.table if k[0] == pid]:
            self.free.append(self.table.pop(key))
            self.dirty.discard(key)`,
      ],
    ],
    "fs-code": [
      [
        "        # TODO: 빈 블록의 수를 확인하고,\n        # 새 블록에 쓴 뒤 inode를 만들거나 수정합니다.\n        pass",
        `        pieces = [text[i:i + self.block_size] for i in range(0, len(text), self.block_size)]
        if len(pieces) > self.free():
            raise OSError("빈 블록이 모자랍니다")
        blocks = [i for i, content in enumerate(self.data) if content is None][:len(pieces)]
        for block, piece in zip(blocks, pieces):
            self.data[block] = piece
        if name in self.names:
            node = self.inodes[self.names[name]]
            for block in node["blocks"]:
                self.data[block] = None
            node["size"], node["blocks"] = len(text), blocks
        else:
            self.names[name] = self.next_inode
            self.inodes[self.next_inode] = {"size": len(text), "links": 1, "blocks": blocks}
            self.next_inode += 1`,
      ],
      [
        "        # TODO: 읽을 범위가 포함된 블록만 읽어 이어 붙인 뒤,\n        # 필요한 부분만 잘라 반환합니다.\n        return \"\"",
        `        node = self.inodes[self.names[name]]
        end = node["size"] if length is None else min(node["size"], offset + length)
        if offset >= end:
            return ""
        first, last = offset // self.block_size, (end - 1) // self.block_size
        blocks = node["blocks"][first:last + 1]
        self.reads += len(blocks)
        start = offset % self.block_size
        return "".join(self.data[b] for b in blocks)[start:start + end - offset]`,
      ],
      [
        "        # TODO: old와 같은 inode를 가리키는 이름 new를\n        # 추가하고, 링크 수를 늘립니다.\n        pass",
        `        self.names[new] = self.names[old]
        self.inodes[self.names[old]]["links"] += 1`,
      ],
      [
        "        # TODO: 이름을 지우고 링크 수를 줄입니다. 링크 수가 0이면 블록을\n        # 비우고 inode를 지웁니다.\n        pass",
        `        number = self.names.pop(name)
        node = self.inodes[number]
        node["links"] -= 1
        if node["links"] == 0:
            for block in node["blocks"]:
                self.data[block] = None
            del self.inodes[number]`,
      ],
    ],
    "system-code": [
      [
        "    # TODO: 실행 구간마다 주소에 접근하고,\n    # 끝난 프로그램의 프레임을 반납한 뒤 폴트 수를 파일에 저장합니다.",
        `    jobs = {name: (arrival, len(refs)) for name, (arrival, refs) in programs.items()}
    for name, start, end in round_robin(jobs, q):
        refs, before = programs[name][1], memory.faults
        for address in refs[done[name]: done[name] + end - start]:
            memory.access(name, address)
        done[name] += end - start
        faults[name] += memory.faults - before
        if done[name] == len(refs):
            memory.release(name)
            files.write(name + ".log", f"faults={faults[name]}")`,
      ],
    ],
  },
  "gate-level-multiplier": {
    "gates-code": [
      ["    # TODO: 게이트 다섯 개로 합과 자리올림을 구합니다.\n    return 0, 0", `    h = XOR(a, b)
    return XOR(h, c), OR(AND(a, b), AND(h, c))`],
      ["    # TODO: 낮은 자리부터 전가산기를 차례로 연결합니다.", `    for x, y in zip(a, b):
        s, carry = full_adder(x, y, carry)
        total.append(s)`],
      ["    # TODO: 비트마다 d0과 d1 가운데 하나를 고릅니다.\n    return list(d0)", `    n = NOT(s)
    return [OR(AND(x, n), AND(y, s)) for x, y in zip(d0, d1)]`],
    ],
    "datapath-code": [
      ["        # TODO: 지금 확인할 승수의 비트를 반환합니다.\n        return 0", "        return self.p[0]"],
      ["        # TODO: count가 7이면 1을 반환합니다.\n        return 0", "        return AND(AND(self.count[0], self.count[1]), self.count[2])"],
      ["        # TODO: 레지스터 세 개의 다음 값을 구한 뒤 함께 저장합니다.\n        pass", `        total, carry = ripple_add(self.p[8:16], self.m)
        p = mux2_word(self.p, self.p[:8] + total + [carry], add)
        p = mux2_word(p, p[1:] + [0], shift)
        p = mux2_word(p, bits(b, 8) + [0] * 9, load)
        up, _ = ripple_add(self.count, [1, 0, 0, 0])
        count = mux2_word(mux2_word(self.count, up, shift), [0] * 4, load)
        m = mux2_word(self.m, bits(a, 8), load)
        self.p, self.count, self.m = p, count, m`],
    ],
    "control-code": [
      ["    # TODO: 상태표에 따라 (다음 상태, load, add, shift)를\n    # 반환합니다.\n    return state, 0, 0, 0", `    if state == "대기":
        return ("덧셈" if start else "대기"), start, 0, 0
    if state == "덧셈":
        return "이동", 0, q0, 0
    if state == "이동":
        return ("완료" if last else "덧셈"), 0, 0, 1
    return "대기", 0, 0, 0`],
      ["        # TODO: 제어 신호를 구해 데이터패스에 전달하고 상태를 바꿉니다.\n        pass", `        following, load, add, shift = self.controller(self.state, start, self.data.q0(), self.data.last())
        self.data.tick(load, add, shift, a, b)
        self.state = following`],
      ["    # TODO: start를 1로 하여 시작하고, 완료될 때까지 반복합니다.\n    return 0, 0", `    unit.tick(1, a, b)
    clocks = 1
    while unit.state != "완료":
        unit.tick(0, 0, 0)
        clocks += 1
    return number(unit.data.p[:16]), clocks`],
    ],
    "speed-code": [
      ["    # TODO: 덧셈과 이동을 한 클록에 처리하는 상태표를 작성합니다.\n    return state, 0, 0, 0", `    if state == "대기":
        return ("계산" if start else "대기"), start, 0, 0
    if state == "계산":
        return ("완료" if last else "계산"), 0, q0, 1
    return "대기", 0, 0, 0`],
      ["    # TODO: 최장 경로의 지연을 모두 더합니다.\n    return 0.0", "    return round(0.5 + 7 + 4 * (width - 1) + 3 * 4 + 0.6, 1)"],
    ],
  },
  "riscv-performance-simulator": {
    "decode-code": [
      ["    # TODO: 하위 bits비트를 2의 보수로 읽습니다.\n    return value", `    value &= (1 << bits) - 1
    return value - (1 << bits) if value >> (bits - 1) else value`],
      ["    # TODO: 나머지 네 형식의 즉시값을 구합니다.\n    return 0", `    if form == "S":
        return signed((word >> 25) << 5 | word >> 7 & 0x1F, 12)
    if form == "B":
        high = (word >> 31) << 12 | (word >> 7 & 1) << 11
        low = (word >> 25 & 0x3F) << 5 | (word >> 8 & 0xF) << 1
        return signed(high | low, 13)
    if form == "U":
        return signed((word >> 12) << 12, 32)
    high = (word >> 31) << 20 | (word >> 12 & 0xFF) << 12
    low = (word >> 20 & 1) << 11 | (word >> 21 & 0x3FF) << 1
    return signed(high | low, 21)`],
      [`    # TODO: 이름을 찾고, 형식에 있는 필드의 값을 구합니다.
    return {"op": form, "rd": None, "rs1": None,
            "rs2": None, "imm": None}`, `    funct3 = 0 if form in "UJ" else word >> 12 & 7
    funct7 = word >> 25 if form == "R" else 0
    return {
        "op": NAMES[word & 0x7F, funct3, funct7],
        "rd": None if form in "SB" else word >> 7 & 31,
        "rs1": None if form in "UJ" else word >> 15 & 31,
        "rs2": word >> 20 & 31 if form in "RSB" else None,
        "imm": None if form == "R" else immediate(word, form),
    }`],
    ],
    "execute-code": [
      ["    # TODO: op의 계산을 하고, 결과를 32비트 부호 있는\n    # 정수로 바꿉니다.\n    return 0", `    if op in ("add", "addi"):
        value = a + b
    elif op == "sub":
        value = a - b
    elif op == "mul":
        value = a * b
    elif op == "slt":
        value = int(a < b)
    elif op == "slli":
        value = a << b
    elif op == "xor":
        value = a ^ b
    elif op == "or":
        value = a | b
    else:
        value = a & b
    return signed(value, 32)`],
      ["    # TODO: 분기의 조건이 참인지 판정합니다.\n    return False", `    return {"beq": a == b, "bne": a != b, "blt": a < b, "bge": a >= b}[op]`],
      ["        # TODO: op에 따라 레지스터, 메모리, following을 바꾸고\n        # address와 taken을 기록합니다.", `        op, imm, value = record["op"], record["imm"], None
        a = x[record["rs1"]] if record["rs1"] is not None else 0
        b = x[record["rs2"]] if record["rs2"] is not None else imm
        if op == "lw":
            record["address"] = a + imm
            value = memory.get(a + imm, 0)
        elif op == "sw":
            record["address"] = a + imm
            memory[a + imm] = b
        elif op in ("beq", "bne", "blt", "bge"):
            if moves(op, a, b):
                record["taken"], following = True, pc + imm
        elif op in ("jal", "jalr"):
            record["taken"], value = True, pc + 4
            following = (pc if op == "jal" else a) + imm
        elif op == "lui":
            value = imm
        else:
            value = calculate(op, a, b)
        if value is not None and record["rd"] != 0:
            x[record["rd"]] = value`],
    ],
    "pipeline-code": [
      ["    # TODO: 표에 따라 1, 2, 3 가운데 하나를 반환합니다.\n    return 1", `    if not forwarding:
        return 3
    return 2 if op == "lw" else 1`],
      ["        # TODO: EX를 정하고 정지한 클록과 잃은 클록을 셉니다.\n        ex = start", `        ex = start
        for source in (record["rs1"], record["rs2"]):
            ex = max(ex, ready.get(source, 0))
        stalls += ex - start
        if record["rd"]:
            ready[record["rd"]] = ex + ready_after(record["op"], forwarding)
        if record["taken"]:
            ex, lost = ex + 2, lost + 2`],
    ],
    "report-code": [
      ["    # TODO: 접근한 주소마다 블록의 번호와 집합을 구해\n    # 적중했는지 확인합니다.", `    for record in trace:
        if record["address"] is None:
            continue
        number = record["address"] // block
        lines = cache[number % sets]
        if number in lines:
            lines.remove(number)
        else:
            misses += 1
            if len(lines) == ways:
                lines.pop(0)
        lines.append(number)`],
      [`    # TODO: 캐시 실패를 더해 네 값을 계산합니다.
    return {"misses": 0, "clocks": clocks,
            "cpi": 0.0, "time": 0.0}`, `    misses = cache_misses(trace, design["sets"], design["ways"], design["block"])
    clocks += misses * design["penalty"]
    return {"misses": misses, "clocks": clocks,
            "cpi": clocks / len(trace), "time": clocks / design["mhz"]}`],
    ],
  },
  "html-css-event-page": {
    "page-html": [
      [`<!-- TODO: div를 의미에 맞는 요소로 바꾸고, 세 구역으로
     이동하는 메뉴를 추가합니다. -->
<div class="site-header">
  <span class="brand">예제 도서관</span>
</div>

<div class="page">
  <div id="about">
    <div>겨울 책 축제</div>`, `<header class="site-header">
  <span class="brand">예제 도서관</span>
  <nav aria-label="이 페이지">
    <ul>
      <li><a href="#about">소개</a></li>
      <li><a href="#schedule">시간표</a></li>
      <li><a href="#apply">신청</a></li>
    </ul>
  </nav>
</header>

<main class="page">
  <section id="about">
    <h1>겨울 책 축제</h1>`],
      [`    <!-- TODO: 대체 텍스트와 크기를 지정합니다. 그림에는 책장에 꽂힌
         책이 그려져 있습니다. -->
    <img src=`, `    <img alt="책장에 꽂힌 여러 색의 책" width="640" height="240" src=`],
      [`    <!-- TODO: 날짜, 장소, 요금을 이름과 값의 목록(dl)으로 작성합니다. -->
  </div>

  <div id="schedule">
    <div>시간표</div>
    <!-- TODO: class가 scroll인 div를
         추가하고 그 안에 표를 작성합니다. -->
  </div>

  <div id="apply">
    <div>참가 신청</div>
    <!-- TODO: id가 apply-form인 신청 폼을 작성합니다. -->
  </div>
</div>

<div class="site-footer">문의: library@example.com</div>`, `    <dl class="facts">
      <dt>날짜</dt>
      <dd><time datetime="2027-01-16">2027년 1월 16일(토)</time>, <time datetime="2027-01-17">17일(일)</time></dd>
      <dt>장소</dt>
      <dd>본관 3층</dd>
      <dt>요금</dt>
      <dd>무료</dd>
    </dl>
  </section>

  <section id="schedule">
    <h2>시간표</h2>
    <div class="scroll" tabindex="0" role="region" aria-label="행사 시간표">
      <table>
        <caption>이틀 동안 열리는 행사</caption>
        <thead>
          <tr><th scope="col">시간</th><th scope="col">16일(토)</th><th scope="col">17일(일)</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">10:00</th><td>여는 말</td><td>책 만들기</td></tr>
          <tr><th scope="row">14:00</th><td>작가와의 만남</td><td>낭독회</td></tr>
          <tr><th scope="row">16:00</th><td colspan="2">헌책 장터</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section id="apply">
    <h2>참가 신청</h2>
    <form id="apply-form">
      <div class="field">
        <label for="name">이름</label>
        <input id="name" name="name" autocomplete="name" required>
      </div>
      <div class="field">
        <label for="email">이메일</label>
        <input id="email" type="email" name="email" autocomplete="email" required aria-describedby="email-error">
        <p class="error" id="email-error">hana@example.com처럼 적으십시오.</p>
      </div>
      <fieldset>
        <legend>참가할 날</legend>
        <label><input type="radio" name="day" value="16" required> 16일(토)</label>
        <label><input type="radio" name="day" value="17"> 17일(일)</label>
      </fieldset>
      <div class="field">
        <label for="people">인원</label>
        <input id="people" type="number" name="people" min="1" max="4" value="1">
      </div>
      <div class="field">
        <label for="memo">남길 말(선택)</label>
        <textarea id="memo" name="memo" maxlength="200" rows="3"></textarea>
      </div>
      <button type="submit">신청하기</button>
    </form>
  </section>
</main>

<footer class="site-footer">문의: library@example.com</footer>`],
    ],
    "theme-css": [
      [`/* TODO: 색을 저장하는 변수를 네 개 이상 만듭니다. */
:root {
}`, `:root {
  --bg: #ffffff;
  --soft: #f1f5f9;
  --text: #0f172a;
  --muted: #475569;
  --line: #cbd5e1;
  --accent: #1e3a8a;
  --on-accent: #ffffff;
  --error: #b91c1c;
}`],
      ["/* TODO: 글꼴, 소개 문단의 글자 크기와 줄 높이,\n   제목의 글자 크기를 정합니다. */", `body { font-family: system-ui, sans-serif; font-size: 1.0625rem; line-height: 1.6; }
h1 { font-size: clamp(1.75rem, 1rem + 3vw, 2.75rem); line-height: 1.25; margin: 0 0 1rem; }
h2 { font-size: 1.375rem; line-height: 1.3; margin: 0 0 0.75rem; }
#about p { max-width: 40em; margin: 0 0 1rem; }
button, input, textarea { font: inherit; }`],
      ["/* TODO: 배경, 텍스트, 링크, 버튼, 표의 색을 변수로 지정합니다. */", `body { background: var(--bg); color: var(--text); }
.site-header { background: var(--accent); color: var(--on-accent); }
.site-header a { color: inherit; }
.brand { font-weight: 700; }
dt, caption { color: var(--muted); }
th, td { border-bottom: 1px solid var(--line); }
thead th { background: var(--soft); }
input, textarea { border: 1px solid var(--muted); border-radius: 0.375rem; background: var(--bg); color: inherit; }
#apply-form button { border: 0; border-radius: 0.375rem; background: var(--accent); color: var(--on-accent); font-weight: 700; cursor: pointer; }
.site-footer { background: var(--soft); color: var(--muted); }`],
    ],
    "layout-css": [
      ["/* TODO: 머리말을 화면 위쪽에 고정하고, 이름과 메뉴를 양쪽 끝에 놓습니다. */", `.site-header { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; }
.site-header ul { display: flex; flex-wrap: wrap; gap: 1rem; margin: 0; padding: 0; list-style: none; }
section { scroll-margin-top: 5rem; }`],
      ["/* TODO: 세 구역을 한 열로 배치하고, 너비 900px부터 두 열로 바꿉니다. */", `.page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; max-width: 1100px; margin: 0 auto; padding: 1.5rem 1rem; overflow-wrap: anywhere; }

@media (min-width: 900px) {
  .page { grid-template: "about apply" auto "schedule apply" 1fr / minmax(0, 1fr) 320px; }
  #about { grid-area: about; }
  #schedule { grid-area: schedule; }
  #apply { grid-area: apply; position: sticky; top: 5rem; align-self: start; }
}

.site-footer { padding: 1.5rem 1rem; overflow-wrap: anywhere; }`],
      ["/* TODO: 그림, 행사 정보, 시간표를 배치합니다. */", `#about img { display: block; max-width: 100%; height: auto; }
.facts { display: grid; grid-template-columns: auto 1fr; gap: 0.25rem 1rem; margin: 1rem 0 0; }
.facts dd { margin: 0; }
.facts dt { white-space: nowrap; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
caption { padding-bottom: 0.5rem; text-align: left; }
th, td { padding: 0.5rem 0.75rem; text-align: left; white-space: nowrap; }`],
      ["/* TODO: 폼의 레이블, 입력 칸, 버튼을 배치합니다. */", `.field { display: grid; gap: 0.25rem; margin-bottom: 1rem; }
#apply-form input:not([type="radio"]), textarea, #apply-form button { width: 100%; min-height: 44px; padding: 0.5rem 0.75rem; }
fieldset { min-width: 0; margin: 0 0 1rem; padding: 0; border: 0; }
fieldset label { display: inline-block; margin-right: 1rem; }`],
    ],
    "states-css": [
      ["/* TODO: 마우스 포인터를 올렸을 때, 초점을 받았을 때,\n   잘못 입력했을 때의 모양을 정합니다. */", `.site-header a { text-decoration: none; }
.site-header a:hover { text-decoration: underline; }
a:focus-visible, button:focus-visible, input:focus-visible, textarea:focus-visible, .scroll:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
.error { display: none; margin: 0; color: var(--error); }
.field:has(:user-invalid) .error { display: block; }
.field :user-invalid { border-color: var(--error); }`],
      ["/* TODO: 움직임을 추가하고,\n   동작 줄이기를 설정한 사용자에게는 적용하지 않습니다. */", `@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
  #apply-form button { transition: transform 150ms ease-out; }
  #apply-form button:hover { transform: translateY(-2px); }
}
#apply-form button:hover { text-decoration: underline; }`],
    ],
  },
  "js-markdown-converter": {
    "inline-code": [
      ["function escapeHtml(text) {\n  // TODO: 다섯 문자를 정해진 문자열로 바꾼 결과를 반환합니다.\n  return text;\n}", `const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ESCAPES[c]);`],
      ["  // TODO: 허용한 종류의 주소이면 그대로 반환하고, 아니면 null을 반환합니다.\n  return address;", `  try {
    const { protocol } = new URL(address, "https://example.com/");
    return ["https:", "http:", "mailto:"].includes(protocol) ? address : null;
  } catch {
    return null;
  }`],
      ["function parseInline(text) {\n  // TODO: 표시를 찾아 노드의 배열로 바꿉니다. 안쪽 텍스트는\n  // parseInline을 다시 호출합니다.\n  return [{ type: \"text\", text }];\n}", `const MARKS = /\`([^\`]+)\`|\\*\\*([^\\s*](?:.*?\\S)?)\\*\\*|\\*([^\\s*](?:.*?[^\\s*])?)\\*|\\[([^\\]]+)\\]\\(([^()\\s]+)\\)/g;

function parseInline(text) {
  const nodes = [];
  let from = 0;
  const addText = (to) => {
    if (to > from) nodes.push({ type: "text", text: text.slice(from, to) });
  };
  for (const found of text.matchAll(MARKS)) {
    const [all, code, strong, em, label, href] = found;
    addText(found.index);
    if (code !== undefined) nodes.push({ type: "code", text: code });
    else if (strong !== undefined) nodes.push({ type: "strong", children: parseInline(strong) });
    else if (em !== undefined) nodes.push({ type: "em", children: parseInline(em) });
    else nodes.push({ type: "link", href, children: parseInline(label) });
    from = found.index + all.length;
  }
  addText(text.length);
  return nodes;
}`],
      ["  // TODO: 노드의 type에 맞는 HTML을 만들어 문자열 하나로 연결합니다.\n  return \"\";", `  return nodes.map((node) => {
    if (node.type === "text") return escapeHtml(node.text);
    if (node.type === "code") return \`<code>\${escapeHtml(node.text)}</code>\`;
    const inside = inlineHtml(node.children);
    if (node.type !== "link") return \`<\${node.type}>\${inside}</\${node.type}>\`;
    const href = safeHref(node.href);
    return href === null ? inside : \`<a href="\${escapeHtml(href)}">\${inside}</a>\`;
  }).join("");`],
      ["  // TODO: 표시의 기호를 뺀 텍스트만 문자열 하나로 연결합니다.\n  return \"\";", '  return nodes.map((node) => node.text ?? inlineText(node.children)).join("");'],
    ],
    "blocks-code": [
      ["function* readBlocks(source) {\n  // TODO: 문서를 줄로 나누고, 줄의 모양에 맞는 블록을\n  // 하나씩 yield로 내보냅니다.\n  yield { type: \"paragraph\", text: source };\n}", `const HEADING = /^(#{1,6})\\s+(.+)$/;
const BULLET = /^-\\s+(.+)$/;
const NUMBER = /^\\d+\\.\\s+(.+)$/;
const FENCE = /^\`\`\`(\\S*)\\s*$/;
const QUOTE = /^> ?/;
const OTHERS = [/^\\s*$/, HEADING, BULLET, NUMBER, FENCE, QUOTE];   // 문단을 끝내는 줄

function* readBlocks(source) {
  const lines = source.split(/\\r?\\n/);
  let at = 0;
  const takeWhile = (test) => {
    const from = at;
    while (at < lines.length && test(lines[at])) at++;
    return lines.slice(from, at);
  };

  while (at < lines.length) {
    const line = lines[at];
    const heading = HEADING.exec(line);
    const fence = FENCE.exec(line);
    const item = [BULLET, NUMBER].find((shape) => shape.test(line));
    if (line.trim() === "") at++;
    else if (heading) {
      at++;
      yield { type: "heading", level: heading[1].length, text: heading[2].trim() };
    } else if (item) {
      yield { type: "list", ordered: item === NUMBER, items: takeWhile((l) => item.test(l)).map((l) => item.exec(l)[1].trim()) };
    } else if (fence) {
      at++;
      const inside = takeWhile((l) => !/^\`\`\`\\s*$/.test(l));
      at++;
      yield { type: "code", lang: fence[1], text: inside.join("\\n") };
    } else if (QUOTE.test(line)) {
      const inside = takeWhile((l) => QUOTE.test(l)).map((l) => l.replace(QUOTE, ""));
      yield { type: "quote", blocks: [...readBlocks(inside.join("\\n"))] };
    } else {
      yield { type: "paragraph", text: takeWhile((l) => !OTHERS.some((shape) => shape.test(l))).map((l) => l.trim()).join(" ") };
    }
  }
}`],
    ],
    "render-code": [
      ["  // TODO: 이미 사용한 id를 기억하면서, 텍스트를 겹치지 않는 id로\n  // 바꾸는 함수를 반환합니다.\n  return (text) => text;", `  const used = new Set();
  return (text) => {
    const base = text.toLowerCase().replace(/[^\\p{L}\\p{N}\\s_-]/gu, "").trim().replace(/\\s+/g, "-") || "section";
    let name = base;
    for (let n = 2; used.has(name); n++) name = \`\${base}-\${n}\`;
    used.add(name);
    return name;
  };`],
      ["  // TODO: 제목마다 부모를 찾아 부모의 children에 추가합니다.\n  return [];", `  const root = { level: 0, children: [] };
  const parents = [root];
  for (const heading of headings) {
    const node = { ...heading, children: [] };
    while (parents.at(-1).level >= node.level) parents.pop();
    parents.at(-1).children.push(node);
    parents.push(node);
  }
  return root.children;`],
      ["  // TODO: 목록의 HTML을 만듭니다. children에 제목이 있으면\n  // tocHtml을 다시 호출합니다.\n  return \"\";", `  if (nodes.length === 0) return "";
  const items = nodes.map((node) => \`<li><a href="#\${escapeHtml(node.id)}">\${escapeHtml(node.text)}</a>\${tocHtml(node.children)}</li>\`);
  return \`<ul>\${items.join("")}</ul>\`;`],
      ["function convert(source) {\n  // TODO: 블록마다 HTML을 만들어 연결하고, 인용 밖의\n  // 제목을 모아 차례를 만듭니다.\n  return { html: \"\", toc: [] };\n}", `const RENDER = {
  heading: ({ level, text }, slug) => {
    const nodes = parseInline(text);
    return \`<h\${level} id="\${escapeHtml(slug(inlineText(nodes)))}">\${inlineHtml(nodes)}</h\${level}>\`;
  },
  paragraph: ({ text }) => \`<p>\${inlineHtml(parseInline(text))}</p>\`,
  list: ({ ordered, items }) => {
    const tag = ordered ? "ol" : "ul";
    return \`<\${tag}>\${items.map((item) => \`<li>\${inlineHtml(parseInline(item))}</li>\`).join("")}</\${tag}>\`;
  },
  code: ({ lang, text }) => \`<pre><code\${lang ? \` class="language-\${escapeHtml(lang)}"\` : ""}>\${escapeHtml(text)}</code></pre>\`,
  quote: ({ blocks }, slug) => \`<blockquote>\${blocks.map((b) => RENDER[b.type](b, slug)).join("")}</blockquote>\`,
};

function convert(source) {
  const slug = createSlugger();
  const parts = [];
  const headings = [];
  for (const block of readBlocks(source)) {
    let id = null;
    parts.push(RENDER[block.type](block, (text) => (id = slug(text))));
    if (block.type === "heading") headings.push({ level: block.level, text: inlineText(parseInline(block.text)), id });
  }
  return { html: parts.join("\\n"), toc: buildToc(headings) };
}`],
    ],
    "stats-code": [
      ["function readStats(source) {\n  // TODO: 표시의 기호를 뺀 텍스트에서 문자와 단어를\n  // 세어 { letters, words, minutes, top }을 반환합니다.\n  return null;\n}", `const plainText = (blocks) =>
  Array.from(blocks, (block) => {
    if (block.type === "code") return "";
    if (block.type === "quote") return plainText(block.blocks);
    return (block.items ?? [block.text]).map((text) => inlineText(parseInline(text))).join("\\n");
  }).join("\\n");

const split = (text, granularity) => Array.from(new Intl.Segmenter("ko", { granularity }).segment(text));

function readStats(source) {
  const text = plainText(readBlocks(source));
  const letters = split(text, "grapheme").filter(({ segment }) => segment.trim() !== "");
  const words = split(text, "word").filter(({ isWordLike }) => isWordLike).map(({ segment }) => segment.toLowerCase());
  const counts = new Map();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  const top = [...counts].filter(([word, n]) => word.length >= 2 && n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return { letters: letters.length, words: words.length, minutes: Math.ceil(letters.length / 500), top };
}`],
    ],
  },
  "web-todo-app": {
    "markup-html": [
      ["  <!-- TODO: 아래의 div를 h1으로 바꿉니다. -->\n  <div>할 일</div>", "  <h1>할 일</h1>"],
      [`  <!-- TODO: 바깥쪽 div는 form으로, 추가를 감싼 div는 제출 버튼으로
       바꿉니다. 입력 칸에는 화면에 보이는 label을 연결합니다. -->
  <div id="add-form" class="row">
    <input id="new-todo" type="text" maxlength="100" autocomplete="off">
    <div>추가</div>
  </div>`, `  <form id="add-form" class="row">
    <label for="new-todo">새 할 일</label>
    <input id="new-todo" type="text" maxlength="100" autocomplete="off">
    <button type="submit">추가</button>
  </form>`],
      ["  <!-- TODO: 버튼 묶음의 역할(role)과 이름(aria-label)을 추가합니다. -->\n  <div id=\"filters\" class=\"row\">", '  <div id="filters" class="row" role="group" aria-label="보기">'],
      ["  <!-- TODO: 텍스트가 바뀔 때마다 스크린 리더가 읽도록\n       역할(role)을 추가합니다. -->\n  <p id=\"summary\"></p>", '  <p id="summary" role="status"></p>'],
    ],
    "markup-css": [
      ["/* TODO: .row 안의 요소를 한 줄에 8px 간격으로 놓습니다.\n   너비가 부족하면 다음 줄로 넘깁니다. */", ".row { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }\n#add-form label { flex-basis: 100%; }"],
      ["/* TODO: 입력 칸(#new-todo)이 줄에서 남는 너비를 모두 차지하게 합니다. */", "#new-todo { flex: 1; min-width: 0; padding: 0 12px; }"],
      ["/* TODO: 모든 버튼의 높이를 44px 이상으로 합니다. */", 'button { min-height: 44px; padding: 0 16px; }\n[aria-pressed="true"] { font-weight: 700; }'],
      ["/* TODO: #todos의 li마다 삭제 버튼을 오른쪽 끝에 놓고, 긴 텍스트의 줄을\n   바꾸고, 끝낸 일에 취소선을 표시합니다. */", `#todos li { display: flex; gap: 8px; align-items: center; padding: 6px 0; }
#todos label { flex: 1; min-width: 0; overflow-wrap: anywhere; }
#todos button { flex: none; }
#todos .done span { text-decoration: line-through; }`],
    ],
    "state-code": [
      ["  // TODO: action.type에 따라 다음 상태를 만들어 반환합니다.\n  return state;", `  const { todos } = state;
  switch (action.type) {
    case "added": {
      const text = action.text.trim();
      return text === "" ? state : { ...state, todos: [...todos, { id: action.id, text, done: false }] };
    }
    case "toggled":
      return { ...state, todos: todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) };
    case "removed":
      return { ...state, todos: todos.filter((t) => t.id !== action.id) };
    case "filterChanged":
      return { ...state, filter: action.filter };
    case "loaded":
      return { ...state, todos: action.todos };
    default:
      throw new Error(\`모르는 동작: \${action.type}\`);
  }`],
      ["  // TODO: state.filter에 맞는 할 일만 담은 배열을 반환합니다.\n  return state.todos;", `  if (state.filter === "all") return state.todos;
  return state.todos.filter((t) => t.done === (state.filter === "done"));`],
      ["  // TODO: 전체 수와 남은 수를 세어 요약 문자열을 반환합니다.\n  return \"\";", `  const total = state.todos.length;
  const left = state.todos.filter((t) => !t.done).length;
  if (total === 0) return "";
  return left === 0 ? "모두 끝냈습니다." : \`전체 \${total}개 가운데 \${left}개 남았습니다.\`;`],
    ],
    "view-code": [
      ["  // TODO: 체크박스, 할 일의 텍스트, 삭제 버튼을 만들어 li에 추가합니다.", `  const label = document.createElement("label");
  const check = document.createElement("input");
  const span = document.createElement("span");
  const button = document.createElement("button");
  check.type = "checkbox";
  check.checked = todo.done;
  check.addEventListener("change", () => dispatch({ type: "toggled", id: todo.id }));
  span.textContent = todo.text;
  label.append(check, " ", span);
  button.type = "button";
  button.textContent = "삭제";
  button.setAttribute("aria-label", \`\${todo.text} 삭제\`);
  button.addEventListener("click", () => {
    dispatch({ type: "removed", id: todo.id });
    input.focus();
  });
  li.classList.toggle("done", todo.done);
  li.append(label, button);`],
      ["  // TODO: 목록, 요약, 할 일이 없다는 안내(#empty), 보기 버튼을\n  // 현재 상태에 맞게 바꿉니다.", `  const shown = visibleTodos(state);
  document.querySelector("#todos").replaceChildren(...shown.map(TodoItem));
  document.querySelector("#summary").textContent = summaryText(state);
  document.querySelector("#empty").hidden = shown.length > 0;
  for (const button of document.querySelectorAll("#filters button")) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === state.filter));
  }`],
      ["// TODO: 폼, 목록, 보기 버튼에 이벤트 리스너를 등록합니다.", `const input = document.querySelector("#new-todo");
const newId = () => Math.max(0, ...state.todos.map((t) => t.id)) + 1;

document.querySelector("#add-form").addEventListener("submit", (event) => {
  event.preventDefault();
  dispatch({ type: "added", id: newId(), text: input.value });
  input.value = "";
  input.focus();
});
document.querySelector("#filters").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) dispatch({ type: "filterChanged", filter: button.dataset.filter });
});`],
    ],
    "storage-code": [
      ["  // TODO: 저장된 문자열을 읽고, 형식이 맞는 할 일만 담은 배열을 반환합니다.\n  return [];", `  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.version !== 1 || !Array.isArray(saved.todos)) return [];
    return saved.todos.filter((t) => t?.id !== undefined && typeof t.text === "string" && typeof t.done === "boolean");
  } catch {
    return [];
  }`],
      ["  // TODO: version과 todos를 JSON 문자열로 변환하여 저장합니다.", "  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, todos }));"],
      ["// TODO: save를 listeners에 추가하고, load()의 결과를\n// dispatch로 전달합니다.", 'dispatch({ type: "loaded", todos: load() });\nlisteners.push(save);'],
    ],
  },
  "c-ledger": {
    "record-c": [
      [`ParseResult parse_record(const char *line, Record *out) {
    // TODO: line을 날짜, 종류, 금액, 메모로 나누어 이 순서로 검사합니다.
    // 모두 올바르면 *out에 저장하고 PARSE_OK를 반환합니다.
    return PARSE_BAD_DATE;
}`, `static bool is_date(const char *s) {
    if (strlen(s) != 10) {
        return false;
    }
    for (int i = 0; i < 10; i++) {
        bool dash = i == 4 || i == 7;
        if (dash ? s[i] != '-' : !isdigit((unsigned char)s[i])) {
            return false;
        }
    }
    int month = atoi(s + 5), day = atoi(s + 8);
    return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

ParseResult parse_record(const char *line, Record *out) {
    char date[32] = "", category[32] = "", amount[32] = "";
    int used = 0;
    sscanf(line, "%31s %31s %31s %n", date, category, amount, &used);
    if (!is_date(date)) {
        return PARSE_BAD_DATE;
    }
    if (category[0] == '\\0' || strlen(category) >= sizeof(out->category)) {
        return PARSE_BAD_CATEGORY;
    }
    char *end;
    long value = strtol(amount, &end, 10);
    if (end == amount || *end != '\\0' || value < 1 || value > 1000000000) {
        return PARSE_BAD_AMOUNT;
    }
    const char *memo = line + used;
    int memo_length = strcspn(memo, "\\n");
    if (memo_length >= (int)sizeof(out->memo)) {
        return PARSE_LONG_MEMO;
    }
    strcpy(out->date, date);
    strcpy(out->category, category);
    out->amount = value;
    snprintf(out->memo, sizeof(out->memo), "%.*s", memo_length, memo);
    return PARSE_OK;
}`],
      [`    // TODO: 지금은 날짜만 출력합니다.
    // 종류, 금액, 메모도 출력하도록 고칩니다.
    fprintf(out, "%s\\n", record->date);`, `    fprintf(out, "%s %s %d", record->date, record->category, record->amount);
    if (record->memo[0] != '\\0') {
        fprintf(out, " %s", record->memo);
    }
    fprintf(out, "\\n");`],
    ],
    "ledger-c": [
      [`    // TODO: 빈 공간이 없으면 배열의 용량을 늘리고, 마지막 지출 다음에
    // *record를 복사합니다.
    return false;`, `    if (ledger->length == ledger->capacity) {
        int capacity = ledger->capacity == 0 ? 8 : ledger->capacity * 2;
        Record *bigger = realloc(ledger->records, capacity * sizeof(*bigger));
        if (bigger == NULL) {
            return false;
        }
        ledger->records = bigger;
        ledger->capacity = capacity;
    }
    ledger->records[ledger->length++] = *record;
    return true;`],
      [`    // TODO: 번호를 확인하고, 지울 지출보다 뒤에
    // 있는 지출을 한 위치씩 앞으로 옮깁니다.
    return false;
}`, `    if (number < 1 || number > ledger->length) {
        return false;
    }
    for (int i = number; i < ledger->length; i++) {
        ledger->records[i - 1] = ledger->records[i];
    }
    ledger->length--;
    return true;
}

static int by_amount(const void *a, const void *b) {
    const Total *x = a, *y = b;
    if (x->amount != y->amount) {
        return x->amount < y->amount ? 1 : -1;
    }
    return strcmp(x->category, y->category);
}`],
      [`    // TODO: 새 배열에 종류별 합계를 저장하고,
    // 정렬한 뒤 배열의 주소를 반환합니다.
    *count = 0;
    return NULL;
}`, `    *count = 0;
    if (ledger->length == 0) {
        return NULL;
    }
    Total *totals = malloc(ledger->length * sizeof(*totals));
    if (totals == NULL) {
        return NULL;
    }
    int n = 0;
    for (int i = 0; i < ledger->length; i++) {
        const Record *record = &ledger->records[i];
        int at = 0;
        while (at < n && strcmp(totals[at].category, record->category) != 0) {
            at++;
        }
        if (at == n) {
            strcpy(totals[n].category, record->category);
            totals[n].amount = 0;
            n++;
        }
        totals[at].amount += record->amount;
    }
    qsort(totals, n, sizeof(*totals), by_amount);
    *count = n;
    return totals;
}`],
      [`    // TODO: 배열을 해제하고, 세 멤버를 빈 장부의 값으로 바꿉니다.`, `    free(ledger->records);
    *ledger = (Ledger){0};`],
    ],
    "storage-c": [
      [`    // TODO: 파일을 열고, print_record로 한 건에 한 줄씩 쓴 뒤 닫습니다.
    return STORE_FAILED;
}`, `    FILE *out = fopen(file_name, "w");
    if (out == NULL) {
        return STORE_FAILED;
    }
    for (int i = 0; i < ledger->length; i++) {
        print_record(out, &ledger->records[i]);
    }
    return fclose(out) == 0 ? STORE_OK : STORE_FAILED;
}`],
      [`    // TODO: 새로 선언한 빈 장부에 읽고, 끝까지 성공했을
    // 때만 *ledger를 바꿉니다.
    return STORE_NO_FILE;
}`, `    FILE *in = fopen(file_name, "r");
    if (in == NULL) {
        return STORE_NO_FILE;
    }
    Ledger loaded = {0};
    StoreResult result = STORE_OK;
    char line[200];
    for (int number = 1; result == STORE_OK && fgets(line, sizeof(line), in) != NULL; number++) {
        if (line[strspn(line, " \\n")] == '\\0') {
            continue;
        }
        Record record;
        if (parse_record(line, &record) != PARSE_OK) {
            *bad_line = number;
            result = STORE_BAD_LINE;
        } else if (!ledger_add(&loaded, &record)) {
            result = STORE_FAILED;
        }
    }
    fclose(in);
    if (result == STORE_OK) {
        ledger_free(ledger);
        *ledger = loaded;
    } else {
        ledger_free(&loaded);
    }
    return result;
}`],
    ],
    "main-c": [
      [`int main(int argc, char *argv[]) {
`, `static void remove_command(Ledger *ledger, const char *text) {
    int number = atoi(text);
    if (ledger_remove(ledger, number)) {
        printf("%d번을 지웠습니다\\n", number);
    } else {
        printf("그런 번호가 없습니다: %s\\n", text);
    }
}

static void month_command(const Ledger *ledger, const char *month) {
    long long all = 0;
    for (int i = 0; i < ledger->length; i++) {
        const Record *record = &ledger->records[i];
        if (strlen(month) == 7 && strncmp(record->date, month, 7) == 0) {
            printf("%d. ", i + 1);
            print_record(stdout, record);
            all += record->amount;
        }
    }
    printf("%s 합계 %lld원\\n", month, all);
}

int main(int argc, char *argv[]) {
`],
      [`
    // TODO: 반환값을 확인합니다. 파일을 읽지 못했으면 이유를 출력하고
    // 종료 코드 1로 끝냅니다.
    ledger_load(&ledger, file_name, &bad_line);
`, `    StoreResult loaded = ledger_load(&ledger, file_name, &bad_line);
    if (loaded == STORE_BAD_LINE) {
        fprintf(stderr, "%s의 %d번째 줄이 잘못되었습니다\\n", file_name, bad_line);
        return 1;
    }
    if (loaded == STORE_FAILED) {
        fprintf(stderr, "%s를 읽지 못했습니다\\n", file_name);
        return 1;
    }
`],
      [`        } else {  // TODO: 이 줄 앞에 remove와 month를 추가합니다.
`, `        } else if (strncmp(line, "remove ", 7) == 0) {
            remove_command(&ledger, line + 7);
        } else if (strncmp(line, "month ", 6) == 0) {
            month_command(&ledger, line + 6);
        } else {
`],
      [`    // TODO: 반환값을 확인합니다. 저장하지 못했으면 이유를 출력하고
    // 종료 코드 1로 끝냅니다.
    ledger_save(&ledger, file_name);
    ledger_free(&ledger);
`, `    StoreResult saved = ledger_save(&ledger, file_name);
    ledger_free(&ledger);
    if (saved != STORE_OK) {
        fprintf(stderr, "%s에 저장하지 못했습니다\\n", file_name);
        return 1;
    }
`],
    ],
  },
};
