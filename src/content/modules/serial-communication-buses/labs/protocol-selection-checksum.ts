import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "CRC-8 계산기와 프레임 무결성 검증",
    prompt: md`
센서 패킷 검증용 CRC-8(생성 다항식 \`poly=0x07\`, 초기값 \`init=0x00\`) 함수 두 개를 완성합니다.

1. \`crc8(data, poly=0x07, init=0x00)\`: 바이트 리스트 \`data\`에 대해 8비트 CRC 값을 계산해 \`0..255\` 정수로 돌려줍니다. 각 바이트마다 \`crc ^= (b & 0xFF)\`를 적용한 뒤, 8번 반복하며 최상위 비트(\`0x80\`)가 1이면 \`((crc << 1) ^ poly) & 0xFF\`, 0이면 \`(crc << 1) & 0xFF\`로 갱신합니다.
2. \`verify_frame(frame, poly=0x07, init=0x00)\`: 마지막 1바이트가 CRC인 수신 프레임 \`frame\`(길이 2 이상)에서 앞부분 페이로드의 CRC가 마지막 바이트와 일치하면 \`True\`, 다르면 \`False\`를 돌려줍니다.
`,
    starter: py`
def crc8(data, poly=0x07, init=0x00):
    # TODO: CRC-8 비트 단위 계산을 구현합니다.
    return 0

def verify_frame(frame, poly=0x07, init=0x00):
    # TODO: frame[:-1]의 crc8과 frame[-1]을 비교합니다.
    return False

payload = [0x12, 0x34, 0x56]
c = crc8(payload)
print(hex(c), verify_frame(payload + [c]), verify_frame([0x14, 0x32, 0x56, c]))
`,
    tests: py`
@test("crc8 기본 테스트 벡터 (poly=0x07, init=0x00)")
def _():
    assert crc8([0x12, 0x34, 0x56]) == 0x7C
    assert crc8([0xBE, 0xEF], poly=0x31, init=0xFF) == 0x92

@test("verify_frame 정상 프레임 통과 및 2바이트 상쇄·순서 오류 검출")
def _():
    payload = [0x12, 0x34, 0x56]
    c = crc8(payload)
    assert verify_frame(payload + [c]) is True
    assert verify_frame([0x14, 0x32, 0x56, c]) is False
    assert verify_frame([0x34, 0x12, 0x56, c]) is False
`,
    hints: [
      "`crc = init & 0xFF`로 시작해 `for b in data:` 안에서 `crc ^= b & 0xFF`를 수행합니다.",
      "내부 `for _ in range(8):` 루프에서 `if crc & 0x80: crc = ((crc << 1) ^ poly) & 0xFF` else `crc = (crc << 1) & 0xFF`로 갱신합니다.",
      "`verify_frame`은 `len(frame) >= 2 and crc8(frame[:-1], poly, init) == (frame[-1] & 0xFF)`를 확인합니다.",
    ],
    solution: py`
def crc8(data, poly=0x07, init=0x00):
    crc = init & 0xFF
    for b in data:
        crc ^= b & 0xFF
        for _ in range(8):
            if crc & 0x80:
                crc = ((crc << 1) ^ poly) & 0xFF
            else:
                crc = (crc << 1) & 0xFF
    return crc

def verify_frame(frame, poly=0x07, init=0x00):
    if len(frame) < 2:
        return False
    return crc8(frame[:-1], poly, init) == (frame[-1] & 0xFF)

payload = [0x12, 0x34, 0x56]
c = crc8(payload)
print(hex(c), verify_frame(payload + [c]), verify_frame([0x14, 0x32, 0x56, c]))
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "C로 CRC-8과 프레임 검사 만들기",
    prompt: md`
센서가 보낸 바이트 배열이 중간에 바뀌지 않았는지 확인합니다. 두 함수를 완성합니다.

1. \`crc8(data, length, poly, init)\`: \`init\`에서 시작해 바이트마다 다음을 합니다.
   - 지금까지의 CRC와 바이트를 XOR합니다.
   - 8번 반복합니다. 최상위 비트가 1이면 왼쪽으로 한 칸 민 값을 \`poly\`와 XOR하고, 0이면 밀기만 합니다.
2. \`frame_ok(frame, length)\`: \`frame\`의 마지막 바이트가 그 앞 바이트들의 CRC-8(\`poly\` \`0x07\`, \`init\` \`0x00\`)과 같으면 \`true\`를 돌려줍니다. 데이터가 한 바이트도 없는 프레임, 곧 \`length\`가 2보다 작으면 \`false\`입니다.

| 데이터 | \`poly\` | \`init\` | CRC-8 |
| --- | --- | --- | --- |
| \`12 34 56\` | \`0x07\` | \`0x00\` | \`0x7C\` |
| \`BE EF\` (SHT3x 데이터시트의 예) | \`0x31\` | \`0xFF\` | \`0x92\` |
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

uint8_t crc8(const uint8_t *data, size_t length, uint8_t poly, uint8_t init) {
    uint8_t crc = init;
    // TODO: 바이트마다 XOR하고, 최상위 비트를 보며 8번 시프트합니다.
    return crc;
}

bool frame_ok(const uint8_t *frame, size_t length) {
    // TODO: 길이를 먼저 확인하고, 마지막 바이트를 계산한 CRC와 비교합니다.
    return false;
}

int main(void) {
    uint8_t smbus[] = {0x12, 0x34, 0x56}, sht3x[] = {0xBE, 0xEF};
    printf("SMBus CRC = 0x%02X (7C)\n", crc8(smbus, 3, 0x07, 0x00));
    printf("SHT3x CRC = 0x%02X (92)\n", crc8(sht3x, 2, 0x31, 0xFF));

    uint8_t good[] = {0x12, 0x34, 0x56, 0x7C}, bad[] = {0x14, 0x32, 0x56, 0x7C};
    printf("정상 프레임 %d (1), 손상 프레임 %d (0)\n", frame_ok(good, 4), frame_ok(bad, 4));
    return 0;
}
`,
    tests: c`
TEST("crc8: 12 34 56은 0x7C(poly 0x07, init 0x00)") {
    uint8_t v[] = {0x12, 0x34, 0x56};
    CHECK_HEX(crc8(v, 3, 0x07, 0x00), 0x7C, "crc8({0x12, 0x34, 0x56}, 3, 0x07, 0x00)");
}

TEST("crc8: BE EF는 0x92(poly 0x31, init 0xFF)") {
    uint8_t v[] = {0xBE, 0xEF};
    CHECK_HEX(crc8(v, 2, 0x31, 0xFF), 0x92, "crc8({0xBE, 0xEF}, 2, 0x31, 0xFF)");
}

TEST("crc8: 데이터가 없으면 init을 그대로 돌려준다") {
    uint8_t v[] = {0x55};
    CHECK_HEX(crc8(v, 0, 0x31, 0xFF), 0xFF, "length가 0일 때 crc8");
}

TEST("frame_ok: 맞는 CRC가 붙은 프레임은 true") {
    uint8_t frame[] = {0x12, 0x34, 0x56, 0x7C}, small[] = {0x01, 0x07};
    CHECK(frame_ok(small, 2), "0x01의 CRC는 0x07이므로 {0x01, 0x07}은 true입니다.");
    CHECK(frame_ok(frame, 4), "{0x12, 0x34, 0x56, 0x7C}의 마지막 바이트는 앞 3바이트의 CRC와 같으므로 true입니다.");
}

TEST("frame_ok: 합이 같게 바뀐 데이터와 뒤바뀐 순서도 찾아낸다") {
    uint8_t changed[] = {0x14, 0x32, 0x56, 0x7C}, swapped[] = {0x34, 0x12, 0x56, 0x7C}, good[] = {0x12, 0x34, 0x56, 0x7C};
    CHECK(frame_ok(good, 4), "바뀌지 않은 프레임은 true여야 합니다.");
    CHECK(!frame_ok(changed, 4), "0x12가 0x14로, 0x34가 0x32로 바뀌었으므로 false여야 합니다.");
    CHECK(!frame_ok(swapped, 4), "앞의 두 바이트가 뒤바뀌었으므로 false여야 합니다.");
}

TEST("frame_ok: 길이가 0이나 1이면 배열을 읽지 않고 false") {
    uint8_t zero[] = {0x00};
    CHECK(!frame_ok(zero, 1), "데이터 없이 CRC만 있는 프레임은 false입니다.");
    CHECK(!frame_ok(NULL, 0), "길이가 0이면 false입니다.");
}
`,
    hints: [
      "반복문이 두 겹입니다. 바깥은 바이트마다, 안쪽은 비트마다 8번 돕니다. 최상위 비트는 시프트하기 **전에** 확인합니다. 시프트한 뒤에는 그 비트가 사라집니다.",
      "`length`의 자료형 `size_t`에는 부호가 없어 `length`가 0일 때 `length - 1`은 아주 큰 수가 됩니다. 길이 확인이 가장 먼저 나와야 합니다.",
      "안쪽 반복은 `crc = (crc & 0x80) ? (uint8_t)(crc << 1 ^ poly) : (uint8_t)(crc << 1);`이고, 비교는 `return crc8(frame, length - 1, 0x07, 0x00) == frame[length - 1];`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

uint8_t crc8(const uint8_t *data, size_t length, uint8_t poly, uint8_t init) {
    uint8_t crc = init;
    for (size_t i = 0; i < length; i++) {
        crc ^= data[i];
        for (int bit = 0; bit < 8; bit++) {
            crc = (crc & 0x80) ? (uint8_t)(crc << 1 ^ poly) : (uint8_t)(crc << 1);
        }
    }
    return crc;
}

bool frame_ok(const uint8_t *frame, size_t length) {
    if (length < 2) {
        return false;
    }
    return crc8(frame, length - 1, 0x07, 0x00) == frame[length - 1];
}

int main(void) {
    uint8_t smbus[] = {0x12, 0x34, 0x56}, sht3x[] = {0xBE, 0xEF};
    printf("SMBus CRC = 0x%02X (7C)\n", crc8(smbus, 3, 0x07, 0x00));
    printf("SHT3x CRC = 0x%02X (92)\n", crc8(sht3x, 2, 0x31, 0xFF));

    uint8_t good[] = {0x12, 0x34, 0x56, 0x7C}, bad[] = {0x14, 0x32, 0x56, 0x7C};
    printf("정상 프레임 %d (1), 손상 프레임 %d (0)\n", frame_ok(good, 4), frame_ok(bad, 4));
    return 0;
}
`,
  },
]);
