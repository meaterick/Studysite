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
    title: "C로 CRC-8 계산과 프레임 검사 구현하기",
    prompt: md`
센서가 보낸 데이터가 전송 중에 바뀌었는지 CRC-8로 확인하는 두 함수를 완성합니다. 보내는 장치는 데이터 뒤에 CRC 1바이트를 붙여 보냅니다. 받는 장치는 데이터로 CRC를 다시 계산해 받은 CRC와 비교합니다. 여기서는 데이터와 CRC를 차례로 저장한 바이트 배열을 **프레임(frame)**이라 합니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`crc8(data, length, poly, init)\` | 데이터 배열, 데이터의 바이트 수, 생성 다항식을 나타내는 8비트 값, CRC의 초깃값 | 계산한 CRC-8 |
| \`frame_ok(frame, length)\` | 프레임 배열, CRC를 포함한 바이트 수 | 받은 CRC가 맞으면 \`true\`, 아니면 \`false\` |

**규칙**

1. \`crc8\`: CRC를 \`init\`으로 정하고, 데이터의 바이트마다 다음을 실행합니다.
   - CRC와 바이트를 XOR한 값을 새 CRC로 정합니다. XOR는 두 비트가 다르면 1, 같으면 0을 만드는 연산입니다.
   - CRC의 최상위 비트가 1이면 왼쪽으로 한 비트 옮긴 값을 \`poly\`와 XOR합니다. 0이면 왼쪽으로 한 비트 옮기기만 합니다. 이 계산을 8번 반복합니다.
2. \`frame_ok\`: 마지막 바이트를 뺀 데이터로 CRC-8을 계산합니다. \`poly\`는 \`0x07\`, \`init\`은 \`0x00\`입니다. 결과가 마지막 바이트와 같으면 \`true\`를 반환합니다.
3. \`length\`가 2보다 작으면 데이터가 한 바이트도 없는 프레임이므로 \`frame_ok\`는 \`false\`를 반환합니다.

데이터가 \`0x01\` 한 바이트이고 \`poly\`가 \`0x07\`, \`init\`이 \`0x00\`이면 CRC는 다음과 같이 바뀝니다.

| 반복 | 옮기기 전의 CRC | 최상위 비트 | 새 CRC |
| --- | --- | ---: | --- |
| 1번째 | \`0x01\` | 0 | \`0x02\` |
| 2~7번째 | \`0x02\`~\`0x40\` | 0 | 매번 한 비트씩 옮겨 \`0x80\` |
| 8번째 | \`0x80\` | 1 | \`0x00\`과 \`0x07\`을 XOR한 \`0x07\` |

다른 데이터의 결과는 다음과 같습니다.

| 데이터 | \`poly\` | \`init\` | CRC-8 |
| --- | --- | --- | --- |
| \`12 34 56\` | \`0x07\` | \`0x00\` | \`0x7C\` |
| \`BE EF\` (온습도 센서 SHT3x 데이터시트의 예) | \`0x31\` | \`0xFF\` | \`0x92\` |

두 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`crc ^= data[i];\` | \`crc\`와 배열 \`data\`의 \`i\`번 원소를 XOR한 값을 \`crc\`에 저장합니다. |
| \`crc & 0x80\` | \`crc\`의 최상위 비트만 남긴 값입니다. 0이 아니면 최상위 비트는 1입니다. |
| \`(uint8_t)(crc << 1)\` | \`crc\`를 왼쪽으로 한 비트 옮기고 아래쪽 8비트만 남긴 값입니다. |
| \`조건 ? x : y\` | 조건이 참이면 \`x\`, 거짓이면 \`y\`입니다. |
| \`frame[length - 1]\` | 배열 \`frame\`의 마지막 원소입니다. 원소의 번호가 0부터 시작하기 때문입니다. |

\`main\`이 출력하는 괄호 안의 값은 올바른 결과입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

uint8_t crc8(const uint8_t *data, size_t length, uint8_t poly, uint8_t init) {
    uint8_t crc = init;
    // TODO: 바이트마다 CRC와 XOR하고, 최상위 비트를 확인하며
    // 한 비트씩 8번 옮깁니다.
    return crc;
}

bool frame_ok(const uint8_t *frame, size_t length) {
    // TODO: length를 먼저 확인하고, 데이터로 계산한 CRC를
    // 마지막 바이트와 비교합니다.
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

TEST("crc8: 데이터가 없으면 init을 그대로 반환한다") {
    uint8_t v[] = {0x55};
    CHECK_HEX(crc8(v, 0, 0x31, 0xFF), 0xFF, "length가 0일 때 crc8의 반환값");
}

TEST("frame_ok: 마지막 바이트가 데이터의 CRC와 같으면 true") {
    uint8_t frame[] = {0x12, 0x34, 0x56, 0x7C}, small[] = {0x01, 0x07};
    CHECK(frame_ok(small, 2), "0x01의 CRC는 0x07이므로 {0x01, 0x07}은 true여야 합니다.");
    CHECK(frame_ok(frame, 4), "{0x12, 0x34, 0x56, 0x7C}의 마지막 바이트는 앞 3바이트의 CRC와 같으므로 true여야 합니다.");
}

TEST("frame_ok: 합이 같은 오류와 순서가 바뀐 오류도 검출한다") {
    uint8_t changed[] = {0x14, 0x32, 0x56, 0x7C}, swapped[] = {0x34, 0x12, 0x56, 0x7C}, good[] = {0x12, 0x34, 0x56, 0x7C};
    CHECK(frame_ok(good, 4), "바뀌지 않은 프레임은 true여야 합니다.");
    CHECK(!frame_ok(changed, 4), "0x12가 0x14로, 0x34가 0x32로 바뀌었으므로 false여야 합니다.");
    CHECK(!frame_ok(swapped, 4), "앞의 두 바이트의 순서가 바뀌었으므로 false여야 합니다.");
}

TEST("frame_ok: length가 0이나 1이면 배열을 읽지 않고 false") {
    uint8_t zero[] = {0x00};
    CHECK(!frame_ok(zero, 1), "length가 1이면 데이터 없이 CRC만 있으므로 false여야 합니다.");
    CHECK(!frame_ok(NULL, 0), "length가 0이면 읽을 바이트가 없으므로 false여야 합니다.");
}
`,
    hints: [
      "`crc8`부터 완성합니다. 반복문 안에 반복문을 하나 더 작성합니다. 바깥 반복문은 데이터의 바이트마다 실행하고, 안쪽 반복문은 바이트 하나마다 8번 실행합니다. 바깥 반복문에서 먼저 바이트를 XOR한 다음 안쪽 반복문을 시작합니다. `frame_ok`에서는 완성한 `crc8`을 호출합니다.",
      "최상위 비트는 옮기기 **전에** 확인합니다. 왼쪽으로 옮긴 뒤에는 그 비트가 남아 있지 않습니다. `frame_ok`에서는 `length`를 가장 먼저 확인합니다. `length`의 자료형 `size_t`는 음수를 저장할 수 없어서, `length`가 0이면 `length - 1`이 매우 큰 수가 됩니다.",
      "바깥 반복문은 `for (size_t i = 0; i < length; i++)`이고, 첫 문장은 `crc ^= data[i];`입니다. 안쪽 반복문에서는 `if (crc & 0x80)`이면 `crc = (uint8_t)(crc << 1 ^ poly);`를 실행합니다. 아니면 `crc = (uint8_t)(crc << 1);`을 실행합니다. `frame_ok`는 `return crc8(frame, length - 1, 0x07, 0x00) == frame[length - 1];`로 끝냅니다.",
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
