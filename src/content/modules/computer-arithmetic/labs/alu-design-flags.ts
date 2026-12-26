import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "32비트 ALU 함수 만들기",
    prompt: md`
본문의 4비트 ALU를 원하는 비트 수로 계산하는 함수로 완성합니다.

**\`alu(a, b, m, s, bits=32)\`**

- 전달받는 값: \`bits\`비트의 부호 없는 정수 \`a\`, \`b\`와 제어 신호 \`m\`, \`s\`
- 반환하는 값: \`(결과, z, n, c, v)\`. 결과는 \`bits\`비트의 부호 없는 정수이고, 나머지는 0 또는 1입니다.

**규칙**

- \`m\`이 1이면 \`b\`의 비트를 뒤집고 1을 더해 뺄셈을 합니다.
- \`s\`가 0이면 AND, 1이면 OR, 2이면 가감산기의 결과, 3이면 $N \oplus V$를 결과로 고릅니다.
- \`n\`, \`c\`, \`v\`는 항상 **가감산기의 결과**로 구합니다. \`z\`는 고른 결과가 0일 때 1입니다.

| 호출 | 결과 |
| --- | --- |
| \`alu(5, 3, 0, 2, 4)\` | \`(8, 0, 1, 0, 1)\` |
| \`alu(5, 5, 1, 2, 4)\` | \`(0, 1, 0, 1, 0)\` |
| \`alu(5, 10, 1, 3, 4)\` | \`(0, 1, 1, 0, 1)\` |
`,
    starter: py`
def alu(a, b, m, s, bits=32):
    mask = (1 << bits) - 1
    # TODO: 가감산기의 합과 n, c, v를 구합니다.
    # TODO: s에 따라 결과를 고르고 z를 구합니다.
    return 0, 0, 0, 0, 0

print(alu(5, 3, 0, 2, 4))
print(alu(5, 5, 1, 2, 4))
print(alu(5, 10, 1, 3, 4))
`,
    tests: py`
@test("alu: AND와 OR")
def _():
    assert alu(12, 10, 0, 0)[0] == 8, f"AND의 결과: {alu(12, 10, 0, 0)[0]}"
    assert alu(12, 10, 0, 1)[0] == 14, f"OR의 결과: {alu(12, 10, 0, 1)[0]}"

@test("alu: 32비트 덧셈과 뺄셈")
def _():
    assert alu(0xFFFFFFFF, 1, 0, 2) == (0, 1, 0, 1, 0), f"-1 + 1의 결과: {alu(0xFFFFFFFF, 1, 0, 2)}"
    assert alu(0x7FFFFFFF, 1, 0, 2) == (0x80000000, 0, 1, 0, 1), f"가장 큰 정수 + 1의 결과: {alu(0x7FFFFFFF, 1, 0, 2)}"
    assert alu(3, 5, 1, 2) == (0xFFFFFFFE, 0, 1, 0, 0), f"3 - 5의 결과: {alu(3, 5, 1, 2)}"

@test("alu: 4비트의 모든 입력에서 덧셈과 뺄셈이 맞다")
def _():
    value = lambda x: x - 16 if x > 7 else x
    for a in range(16):
        for b in range(16):
            for m in (0, 1):
                true = value(a) - value(b) if m else value(a) + value(b)
                out, z, n, c, v = alu(a, b, m, 2, 4)
                assert out == true & 15, f"a={a}, b={b}, m={m}의 결과: {out}"
                assert v == int(not -8 <= true <= 7), f"a={a}, b={b}, m={m}의 v: {v}"
                assert c == (int(a >= b) if m else int(a + b > 15)), f"a={a}, b={b}, m={m}의 c: {c}"
                assert (z, n) == (int(out == 0), out >> 3), f"a={a}, b={b}, m={m}의 z, n: {z}, {n}"

@test("alu: slt는 부호 있는 수로 비교한다")
def _():
    value = lambda x: x - 16 if x > 7 else x
    for a in range(16):
        for b in range(16):
            out, z, *_ = alu(a, b, 1, 3, 4)
            assert out == int(value(a) < value(b)), f"{value(a)} < {value(b)}의 결과: {out}"
            assert z == 1 - out, "z는 고른 결과로 구해야 합니다"
`,
    hints: [
      "먼저 가감산기의 합을 구합니다. `m`이 1이면 `b ^ mask`로 비트를 뒤집고, 두 수와 `m`을 더합니다. 마스크를 적용하기 전의 합에서 자리올림을 구합니다.",
      "오버플로는 더한 두 수의 부호가 같고 결과의 부호가 다를 때 생깁니다. 이때 비교할 둘째 수는 `b`가 아니라 뒤집은 값입니다.",
      "`total = a + y + m`, `out = total & mask`, `n = out >> (bits - 1)`, `c = total >> bits`, `v = (~(a ^ y) & (a ^ out) & mask) >> (bits - 1)`을 구하고 `result = [a & b, a | b, out, n ^ v][s]`로 고릅니다.",
    ],
    solution: py`
def alu(a, b, m, s, bits=32):
    mask = (1 << bits) - 1
    y = b ^ mask if m else b
    total = a + y + m
    out = total & mask
    n = out >> (bits - 1)
    c = total >> bits
    v = (~(a ^ y) & (a ^ out) & mask) >> (bits - 1)
    result = [a & b, a | b, out, n ^ v][s]
    return result, int(result == 0), n, c, v

print(alu(5, 3, 0, 2, 4))
print(alu(5, 5, 1, 2, 4))
print(alu(5, 10, 1, 3, 4))
`,
  },
  {
    key: "ex2",
    title: "배럴 시프터의 단계별 출력",
    prompt: md`
32비트 배럴 시프터의 단계마다 나오는 값을 구합니다.

**\`barrel_shift(value, amount, kind)\`**

- 전달받는 값: 32비트 부호 없는 정수 \`value\`, 0부터 31까지의 이동량 \`amount\`, 종류 \`kind\`(\`"sll"\`, \`"srl"\`, \`"sra"\` 가운데 하나)
- 반환하는 값: 16, 8, 4, 2, 1비트 단계를 차례로 지난 뒤의 값 다섯 개를 담은 리스트. 값은 모두 32비트 부호 없는 정수입니다.

**규칙**

- 이동량의 해당 비트가 1인 단계에서만 이동합니다. 0이면 앞 단계의 값을 그대로 사용합니다.
- \`sll\`은 왼쪽, \`srl\`과 \`sra\`는 오른쪽으로 이동합니다. \`sra\`는 빈 자리를 부호 비트로 채웁니다.

예를 들어 \`barrel_shift(1, 13, "sll")\`은 \`[0x1, 0x100, 0x1000, 0x1000, 0x2000]\`입니다.
`,
    starter: py`
def barrel_shift(value, amount, kind):
    outputs = []
    for step in (16, 8, 4, 2, 1):
        # TODO: 이동량에서 이 단계의 비트가 1이면 value를
        # step비트 이동합니다.
        outputs.append(value)
    return outputs

print([hex(v) for v in barrel_shift(1, 13, "sll")])
print([hex(v) for v in barrel_shift(0x80000000, 5, "sra")])
`,
    tests: py`
@test("barrel_shift: 왼쪽 이동의 단계별 출력")
def _():
    got = barrel_shift(1, 13, "sll")
    assert got == [0x1, 0x100, 0x1000, 0x1000, 0x2000], f"결과: {[hex(v) for v in got]}"

@test("barrel_shift: 왼쪽 이동의 결과는 32비트를 넘지 않는다")
def _():
    got = barrel_shift(0xFFFFFFFF, 31, "sll")
    assert got[-1] == 0x80000000, f"마지막 출력: {got[-1]:#x}"
    assert all(v < 1 << 32 for v in got), "32비트를 넘는 값이 있습니다"

@test("barrel_shift: srl은 빈 자리를 0으로 채운다")
def _():
    got = barrel_shift(0x80000000, 5, "srl")
    assert got == [0x80000000, 0x80000000, 0x8000000, 0x8000000, 0x4000000], f"결과: {[hex(v) for v in got]}"

@test("barrel_shift: sra는 빈 자리를 부호 비트로 채운다")
def _():
    got = barrel_shift(0x80000000, 5, "sra")
    assert got == [0x80000000, 0x80000000, 0xF8000000, 0xF8000000, 0xFC000000], f"결과: {[hex(v) for v in got]}"
    assert barrel_shift(0x7FFFFFFF, 30, "sra")[-1] == 1

@test("barrel_shift: 모든 이동량에서 한 번에 이동한 값과 같다")
def _():
    for value in (0x12345678, 0xF0000001):
        signed = value - (1 << 32) if value >> 31 else value
        for k in range(32):
            assert barrel_shift(value, k, "sll")[-1] == (value << k) & 0xFFFFFFFF, f"sll {k}비트"
            assert barrel_shift(value, k, "srl")[-1] == value >> k, f"srl {k}비트"
            assert barrel_shift(value, k, "sra")[-1] == (signed >> k) & 0xFFFFFFFF, f"sra {k}비트"
`,
    hints: [
      "이 단계에서 이동할지는 `amount & step`이 0이 아닌지로 확인합니다. 단계의 크기가 2의 거듭제곱이므로 비트 하나만 남습니다.",
      "왼쪽으로 이동한 뒤에는 하위 32비트만 남깁니다. `sra`에서 부호 비트가 1이면 이동한 뒤 상위 `step`비트를 1로 채워야 합니다.",
      "부호로 채우는 값은 `((1 << step) - 1) << (32 - step)`입니다. `kind == \"sra\"`이고 `value >> 31`이 1일 때 이 값을 OR로 더합니다. 부호는 이동하기 전에 확인합니다.",
    ],
    solution: py`
def barrel_shift(value, amount, kind):
    outputs = []
    for step in (16, 8, 4, 2, 1):
        if amount & step:
            if kind == "sll":
                value = (value << step) & 0xFFFFFFFF
            else:
                fill = 0
                if kind == "sra" and value >> 31:
                    fill = ((1 << step) - 1) << (32 - step)
                value = value >> step | fill
        outputs.append(value)
    return outputs

print([hex(v) for v in barrel_shift(1, 13, "sll")])
print([hex(v) for v in barrel_shift(0x80000000, 5, "sra")])
`,
  },
]);
