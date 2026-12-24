import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "MCU Flash·SRAM 메모리 예산 계산기",
    prompt: md`
소형 MCU 펌웨어의 링커 섹션 크기(바이트 단위)가 주어졌을 때 Flash와 SRAM 사용량을 계산하고 스택 여유를 판정하는 함수를 완성합니다.

- \`check_memory_budget(flash_kb, sram_kb, text, rodata, data, bss, stack_reserve)\`
  - Flash 사용량: \`flash_used = text + rodata + data\`
  - SRAM 사용량: \`sram_used = data + bss + stack_reserve\`
  - \`sram_free = sram_kb * 1024 - sram_used\`
  - \`fits = (flash_used <= flash_kb * 1024) and (sram_free >= 0)\`
  - 튜플 \`(flash_used, sram_used, sram_free, fits)\`를 돌려줍니다.
`,
    starter: py`
def check_memory_budget(flash_kb, sram_kb, text, rodata, data, bss, stack_reserve):
    # TODO: flash_used, sram_used, sram_free, fits를 계산해 튜플로 반환합니다.
    return 0, 0, 0, False

print(check_memory_budget(128, 32, 18400, 4096, 1024, 6144, 4096))
`,
    tests: py`
@test("표준 32 KB SRAM 예산 정상 통과")
def _():
    assert check_memory_budget(128, 32, 18400, 4096, 1024, 6144, 4096) == (23520, 11264, 21504, True)

@test(".bss가 커서 SRAM 초과 시 fits=False")
def _():
    flash_used, sram_used, sram_free, fits = check_memory_budget(64, 16, 12000, 2000, 1024, 14000, 2048)
    assert flash_used == 15024
    assert sram_used == 17072
    assert sram_free == -688
    assert fits is False

@test("꼭 맞으면 들어가고, 1바이트라도 넘으면 들어가지 않는다")
def _():
    # Flash 64 KB = 65536바이트, SRAM 8 KB = 8192바이트
    assert check_memory_budget(64, 8, 60000, 5024, 512, 6656, 1024) == (65536, 8192, 0, True)
    assert check_memory_budget(64, 8, 60001, 5024, 512, 6656, 1024)[3] is False, "Flash를 1바이트 넘었습니다."
    assert check_memory_budget(64, 8, 60000, 5024, 512, 6657, 1024)[2:] == (-1, False), "SRAM을 1바이트 넘었습니다."

@test("const 조회표를 .rodata로 옮기면 SRAM이 절약됨")
def _():
    # .data 8192 -> .rodata 8192로 이동한 경우
    _, sram_before, _, fits_before = check_memory_budget(64, 8, 8000, 0, 8192, 512, 1024)
    _, sram_after, free_after, fits_after = check_memory_budget(64, 8, 8000, 8192, 0, 512, 1024)
    assert fits_before is False and sram_before == 9728
    assert fits_after is True and sram_after == 1536 and free_after == 6656
`,
    hints: [
      "`.data` 섹션은 초기값이 Flash에 저장되고 실행 시 SRAM에도 올라가므로 `flash_used`와 `sram_used` 양쪽에 모두 더합니다.",
      "`.bss`는 초기값이 0이므로 Flash에는 들어가지 않고 `sram_used`에만 포함됩니다. KB를 바이트로 바꿀 때는 `1024`를 곱합니다.",
    ],
    solution: py`
def check_memory_budget(flash_kb, sram_kb, text, rodata, data, bss, stack_reserve):
    flash_used = text + rodata + data
    sram_used = data + bss + stack_reserve
    sram_free = sram_kb * 1024 - sram_used
    fits = (flash_used <= flash_kb * 1024) and (sram_free >= 0)
    return flash_used, sram_used, sram_free, fits

print(check_memory_budget(128, 32, 18400, 4096, 1024, 6144, 4096))
`,
  },
]);
