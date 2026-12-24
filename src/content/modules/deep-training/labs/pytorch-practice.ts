import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "마이크로배치 기울기 누적(Gradient Accumulation) 구현하기",
    prompt: md`
GPU 메모리가 부족해 큰 배치 크기 $N$을 한 번에 올릴 수 없을 때, 배치를 $K$개의 마이크로배치로 나눠 기울기를 누적한 뒤 한 번만 갱신합니다.

선형 회귀 평균제곱오차 $L(w) = \frac{1}{N}\sum_{i=1}^N (x_i^\top w - y_i)^2$의 기울기 $\nabla_w L = \frac{2}{N} X^\top (Xw - y)$를 다음 함수로 구현합니다.

- \`accumulated_grad(X, y, w, accum_steps)\`: 전체 배치 \`X\`, \`y\`를 \`accum_steps\`개의 마이크로배치로 균등 분할합니다. 각 마이크로배치의 평균 손실 기울기를 \`accum_steps\`로 나눠 \`grad_acc\`에 더한 뒤 \`(grad_acc, micro_grads)\`를 돌려줍니다.
- 반환된 \`grad_acc\`는 전체 배치 한 번으로 구한 기울기와 같아야 합니다.
`,
    starter: py`
import numpy as np

def mse_grad(X, y, w):
    err = X @ w - y
    return (2.0 / len(X)) * (X.T @ err)

def accumulated_grad(X, y, w, accum_steps):
    n = len(X)
    assert n % accum_steps == 0
    chunk = n // accum_steps
    grad_acc = np.zeros_like(w, dtype=float)
    micro_grads = []
    # TODO: X, y를 chunk 크기 마이크로배치로 나눠 mse_grad를 구하고,
    # accum_steps로 나눈 값을 grad_acc에 누적합니다.
    # 각 마이크로배치의 원래 기울기(나누기 전)는 micro_grads에 기록합니다.
    return grad_acc, micro_grads

rng = np.random.default_rng(0)
X = rng.normal(size=(32, 4))
y = rng.normal(size=32)
w = rng.normal(size=4)
g_full = mse_grad(X, y, w)
g_acc, mgs = accumulated_grad(X, y, w, accum_steps=4)
print("최대 오차:", np.max(np.abs(g_full - g_acc)))
`,
    tests: py`
import numpy as np

rng = np.random.default_rng(42)
X = rng.normal(size=(64, 5))
y = rng.normal(size=64)
w = rng.normal(size=5)

@test("마이크로배치 개수가 accum_steps와 같다")
def _():
    _, mgs = accumulated_grad(X, y, w, 4)
    assert len(mgs) == 4, f"기대 4개, 실제 {len(mgs)}개"

@test("누적 기울기가 전체 배치 기울기와 일치한다 (accum_steps=4)")
def _():
    g_full = mse_grad(X, y, w)
    g_acc, _ = accumulated_grad(X, y, w, 4)
    assert np.allclose(g_acc, g_full, atol=1e-10), f"오차 {np.max(np.abs(g_acc - g_full)):.2e}"

@test("accum_steps=8에서도 전체 배치 기울기와 일치한다")
def _():
    g_full = mse_grad(X, y, w)
    g_acc, mgs = accumulated_grad(X, y, w, 8)
    assert len(mgs) == 8 and np.allclose(g_acc, g_full, atol=1e-10)

@test("각 마이크로배치 기울기가 서로 다르다(전체 배치를 그대로 쓰지 않음)")
def _():
    _, mgs = accumulated_grad(X, y, w, 4)
    assert not np.allclose(mgs[0], mgs[1])
`,
    hints: [
      "`for step in range(accum_steps):`로 `start = step * chunk`, `end = start + chunk` 구간을 슬라이싱합니다.",
      "각 마이크로배치에서 `g = mse_grad(X[start:end], y[start:end], w)`를 구한 뒤 `micro_grads.append(g)`와 `grad_acc += g / accum_steps`를 실행합니다.",
    ],
    solution: py`
import numpy as np

def mse_grad(X, y, w):
    err = X @ w - y
    return (2.0 / len(X)) * (X.T @ err)

def accumulated_grad(X, y, w, accum_steps):
    n = len(X)
    assert n % accum_steps == 0
    chunk = n // accum_steps
    grad_acc = np.zeros_like(w, dtype=float)
    micro_grads = []
    for step in range(accum_steps):
        start = step * chunk
        end = start + chunk
        g = mse_grad(X[start:end], y[start:end], w)
        micro_grads.append(g)
        grad_acc += g / accum_steps
    return grad_acc, micro_grads

rng = np.random.default_rng(0)
X = rng.normal(size=(32, 4))
y = rng.normal(size=32)
w = rng.normal(size=4)
g_full = mse_grad(X, y, w)
g_acc, mgs = accumulated_grad(X, y, w, accum_steps=4)
print("최대 오차:", np.max(np.abs(g_full - g_acc)))
`,
  },
  {
    key: "ex2",
    title: "FP16 동적 Loss Scaling 시뮬레이션 구현하기",
    prompt: md`
PyTorch의 \`GradScaler\`처럼 FP16 기울기 계산에서 underflow를 막고 overflow 시 배율을 낮추는 동적 loss scaling 한 스텝을 구현합니다.

\`dynamic_loss_scale_step(grads_fp32, scale, backoff_factor=0.5, growth_factor=2.0, growth_interval=2, steps_since_overflow=0)\`는 다음을 수행합니다.

1. \`grads_fp32 * scale\`을 \`np.float16\`으로 변환합니다(\`with np.errstate(over="ignore"):\` 안에서 수행).
2. 변환된 배열에 \`inf\`나 \`NaN\`이 하나라도 있으면(\`not np.all(np.isfinite(scaled_fp16))\`) 이번 갱신을 건너뛰고 \`(None, scale * backoff_factor, 0)\`을 반환합니다.
3. 모두 유한하면 \`scaled_fp16.astype(np.float32) / scale\`로 원래 크기의 FP32 기울기를 복원합니다. \`steps = steps_since_overflow + 1\`이 \`growth_interval\` 이상이면 \`scale\`에 \`growth_factor\`를 곱하고 카운터를 \`0\`으로 되돌립니다. \`(unscaled, next_scale, next_steps)\`를 반환합니다.
`,
    starter: py`
import numpy as np

def dynamic_loss_scale_step(
    grads_fp32,
    scale,
    backoff_factor=0.5,
    growth_factor=2.0,
    growth_interval=2,
    steps_since_overflow=0,
):
    grads_fp32 = np.asarray(grads_fp32, dtype=np.float32)
    # TODO: scale을 곱해 float16으로 변환하고, inf/nan 여부를 확인해
    # overflow면 (None, scale * backoff_factor, 0)을,
    # 정상이면 unscale된 float32 기울기와 갱신된 (next_scale, next_steps)를 반환합니다.
    return None, scale, steps_since_overflow

g_tiny = np.array([1e-8, -2e-8], dtype=np.float32)
unscaled, new_scale, cnt = dynamic_loss_scale_step(g_tiny, scale=1024.0)
print("복원:", unscaled, "다음 배율:", new_scale, "카운터:", cnt)
`,
    tests: py`
import numpy as np

@test("작은 기울기(1e-8)가 underflow 없이 복원된다")
def _():
    g = np.array([1e-8, -2e-8], dtype=np.float32)
    unscaled, next_scale, cnt = dynamic_loss_scale_step(g, scale=1024.0, growth_interval=2, steps_since_overflow=0)
    assert unscaled is not None, "overflow로 잘못 판정했습니다"
    assert np.allclose(unscaled, g, rtol=0.05), f"복원값 {unscaled}"
    assert next_scale == 1024.0 and cnt == 1

@test("overflow 발생 시 갱신을 건너뛰고 배율을 줄이며 카운터를 0으로 초기화한다")
def _():
    g = np.array([100.0, 0.5], dtype=np.float32)
    unscaled, next_scale, cnt = dynamic_loss_scale_step(g, scale=1024.0, backoff_factor=0.5, steps_since_overflow=1)
    assert unscaled is None
    assert approx(next_scale, 512.0, 1e-6)
    assert cnt == 0

@test("growth_interval만큼 연속 정상 스텝이면 배율을 늘리고 카운터를 0으로 되돌린다")
def _():
    g = np.array([1e-4, -3e-4], dtype=np.float32)
    _, s1, c1 = dynamic_loss_scale_step(g, scale=512.0, growth_factor=2.0, growth_interval=2, steps_since_overflow=0)
    assert approx(s1, 512.0, 1e-6) and c1 == 1
    unscaled, s2, c2 = dynamic_loss_scale_step(g, scale=s1, growth_factor=2.0, growth_interval=2, steps_since_overflow=c1)
    assert unscaled is not None
    assert approx(s2, 1024.0, 1e-6) and c2 == 0
`,
    hints: [
      "`with np.errstate(over=\"ignore\"): scaled_fp16 = (grads_fp32 * scale).astype(np.float16)`로 변환한 뒤 `np.all(np.isfinite(scaled_fp16))`를 검사합니다.",
      "정상일 때는 `unscaled = scaled_fp16.astype(np.float32) / scale`로 복원하고, `next_steps = steps_since_overflow + 1`이 `growth_interval` 이상이면 `next_scale = scale * growth_factor`, `next_steps = 0`으로 설정합니다.",
    ],
    solution: py`
import numpy as np

def dynamic_loss_scale_step(
    grads_fp32,
    scale,
    backoff_factor=0.5,
    growth_factor=2.0,
    growth_interval=2,
    steps_since_overflow=0,
):
    grads_fp32 = np.asarray(grads_fp32, dtype=np.float32)
    with np.errstate(over="ignore"):
        scaled_fp16 = (grads_fp32 * scale).astype(np.float16)
    if not np.all(np.isfinite(scaled_fp16)):
        return None, scale * backoff_factor, 0
    unscaled = scaled_fp16.astype(np.float32) / scale
    next_steps = steps_since_overflow + 1
    next_scale = scale
    if next_steps >= growth_interval:
        next_scale = scale * growth_factor
        next_steps = 0
    return unscaled, next_scale, next_steps

g_tiny = np.array([1e-8, -2e-8], dtype=np.float32)
unscaled, new_scale, cnt = dynamic_loss_scale_step(g_tiny, scale=1024.0)
print("복원:", unscaled, "다음 배율:", new_scale, "카운터:", cnt)
`,
  },
  {
    key: "ex3",
    title: "전역 L2 노름 기울기 클리핑(Gradient Norm Clipping) 구현하기",
    prompt: md`
PyTorch의 \`torch.nn.utils.clip_grad_norm_\`는 모델 전체 파라미터 기울기의 전역 L2 노름 $\|g\|_2 = \sqrt{\sum_k \|g_k\|_2^2}$가 \`max_norm\`을 넘을 때 모든 기울기에 같은 축소 계수 $\frac{\text{max\_norm}}{\|g\|_2 + \epsilon}$을 곱해 방향은 유지하고 크기만 제한합니다.

\`clip_grad_norm(grads, max_norm, eps=1e-6)\`를 구현합니다.

- 입력 \`grads\`는 여러 층의 기울기를 담은 NumPy 배열 리스트입니다.
- \`total_norm\`(클리핑 전 전역 L2 노름, \`float\`)을 계산하고, \`clip_coef = max_norm / (total_norm + eps)\`가 \`1.0\`보다 작을 때만 모든 배열에 \`clip_coef\`를 곱합니다. 그렇지 않으면 각 배열을 복사해 그대로 둡니다.
- \`(clipped_grads, total_norm)\`을 반환합니다.
`,
    starter: py`
import numpy as np

def clip_grad_norm(grads, max_norm, eps=1e-6):
    # TODO: 모든 층 기울기의 전역 L2 노름 total_norm을 구하고,
    # clip_coef = max_norm / (total_norm + eps) < 1.0이면 모든 배열에 clip_coef를 곱합니다.
    total_norm = 0.0
    clipped = [np.array(g, dtype=float, copy=True) for g in grads]
    return clipped, total_norm

grads = [np.array([3.0, 4.0]), np.array([[0.0, 12.0]])]
clipped, norm = clip_grad_norm(grads, max_norm=6.5)
print("원래 노름:", round(norm, 3), "클리핑 후 노름:", round(np.sqrt(sum(np.sum(g**2) for g in clipped)), 3))
`,
    tests: py`
import numpy as np

@test("전역 L2 노름이 max_norm 이하이면 기울기가 변하지 않는다")
def _():
    grads = [np.array([0.3, 0.4]), np.array([0.0, 0.0])]
    clipped, norm = clip_grad_norm(grads, max_norm=1.0)
    assert approx(norm, 0.5, 1e-6)
    assert np.allclose(clipped[0], grads[0]) and np.allclose(clipped[1], grads[1])
    near, norm = clip_grad_norm([np.array([0.54, 0.72])], max_norm=1.0)
    assert approx(norm, 0.9, 1e-6)
    assert np.allclose(near[0], [0.54, 0.72]), "노름 0.9는 한도 1.0보다 작으므로 기울기를 키우거나 줄이면 안 됩니다."

@test("전역 L2 노름이 max_norm을 넘으면 크기가 max_norm 이하로 줄어든다")
def _():
    grads = [np.array([3.0, 4.0]), np.array([[0.0, 12.0]])]  # norm = sqrt(9+16+144) = 13
    clipped, norm = clip_grad_norm(grads, max_norm=6.5)
    assert approx(norm, 13.0, 1e-6), f"원래 노름 {norm}"
    new_norm = float(np.sqrt(sum(np.sum(g ** 2) for g in clipped)))
    assert approx(new_norm, 6.5, 1e-4) and new_norm <= 6.5 + 1e-6

@test("모든 층에 같은 비율을 곱하므로 기울기 방향과 층간 비율이 보존된다")
def _():
    grads = [np.array([6.0, 8.0]), np.array([0.0, 10.0])]
    clipped, _ = clip_grad_norm(grads, max_norm=2.0)
    ratio0 = clipped[0][0] / grads[0][0]
    ratio1 = clipped[1][1] / grads[1][1]
    assert approx(ratio0, ratio1, 1e-6), f"비율 불일치: {ratio0} vs {ratio1}"
`,
    hints: [
      "`total_norm = float(np.sqrt(sum(float(np.sum(np.asarray(g, dtype=float) ** 2)) for g in grads)))`로 모든 층의 제곱합에 제곱근을 취합니다.",
      "`clip_coef = max_norm / (total_norm + eps)`를 구한 뒤 `scale = clip_coef if clip_coef < 1.0 else 1.0`으로 두고 각 배열에 `scale`을 곱해 새 리스트로 반환합니다.",
    ],
    solution: py`
import numpy as np

def clip_grad_norm(grads, max_norm, eps=1e-6):
    arrays = [np.asarray(g, dtype=float) for g in grads]
    total_norm = float(np.sqrt(sum(float(np.sum(g ** 2)) for g in arrays)))
    clip_coef = max_norm / (total_norm + eps)
    scale = clip_coef if clip_coef < 1.0 else 1.0
    clipped = [g * scale for g in arrays]
    return clipped, total_norm

grads = [np.array([3.0, 4.0]), np.array([[0.0, 12.0]])]
clipped, norm = clip_grad_norm(grads, max_norm=6.5)
print("원래 노름:", round(norm, 3), "클리핑 후 노름:", round(np.sqrt(sum(np.sum(g**2) for g in clipped)), 3))
`,
  },
]);
