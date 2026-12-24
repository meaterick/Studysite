import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "가우시안 KL, 재매개변수화, ELBO 손실, 점수(score) 변환",
    prompt: md`
본문에서 유도한 VAE와 점수 기반 확산 모델의 핵심 식을 구현합니다.

1. \`kl_gauss(mu, log_var)\`: 차원마다 독립인 $\mathcal{N}(\mu, \sigma^2)$와 $\mathcal{N}(0, I)$의 KL을 **모든 차원에 대해 합한** 값($\log\sigma^2$ 입력).
2. \`reparam(mu, log_var, eps)\`: 재매개변수화 $z = \mu + \sigma\,\varepsilon$, $\sigma = e^{\log\sigma^2 / 2}$.
3. \`vae_neg_elbo(x, x_hat, mu, log_var, beta=1.0)\`: 복원 제곱오차 합 $\sum (x - \hat x)^2$에 $\beta \cdot \text{KL}$을 더한 VAE 음의 ELBO 손실.
4. \`eps_to_score(eps_hat, alpha_bar_t)\`: DDPM이 예측한 노이즈 $\hat\varepsilon$을 로그밀도 기울기(score) $\nabla_x \log p(x_t) = -\dfrac{\hat\varepsilon}{\sqrt{1 - \bar\alpha_t}}$로 변환합니다.
`,
    starter: py`
import numpy as np

def kl_gauss(mu, log_var):
    return 0.0  # TODO

def reparam(mu, log_var, eps):
    return mu  # TODO

def vae_neg_elbo(x, x_hat, mu, log_var, beta=1.0):
    return 0.0  # TODO: sum((x - x_hat) ** 2) + beta * kl_gauss(mu, log_var)

def eps_to_score(eps_hat, alpha_bar_t):
    return np.zeros_like(eps_hat, dtype=float)  # TODO: -eps_hat / sqrt(1 - alpha_bar_t)

print(kl_gauss(np.array([1.5]), np.log(np.array([0.25]))))
print(vae_neg_elbo(np.array([1.0, 2.0]), np.array([1.0, 1.5]), np.zeros(2), np.zeros(2)))
print(eps_to_score(np.array([0.5, -1.0]), 0.75))
`,
    tests: py`
import numpy as np

@test("표준정규면 KL = 0, 본문 예제(μ=1.5, σ=0.5) ≈ 1.4431")
def _():
    assert approx(kl_gauss(np.zeros(3), np.zeros(3)), 0.0)
    assert approx(kl_gauss(np.array([1.5]), np.log(np.array([0.25]))), 0.5 * (2.25 + 0.25 - 1 - np.log(0.25)))

@test("여러 차원은 합한다")
def _():
    mu, lv = np.array([1.0, -2.0]), np.array([0.0, np.log(4.0)])
    expect = 0.5 * (1 + 1 - 1 - 0) + 0.5 * (4 + 4 - 1 - np.log(4))
    assert approx(kl_gauss(mu, lv), expect)

@test("재매개변수화: μ = 1, log σ² = log 4이면 z = 1 + 2ε")
def _():
    got = reparam(np.array([1.0, 1.0, 1.0]), np.log(4.0), np.array([-1.0, 0.0, 1.5]))
    assert approx(got, [-1.0, 1.0, 4.0])

@test("재매개변수화 샘플의 평균·표준편차가 μ, σ와 맞다")
def _():
    eps = np.random.default_rng(0).normal(size=200_000)
    z = reparam(2.0, np.log(9.0), eps)
    assert abs(np.mean(z) - 2.0) < 0.03 and abs(np.std(z) - 3.0) < 0.03, f"평균 {np.mean(z):.3f}, 표준편차 {np.std(z):.3f}"

@test("vae_neg_elbo = 복원 제곱오차 합 + beta * KL")
def _():
    x, x_hat = np.array([1.0, 2.0]), np.array([1.0, 1.5])
    mu, lv = np.array([1.0, 0.0]), np.zeros(2)
    # recon = 0.25, kl = 0.5
    assert approx(vae_neg_elbo(x, x_hat, mu, lv, beta=1.0), 0.75)
    assert approx(vae_neg_elbo(x, x_hat, mu, lv, beta=2.0), 1.25)

@test("eps_to_score: -eps / sqrt(1 - alpha_bar_t)")
def _():
    got = eps_to_score(np.array([0.5, -1.0]), 0.75)
    assert approx(got, [-1.0, 2.0]), f"결과: {got}"
`,
    hints: [
      "`0.5 * np.sum(mu ** 2 + np.exp(log_var) - 1 - log_var)`가 차원별 KL의 합이고, `reparam`은 `mu + np.exp(0.5 * log_var) * eps`입니다.",
      "`vae_neg_elbo`는 `float(np.sum((x - x_hat) ** 2) + beta * kl_gauss(mu, log_var))`, `eps_to_score`는 `-np.asarray(eps_hat, dtype=float) / np.sqrt(1 - alpha_bar_t)`입니다.",
    ],
    solution: py`
import numpy as np

def kl_gauss(mu, log_var):
    mu, log_var = np.asarray(mu, dtype=float), np.asarray(log_var, dtype=float)
    return float(0.5 * np.sum(mu ** 2 + np.exp(log_var) - 1 - log_var))

def reparam(mu, log_var, eps):
    return mu + np.exp(0.5 * np.asarray(log_var, dtype=float)) * eps

def vae_neg_elbo(x, x_hat, mu, log_var, beta=1.0):
    x, x_hat = np.asarray(x, dtype=float), np.asarray(x_hat, dtype=float)
    return float(np.sum((x - x_hat) ** 2) + beta * kl_gauss(mu, log_var))

def eps_to_score(eps_hat, alpha_bar_t):
    return -np.asarray(eps_hat, dtype=float) / np.sqrt(1.0 - alpha_bar_t)

print(kl_gauss(np.array([1.5]), np.log(np.array([0.25]))))
print(vae_neg_elbo(np.array([1.0, 2.0]), np.array([1.0, 1.5]), np.zeros(2), np.zeros(2)))
print(eps_to_score(np.array([0.5, -1.0]), 0.75))
`,
  },
]);
