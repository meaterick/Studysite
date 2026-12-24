import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex0",
    title: "그래프가 그릴 값을 먼저 계산하기",
    prompt: md`

그래프는 데이터에서 계산한 값을 그린 것입니다. 그리기 전에 그 값을 직접 계산합니다.

1. \`hist_counts\`: \`minutes\`를 구간 \`[0, 10, 20, 30]\`으로 나눈 히스토그램의 막대 높이(정수 리스트). \`np.histogram\`을 씁니다.
2. \`plan_counts\`: 요금제별 사용자 수 딕셔너리(\`value_counts\`)
3. \`fig\`: \`plan_counts\`를 막대그래프(\`ax.bar\`)로 그린 그림. 세로축 이름은 \`"users"\`입니다.
`,
    starter: py`
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

minutes = np.array([3, 8, 12, 15, 18, 22, 9, 27, 11, 5])
plans = pd.Series(["free", "pro", "free", "basic", "free", "pro"])

hist_counts = None   # TODO
plan_counts = None   # TODO

fig, ax = plt.subplots()
# TODO: plan_counts의 키를 가로축, 값을 막대 높이로 그리고 세로축 이름을 정합니다.
plt.show()

print(hist_counts, plan_counts)
`,
    tests: py`
import numpy as np
import pandas as pd

@test("hist_counts: 구간마다 센 막대 높이")
def _():
    assert hist_counts is not None and list(hist_counts) == [4, 4, 2], f"결과: {hist_counts}"

@test("plan_counts: 요금제별 사용자 수")
def _():
    assert plan_counts == {"free": 3, "pro": 2, "basic": 1}, f"결과: {plan_counts}"

@test("fig: 요금제마다 막대 하나, 세로축 이름은 users")
def _():
    ax = fig.axes[0]
    assert len(ax.patches) == 3, f"막대 수: {len(ax.patches)}"
    assert sorted(round(p.get_height()) for p in ax.patches) == [1, 2, 3], "막대 높이가 사용자 수와 다릅니다."
    assert ax.get_ylabel() == "users", f"세로축 이름: {ax.get_ylabel()!r}"

@test("구간의 경계값 0, 10, 20, 30도 알맞은 막대에 들어간다")
def _():
    assert rerun(minutes=np.array([0, 10, 20, 30]))["hist_counts"] == [1, 1, 2]
    assert rerun(plans=pd.Series(["pro", "pro", "team"]))["plan_counts"] == {"pro": 2, "team": 1}
`,
    hints: [
      "`counts, edges = np.histogram(minutes, bins=[0, 10, 20, 30])`이고 `hist_counts = counts.tolist()`입니다. 구간은 $[0, 10)$, $[10, 20)$, $[20, 30]$입니다.",
      "`plan_counts = plans.value_counts().to_dict()`이고, `ax.bar(list(plan_counts.keys()), list(plan_counts.values()))`와 `ax.set_ylabel(\"users\")`로 그립니다.",
    ],
    solution: py`
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

minutes = np.array([3, 8, 12, 15, 18, 22, 9, 27, 11, 5])
plans = pd.Series(["free", "pro", "free", "basic", "free", "pro"])

counts, edges = np.histogram(minutes, bins=[0, 10, 20, 30])
hist_counts = counts.tolist()
plan_counts = plans.value_counts().to_dict()

fig, ax = plt.subplots()
ax.bar(list(plan_counts.keys()), list(plan_counts.values()))
ax.set_ylabel("users")
plt.show()

print(hist_counts, plan_counts)
`,
  },
  {
    key: "ex1",
    title: "확인용 그래프를 만드는 함수 작성하기",
    prompt: md`

데이터를 받을 때마다 같은 그래프를 다시 그리지 않도록, 그래프를 만들어 \`Figure\`를 돌려주는 함수를 작성합니다. 그래프 안의 글자는 영문으로 씁니다.

1. \`hist_panel(df, col, bins_list)\`: \`bins_list\`의 구간 수마다 히스토그램을 하나씩 가로로 놓은 그림. 각 그래프의 제목은 \`"bins=구간 수"\`, 가로축 이름은 \`col\`입니다.
2. \`group_boxplot(df, value_col, group_col, order)\`: \`order\` 순서대로 범주별 상자그림을 그린 그림. 가로축 눈금 글자는 범주 이름, 세로축 이름은 \`value_col\`입니다.
3. \`corr_heatmap(df, cols)\`: \`cols\`의 상관행렬을 색 범위 $-1$~$1$로 그린 그림과 상관행렬을 \`(fig, corr)\`로 돌려줍니다.
`,
    starter: py`
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
df = pd.DataFrame({
    "group": rng.choice(["a", "b", "c"], size=200),
    "x": rng.normal(0, 1, 200),
})
df["y"] = 2 * df["x"] + rng.normal(0, 1, 200)
df["z"] = rng.lognormal(0, 0.8, 200)

def hist_panel(df, col, bins_list):
    fig, axes = plt.subplots(1, len(bins_list), figsize=(4 * len(bins_list), 3))
    axes = np.atleast_1d(axes)
    # TODO: axes[i]에 bins_list[i]개 구간의 히스토그램, 제목과 가로축 이름
    return fig

def group_boxplot(df, value_col, group_col, order):
    fig, ax = plt.subplots()
    # TODO: order 순서대로 범주별 값 목록을 boxplot에 넘기고 눈금 글자·세로축 이름을 정합니다.
    return fig

def corr_heatmap(df, cols):
    corr = df[cols].corr()
    fig, ax = plt.subplots()
    # TODO: ax.imshow(corr, cmap="RdBu_r", vmin=-1, vmax=1)
    return fig, corr

hist_panel(df, "z", [5, 30])
group_boxplot(df, "y", "group", ["a", "b", "c"])
fig, corr = corr_heatmap(df, ["x", "y", "z"])
print(corr.round(2))
plt.show()
`,
    tests: py`
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
D = pd.DataFrame({"group": rng.choice(["a", "b", "c"], size=200), "x": rng.normal(0, 1, 200)})
D["y"] = 2 * D["x"] + rng.normal(0, 1, 200)

@test("hist_panel: 그래프 3개, 제목 bins=5·10·30, 가로축 이름 x")
def _():
    fig = hist_panel(D, "x", [5, 10, 30])
    titles = [ax.get_title() for ax in fig.axes]
    assert titles == ["bins=5", "bins=10", "bins=30"], f"제목: {titles}"
    assert all(ax.get_xlabel() == "x" for ax in fig.axes), "가로축 이름이 다릅니다."
    assert all(len(ax.patches) == b for ax, b in zip(fig.axes, [5, 10, 30])), f"막대 수: {[len(ax.patches) for ax in fig.axes]}"
    plt.close("all")

@test("group_boxplot: 범주 순서대로 눈금 글자, 세로축 이름")
def _():
    fig = group_boxplot(D, "y", "group", ["c", "a", "b"])
    ax = fig.axes[0]
    labels = [t.get_text() for t in ax.get_xticklabels()]
    assert labels == ["c", "a", "b"], f"눈금 글자: {labels}"
    assert ax.get_ylabel() == "y", f"세로축 이름: {ax.get_ylabel()}"
    plt.close("all")

@test("group_boxplot: 상자의 가운데 선이 범주별 중앙값과 같다")
def _():
    fig = group_boxplot(D, "y", "group", ["c", "a", "b"])
    lines = [line.get_ydata() for line in fig.axes[0].lines]
    for name in ["c", "a", "b"]:
        median = D.loc[D["group"] == name, "y"].median()
        assert any(len(y) == 2 and np.allclose(y, median) for y in lines), f"{name}의 중앙값 {median:.3f}에 그린 가운데 선이 없습니다. order의 순서대로 범주별 값을 넘겼는지 확인하십시오."
    plt.close("all")

@test("corr_heatmap: 상관행렬 값과 색 범위 −1~1")
def _():
    fig, corr = corr_heatmap(D, ["x", "y"])
    assert approx(corr.loc["x", "y"], D["x"].corr(D["y"])), f"상관계수: {corr}"
    images = fig.axes[0].images
    assert len(images) == 1 and tuple(images[0].get_clim()) == (-1, 1), f"색 범위: {images[0].get_clim() if images else None}"
    plt.close("all")

@test("corr_heatmap: 두 축의 눈금은 열 이름이고 색 막대가 있다")
def _():
    fig, _corr = corr_heatmap(D, ["x", "y"])
    ax = fig.axes[0]
    for name, ticks in (("가로축", ax.get_xticklabels()), ("세로축", ax.get_yticklabels())):
        got = [t.get_text() for t in ticks]
        assert got == ["x", "y"], f"{name} 눈금 글자: {got}"
    assert len(fig.axes) == 2, "색 막대가 없습니다. fig.colorbar(im)을 호출하십시오."
    plt.close("all")
`,
    hints: [
      "`for ax, b in zip(axes, bins_list):` 안에서 `ax.hist(df[col], bins=b)`, `ax.set_title(f'bins={b}')`, `ax.set_xlabel(col)`를 차례로 부릅니다.",
      "`ax.boxplot([df.loc[df[group_col] == g, value_col] for g in order])` 다음 `ax.set_xticks(range(1, len(order) + 1), order)`, `ax.set_ylabel(value_col)`입니다.",
      "`ax.imshow(corr, cmap='RdBu_r', vmin=-1, vmax=1)`가 색 범위를 고정합니다. 눈금 글자는 `ax.set_xticks(range(len(cols)), cols)`로 붙입니다.",
    ],
    solution: py`
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
df = pd.DataFrame({
    "group": rng.choice(["a", "b", "c"], size=200),
    "x": rng.normal(0, 1, 200),
})
df["y"] = 2 * df["x"] + rng.normal(0, 1, 200)
df["z"] = rng.lognormal(0, 0.8, 200)

def hist_panel(df, col, bins_list):
    fig, axes = plt.subplots(1, len(bins_list), figsize=(4 * len(bins_list), 3))
    axes = np.atleast_1d(axes)
    for ax, b in zip(axes, bins_list):
        ax.hist(df[col], bins=b)
        ax.set_title(f"bins={b}")
        ax.set_xlabel(col)
    return fig

def group_boxplot(df, value_col, group_col, order):
    fig, ax = plt.subplots()
    ax.boxplot([df.loc[df[group_col] == g, value_col] for g in order])
    ax.set_xticks(range(1, len(order) + 1), order)
    ax.set_ylabel(value_col)
    return fig

def corr_heatmap(df, cols):
    corr = df[cols].corr()
    fig, ax = plt.subplots()
    im = ax.imshow(corr, cmap="RdBu_r", vmin=-1, vmax=1)
    ax.set_xticks(range(len(cols)), cols)
    ax.set_yticks(range(len(cols)), cols)
    fig.colorbar(im)
    return fig, corr

hist_panel(df, "z", [5, 30])
group_boxplot(df, "y", "group", ["a", "b", "c"])
fig, corr = corr_heatmap(df, ["x", "y", "z"])
print(corr.round(2))
plt.show()
`,
  },
]);
