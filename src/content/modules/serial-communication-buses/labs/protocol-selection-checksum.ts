import { defineExercises, md, py } from "../../../kit";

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
]);
