import DiagramFrame, { colors, ink, inkSecondary, inkMuted, gridline, card2Bg, cardBg } from "./DiagramFrame";
import { Markers, Arr, Lines, mono } from "./chart";

export function NumpyShapes1d2dDiagram() {
  const P = "ns12";
  return (
    <DiagramFrame
      title="원소 3개, 서로 다른 세 가지 모양: (3,) vs (1, 3) vs (3, 1)"
      viewBox="0 0 680 248"
      caption="원소 개수는 모두 3개지만 차원 수(ndim)와 축의 길이가 다르다. scikit-learn 모델의 특성 행렬 X는 반드시 2차원 (샘플 수, 특성 수) 형태여야 하므로 1차원 벡터를 reshape(-1, 1)로 열벡터 행렬로 바꾼다."
    >
      <Markers prefix={P} colors={{ blue: colors.blue, orange: colors.orange, green: colors.green }} />

      {/* 1D: (3,) */}
      <rect x="16" y="18" width="196" height="212" rx="10" fill={cardBg} stroke={colors.blue} strokeOpacity="0.45" />
      <text x="114" y="42" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.blue}>
        1차원 벡터: shape (3,)
      </text>
      <text x="114" y="60" textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>
        ndim = 1 · [1, 2, 3]
      </text>
      {[1, 2, 3].map((v, i) => (
        <g key={v}>
          <rect x={42 + i * 48} y="88" width="44" height="36" rx="5" fill={colors.blue} fillOpacity="0.14" stroke={colors.blue} strokeWidth="1.5" />
          <text x={64 + i * 48} y="111" textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>{v}</text>
        </g>
      ))}
      <Arr x1={42} y1={138} x2={182} y2={138} color={colors.blue} marker={`${P}-blue`} width={1.6} />
      <text x="114" y="155" textAnchor="middle" fontSize="10" fontWeight="700" fill={colors.blue}>axis 0 (길이 3)</text>
      <Lines x={114} y={184} lines={["축이 하나뿐이라", "행·열 구분이 없다", "(정답 벡터 y에 주로 사용)"]} size={10} color={inkSecondary} />

      {/* 2D row: (1, 3) */}
      <rect x="242" y="18" width="196" height="212" rx="10" fill={cardBg} stroke={colors.green} strokeOpacity="0.45" />
      <text x="340" y="42" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.green}>
        2차원 행 행렬: shape (1, 3)
      </text>
      <text x="340" y="60" textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>
        v.reshape(1, -1) · [[1, 2, 3]]
      </text>
      <rect x="262" y="80" width="156" height="52" rx="7" fill="none" stroke={colors.green} strokeDasharray="4 3" />
      {[1, 2, 3].map((v, i) => (
        <g key={v}>
          <rect x={268 + i * 48} y="88" width="44" height="36" rx="5" fill={colors.green} fillOpacity="0.14" stroke={colors.green} strokeWidth="1.5" />
          <text x={290 + i * 48} y="111" textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>{v}</text>
        </g>
      ))}
      <text x="340" y="150" textAnchor="middle" fontSize="10" fontWeight="700" fill={colors.green}>1행 × 3열 (ndim = 2)</text>
      <Lines x={340} y={180} lines={["샘플 1개, 특성 3개", "예측 시 샘플 1건을", "predict()에 넣을 때 사용"]} size={10} color={inkSecondary} />

      {/* 2D col: (3, 1) */}
      <rect x="468" y="18" width="196" height="212" rx="10" fill={cardBg} stroke={colors.orange} strokeOpacity="0.45" />
      <text x="566" y="42" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={colors.orange}>
        2차원 열 행렬: shape (3, 1)
      </text>
      <text x="566" y="60" textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>
        v.reshape(-1, 1) · [[1],[2],[3]]
      </text>
      {[1, 2, 3].map((v, i) => (
        <g key={v}>
          <rect x="540" y={72 + i * 32} width="52" height="28" rx="5" fill={colors.orange} fillOpacity="0.14" stroke={colors.orange} strokeWidth="1.5" />
          <text x="566" y={91 + i * 32} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={ink}>{v}</text>
        </g>
      ))}
      <text x="566" y="182" textAnchor="middle" fontSize="10" fontWeight="700" fill={colors.orange}>3행 × 1열 (ndim = 2)</text>
      <Lines x={566} y={201} lines={["샘플 3개, 특성 1개", "(특성 1개짜리 X에 필수)"]} size={10} color={inkSecondary} />
    </DiagramFrame>
  );
}

export function PandasAnatomyDiagram() {
  const P = "pan";
  const cols = ["name", "height", "score"];
  const rows = [
    ["0", "kim", "170.0", "88"],
    ["1", "lee", "165.0", "92"],
    ["2", "park", "180.0", "75"],
  ];
  const x0 = 90;
  const y0 = 66;
  const cw = 84;
  const ch = 34;

  return (
    <DiagramFrame
      title="DataFrame의 해부도: index, columns, Series, 2차원 선택"
      viewBox="0 0 680 250"
      caption="DataFrame은 같은 행 인덱스(index)를 공유하는 여러 Series(열)가 모인 표다. 열 이름 하나를 주면 1차원 Series, 리스트로 묶어 주면 2차원 DataFrame이 반환된다."
    >
      <Markers prefix={P} colors={{ blue: colors.blue, orange: colors.orange, green: colors.green, purple: colors.violet }} />

      {/* Columns header label */}
      <text x={x0 + 44 + (cw * 3) / 2} y="24" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={colors.blue}>
        columns (열 이름 목록)
      </text>
      <Arr x1={x0 + 44 + (cw * 3) / 2} y1={30} x2={x0 + 44 + (cw * 3) / 2} y2={58} color={colors.blue} marker={`${P}-blue`} width={1.5} />

      {/* Index label */}
      <text x="38" y={y0 + ch * 1.5 + 20} textAnchor="middle" fontSize="11" fontWeight="700" fill={colors.violet}>
        index
      </text>
      <text x="38" y={y0 + ch * 1.5 + 34} textAnchor="middle" fontSize="9.5" fill={inkMuted}>
        (행 이름)
      </text>
      <Arr x1={62} y1={y0 + ch * 1.5 + 24} x2={x0 - 4} y2={y0 + ch * 1.5 + 24} color={colors.violet} marker={`${P}-purple`} width={1.5} />

      {/* Table header */}
      <rect x={x0} y={y0} width="44" height={ch} fill={card2Bg} stroke={gridline} />
      {cols.map((c, j) => (
        <g key={c}>
          <rect
            x={x0 + 44 + j * cw}
            y={y0}
            width={cw}
            height={ch}
            fill={j === 1 ? colors.orange : colors.blue}
            fillOpacity={j === 1 ? 0.16 : 0.12}
            stroke={j === 1 ? colors.orange : colors.blue}
          />
          <text x={x0 + 44 + j * cw + cw / 2} y={y0 + 21} textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={ink}>
            {c}
          </text>
        </g>
      ))}

      {/* Rows */}
      {rows.map((r, i) => (
        <g key={r[0]}>
          <rect x={x0} y={y0 + (i + 1) * ch} width="44" height={ch} fill={colors.violet} fillOpacity="0.12" stroke={colors.violet} strokeOpacity="0.5" />
          <text x={x0 + 22} y={y0 + (i + 1) * ch + 21} textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.violet}>
            {r[0]}
          </text>
          {r.slice(1).map((val, j) => (
            <g key={`${i}-${j}`}>
              <rect
                x={x0 + 44 + j * cw}
                y={y0 + (i + 1) * ch}
                width={cw}
                height={ch}
                fill={j === 1 ? colors.orange : cardBg}
                fillOpacity={j === 1 ? 0.1 : 1}
                stroke={j === 1 ? colors.orange : gridline}
              />
              <text x={x0 + 44 + j * cw + cw / 2} y={y0 + (i + 1) * ch + 21} textAnchor="middle" fontSize="11.5" fontFamily={mono} fill={ink}>
                {val}
              </text>
            </g>
          ))}
        </g>
      ))}

      {/* Highlight callouts on right */}
      <rect x="424" y="42" width="238" height="84" rx="9" fill={cardBg} stroke={colors.orange} strokeWidth="1.5" />
      <text x="543" y="64" textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.orange}>
        df[&quot;height&quot;] → Series (1D)
      </text>
      <Lines x={543} y={84} lines={["열 이름 문자열 하나를 전달", "인덱스 + 1차원 NumPy 배열"]} size={10.5} color={inkSecondary} />

      <rect x="424" y="140" width="238" height="86" rx="9" fill={cardBg} stroke={colors.green} strokeWidth="1.5" />
      <text x="543" y="162" textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.green}>
        df[[&quot;height&quot;]] → DataFrame (2D)
      </text>
      <Lines x={543} y={182} lines={["열 이름을 리스트로 감싸 전달", "모양 (3, 1) 유지 · 모델 X 입력 적합"]} size={10.5} color={inkSecondary} />

      <Arr x1={x0 + 44 + cw * 2} y1={y0 + ch * 1.5} x2={420} y2={84} color={colors.orange} marker={`${P}-orange`} width={1.5} />
      <text x={x0 + 44 + (cw * 3) / 2} y="226" textAnchor="middle" fontSize="10.5" fill={inkSecondary}>
        수치 열을 골라 .to_numpy() → 2차원 ndarray
      </text>
    </DiagramFrame>
  );
}

export function PandasLocIlocDiagram() {
  const P = "pli";
  const rows = [
    { pos: 0, label: 30, city: "Seoul", price: 1500 },
    { pos: 1, label: 10, city: "Busan", price: 3000 },
    { pos: 2, label: 40, city: "Seoul", price: 3000 },
    { pos: 3, label: 20, city: "Daegu", price: 25000 },
  ];
  const tx = 204;
  const ty = 58;
  const ch = 36;

  return (
    <DiagramFrame
      title="정렬 후 달라지는 loc(이름, 끝 포함) vs iloc(위치, 끝 미포함)"
      viewBox="0 0 680 248"
      caption="가격으로 정렬하면 행의 순서(위치 0~3)는 바뀌지만 원래 인덱스 이름(30, 10, 40, 20)은 따라다닌다. loc[10:20]은 이름 10부터 이름 20까지 끝을 포함해 3행을 고르고, iloc[1:3]은 위치 1, 2만 골라 2행을 반환한다."
    >
      <Markers prefix={P} colors={{ blue: colors.blue, orange: colors.orange }} />

      {/* Table headers */}
      <text x={tx - 24} y={ty - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill={colors.orange}>위치(iloc)</text>
      <text x={tx + 28} y={ty - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill={colors.blue}>이름(loc)</text>
      <text x={tx + 106} y={ty - 10} textAnchor="middle" fontSize="10.5" fontFamily={mono} fontWeight="700" fill={ink}>city</text>
      <text x={tx + 196} y={ty - 10} textAnchor="middle" fontSize="10.5" fontFamily={mono} fontWeight="700" fill={ink}>price</text>

      {rows.map((r, i) => {
        const y = ty + i * ch;
        const inLoc = i >= 1 && i <= 3;
        const inIloc = i >= 1 && i <= 2;
        return (
          <g key={r.label}>
            {/* Position pill */}
            <rect x={tx - 44} y={y + 4} width="38" height={ch - 8} rx="5" fill={inIloc ? colors.orange : card2Bg} fillOpacity={inIloc ? 0.18 : 1} stroke={inIloc ? colors.orange : gridline} />
            <text x={tx - 25} y={y + 22} textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={inIloc ? colors.orange : inkMuted}>{r.pos}</text>

            {/* Label cell */}
            <rect x={tx} y={y} width="56" height={ch} fill={inLoc ? colors.blue : card2Bg} fillOpacity={inLoc ? 0.16 : 1} stroke={inLoc ? colors.blue : gridline} />
            <text x={tx + 28} y={y + 22} textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={inLoc ? colors.blue : ink}>{r.label}</text>

            {/* Data cells */}
            <rect x={tx + 56} y={y} width="100" height={ch} fill={cardBg} stroke={gridline} />
            <text x={tx + 106} y={y + 22} textAnchor="middle" fontSize="11.5" fontFamily={mono} fill={ink}>{r.city}</text>
            <rect x={tx + 156} y={y} width="84" height={ch} fill={cardBg} stroke={gridline} />
            <text x={tx + 198} y={y + 22} textAnchor="middle" fontSize="11.5" fontFamily={mono} fill={ink}>{r.price}</text>
          </g>
        );
      })}

      {/* Left box: iloc[1:3] */}
      <rect x="14" y="72" width="132" height="106" rx="9" fill={cardBg} stroke={colors.orange} strokeWidth="1.6" />
      <text x="80" y="96" textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.orange}>df.iloc[1:3]</text>
      <Lines x={80} y={118} lines={["0부터 세는 위치", "끝 번호 3 미포함", "→ 위치 1, 2 (2행)"]} size={10} color={inkSecondary} />
      <Arr x1={146} y1={126} x2={tx - 46} y2={ty + ch * 1.5} color={colors.orange} marker={`${P}-orange`} width={1.6} />

      {/* Right box: loc[10:20] */}
      <rect x="476" y="72" width="188" height="114" rx="9" fill={cardBg} stroke={colors.blue} strokeWidth="1.6" />
      <text x="570" y="96" textAnchor="middle" fontSize="11.5" fontFamily={mono} fontWeight="700" fill={colors.blue}>df.loc[10:20]</text>
      <Lines x={570} y={118} lines={["인덱스 이름 기준", "끝 이름 20까지 포함!", "→ 이름 10, 40, 20 (3행)"]} size={10} color={inkSecondary} />
      <Arr x1={476} y1={134} x2={tx + 244} y2={ty + ch * 2.5} color={colors.blue} marker={`${P}-blue`} width={1.6} />

      <text x="340" y="228" textAnchor="middle" fontSize="10.5" fill={inkSecondary}>
        필터링·정렬 뒤 0부터 다시 번호를 매기려면 reset_index(drop=True)를 사용한다
      </text>
    </DiagramFrame>
  );
}

export function PandasGroupbyMergeDiagram() {
  const P = "pgm";
  return (
    <DiagramFrame
      title="groupby(요약 vs transform)와 merge(inner vs left)"
      viewBox="0 0 680 264"
      caption="왼쪽: groupby().sum()은 그룹마다 1행으로 줄어들지만, transform('sum')은 원래 행 수를 유지하며 그룹 합을 각 행에 붙인다. 오른쪽: inner 결합은 짝 없는 키를 버리고, left 결합은 왼쪽 표의 행을 모두 남긴 채 빈 칸을 NaN으로 채운다."
    >
      <Markers prefix={P} colors={{ blue: colors.blue, orange: colors.orange, green: colors.green }} />

      {/* Left panel: groupby vs transform */}
      <rect x="12" y="14" width="322" height="236" rx="10" fill={cardBg} stroke={gridline} />
      <text x="173" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={colors.blue}>
        groupby().sum() vs transform(&quot;sum&quot;)
      </text>

      {/* Source 4 rows */}
      {[
        { g: "A", v: "10", c: colors.blue },
        { g: "B", v: "20", c: colors.orange },
        { g: "A", v: "30", c: colors.blue },
        { g: "B", v: "5", c: colors.orange },
      ].map((r, i) => (
        <g key={i}>
          <rect x="26" y={58 + i * 32} width="32" height="28" fill={r.c} fillOpacity="0.16" stroke={r.c} />
          <text x="42" y={76 + i * 32} textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={r.c}>{r.g}</text>
          <rect x="58" y={58 + i * 32} width="38" height="28" fill={card2Bg} stroke={gridline} />
          <text x="77" y={76 + i * 32} textAnchor="middle" fontSize="11" fontFamily={mono} fill={ink}>{r.v}</text>
        </g>
      ))}
      <text x="61" y="202" textAnchor="middle" fontSize="9.5" fill={inkMuted}>원본 (4행)</text>

      {/* sum() arrow + box */}
      <Arr x1={100} y1={92} x2={138} y2={84} color={colors.blue} marker={`${P}-blue`} width={1.5} />
      <text x="180" y="60" textAnchor="middle" fontSize="10" fontFamily={mono} fontWeight="700" fill={colors.blue}>.sum() → 2행</text>
      <rect x="142" y="68" width="76" height="24" fill={colors.blue} fillOpacity="0.14" stroke={colors.blue} />
      <text x="180" y="84" textAnchor="middle" fontSize="10.5" fontFamily={mono} fontWeight="700" fill={ink}>A : 40</text>
      <rect x="142" y="92" width="76" height="24" fill={colors.orange} fillOpacity="0.14" stroke={colors.orange} />
      <text x="180" y="108" textAnchor="middle" fontSize="10.5" fontFamily={mono} fontWeight="700" fill={ink}>B : 25</text>

      {/* transform() arrow + box */}
      <Arr x1={100} y1={144} x2={236} y2={144} color={colors.green} marker={`${P}-green`} width={1.5} />
      <text x="280" y="60" textAnchor="middle" fontSize="9.5" fontFamily={mono} fontWeight="700" fill={colors.green}>.transform()</text>
      {[
        { v: "40", c: colors.blue },
        { v: "25", c: colors.orange },
        { v: "40", c: colors.blue },
        { v: "25", c: colors.orange },
      ].map((r, i) => (
        <g key={i}>
          <rect x="242" y={68 + i * 32} width="76" height="28" fill={r.c} fillOpacity="0.14" stroke={colors.green} />
          <text x="280" y={86 + i * 32} textAnchor="middle" fontSize="11" fontFamily={mono} fontWeight="700" fill={ink}>{r.v}</text>
        </g>
      ))}
      <text x="280" y="212" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={colors.green}>4행 유지</text>
      <text x="173" y="236" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>행별 비율 계산: df[&quot;v&quot;] / transform(&quot;sum&quot;)</text>

      {/* Right panel: merge inner vs left */}
      <rect x="346" y="14" width="322" height="236" rx="10" fill={cardBg} stroke={gridline} />
      <text x="507" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill={colors.orange}>
        merge: how=&quot;inner&quot; vs how=&quot;left&quot;
      </text>

      {/* Left & Right mini tables */}
      <text x="412" y="56" textAnchor="middle" fontSize="10" fontWeight="700" fill={ink}>주문표 (id: 10, 12)</text>
      <rect x="364" y="62" width="96" height="22" fill={colors.blue} fillOpacity="0.12" stroke={colors.blue} />
      <text x="412" y="77" textAnchor="middle" fontSize="10" fontFamily={mono} fill={ink}>id=10 · pen</text>
      <rect x="364" y="84" width="96" height="22" fill={colors.orange} fillOpacity="0.14" stroke={colors.orange} />
      <text x="412" y="99" textAnchor="middle" fontSize="10" fontFamily={mono} fill={ink}>id=12 · bag</text>

      <text x="598" y="56" textAnchor="middle" fontSize="10" fontWeight="700" fill={ink}>고객표 (id: 10, 13)</text>
      <rect x="550" y="62" width="96" height="22" fill={colors.blue} fillOpacity="0.12" stroke={colors.blue} />
      <text x="598" y="77" textAnchor="middle" fontSize="10" fontFamily={mono} fill={ink}>id=10 · Seoul</text>
      <rect x="550" y="84" width="96" height="22" fill={card2Bg} stroke={gridline} />
      <text x="598" y="99" textAnchor="middle" fontSize="10" fontFamily={mono} fill={inkMuted}>id=13 · Daegu</text>

      {/* Inner result */}
      <rect x="362" y="128" width="138" height="92" rx="8" fill={card2Bg} stroke={colors.blue} strokeOpacity="0.5" />
      <text x="431" y="148" textAnchor="middle" fontSize="10.5" fontFamily={mono} fontWeight="700" fill={colors.blue}>how=&quot;inner&quot; (1행)</text>
      <rect x="372" y="158" width="118" height="22" fill={colors.blue} fillOpacity="0.12" stroke={colors.blue} />
      <text x="431" y="173" textAnchor="middle" fontSize="9.8" fontFamily={mono} fill={ink}>10 · pen · Seoul</text>
      <text x="431" y="202" textAnchor="middle" fontSize="9.5" fill={inkMuted}>id=12 짝 없어 제외됨</text>

      {/* Left result */}
      <rect x="514" y="128" width="142" height="92" rx="8" fill={card2Bg} stroke={colors.orange} strokeOpacity="0.5" />
      <text x="585" y="148" textAnchor="middle" fontSize="10.5" fontFamily={mono} fontWeight="700" fill={colors.orange}>how=&quot;left&quot; (2행)</text>
      <rect x="522" y="158" width="126" height="22" fill={colors.blue} fillOpacity="0.12" stroke={colors.blue} />
      <text x="585" y="173" textAnchor="middle" fontSize="9.8" fontFamily={mono} fill={ink}>10 · pen · Seoul</text>
      <rect x="522" y="182" width="126" height="22" fill={colors.orange} fillOpacity="0.14" stroke={colors.orange} />
      <text x="585" y="197" textAnchor="middle" fontSize="9.8" fontFamily={mono} fill={ink}>12 · bag · NaN</text>

      <text x="507" y="238" textAnchor="middle" fontSize="9.5" fill={inkSecondary}>
        오른쪽 키 중복 확인: validate=&quot;many_to_one&quot;
      </text>
    </DiagramFrame>
  );
}
