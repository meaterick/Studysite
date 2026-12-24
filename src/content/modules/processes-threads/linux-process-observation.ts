import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/linux-process-observation";

export default defineLesson({
  id: "linux-process-observation",
  title: "리눅스에서 프로세스 관찰하기: ps, /proc, vmstat, strace",
  tier: "supplement",
  requires: ["threads-parallel-speedup"],
  goal: "`ps`·`/proc`·`vmstat`·`strace`의 출력을 읽어 프로세스가 느린 원인을 CPU와 I/O로 구분해 진단한다.",
  why: "서버가 느릴 때 코드를 고치기 전에 해야 할 일은 관찰이다. 앞 레슨에서 배운 상태와 문맥 교환, 시스템 콜은 모두 명령 몇 개로 확인할 수 있다.",
  body: md`
### ps: 지금 있는 프로세스와 상태

\`ps\`의 \`STAT\` 열 첫 글자가 프로세스의 상태다.

| 글자 | 뜻 | 앞에서 배운 상태 |
| --- | --- | --- |
| \`R\` | 실행 중이거나 실행을 기다린다 | 실행, 준비 |
| \`S\` | 사건을 기다린다. 신호로 깨울 수 있다 | 대기 |
| \`D\` | 주로 디스크를 기다린다. 신호로 깨울 수 없다 | 대기 |
| \`Z\` | 끝났지만 부모가 종료 코드를 읽지 않았다 | 종료(좀비) |
| \`T\` | 신호를 받아 멈추었다 | (멈춤) |

리눅스는 실행과 준비를 \`R\` 하나로 보여 준다. \`D\` 상태가 오래 이어지면 디스크나 네트워크 저장소가 응답하지 않는지 확인한다.

### /proc: 커널의 기록을 파일로 읽기

리눅스는 커널이 가진 프로세스 정보를 \`/proc\` 아래에 파일처럼 보여 준다. 실제 디스크에 있는 파일이 아니라 읽는 순간 커널이 만들어 주는 내용이다. 다음은 계산만 반복하는 \`yes\`와, 짧게 일하고 쉬기를 되풀이하는 \`bash\`를 2초 동안 실행한 뒤 읽은 \`/proc/<PID>/status\`의 일부다.

\`\`\`text
Name:   yes                      Name:   bash
State:  R (running)              State:  S (sleeping)
voluntary_ctxt_switches:    2    voluntary_ctxt_switches:    76
nonvoluntary_ctxt_switches: 5    nonvoluntary_ctxt_switches: 0
\`\`\`

문맥 교환 횟수가 두 가지로 나뉘어 있다.

- **자발적(voluntary)**: I/O나 \`sleep\`처럼 스스로 CPU를 내놓았다. 대기 상태로 간 횟수다.
- **비자발적(nonvoluntary)**: 할당 시간이 끝나거나 더 급한 프로세스가 와서 빼앗겼다. 준비 상태로 돌아간 횟수다.

\`yes\`는 빼앗긴 횟수가 더 많으므로 CPU를 많이 쓰는 프로그램이고, \`bash\`는 모두 스스로 내놓았으므로 기다리는 시간이 긴 프로그램이다.

:::warn 흔한 오해: 문맥 교환이 많으면 항상 문제다
자발적 교환은 I/O를 하는 프로그램이면 당연히 많다. 살펴볼 것은 비자발적 교환이다. 비자발적 교환이 많고 준비 상태에서 오래 기다린다면 코어보다 많은 스레드가 CPU를 두고 다툰다는 뜻이다.
:::

### vmstat: 컴퓨터 전체의 상태

\`vmstat 1\`은 1초마다 한 줄씩 전체 상태를 보여 준다. 첫 줄은 부팅한 뒤의 평균이므로 둘째 줄부터 본다. 다음은 \`yes\`가 실행 중일 때의 한 줄에서 필요한 열만 옮긴 것이다.

\`\`\`text
procs    -system--    -------cpu-------
 r  b      in   cs     us sy id wa
 1  0    1078  639     10 20 69  0
\`\`\`

| 열 | 뜻 | 살펴볼 신호 |
| --- | --- | --- |
| \`r\` | 실행 중이거나 준비 상태인 수 | 코어 수보다 계속 크면 CPU가 모자란다 |
| \`b\` | 신호로 깨울 수 없는 대기(\`D\`) 상태인 수 | 0보다 계속 크면 저장 장치가 느리다 |
| \`cs\` | 1초 동안의 문맥 교환 수 | 갑자기 늘면 스레드 수를 확인한다 |
| \`us\`, \`sy\` | 사용자 모드, 커널 모드에서 쓴 비율 | \`sy\`가 높으면 시스템 콜이 많다 |
| \`wa\` | I/O를 기다리며 노는 비율 | 높으면 저장 장치가 병목이다 |

\`yes\`는 짧은 문자열을 계속 쓰므로 \`sy\`가 \`us\`보다 높게 나왔다.

### strace -c: 시스템 콜 세기

\`sy\`가 높다면 어떤 시스템 콜이 많은지 \`strace -c\`로 센다. 1 MiB 파일을 1바이트씩 읽는 프로그램에서는 다음 결과가 나온다.

\`\`\`text
% time     seconds  usecs/call     calls    errors syscall
------ ----------- ----------- --------- --------- ----------------
100.00   10.398797           9   1065284           read
\`\`\`

\`read\`가 100만 번 넘게 불렸다. [[lesson:kernel-mode-system-calls]]에서 배운 대로 버퍼를 쓰도록 고칠 근거가 된다. \`strace\`는 시스템 콜마다 프로그램을 멈추고 기록하므로 프로그램이 크게 느려진다. 시간 열은 \`strace\` 자체의 비용이 섞인 값이니 호출 횟수를 중심으로 읽는다.

### 진단 순서

| 순서 | 확인할 것 | 해석 |
| ---: | --- | --- |
| 1 | \`vmstat 1\`의 \`r\`과 \`wa\` | \`r\`이 코어 수를 넘으면 CPU, \`wa\`가 높으면 저장 장치를 본다 |
| 2 | \`ps -eo pid,ppid,stat,pcpu,comm\` | \`R\`이나 \`D\`가 계속되는 프로세스를 찾는다 |
| 3 | \`/proc/<PID>/status\`의 문맥 교환 두 줄 | 스스로 기다리는지, CPU를 빼앗기는지 구분한다 |
| 4 | \`strace -c -p <PID>\` | 어떤 시스템 콜이 많은지 센다 |

명령의 출력은 글자이므로 Python으로 읽어 걸러 낼 수 있다. 첫 줄에서 열 이름을, 나머지 줄에서 값을 얻는다.

\`\`\`python
output = """  PID  PPID STAT COMMAND
10423 10421 S    python3
10424 10423 Z    python3
10430     1 R    yes"""

header, *lines = output.splitlines()
names = header.split()
for line in lines:
    row = dict(zip(names, line.split(None, len(names) - 1)))   # 마지막 열은 나누지 않는다
    print(row["PID"], row["STAT"], row["COMMAND"])
\`\`\`

\`\`\`output
10423 S python3
10424 Z python3
10430 R yes
\`\`\`
`,
  exercises,
  checks: [
    {
      key: "c1",
      question: "코어가 4개인 서버에서 `vmstat 1`의 `r`이 계속 15 안팎이고 `wa`는 0이다. 진단으로 알맞은 것은?",
      choices: [
        "디스크가 느려 여러 프로세스가 읽기가 끝나기를 기다리고 있다.",
        "실행하려는 스레드가 코어보다 많아 CPU를 기다리고 있다.",
        "좀비 프로세스가 15개 쌓여 있다.",
        "네트워크 응답을 기다리는 프로세스가 15개 있다.",
      ],
      answer: 1,
      explanation: "`r`은 실행 중이거나 준비 상태인 수다. 코어 4개에 15개가 몰리면 11개 정도가 늘 차례를 기다린다. 디스크가 원인이라면 `b`나 `wa`가 높고, 네트워크를 기다리는 프로세스는 대기 상태라 `r`에 들어가지 않는다.",
    },
    {
      key: "c2",
      question: "어떤 프로세스의 자발적 문맥 교환이 90,000번, 비자발적 문맥 교환이 12번이다. 이 프로세스에 대한 해석은?",
      choices: [
        "CPU를 거의 다 쓰고 있어 할당 시간이 끝날 때마다 빼앗긴다.",
        "우선순위가 낮아 다른 프로세스에게 계속 밀려난다.",
        "I/O 같은 사건을 자주 기다리며 스스로 CPU를 내놓는다.",
        "부모가 종료 코드를 읽지 않아 좀비가 되었다.",
      ],
      answer: 2,
      explanation: "자발적 교환은 스스로 대기 상태로 간 횟수다. 이 값이 훨씬 크므로 I/O를 자주 하는 프로그램이다. CPU를 많이 쓰거나 밀려나는 프로그램이라면 비자발적 교환이 많아야 한다. 좀비는 실행되지 않으므로 횟수가 늘지 않는다.",
    },
    {
      key: "c3",
      question: "`vmstat`에서 `us`는 5인데 `sy`가 60이다. 다음으로 할 일로 가장 알맞은 것은?",
      choices: [
        "`strace -c`로 어떤 시스템 콜이 많이 불리는지 센다.",
        "계산하는 알고리즘을 시간 복잡도가 더 낮은 것으로 바꾼다.",
        "메모리를 두 배로 늘린다.",
        "프로세스를 모두 끝내고 컴퓨터를 다시 켠다.",
      ],
      answer: 0,
      explanation: "`sy`는 커널 모드에서 쓴 시간이다. 이 값이 높으면 시스템 콜이 지나치게 많을 가능성이 크므로 무엇이 불리는지부터 센다. 계산 알고리즘을 바꾸어 줄어드는 것은 `us`인데 지금은 5에 불과하다.",
    },
  ],
  references: [
    {
      title: "Linux man-pages · ps(1)",
      url: "https://man7.org/linux/man-pages/man1/ps.1.html",
      note: "`STAT` 열의 상태 글자 전체 목록 (영문)",
    },
    {
      title: "Linux man-pages · vmstat(8)",
      url: "https://man7.org/linux/man-pages/man8/vmstat.8.html",
      note: "`vmstat`의 열 설명 (영문)",
    },
    {
      title: "Linux man-pages · strace(1)",
      url: "https://man7.org/linux/man-pages/man1/strace.1.html",
      note: "`-c`, `-e`, `-p` 옵션과 실행 비용에 대한 주의 (영문)",
    },
  ],
});
