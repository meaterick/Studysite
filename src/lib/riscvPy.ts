// 컴퓨터 구조론 실습에서 `from riscv import run`으로 불러 쓰는 Python 모듈.
// RISC-V RV32I와 곱셈·나눗셈 명령어로 쓴 어셈블리 코드를 끝까지 실행하고, 레지스터와 메모리, 실행 기록을 돌려준다.
// 실행 환경에 넣는 일은 pyRunner.ts가, 로컬 검사에서는 scripts/content/check-labs.ts가 한다.
// 그림에 쓰는 TypeScript 실행기(components/diagrams/riscv.ts)와 결과가 같은지는 tests/content/riscv.test.ts가 확인한다.

export const RISCV_PY = String.raw`"""RISC-V 어셈블리 코드를 실행하는 도구 (RV32I와 곱셈·나눗셈 명령어).

    from riscv import run
    m = run("add a0, a0, a1", a0=5, a1=3)
    m["a0"]          # 레지스터의 값(부호 있는 정수): 8
    m.word(0x1000)   # 메모리의 4바이트(부호 있는 정수)
    m.count          # 실행한 명령어의 수
    m.trace          # 실행한 명령어의 주소를 실행한 순서로 담은 리스트

어셈블리 코드를 32비트 기계어의 리스트로 바꾸려면 machine_code(source)를 호출한다.

명령어는 0x0000번지, .data 구역은 0x1000번지부터 저장한다. 스택은 0x8000번지에서 작은 주소 쪽으로 사용한다.
마지막 명령어 다음으로 넘어가거나, 시작할 때 ra에 들어 있던 주소로 돌아가면 실행을 끝낸다.

입출력 장치는 run(source, device=장치, handler="처리기의 레이블")로 연결한다. 0x10000번지부터는 장치의 레지스터다.

    장치.read(offset), 장치.write(offset, value)   # 0x10000 + offset번지를 읽거나 쓸 때 호출한다
    장치.tick()       # 명령어를 하나 실행할 때마다 호출한다(없어도 된다)
    장치.interrupt    # True이면 처리기로 이동한다. 처리기는 mret으로 돌아간다(없어도 된다)
"""
import re
from collections import Counter

MASK = 0xFFFFFFFF
DATA, STACK, IO = 0x1000, 0x8000, 0x10000
NAMES = "zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6".split()
REGISTERS = {name: i for i, name in enumerate(NAMES)} | {f"x{i}": i for i in range(32)} | {"fp": 8}

FORMS = {op: form for ops, form in [
    ("add sub and or xor sll srl sra slt sltu mul mulh mulhsu mulhu div divu rem remu", "rd, rs1, rs2"),
    ("addi andi ori xori slti sltiu", "rd, rs1, imm"),
    ("slli srli srai", "rd, rs1, shamt"),
    ("lw lh lhu lb lbu", "rd, offset(rs1)"),
    ("sw sh sb", "rs2, offset(rs1)"),
    ("beq bne blt bge bltu bgeu", "rs1, rs2, label"),
    ("lui auipc", "rd, imm20"),
    ("jal", "rd, label"),
    ("jalr", "rd, offset(rs1)"),
    ("mret", ""),
] for op in ops.split()}

# 의사 명령어와, 어셈블러가 바꾸어 넣는 실제 명령어
PSEUDO = {
    "nop": "addi zero, zero, 0", "mv": "addi {0}, {1}, 0", "not": "xori {0}, {1}, -1", "neg": "sub {0}, zero, {1}",
    "seqz": "sltiu {0}, {1}, 1", "snez": "sltu {0}, zero, {1}", "la": "lui {0}, %hi({1}); addi {0}, {0}, %lo({1})",
    "beqz": "beq {0}, zero, {1}", "bnez": "bne {0}, zero, {1}", "bltz": "blt {0}, zero, {1}", "bgez": "bge {0}, zero, {1}",
    "bgtz": "blt zero, {0}, {1}", "blez": "bge zero, {0}, {1}", "bgt": "blt {1}, {0}, {2}", "ble": "bge {1}, {0}, {2}",
    "bgtu": "bltu {1}, {0}, {2}", "bleu": "bgeu {1}, {0}, {2}",
    "j": "jal zero, {0}", "jr": "jalr zero, 0({0})", "ret": "jalr zero, 0(ra)", "call": "jal ra, {0}",
}


class AsmError(Exception):
    """어셈블리 코드에서 찾은 오류"""


def signed(value, bits=32):
    """하위 bits비트를 부호 있는 정수로 읽는다."""
    value &= (1 << bits) - 1
    return value - (1 << bits) if value >> (bits - 1) else value


def divide(a, b):
    """0에 가까운 쪽으로 내린 몫. 0으로 나누면 RISC-V의 규칙대로 -1이다."""
    if b == 0:
        return -1
    return abs(a) // abs(b) * (1 if (a < 0) == (b < 0) else -1)


ALU = {
    "add": lambda a, b: a + b, "sub": lambda a, b: a - b,
    "and": lambda a, b: a & b, "or": lambda a, b: a | b, "xor": lambda a, b: a ^ b,
    "sll": lambda a, b: a << (b & 31), "srl": lambda a, b: (a & MASK) >> (b & 31), "sra": lambda a, b: a >> (b & 31),
    "slt": lambda a, b: int(a < b), "sltu": lambda a, b: int((a & MASK) < (b & MASK)),
    "mul": lambda a, b: a * b, "mulh": lambda a, b: a * b >> 32,
    "mulhsu": lambda a, b: a * (b & MASK) >> 32, "mulhu": lambda a, b: (a & MASK) * (b & MASK) >> 32,
    "div": divide, "divu": lambda a, b: (a & MASK) // (b & MASK) if b else -1,
    "rem": lambda a, b: a - b * divide(a, b) if b else a, "remu": lambda a, b: (a & MASK) % (b & MASK) if b else a,
}
# 기계어의 (형식, opcode, funct3, funct7). 이름은 funct3이 0부터 7까지인 순서로 적었고, "-"는 다루지 않는 값이다.
CODES = {op: (form, opcode, funct3, funct7) for form, opcode, funct7, ops in [
    ("R", 0x33, 0x00, "add sll slt sltu xor srl or and"),
    ("R", 0x33, 0x20, "sub - - - - sra"),
    ("R", 0x33, 0x01, "mul mulh mulhsu mulhu div divu rem remu"),
    ("I", 0x13, 0x00, "addi slli slti sltiu xori srli ori andi"),
    ("I", 0x13, 0x20, "- - - - - srai"),
    ("I", 0x03, 0x00, "lb lh lw - lbu lhu"),
    ("I", 0x67, 0x00, "jalr"),
    ("I", 0x73, 0x00, "mret"),
    ("S", 0x23, 0x00, "sb sh sw"),
    ("B", 0x63, 0x00, "beq bne - - blt bge bltu bgeu"),
    ("U", 0x37, 0x00, "lui"),
    ("U", 0x17, 0x00, "auipc"),
    ("J", 0x6F, 0x00, "jal"),
] for funct3, op in enumerate(ops.split()) if op != "-"}
BRANCH = {
    "beq": lambda a, b: a == b, "bne": lambda a, b: a != b, "blt": lambda a, b: a < b, "bge": lambda a, b: a >= b,
    "bltu": lambda a, b: (a & MASK) < (b & MASK), "bgeu": lambda a, b: (a & MASK) >= (b & MASK),
}
SIZE = {"w": 4, "h": 2, "b": 1}


def number(text):
    if re.fullmatch(r"'(\\?.)'", text):
        return ord(text[1:-1].encode().decode("unicode_escape"))
    try:
        return int(text, 0)
    except ValueError:
        raise AsmError(f"수로 읽을 수 없습니다: {text}") from None


def within(value, low, high, what="즉시값은"):
    if not low <= value <= high:
        raise AsmError(f"{what} {low} 이상 {high} 이하여야 합니다. 받은 값: {value}")
    return value


def register(text):
    if text not in REGISTERS:
        raise AsmError(f"없는 레지스터입니다: {text or '(이름 없음)'}")
    return REGISTERS[text]


def expand(op, args):
    """의사 명령어를 실제 명령어로 바꾼다. (이름, 피연산자의 목록)의 목록을 반환한다."""
    if op == "li" and len(args) == 2:
        value = signed(within(number(args[1]), -(1 << 31), MASK))
        if -2048 <= value <= 2047:
            return [("addi", [args[0], "zero", str(value)])]
        low = signed(value, 12)
        real = [("lui", [args[0], str((value - low >> 12) & 0xFFFFF)])]
        return real + ([("addi", [args[0], args[0], str(low)])] if low else [])
    if op == "jal" and len(args) == 1:
        args = ["ra", *args]
    if op == "jalr" and len(args) == 1:
        args = ["ra", f"0({args[0]})"]
    if op in FORMS:
        return [(op, args)]
    if op not in PSEUDO and op != "li":
        raise AsmError(f"없는 명령어입니다: {op}")
    count = 2 if op == "li" else len(set(re.findall(r"\{\d\}", PSEUDO[op])))
    if len(args) != count:
        raise AsmError(f"{op}의 피연산자는 {count}개입니다. 받은 수: {len(args)}개")
    lines = PSEUDO[op].format(*args).split("; ")
    return [(line.split(" ", 1)[0], line.split(" ", 1)[1].split(", ")) for line in lines]


def resolve(op, args, labels, address):
    """피연산자를 (rd, rs1, rs2, 즉시값)으로 바꾼다. 분기의 즉시값은 이동할 주소다."""
    form = FORMS[op].split(", ") if FORMS[op] else []
    if len(args) != len(form):
        raise AsmError(f"형식이 맞지 않습니다. 올바른 형식: {op} {FORMS[op]}")
    found = {"rd": 0, "rs1": 0, "rs2": 0, "imm": 0}

    def value(text):
        half = re.fullmatch(r"%(hi|lo)\((.+)\)", text)
        if not half:
            return number(text)
        target = label(half[2])
        return signed(target, 12) if half[1] == "lo" else (target - signed(target, 12) >> 12) & 0xFFFFF

    def label(name):
        if name not in labels:
            raise AsmError(f"없는 레이블입니다: {name}")
        return labels[name]

    for part, text in zip(form, args):
        if part in ("rd", "rs1", "rs2"):
            found[part] = register(text)
        elif part == "offset(rs1)":
            m = re.fullmatch(r"(.*)\(\s*(\w+)\s*\)", text)
            if not m:
                raise AsmError(f"형식이 맞지 않습니다. 올바른 형식: {op} {FORMS[op]}")
            found["imm"], found["rs1"] = within(value(m[1].strip() or "0"), -2048, 2047, "오프셋은"), register(m[2])
        elif part == "label":
            found["imm"] = label(text)
        elif part == "imm20":
            found["imm"] = within(value(text), 0, 0xFFFFF)
        else:
            found["imm"] = within(value(text), 0, 31, "이동할 비트 수는") if part == "shamt" else within(value(text), -2048, 2047)
    return found["rd"], found["rs1"], found["rs2"], found["imm"]


def directive(name, rest, data):
    """데이터 구역에 값을 저장한다."""
    size = {".word": 4, ".half": 2, ".byte": 1}.get(name)
    if size:
        data.extend(bytes(-len(data) % size))
        for item in rest.split(","):
            data.extend((number(item.strip()) & ((1 << 8 * size) - 1)).to_bytes(size, "little"))
    elif name in (".asciz", ".string"):
        text = re.fullmatch(r'"(.*)"', rest)
        if not text:
            raise AsmError("문자열은 큰따옴표로 감싸야 합니다.")
        data.extend(text[1].encode().decode("unicode_escape").encode("latin-1") + b"\0")
    elif name in (".space", ".zero"):
        data.extend(bytes(within(number(rest), 0, STACK - DATA, "크기는")))
    elif name == ".align":
        data.extend(bytes(-len(data) % (1 << number(rest))))
    elif name not in (".globl", ".global"):
        raise AsmError(f"지원하지 않는 지시자입니다: {name}")


def assemble(source):
    """어셈블리 코드를 (명령어의 목록, 레이블의 주소, 데이터 구역의 바이트)로 바꾼다."""
    text, labels, data, section = [], {}, bytearray(), ".text"
    lines = [(i, re.sub(r'("[^"]*")|#.*', lambda m: m[1] or "", line).strip()) for i, line in enumerate(source.split("\n"), 1)]

    def at(line, work):
        try:
            return work()
        except AsmError as e:
            raise AsmError(f"{line[0]}번째 줄 '{line[1]}': {e}") from None

    def read(line):
        nonlocal section
        code, names = line[1], []
        while m := re.match(r"([A-Za-z_.][\w.]*)\s*:\s*", code):
            names.append(m[1])
            code = code[m.end():]
        name, _, rest = code.partition(" ")
        name, rest = name.strip(), rest.strip()
        if name in (".data", ".text"):
            section = name
        elif section == ".data" and name in (".word", ".half"):
            data.extend(bytes(-len(data) % (4 if name == ".word" else 2)))
        for label in names:
            if label in labels:
                raise AsmError(f"레이블이 두 번 나옵니다: {label}")
            labels[label] = DATA + len(data) if section == ".data" else 4 * len(text)
        if not name or name in (".data", ".text"):
            return
        if name.startswith("."):
            directive(name, rest, data)
        elif section == ".data":
            raise AsmError("명령어는 .text 구역에 써야 합니다.")
        else:
            text.extend((op, args, line) for op, args in expand(name.lower(), [a.strip() for a in rest.split(",")] if rest else []))

    for line in lines:
        at(line, lambda: read(line))
    code = [(op, *at(line, lambda: resolve(op, args, labels, 4 * i)), line) for i, (op, args, line) in enumerate(text)]
    return code, labels, data


def encode(op, rd, rs1, rs2, imm, address):
    """명령어 하나의 기계어. 분기와 jal의 imm은 이동할 주소이므로 명령어의 주소를 빼서 거리로 바꾼다."""
    form, opcode, funct3, funct7 = CODES[op]
    imm = 0x302 if op == "mret" else imm - address if form in "BJ" else imm

    def part(high, low, to):
        """즉시값의 high~low번 비트를 명령어의 to번 비트부터 넣은 값"""
        return (imm >> low & (1 << high - low + 1) - 1) << to

    if form == "U":
        return part(19, 0, 12) | rd << 7 | opcode
    if form == "J":
        return part(20, 20, 31) | part(10, 1, 21) | part(11, 11, 20) | part(19, 12, 12) | rd << 7 | opcode
    middle = rs1 << 15 | funct3 << 12 | opcode
    if form == "S":
        return part(11, 5, 25) | rs2 << 20 | part(4, 0, 7) | middle
    if form == "B":
        return part(12, 12, 31) | part(10, 5, 25) | rs2 << 20 | part(4, 1, 8) | part(11, 11, 7) | middle
    return funct7 << 25 | (part(11, 0, 20) if form == "I" else rs2 << 20) | rd << 7 | middle


def machine_code(source):
    """어셈블리 코드를 32비트 기계어의 리스트로 바꾼다."""
    return [encode(*ins[:5], 4 * i) for i, ins in enumerate(assemble(source)[0])]


class Machine:
    """실행을 마친 프로세서의 상태"""

    def __init__(self, source, memory=None, limit=200_000, start=None, device=None, handler=None, **registers):
        self.code, self.labels, data = assemble(source)
        self.memory = bytearray(STACK)
        self.memory[DATA:DATA + len(data)] = data
        self.x = [0] * 32
        self.x[1], self.x[2] = 4 * len(self.code), STACK
        for name, value in registers.items():
            self.x[register(name)] = signed(value)
        for address, values in (memory or {}).items():
            for i, value in enumerate(values):
                self.memory[address + 4 * i:address + 4 * i + 4] = (value & MASK).to_bytes(4, "little")
        self.count = 0           # 실행한 명령어의 수
        self.counts = Counter()  # 명령어의 이름마다 실행한 횟수
        self.trace = []          # 실행한 명령어의 주소를 실행한 순서로 담는다
        self.accesses = []       # 메모리에 접근한 순서: ("읽기" 또는 "쓰기", 주소)
        self.branches = []       # 조건부 분기를 실행한 순서: (명령어의 주소, 이동했는지)
        self.io = []             # 장치의 레지스터에 접근한 순서: ("읽기" 또는 "쓰기", 주소)
        self.interrupts = 0      # 인터럽트를 처리한 횟수
        self.pc = self.labels[start] if start else 0
        self.device = device
        if handler and handler not in self.labels:
            raise AsmError(f"없는 레이블입니다: {handler}")
        self._run(limit, self.labels[handler] if handler else None)

    def __getitem__(self, name):
        return self.x[register(name)]

    def word(self, address):
        return signed(int.from_bytes(self.memory[address:address + 4], "little"))

    def words(self, address, count):
        return [self.word(address + 4 * i) for i in range(count)]

    def text(self, address):
        """0이 나올 때까지 읽은 문자열"""
        return self.memory[address:self.memory.index(0, address)].decode("latin-1")

    def _where(self, address, size, line, kind):
        address &= MASK
        if address % size:
            raise AsmError(f"{line[0]}번째 줄 '{line[1]}': {size}의 배수가 아닌 주소에 접근했습니다. 주소: {address:#x}")
        if not DATA <= address <= STACK - size:
            raise AsmError(f"{line[0]}번째 줄 '{line[1]}': 데이터를 저장하는 구역({DATA:#x}~{STACK - 1:#x})을 벗어난 주소에 접근했습니다. 주소: {address:#x}")
        self.accesses.append((kind, address))
        return address

    def _load(self, address, size, line):
        if self.device and address >= IO:
            self.io.append(("읽기", address))
            return self.device.read(address - IO) & ((1 << 8 * size) - 1)
        a = self._where(address, size, line, "읽기")
        return int.from_bytes(self.memory[a:a + size], "little")

    def _store(self, address, size, line, value):
        if self.device and address >= IO:
            self.io.append(("쓰기", address))
            self.device.write(address - IO, value)
            return
        a = self._where(address, size, line, "쓰기")
        self.memory[a:a + size] = value.to_bytes(size, "little")

    def _run(self, limit, handler):
        x, end, resume = self.x, 4 * len(self.code), None  # resume: 인터럽트를 처리한 뒤 돌아갈 주소
        tick = getattr(self.device, "tick", None)
        while self.pc != end:
            if handler is not None and resume is None and getattr(self.device, "interrupt", False):
                resume, self.pc = self.pc, handler
                self.interrupts += 1
            if self.pc % 4 or not 0 <= self.pc < end:
                raise AsmError(f"PC의 주소에 명령어가 없습니다. PC: {self.pc & MASK:#x}")
            if self.count == limit:
                raise AsmError(f"명령어를 {limit}개 실행해도 끝나지 않았습니다. 반복문의 종료 조건을 확인하십시오.")
            op, rd, rs1, rs2, imm, line = self.code[self.pc // 4]
            self.trace.append(self.pc)
            pc, value = self.pc + 4, None
            if op in ALU:
                value = ALU[op](x[rs1], x[rs2])
            elif op in BRANCH:
                taken = BRANCH[op](x[rs1], x[rs2])
                self.branches.append((self.pc, taken))
                pc = imm if taken else pc
            elif op[0] == "l" and op != "lui":
                size = SIZE[op[1]]
                value = self._load(x[rs1] + imm & MASK, size, line)
                value = value if op.endswith("u") else signed(value, 8 * size)
            elif op in ("sw", "sh", "sb"):
                size = SIZE[op[1]]
                self._store(x[rs1] + imm & MASK, size, line, x[rs2] & ((1 << 8 * size) - 1))
            elif op == "lui":
                value = imm << 12
            elif op == "auipc":
                value = self.pc + (imm << 12)
            elif op == "jal":
                value, pc = pc, imm
            elif op == "jalr":
                value, pc = pc, x[rs1] + imm & ~1
            elif op == "mret":
                if resume is None:
                    raise AsmError(f"{line[0]}번째 줄 '{line[1]}': 인터럽트를 처리하는 중이 아니므로 mret을 실행할 수 없습니다.")
                pc, resume = resume, None
            else:
                value = ALU["sltu" if op == "sltiu" else op[:-1]](x[rs1], imm)
            if value is not None and rd:
                x[rd] = signed(value)
            self.pc = pc
            self.count += 1
            self.counts[op] += 1
            if tick:
                tick()


def run(source, **options):
    """어셈블리 코드를 끝까지 실행한 Machine을 반환한다. a0=5처럼 레지스터의 시작값을 줄 수 있다."""
    return Machine(source, **options)
`;
