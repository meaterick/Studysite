// 채점 코드의 assert가 실패했을 때 "무엇이 얼마였고 얼마여야 하는지"를 자동으로 적어 주는 Python 코드.
// 채점 코드를 실행하기 전에 구문 트리에서 assert를 "양쪽 값을 구해 두고 비교하는 문장"으로 바꾼다. 값은 한 번만 계산한다.
//   assert area(3, 4) == 12        → area(3, 4) = 7 (기대한 값 12)
//   assert approx(means, [2, 5])   → means[1] = 4 (기대한 값 5)
// 콘텐츠의 채점 코드는 평범한 assert로만 쓰면 되고, 까닭을 더 설명하고 싶을 때만 메시지를 붙인다.

export const LAB_FEEDBACK_PY = String.raw`
def __aegis_feedback(learner):
    import ast, math, sys, types

    CODE = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)
    entries = []

    def imported(v):
        return isinstance(v, types.ModuleType) or (callable(v) and getattr(v, "__module__", None) not in ("__main__", None))

    # 학습자가 만든 이름(불러온 모듈과 함수는 뺀다)
    names = {k for k, v in learner.items() if not k.startswith("__") and not imported(v)} | {"rerun"}

    # ── 값을 짧게 적기 ──────────────────────────────────────────────
    def tidy(v, depth=0):
        """소수점 아래가 긴 실수를 여섯 자리로 줄이고 NumPy 값을 Python 값으로 바꾼다."""
        if type(v).__module__ == "numpy" and getattr(v, "ndim", None) == 0:
            v = v.item()
        if isinstance(v, float) and math.isfinite(v):
            return float(f"{v:.6g}") + 0.0
        if depth < 4:
            if type(v) in (list, tuple):
                return type(v)(tidy(x, depth + 1) for x in v)
            if type(v) is dict:
                return {k: tidy(x, depth + 1) for k, x in v.items()}
        return v

    def show(v, limit=120):
        kind = type(v).__name__
        if kind == "ndarray" and v.size > 12 or kind == "DataFrame":
            return f"{'배열' if kind == 'ndarray' else '표'}({'×'.join(map(str, v.shape))})"
        if kind in ("ndarray", "Series"):
            v = v.tolist()
        text = repr(v) if isinstance(v, str) else " ".join(repr(tidy(v)).split())
        return text if len(text) <= limit else text[: limit - 1] + "…"

    def same(a, b):
        try:
            if a is b or a == b:
                return True
        except Exception:
            pass
        try:
            return math.isclose(float(a), float(b), rel_tol=1e-6, abs_tol=1e-6)
        except Exception:
            return False

    def pair(a, b, limit=120):
        """실제 값과 기대한 값. 줄여 적은 모양이 같으면 줄이지 않고 적는다."""
        x, y = show(a, limit), show(b, limit)
        if x == y and not hasattr(a, "shape"):
            x, y = repr(a)[:limit], repr(b)[:limit]
        if x == y and type(a) is not type(b):
            x, y = f"{x} ({type(a).__name__})", f"{y} ({type(b).__name__})"
        return x, y

    def first_gap(a, b):
        """모양이 같은 두 배열에서 처음 다른 곳: (위치, 값, 값)"""
        np = sys.modules["numpy"]
        try:
            bad = ~np.isclose(np.asarray(a, dtype=float), np.asarray(b, dtype=float), equal_nan=True)
        except Exception:
            bad = np.asarray(a != b)
        if not bad.any():
            return None
        at = tuple(int(i) for i in np.argwhere(bad)[0])
        return (f"[{', '.join(map(str, at))}]", *pair(a[at], np.asarray(b)[at]))

    def differ(label, a, b):
        """긴 값은 통째로 적지 않고 처음 다른 곳을 짚는다."""
        if a is None:
            help = "\n함수가 값을 돌려주지 않았습니다. return을 확인하십시오." if label.endswith(")") else ""
            return f"{label} = None (기대한 값 {show(b)}){help}"
        sa, sb = getattr(a, "shape", None), getattr(b, "shape", None)
        if sa is not None and sb is None and isinstance(b, (list, tuple)) and "numpy" in sys.modules:
            try:
                b = sys.modules["numpy"].asarray(b)
                sb = b.shape
            except Exception:
                sb = None
        if sa is not None and sb is not None:
            if tuple(sa) != tuple(sb):
                return f"{label}의 모양이 {tuple(sa)}입니다(기대한 모양 {tuple(sb)})."
            gap = first_gap(a, b) if type(a).__name__ == "ndarray" and a.size > 6 else None
            if gap:
                return f"{at_index(label, gap[0])} = {gap[1]} (기대한 값 {gap[2]})"
        if type(a) is type(b) and isinstance(a, (list, tuple)):
            if len(a) != len(b):
                x, y = show(a, 90), show(b, 90)
                return f"{label}의 길이가 {len(a)}입니다(기대한 길이 {len(b)}).\n{x} (기대한 값 {y})"
            if len(repr(a)) > 60 or len(repr(b)) > 60:
                for i, (x, y) in enumerate(zip(a, b)):
                    if not same(x, y):
                        x, y = pair(x, y)
                        return f"{at_index(label, f'[{i}]')} = {x} (기대한 값 {y})"
        if isinstance(a, dict) and isinstance(b, dict):
            lost, extra = [k for k in b if k not in a], [k for k in a if k not in b]
            if lost:
                return f"{label}에 {show(lost[0])} 키가 없습니다. (지금 있는 키: {show(list(a), 80)})"
            if extra:
                return f"{label}에 {show(extra[0])} 키가 더 있습니다. (기대한 키: {show(list(b), 80)})"
            for k in b:
                if not same(a[k], b[k]):
                    x, y = pair(a[k], b[k])
                    return f"{at_index(label, f'[{k!r}]')} = {x} (기대한 값 {y})"
        x, y = pair(a, b)
        return f"{label} = {x} (기대한 값 {y})"

    # ── 학습자가 알아볼 수 있는 식으로 적기 ────────────────────────────
    def from_learner(node, assigned, seen=()):
        for n in ast.walk(node):
            if isinstance(n, ast.Name):
                if n.id in names and n.id not in assigned:
                    return True
                if n.id in assigned and n.id not in seen and from_learner(assigned[n.id], assigned, (*seen, n.id)):
                    return True
        return False

    def text_of(node):
        text = " ".join(ast.unparse(node).split())
        alone = isinstance(node, ast.Call) and len(node.args) == 1 and isinstance(node.args[0], ast.GeneratorExp)
        return text.replace("((", "(", 1)[:-1] if alone and text.endswith("))") else text

    def label(node, scope, assigned):
        """채점 코드 안에서만 쓰는 변수를 실제 값이나 원래 식으로 바꾸어 적는다."""
        class Shorten(ast.NodeTransformer):
            def visit_Call(self, n):
                self.generic_visit(n)
                if isinstance(n.func, ast.Name) and n.func.id in names:
                    n.args, n.keywords = [ast.Name("…")], []
                return n

        def expand(node, depth):
            bound = {n.id for c in ast.walk(node) if isinstance(c, ast.comprehension) for n in ast.walk(c.target) if isinstance(n, ast.Name)}
            bound |= {a.arg for f in ast.walk(node) if isinstance(f, ast.Lambda) for a in f.args.args}

            class Expand(ast.NodeTransformer):
                def visit_Call(self, n):
                    """np.asarray(f(x))처럼 자료형만 맞추는 껍데기는 벗긴다."""
                    self.generic_visit(n)
                    outer = n.func.attr if isinstance(n.func, ast.Attribute) else getattr(n.func, "id", "")
                    return n.args[0] if outer in ("asarray", "array", "float", "list") and len(n.args) == 1 and isinstance(n.args[0], (ast.Call, ast.Name)) else n

                def visit_Subscript(self, n):
                    """rerun(score=90)["grade"]는 grade(score = 90일 때)로 적는다."""
                    self.generic_visit(n)
                    if isinstance(n.value, ast.Call) and getattr(n.value.func, "id", "") == "rerun" and isinstance(n.slice, ast.Constant):
                        given = ", ".join(f"{k.arg} = {ast.unparse(k.value)}" for k in n.value.keywords)
                        return ast.Name(f"{n.slice.value}({given}일 때)" if len(given) <= 44 else f"{n.slice.value}(값을 바꾸어 실행했을 때)")
                    return n

                def visit_Name(self, n):
                    if n.id in bound or (n.id in names and n.id not in assigned):
                        return n
                    if n.id in assigned and depth < 3 and from_learner(assigned[n.id], assigned):
                        return expand(assigned[n.id], depth + 1)
                    value = scope.get(n.id, sys)
                    if isinstance(value, CODE):
                        return n
                    text = show(value, 60)
                    return ast.Name(text) if len(text) <= 32 and "\n" not in text else n
            return Expand().visit(ast.parse(ast.unparse(node), mode="eval").body)

        plain = text = text_of(node)
        try:
            tree = expand(node, 0)
            text = text_of(tree)
            if len(text) > 72:
                text = text_of(Shorten().visit(tree))
        except Exception:
            pass
        if len(text) > 72 and len(plain) <= 72 and not isinstance(node, ast.Name):
            text = plain
        return text if len(text) <= 72 else text[:71] + "…"

    def at_index(name, at):
        """식 뒤에 [위치]를 붙인다. 연산이 있는 식은 괄호로 묶는다."""
        try:
            simple = isinstance(ast.parse(name, mode="eval").body, (ast.Call, ast.Name, ast.Subscript, ast.Attribute))
        except SyntaxError:
            simple = name.endswith((")", "]")) and " " not in name.split("(")[0]
        return f"{name}{at}" if simple else f"({name}){at}"

    # ── 실패한 비교를 글로 바꾸기 ───────────────────────────────────
    LIMITS = {
        ast.GtE: "{} 이상이어야 합니다", ast.LtE: "{} 이하여야 합니다", ast.Gt: "{}보다 커야 합니다", ast.Lt: "{}보다 작아야 합니다",
        ast.NotEq: "{}이면 안 됩니다", ast.IsNot: "{}이면 안 됩니다", ast.In: "{} 안에 있어야 합니다", ast.NotIn: "{} 안에 있으면 안 됩니다",
    }
    MIRROR = {ast.GtE: ast.LtE, ast.LtE: ast.GtE, ast.Gt: ast.Lt, ast.Lt: ast.Gt}

    def describe(entry, scope, a, b):
        op, left, right, assigned = entry["op"], entry["left"], entry["right"], entry["assigned"]
        mine, theirs = from_learner(left, assigned), from_learner(right, assigned)
        if theirs and not mine and op not in (ast.In, ast.NotIn):
            left, right, a, b, op = right, left, b, a, MIRROR.get(op, op)
        name = label(left, scope, assigned)
        if op in (ast.In, ast.NotIn) and theirs and not mine:
            return f"{label(right, scope, assigned)} = {show(b)}\n이 안에 {show(a, 60)}이(가) {'있어야 합니다.' if op is ast.In else '있으면 안 됩니다.'}"
        if op in LIMITS:
            return f"{name} = {show(a)} ({LIMITS[op].format(show(b))})"
        if mine and theirs:
            x, y = pair(a, b)
            other = label(right, scope, assigned)
            if other != y and "lambda" not in other:
                if getattr(a, "shape", None) and getattr(a, "shape", 0) == getattr(b, "shape", 1):
                    at, x, y = first_gap(a, b) or ("", x, y)
                    name, other = at_index(name, at), at_index(other, at)
                return f"{name} = {x}\n{other} = {y}\n두 값이 같아야 합니다."
        return differ(name, a, b)

    def merge(entry, scope, actual, auto, message):
        """콘텐츠에 적힌 메시지와 자동 설명을 합친다. 값만 적은 메시지는 자동 설명으로 바꾼다."""
        node = entry["message"]
        if node is None or not isinstance(node, (ast.JoinedStr, ast.Constant)):
            return auto
        try:
            text = str(message())
        except Exception:
            return auto
        if isinstance(node, ast.JoinedStr):
            words = "".join(v.value for v in node.values if isinstance(v, ast.Constant)).strip()
            holes = sum(isinstance(v, ast.FormattedValue) for v in node.values)
            first, *rest = auto.split("\n")
            if words.strip(":=,() ") in ("", "결과", first.split(" = ")[0]) or " vs " in f" {words} ":
                return auto
            if holes == 1 and len(words) <= 16 and " (" in first and show(actual)[:40] in text:
                return "\n".join([f"{text} {first[first.rindex(' (') + 1:]}", *rest])
        return f"{text}\n{auto}"

    def fail(index, scope, a, b, message):
        entry = entries[index]
        merged = {**entry["globals"], **scope}
        auto = describe(entry, merged, a, b)
        raise AssertionError(merge(entry, merged, a, auto, message))

    def fail_plain(index, scope, message):
        entry = entries[index]
        node, text = entry["message"], None
        if node is not None:
            try:
                text = message()
            except Exception:
                pass
        if not isinstance(text, str) or (isinstance(node, ast.JoinedStr) and not text.rstrip().endswith(".")):
            # 값만 적은 메시지에는 만족해야 하는 조건을 함께 적는다.
            condition = "만족해야 하는 조건: " + label(entry["test"], {**entry["globals"], **scope}, entry["assigned"])
            text = condition if text is None else f"{text if isinstance(text, str) else '결과: ' + show(text)}\n{condition}"
        raise AssertionError(text)

    # ── assert 바꾸기 ───────────────────────────────────────────────
    CLOSE = {"approx", "allclose", "isclose", "array_equal"}

    def single_assignments(body):
        """한 번만 대입한 변수가 어떤 식에서 나왔는지. a, b = f(x)의 b는 f(x)[1]로 적는다."""
        found, count = {}, {}
        for n in [m for stmt in body for m in ast.walk(stmt)]:
            if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
                count[n.id] = count.get(n.id, 0) + 1
            if isinstance(n, ast.Assign) and len(n.targets) == 1:
                target = n.targets[0]
                if isinstance(target, ast.Name):
                    found[target.id] = n.value
                elif isinstance(target, ast.Tuple):
                    for i, t in enumerate(target.elts):
                        if isinstance(t, ast.Name):
                            found[t.id] = n.value.elts[i] if isinstance(n.value, ast.Tuple) else ast.Subscript(n.value, ast.Constant(i), ast.Load())
        return {k: v for k, v in found.items() if count[k] == 1}

    class Rewrite(ast.NodeTransformer):
        def __init__(self, scope):
            self.assigned, self.scope = {}, scope

        def visit_Module(self, node):
            self.assigned = single_assignments([s for s in node.body if not isinstance(s, (ast.FunctionDef, ast.ClassDef))])
            return self.generic_visit(node)

        def visit_FunctionDef(self, node):
            outer = self.assigned
            self.assigned = {**outer, **single_assignments(node.body)}
            self.generic_visit(node)
            self.assigned = outer
            return node

        def visit_Assert(self, node):
            tests = node.test.values if isinstance(node.test, ast.BoolOp) and isinstance(node.test.op, ast.And) else [node.test]
            return [s for t in tests for s in self.rewrite(t, node)]

        def rewrite(self, test, node):
            entry = {"message": node.msg, "assigned": self.assigned, "globals": self.scope, "test": test}
            name = lambda n, ctx=ast.Load: ast.Name(n, ctx())
            left = right = None
            if isinstance(test, ast.Compare) and len(test.ops) > 1 and all(isinstance(m, (ast.Constant, ast.Name)) for m in test.comparators[:-1]):
                # 0 <= x <= 1은 두 비교로 나누어 어느 쪽이 어긋났는지 알린다.
                sides = [test.left, *test.comparators]
                return [s for i, op in enumerate(test.ops) for s in self.rewrite(ast.Compare(sides[i], [op], [sides[i + 1]]), node)]
            if isinstance(test, ast.Compare) and len(test.ops) == 1:
                op, left, right = type(test.ops[0]), test.left, test.comparators[0]
                if op in (ast.Lt, ast.LtE) and isinstance(left, ast.Call) and getattr(left.func, "id", "") == "abs" and isinstance(left.args[0], ast.BinOp) and isinstance(left.args[0].op, ast.Sub):
                    gap = left.args[0]
                    left, right, op = gap.left, gap.right, ast.Eq
                    check = ast.Compare(ast.Call(name("abs"), [ast.BinOp(name("_aegis_a"), ast.Sub(), name("_aegis_b"))], []), test.ops, test.comparators)
                else:
                    check = ast.Compare(name("_aegis_a"), test.ops, [name("_aegis_b")])
            elif isinstance(test, ast.Call) and (getattr(test.func, "id", None) or getattr(test.func, "attr", None)) in CLOSE and len(test.args) >= 2:
                op, left, right = ast.Eq, test.args[0], test.args[1]
                check = ast.Call(test.func, [name("_aegis_a"), name("_aegis_b"), *test.args[2:]], test.keywords)
            message = ast.Lambda(ast.arguments([], [], None, [], [], None, []), node.msg or ast.Constant(None))
            entries.append(entry)
            index, scope = ast.Constant(len(entries) - 1), ast.Call(name("locals"), [], [])
            if left is None:
                raising = ast.Expr(ast.Call(name("__aegis_fail_plain__"), [index, scope, message], []))
                return [ast.copy_location(ast.If(ast.UnaryOp(ast.Not(), test), [raising], []), node)]
            entry.update(op=op, left=left, right=right)
            ok = name("_aegis_ok", ast.Store)
            return [ast.copy_location(s, node) for s in (
                ast.Assign([name("_aegis_a", ast.Store)], left),
                ast.Assign([name("_aegis_b", ast.Store)], right),
                # 모양이나 자료형이 달라 비교조차 못 하면 통과하지 못한 것으로 본다.
                ast.Try([ast.Assign([ok], ast.Call(name("bool"), [check], []))], [ast.ExceptHandler(name("Exception"), None, [ast.Assign([ok], ast.Constant(False))])], [], []),
                ast.If(ast.UnaryOp(ast.Not(), name("_aegis_ok")), [ast.Expr(ast.Call(name("__aegis_fail__"), [index, scope, name("_aegis_a"), name("_aegis_b"), message], []))], []),
            )]

    def prepare(source, filename, scope):
        """assert를 바꾼 채점 코드. scope는 채점 코드를 실행할 이름공간이다."""
        scope.update(__aegis_fail__=fail, __aegis_fail_plain__=fail_plain)
        tree = Rewrite(scope).visit(ast.parse(source))
        return compile(ast.fix_missing_locations(tree), filename, "exec")

    return prepare
`;
