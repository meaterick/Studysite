// JavaScript 실습을 실행하고 채점하는 코드. 세 곳에서 똑같이 쓴다.
//   - 콘솔 실습: 격리된 워커(public/js-worker.js)
//   - 화면 실습: 격리된 프레임(public/web-sandbox.html)
//   - 콘텐츠 검사: 이 컴퓨터의 Node와 Chromium(scripts/content/check-labs.ts)
// 화면 컴포넌트가 이 글을 메시지로 보내면 받는 쪽이 eval로 실행한다. 그래서 백틱과 달러 중괄호를 쓰지 않는다.
//
// 학습자 코드는 async 함수 하나의 본문으로 실행한다(엄격 모드, 맨 바깥에서 await 사용 가능).
// 본문 첫머리에서 넘겨받은 eval로 채점 코드를 같은 범위에서 실행하므로, 채점 코드가 const로 만든 함수도 이름으로 부른다.
// 코드가 도중에 멈춰도 그때까지 만든 이름은 채점할 수 있다.

/** 실행하면 (host) => 실행 함수들이 되는 JavaScript */
export const JS_HARNESS = String.raw`
(function (host) {
  "use strict";
  const G = globalThis;
  const PAGE = typeof document !== "undefined";
  const FILE = "main.js";
  const TESTS = "tests.js";
  const AsyncFunction = (async () => {}).constructor;
  const native = {
    setTimeout: G.setTimeout.bind(G), clearTimeout: G.clearTimeout.bind(G),
    setInterval: G.setInterval.bind(G), clearInterval: G.clearInterval.bind(G),
    raf: PAGE ? G.requestAnimationFrame.bind(G) : null, cancelRaf: PAGE ? G.cancelAnimationFrame.bind(G) : null,
    dateNow: Date.now, perfNow: performance.now.bind(performance),
  };
  let grading = false;

  // ── 값을 글로 적기 ──────────────────────────────────────────────
  const WIDTH = 76;
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isNode = (v) => PAGE && v !== null && typeof v === "object" && typeof v.nodeType === "number" && typeof v.nodeName === "string";
  const isList = (v) => PAGE && (v instanceof NodeList || v instanceof HTMLCollection);
  const keyText = (k) => typeof k === "symbol" ? "[" + String(k) + "]" : /^[A-Za-z_$\u3131-\uD7A3][\w$\u3131-\uD7A3]*$/.test(k) ? k : JSON.stringify(k);

  function nodeText(v) {
    if (v.nodeType === 9) return "#document";
    if (v.nodeType !== 1) return v.nodeType === 3 ? JSON.stringify(v.data) : v.nodeName;
    const attributes = Array.from(v.attributes).slice(0, 5).map((a) => " " + a.name + (a.value === "" ? "" : '="' + a.value + '"')).join("");
    return "<" + v.nodeName.toLowerCase() + attributes + ">";
  }

  /** 괄호로 묶어 한 줄에 쓰고, 길면 줄을 나눈다. 짧은 값이 많으면 한 줄에 여러 개씩 쓴다. */
  function wrap(open, parts, close, depth, inner) {
    if (parts.length === 0) return open + close;
    const line = open + inner + parts.join(", ") + inner + close;
    if (line.length + depth * 2 <= WIDTH && !line.includes("\n")) return line;
    const pad = "  ".repeat(depth + 1);
    const rows = [];
    if (parts.every((p) => p.length <= 8)) {
      for (const p of parts) {
        const last = rows[rows.length - 1];
        if (last !== undefined && last.length + p.length + 2 + pad.length <= WIDTH) rows[rows.length - 1] = last + ", " + p;
        else rows.push(p);
      }
    } else rows.push(...parts);
    return open + "\n" + rows.map((r) => pad + r).join(",\n") + "\n" + "  ".repeat(depth) + close;
  }

  function format(v, depth, seen) {
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v === "number") return Object.is(v, -0) ? "-0" : String(v);
    if (typeof v === "bigint") return v + "n";
    if (typeof v === "function") return (/^class\b/.test(Function.prototype.toString.call(v)) ? "[class " : "[Function: ") + (v.name || "이름 없음") + "]";
    if (v === null || typeof v !== "object") return String(v);
    if (seen.includes(v)) return "[순환 참조]";
    if (v === G) return "[Window]";
    if (isNode(v)) return nodeText(v);
    if (v instanceof Error || (typeof DOMException !== "undefined" && v instanceof DOMException)) return v.name + ": " + v.message;
    if (v instanceof Date) return isNaN(v) ? "Invalid Date" : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (v instanceof Promise) return "Promise { … }";
    const inside = seen.concat([v]);
    const next = (x) => format(x, depth + 1, inside);
    const name = Object.getPrototypeOf(v) === null ? "[Object: null prototype]" : (v.constructor && v.constructor.name) || "";
    if (depth > 4) return Array.isArray(v) ? "[Array]" : "[" + (name || "Object") + "]";
    if (Array.isArray(v) || ArrayBuffer.isView(v) || isList(v)) {
      const parts = [];
      const shown = Math.min(v.length, 100);
      for (let i = 0; i < shown; i++) parts.push(i in v ? next(v[i]) : "<비어 있음>");
      if (v.length > shown) parts.push("… 외 " + (v.length - shown) + "개");
      return wrap((Array.isArray(v) ? (name === "Array" ? "" : name + "(" + v.length + ") ") : name + "(" + v.length + ") ") + "[", parts, "]", depth, "");
    }
    if (v instanceof Map) return wrap("Map(" + v.size + ") {", Array.from(v, (e) => next(e[0]) + " => " + next(e[1])), "}", depth, " ");
    if (v instanceof Set) return wrap("Set(" + v.size + ") {", Array.from(v, next), "}", depth, " ");
    let pairs;
    if (typeof Response !== "undefined" && v instanceof Response) pairs = [["status", v.status], ["ok", v.ok]];
    else if (typeof URL !== "undefined" && v instanceof URL) pairs = [["href", v.href]];
    else if (typeof Event !== "undefined" && v instanceof Event) pairs = [["type", v.type], ["target", v.target]];
    else if (["Headers", "FormData", "URLSearchParams"].includes(name) && typeof v.entries === "function") pairs = Array.from(v.entries());
    else pairs = Reflect.ownKeys(v).filter((k) => Object.prototype.propertyIsEnumerable.call(v, k)).map((k) => {
      const d = Object.getOwnPropertyDescriptor(v, k);
      return [k, d && d.get ? { getter: true } : v[k], !!(d && d.get)];
    });
    const parts = pairs.map((p) => keyText(p[0]) + ": " + (p[2] ? "[Getter]" : next(p[1])));
    return wrap((name && name !== "Object" ? name + " " : "") + "{", parts, "}", depth, " ");
  }
  const show = (v) => format(v, 0, []);
  function brief(v, limit) {
    const text = show(v).replace(/\s*\n\s*/g, " ").replace(/\[ /g, "[").replace(/ \]/g, "]");
    const max = limit || 120;
    return text.length <= max ? text : text.slice(0, max - 1) + "…";
  }

  // ── 출력 ────────────────────────────────────────────────────────
  const MAX_CHARS = 60000;
  const MAX_LINES = 5000;
  class Stop extends Error {}
  let sent = 0, lines = 0, captured = null, buffer = [], flushedAt = 0, group = 0;
  const counts = new Map();

  function flush() {
    if (buffer.length === 0) return;
    const items = buffer;
    buffer = [];
    flushedAt = native.perfNow();
    let last = null;
    for (const item of items) {
      if (last && last.name === item.name) last.text += "\n" + item.text;
      else { if (last) host.post({ type: "stream", name: last.name, text: last.text }); last = { name: item.name, text: item.text }; }
    }
    if (last) host.post({ type: "stream", name: last.name, text: last.text });
  }

  function emit(name, args) {
    let text = args.map((a) => typeof a === "string" ? a : show(a)).join(" ");
    if (group) text = text.split("\n").map((l) => "  ".repeat(group) + l).join("\n");
    if (captured) {
      if (name === "stdout" && captured.size < MAX_CHARS) { captured.lines.push(text); captured.size += text.length + 1; }
    } else if (sent < MAX_CHARS) {
      sent += text.length + 1;
      buffer.push({ name, text: sent > MAX_CHARS ? text.slice(0, 200) + "\n…(출력이 많아 이후 내용은 보이지 않습니다)" : text });
      // 처음에는 바로 보내 무한 반복에 빠지기 직전의 출력까지 보이게 하고, 많아지면 모아서 보낸다.
      if (lines < 60 || native.perfNow() - flushedAt > 60) flush();
      else if (buffer.length === 1) native.setTimeout(flush, 60);
    }
    if (++lines > MAX_LINES) throw new Stop("출력이 " + MAX_LINES.toLocaleString("ko-KR") + "줄을 넘어 중단했습니다. 반복문의 종료 조건을 확인하십시오.");
  }

  const out = (...args) => emit("stdout", args);
  const err = (...args) => emit("stderr", args);
  const consoleApi = {
    log: out, info: out, debug: out, dir: (v) => out(v), table: (v) => out(v), warn: err, error: err, trace: err,
    group: (...a) => { if (a.length) out(...a); group++; }, groupCollapsed: (...a) => { if (a.length) out(...a); group++; }, groupEnd: () => { group = Math.max(0, group - 1); },
    assert: (ok, ...a) => { if (!ok) err("Assertion failed" + (a.length ? ":" : ""), ...a); },
    count: (label) => { const k = String(label === undefined ? "default" : label); counts.set(k, (counts.get(k) || 0) + 1); out(k + ": " + counts.get(k)); },
    countReset: (label) => { counts.delete(String(label === undefined ? "default" : label)); },
    time() {}, timeEnd() {}, timeLog() {}, clear() {},
  };

  // ── 타이머와 시계 ───────────────────────────────────────────────
  // 남은 타이머를 세어 실행이 끝났는지 판단하고, 채점할 때는 시계를 직접 돌려 기다리지 않고 확인한다.
  const timers = new Map();
  let timerId = 0, timerOrder = 0, virtual = null;

  function schedule(fn, delay, every, args) {
    const id = ++timerId;
    const ms = Math.max(0, Number(delay) || 0);
    const t = { fn, args, every, ms: every ? Math.max(1, ms) : ms, due: 0, order: ++timerOrder, native: null };
    timers.set(id, t);
    arm(id, t);
    return id;
  }
  function arm(id, t) {
    if (virtual) t.due = virtual.now + t.ms;
    else t.native = t.every ? native.setInterval(() => fire(id), t.ms) : native.setTimeout(() => fire(id), t.ms);
  }
  function disarm(t) {
    if (t.native !== null) { if (t.every) native.clearInterval(t.native); else native.clearTimeout(t.native); }
    t.native = null;
  }
  function cancel(id) {
    const t = timers.get(id);
    if (!t) return;
    disarm(t);
    timers.delete(id);
  }
  function fire(id) {
    const t = timers.get(id);
    if (!t) return;
    if (!t.every) timers.delete(id);
    try {
      if (typeof t.fn === "function") t.fn(...t.args);
      else throw new TypeError("setTimeout에 함수가 아닌 값(" + brief(t.fn, 40) + ")을 전달했습니다. 함수를 호출한 결과가 아니라 함수 자체를 전달해야 합니다.");
    } catch (e) { uncaught(e); }
  }
  function clearTimers() {
    for (const t of timers.values()) disarm(t);
    timers.clear();
    virtual = null;
  }
  G.setTimeout = (fn, ms, ...args) => schedule(fn, ms, false, args);
  G.setInterval = (fn, ms, ...args) => schedule(fn, ms, true, args);
  G.clearTimeout = G.clearInterval = cancel;
  if (PAGE) {
    const frames = new Map();
    G.requestAnimationFrame = (fn) => {
      if (grading) return schedule(() => fn(performance.now()), 16, false, []);
      const id = ++timerId;
      frames.set(id, native.raf((at) => { frames.delete(id); try { fn(at); } catch (e) { uncaught(e); } }));
      return id;
    };
    G.cancelAnimationFrame = (id) => { if (frames.has(id)) native.cancelRaf(frames.get(id)); cancel(id); };
  }
  Date.now = () => virtual ? Math.round(virtual.now) : native.dateNow();
  performance.now = () => virtual ? virtual.now - virtual.offset : native.perfNow();

  /** 지금 줄을 선 마이크로태스크와 메시지를 모두 처리하게 한 차례 양보한다. */
  const breathe = () => new Promise((resolve) => native.setTimeout(resolve, 0));
  const realWait = (ms) => new Promise((resolve) => native.setTimeout(resolve, ms));
  /** 아무도 받지 않은 거절은 조금 늦게 알려지므로, 끝났다고 하기 전에 기다린다. */
  const lastErrors = () => realWait(8);

  const clock = {
    /** 이제부터 시간이 저절로 흐르지 않는다. tick으로만 흐른다. */
    start() {
      if (virtual) return;
      const now = native.dateNow();
      virtual = { now, offset: now - native.perfNow() };
      for (const [id, t] of timers) { disarm(t); arm(id, t); }
    },
    async tick(ms) {
      clock.start();
      const end = virtual.now + ms;
      for (;;) {
        await breathe();
        let next = null;
        for (const [id, t] of timers) if (t.due <= end && (!next || t.due < next.t.due || (t.due === next.t.due && t.order < next.t.order))) next = { id, t };
        if (!next) break;
        virtual.now = Math.max(virtual.now, next.t.due);
        if (next.t.every) { next.t.due += next.t.ms; next.t.order = ++timerOrder; }
        fire(next.id);
      }
      virtual.now = end;
      await breathe();
    },
  };

  // ── 저장소 ──────────────────────────────────────────────────────
  // 격리된 프레임에는 저장소가 없으므로 같은 규칙(문자열만 저장)으로 움직이는 것을 둔다.
  class Storage {
    #items = new Map();
    #changed;
    constructor(changed) { this.#changed = changed; }
    get length() { return this.#items.size; }
    key(i) { const k = Array.from(this.#items.keys())[i]; return k === undefined ? null : k; }
    getItem(k) { const v = this.#items.get(String(k)); return v === undefined ? null : v; }
    setItem(k, v) {
      if (arguments.length < 2) throw new TypeError("setItem에는 이름과 값이 모두 필요합니다.");
      this.#items.set(String(k), String(v));
      this.#changed();
    }
    removeItem(k) { this.#items.delete(String(k)); this.#changed(); }
    clear() { this.#items.clear(); this.#changed(); }
    toJSON() { return Object.fromEntries(this.#items); }
  }
  const store = {
    local: new Storage(() => { if (PAGE && !grading) host.post({ type: "storage", value: store.local.toJSON() }); }),
    session: new Storage(() => {}),
  };
  for (const [name, value] of [["localStorage", store.local], ["sessionStorage", store.session]]) Object.defineProperty(G, name, { value, configurable: true });

  // ── 연습용 서버 ─────────────────────────────────────────────────
  // 실습 환경은 인터넷에 연결되지 않는다. fetch는 아래 자료로 답한다.
  const HOST = "https://practice.example";
  const seed = () => ({
    todos: [{ id: 1, title: "장보기", done: false }, { id: 2, title: "운동하기", done: true }, { id: 3, title: "책 읽기", done: false }],
    users: [{ id: 1, name: "민지", teamId: 10 }, { id: 2, name: "준호", teamId: 20 }, { id: 3, name: "서연", teamId: 10 }],
    teams: [{ id: 10, name: "디자인팀" }, { id: 20, name: "개발팀" }],
    words: ["가방", "가위", "가위바위보", "가을", "나무", "나비"],
    nextId: 4,
  });
  let data = seed();
  let rules = new Map();
  const requests = [];

  function route(req) {
    const url = new URL(req.path, HOST);
    const parts = url.pathname.split("/").filter(Boolean);
    const found = (item) => item ? { status: 200, json: item } : { status: 404, json: { error: "찾는 자료가 없습니다." } };
    const body = () => {
      if (!String(req.headers["content-type"] || "").includes("application/json")) return { fault: { status: 415, json: { error: "Content-Type이 application/json이 아닙니다." } } };
      try { return { value: JSON.parse(req.body) }; } catch { return { fault: { status: 400, json: { error: "본문이 올바른 JSON이 아닙니다." } } }; }
    };
    if (parts[0] === "api" && parts[1] === "todos") {
      if (parts.length === 2 && req.method === "GET") {
        const done = url.searchParams.get("done");
        return { status: 200, json: data.todos.filter((t) => done === null || String(t.done) === done) };
      }
      if (parts.length === 2 && req.method === "POST") {
        const { value, fault } = body();
        if (fault) return fault;
        if (!value || typeof value.title !== "string" || !value.title.trim()) return { status: 400, json: { error: "title이 필요합니다." } };
        const todo = { id: data.nextId++, title: value.title.trim(), done: false };
        data.todos.push(todo);
        return { status: 201, json: todo, headers: { Location: "/api/todos/" + todo.id } };
      }
      const todo = data.todos.find((t) => String(t.id) === parts[2]);
      if (parts.length === 3 && req.method === "GET") return found(todo);
      if (parts.length === 3 && !todo) return found(null);
      if (parts.length === 3 && req.method === "PATCH") {
        const { value, fault } = body();
        if (fault) return fault;
        if ("done" in value) todo.done = !!value.done;
        if (typeof value.title === "string") todo.title = value.title;
        return { status: 200, json: todo };
      }
      if (parts.length === 3 && req.method === "DELETE") { data.todos = data.todos.filter((t) => t !== todo); return { status: 204 }; }
      return { status: 405, json: { error: req.method + " 요청은 받지 않습니다." } };
    }
    if (req.method === "GET" && parts[0] === "api") {
      if (parts[1] === "users") return parts[2] ? found(data.users.find((u) => String(u.id) === parts[2])) : { status: 200, json: data.users };
      if (parts[1] === "teams" && parts[2]) return found(data.teams.find((t) => String(t.id) === parts[2]));
      if (parts[1] === "search") {
        // 짧은 검색어일수록 결과가 많아 늦게 답한다.
        const q = url.searchParams.get("q") || "";
        return { status: 200, json: q ? data.words.filter((w) => w.startsWith(q)) : [], delay: Math.max(60, 460 - 150 * q.length) };
      }
      if (parts[1] === "slow") return { status: 200, json: { ok: true }, delay: 3000 };
      if (parts[1] === "broken") return { status: 500, json: { error: "서버에서 오류가 났습니다." } };
      if (parts[1] === "page") return { status: 200, text: "<!doctype html><h1>안내</h1>", headers: { "Content-Type": "text/html; charset=utf-8" } };
    }
    return { status: 404, json: { error: "없는 주소입니다." } };
  }

  /** "GET /api/todos"에 정한 답이 있으면 그 답, 없으면 기본 답. 목록이면 요청마다 앞에서부터 하나씩 쓴다. */
  function answer(req) {
    const path = req.path.split("?")[0];
    const rule = rules.get(req.method + " " + path);
    if (rule === undefined) return route(req);
    const now = Array.isArray(rule) ? (rule.length > 1 ? rule.shift() : rule[0]) : rule;
    return typeof now === "function" ? now(req) : now;
  }

  G.fetch = function fetch(input, init) {
    return new Promise((resolve, reject) => {
      const options = init || {};
      const url = new URL(typeof input === "object" && input !== null && "url" in input ? input.url : String(input), HOST);
      const method = String(options.method || (input && input.method) || "GET").toUpperCase();
      if ((method === "GET" || method === "HEAD") && options.body != null) throw new TypeError("Request with GET/HEAD method cannot have body.");
      const headers = Object.fromEntries(new Headers(options.headers || (input && input.headers) || {}).entries());
      if (typeof options.body === "string" && !headers["content-type"]) headers["content-type"] = "text/plain;charset=UTF-8";
      const req = { method, path: url.pathname + url.search, headers, body: options.body == null ? null : typeof options.body === "string" ? options.body : String(options.body) };
      const signal = options.signal;
      if (signal && signal.aborted) throw signal.reason;
      if (url.origin !== HOST) { schedule(() => reject(new TypeError("Failed to fetch")), 30, false, []); return; }
      requests.push(req);
      const res = answer(req);
      const stop = () => { cancel(timer); reject(signal.reason); };
      const timer = schedule(() => {
        if (signal) signal.removeEventListener("abort", stop);
        if (res.offline) { reject(new TypeError("Failed to fetch")); return; }
        const status = res.status || 200;
        const text = "text" in res ? res.text : "json" in res ? JSON.stringify(res.json) : null;
        const type = "json" in res ? { "Content-Type": "application/json; charset=utf-8" } : {};
        resolve(new Response(status === 204 ? null : text, { status, headers: { ...type, ...(res.headers || {}) } }));
      }, res.delay === undefined ? 60 : res.delay, false, []);
      if (signal) signal.addEventListener("abort", stop, { once: true });
    });
  };
  const server = {
    /** server.on("GET /api/todos", { status: 500, json: {…}, delay: 100, offline: true }) */
    on(name, rule) { rules.set(name, Array.isArray(rule) ? rule.slice() : rule); },
    requests,
    get todos() { return data.todos; },
  };

  // ── 오류 ────────────────────────────────────────────────────────
  let headLines = 0; // 엔진이 함수 머리글로 덧붙이는 줄 수
  let givenLines = 0; // 학습자 코드 앞에 붙인 주어진 코드의 줄 수
  let failures = []; // 이벤트 처리기나 타이머에서 난, 아무도 받지 않은 오류
  const scriptLines = new Map(); // HTML 안의 <script>에서 난 오류의 줄 번호
  let locating = false; // 문법 오류의 위치를 알아내는 중인가

  const lineIn = (stack, file) => {
    const m = String(stack || "").match(new RegExp(file.replace(".", "\\.") + ":(\\d+)"));
    return m ? Number(m[1]) : null;
  };
  function describe(e, fallbackLine) {
    const plain = !(e instanceof Error) && !(typeof DOMException !== "undefined" && e instanceof DOMException);
    const info = plain ? { name: "", message: "Error가 아닌 값을 던졌습니다: " + brief(e) } : { name: e instanceof Stop ? "" : e.name, message: e.message };
    const raw = fallbackLine || (plain ? null : lineIn(e.stack, FILE));
    if (raw) {
      const line = raw - headLines - givenLines;
      if (line >= 1) info.line = line; else info.given = true;
    } else if (scriptLines.has(e)) info.line = scriptLines.get(e);
    else if (!plain) {
      const testLine = lineIn(e.stack, TESTS);
      if (testLine) info.testLine = testLine;
    }
    return info;
  }
  function uncaught(e) {
    if (grading) failures.push(e);
    else { flush(); host.post({ type: "error", error: describe(e) }); }
  }
  function listen() {
    G.addEventListener("error", (event) => {
      if (locating || (event.target && event.target !== G && event.target.nodeType)) return; // 이미지 따위를 불러오지 못한 것
      event.preventDefault();
      const e = event.error === null || event.error === undefined ? new Error(event.message || "알 수 없는 오류가 났습니다.") : event.error;
      // HTML 안의 <script>는 이름에 시작하는 줄이 적혀 있다(lib/jsTools.ts).
      const place = /inline-(\d+)\.js:(\d+)/.exec(e.stack || "") || /inline-(\d+)\.js:(\d+)/.exec(event.filename + ":" + event.lineno);
      if (place) scriptLines.set(e, Number(place[1]) + Number(place[2]) - 1);
      uncaught(e);
    });
    G.addEventListener("unhandledrejection", (event) => { event.preventDefault(); uncaught(event.reason); });
    if (!PAGE) return;
    // 연습 화면은 다른 주소로 이동하지 않는다. 이동하려 했다는 사실만 알린다.
    const submitted = (event) => {
      if (event.defaultPrevented) return;
      const way = (event.submitter && event.submitter.formMethod) || event.target.getAttribute("method") || "";
      if (way.toLowerCase() === "dialog") return; // 대화 상자를 닫는 폼은 화면을 떠나지 않는다.
      event.preventDefault();
      left = true;
      if (!grading) out("[폼 제출] 실제 페이지였다면 새 주소로 이동하면서 화면이 새로 열립니다. 이동을 막으려면 event.preventDefault()를 호출합니다.");
    };
    G.addEventListener("submit", submitted);
    // stopPropagation()을 부르면 위의 함수까지 오지 않지만 제출이 막힌 것은 아니다. 이벤트가 모두 끝난 뒤에 확인한다.
    G.addEventListener("submit", (event) => native.setTimeout(submitted, 0, event), true);
    G.addEventListener("click", (event) => {
      const link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      const href = link ? link.getAttribute("href").trim() : "";
      if (!link || event.defaultPrevented || href.startsWith("#") || /^javascript:/i.test(href)) return;
      event.preventDefault();
      left = true;
      if (!grading) out("[링크 이동] " + href + " (연습 화면에서는 이동하지 않습니다)");
    });
  }
  let left = false; // 화면을 떠나는 동작이 있었는가

  // ── 화면 ────────────────────────────────────────────────────────
  let page = null;
  function writePage(job) {
    page = job;
    document.open();
    // document.open은 창에 붙인 이벤트 처리기를 모두 지운다.
    listen();
    const css = String(job.css || "").replace(/<\/style/gi, "<\\/style");
    const full = /<!doctype|<html[\s>]/i.test(job.html || "");
    const head = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif}</style><style data-from="css">' + css + "</style></head><body>";
    document.write(full ? job.html : head + (job.html || "") + "</body></html>");
    document.close();
    if (full && css) {
      const style = document.createElement("style");
      style.dataset.from = "css";
      style.textContent = css;
      document.head.append(style);
    }
    acting.clear();
    if (grading) dress();
  }

  // ── 채점할 때의 기기 ─────────────────────────────────────────────
  // 학습자의 기기가 어두운 테마이거나 움직임을 줄이도록 설정되어 있어도 채점 결과는 같아야 한다.
  // 그래서 기기의 설정을 묻는 조건을 아래의 값에 맞춰 언제나 맞거나 틀린 조건으로 바꾼다. 우선순위와 순서는 그대로다.
  const USUAL = { "prefers-color-scheme": "light", "prefers-reduced-motion": "no-preference", "prefers-contrast": "no-preference", "prefers-reduced-transparency": "no-preference" };
  let device = Object.assign({}, USUAL);
  /** pretend로 흉내 내는 :hover 같은 상태 */
  const acting = new Set();
  const markOf = (name) => "data-pretend" + name.replace(":", "-");
  const when = (yes) => yes ? "(min-width: 0px)" : "(max-width: 0px)";
  const settled = (text) => text
    .replace(/\(\s*(prefers-[\w-]+)\s*(?::\s*([\w-]+)\s*)?\)/g, (all, feature, value) => hasOwn(device, feature) ? when(value === undefined ? device[feature] !== "no-preference" : value === device[feature]) : all)
    // 두 테마를 모두 지원한다고 적은 화면은 기기의 테마를 따른다. light-dark()의 색도 함께 바뀐다.
    .replace(/(color-scheme\s*:\s*)(?:light\s+dark|dark\s+light)/g, "$1" + device["prefers-color-scheme"]);
  const acted = (text) => {
    if (acting.has(":hover")) text = text.replace(/\((?:any-)?hover\s*:\s*(hover|none)\s*\)/g, (_, value) => when(value === "hover"));
    for (const name of acting) text = text.replace(new RegExp(name + "(?![\\w-])", "g"), "[" + markOf(name) + "]");
    return text;
  };
  const written = new WeakMap(); // 요소마다 학습자가 적은 글과 바꾸어 넣은 글
  function dress() {
    const change = (selector, key, to) => {
      for (const el of document.querySelectorAll(selector)) {
        const last = written.get(el);
        const own = last && last.now === el[key] ? last.own : el[key];
        const now = to(own);
        written.set(el, { own, now });
        if (now !== el[key]) el[key] = now;
      }
    };
    change("style", "textContent", (text) => acted(settled(text)));
    change("source[media], link[media]", "media", settled);
    change('meta[name="color-scheme"]', "content", (text) => /light/.test(text) && /dark/.test(text) ? device["prefers-color-scheme"] : text);
  }
  /** 테두리의 두께는 기기의 점에 맞춰 잘린다. 배율이 125%인 화면에서 1px은 0.8px로 읽히므로 적은 값으로 되돌린다. */
  const unsnapped = (value) => value.replace(/\d*\.\d+(?=px)/g, (number) => {
    const scale = G.devicePixelRatio;
    const dots = Math.round(number * scale);
    const whole = dots <= 1 ? 1 : Math.ceil(dots / scale - 0.001);
    return Math.abs(number * scale - dots) < 0.02 && Math.max(1, Math.floor(whole * scale + 0.001)) === dots ? whole : number;
  });
  /** 화면 배율 때문에 생긴 오차(63.997px)를 지운다. */
  const tidy = (n) => Math.abs(n - Math.round(n)) < 0.02 ? Math.round(n) + 0 : Math.round(n * 1000) / 1000;
  /** 부모 창이 정한 크기가 프레임에 닿기를 기다린다. 그 전에는 요소의 크기가 0으로 읽힌다. */
  async function laidOut(width) {
    const ready = () => (width ? G.innerWidth === width : G.innerWidth > 0) && document.documentElement.getClientRects().length > 0;
    for (let i = 0; i < 50 && !ready(); i++) await realWait(10);
    return ready();
  }
  /** 내용의 높이를 알려 프레임을 맞추게 한다. 프레임이 커져서 다시 커진 것(100vh 따위)은 알리지 않는다. */
  function reportHeight() {
    const root = document.documentElement;
    let last = -1;
    const measure = () => {
      const value = Math.ceil(root.scrollHeight > G.innerHeight ? root.scrollHeight : root.offsetHeight);
      if (value !== last) host.post({ type: "height", value });
      last = value;
    };
    let height = G.innerHeight, echo = false;
    measure();
    G.addEventListener("resize", () => {
      if (G.innerHeight === height) return;
      height = G.innerHeight;
      echo = true;
      native.raf(() => native.raf(() => { echo = false; }));
    });
    new ResizeObserver(() => { if (!echo) measure(); }).observe(document.body || root);
  }
  let alerts = [];
  if (PAGE) {
    G.alert = (message) => { alerts.push(String(message)); out("[알림 창] " + message); };
    G.confirm = (message) => { out("[확인 창] " + message + " → 확인"); return true; };
    G.prompt = (message) => { out("[입력 창] " + message + " → 취소"); return null; };
  }

  // ── 끝나지 않는 반복 ────────────────────────────────────────────
  // 끝나지 않는 반복은 페이지 전체를 멈추거나 메모리를 다 써서 탭을 꺼뜨린다. lib/jsTools.ts가 부르는 곳을 넣는다.
  let since = 0, ticks = 0;
  /** 반복문이 한 번 돌 때마다 시간을 잰다. */
  const tick = G.__tick = () => {
    if (since && ++ticks % 256) return;
    const now = native.perfNow();
    if (!since) { since = now; native.setTimeout(() => { since = 0; }, 0); }
    else if (now - since > 2000) { since = 0; throw new Stop("반복이 2초 넘게 끝나지 않아 중단했습니다. 반복문의 종료 조건을 확인하십시오."); }
  };
  const MANY = 10000000;
  /** [...값]과 f(...값)이 꺼내는 수를 센다. 크롬은 끝없이 꺼내면 오류를 내지 않고 탭을 꺼뜨린다. */
  G.__each = (values, name) => {
    if (typeof values === "string" || Array.isArray(values)) return values;
    const start = values === null || values === undefined ? undefined : values[Symbol.iterator];
    if (typeof start !== "function") throw new TypeError(name + " is not iterable");
    return {
      [Symbol.iterator]() {
        const iterator = start.call(values);
        if (iterator === null || typeof iterator !== "object") return iterator;
        const next = iterator.next;
        if (typeof next !== "function") throw new TypeError(name + "[Symbol.iterator]().next is not a function");
        let count = 0;
        return {
          next() {
            tick();
            if (++count > MANY) throw new Stop("전개 구문(...)으로 값을 1,000만 개 넘게 읽어 중단했습니다. 끝이 없는 제너레이터인지, next가 done: true를 반환하는지 확인하십시오.");
            return next.call(iterator);
          },
        };
      },
    };
  };

  // ── 학습자 코드 실행 ────────────────────────────────────────────
  const HEAD = '"use strict"; __scope((__code) => eval(__code)); ';
  const build = (code) => new AsyncFunction("__scope", HEAD + code + "\n//# sourceURL=" + FILE);

  /** 컴파일 오류의 위치. 엔진마다 알려 주는 방법이 다르다. */
  function syntaxLine(e) {
    if (typeof e.lineNumber === "number") return e.lineNumber;
    if (typeof e.line === "number") return e.line;
    if (typeof G.reportError !== "function") return null;
    let line = null;
    const listener = (event) => { event.preventDefault(); line = event.lineno || null; };
    locating = true;
    G.addEventListener("error", listener);
    try { G.reportError(e); } catch { /* 위치를 모른 채로 둔다 */ }
    G.removeEventListener("error", listener);
    locating = false;
    return line;
  }

  async function calibrate() {
    headLines = 0;
    try { await build("throw new Error('위치');")(() => {}); } catch (e) { headLines = (lineIn(e.stack, FILE) || 1) - 1; }
  }

  /** 학습자 코드를 처음부터 실행한다. 채점 코드를 같은 범위에서 실행하는 함수를 함께 돌려준다. */
  async function evaluate(scripts) {
    const given = scripts.filter((s) => s.given).map((s) => s.code).join("\n");
    const own = scripts.filter((s) => !s.given).map((s) => s.code).join("\n");
    givenLines = given ? given.split("\n").length : 0;
    let program;
    try { program = build((given ? given + "\n" : "") + own); } catch (e) { return { syntax: describe(e, syntaxLine(e)) }; }
    let scope = null, stopped = null, settled = false;
    const running = program((evaluator) => { scope = evaluator; }).then(() => { settled = true; }, (e) => { settled = true; stopped = e; });
    await Promise.race([running, stuck(() => settled)]);
    if (!settled) stopped = new Stop("await로 기다리는 Promise가 끝나지 않습니다. resolve를 호출하는 곳이 있는지 확인하십시오.");
    return { scope, stopped };
  }
  /** 남은 타이머도 요청도 없는데 끝나지 않으면 아무도 끝내 주지 않는 약속을 기다리는 것이다. */
  async function stuck(settled) {
    for (let quiet = 0; quiet < 25 && !settled(); ) {
      await realWait(10);
      quiet = timers.size > 0 && !virtual ? 0 : quiet + 1;
    }
  }

  // ── 채점 도구 ───────────────────────────────────────────────────
  class Failure extends Error {}

  function same(a, b, depth) {
    if (a === b || (a !== a && b !== b)) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null || depth > 40) return false;
    if (Array.isArray(a) !== Array.isArray(b) || isNode(a) || isNode(b)) return false;
    if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
    if (a instanceof Map || a instanceof Set) return a.constructor === b.constructor && same(Array.from(a), Array.from(b), depth + 1);
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => hasOwn(b, k) && same(a[k], b[k], depth + 1));
  }

  const at = (label, step) => /^[\w$.()[\]"', …가-힣:{}-]+$/.test(label) && !/ [-+*/%&|?<>=]+ /.test(label) ? label + step : "(" + label + ")" + step;
  const plainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v) && !isNode(v) && !(v instanceof Date) && !(v instanceof Map) && !(v instanceof Set) && !(v instanceof Promise);

  /** 무엇이 얼마였고 얼마여야 하는지. 큰 값은 처음 다른 곳을 짚는다. */
  function differ(label, a, b, depth) {
    if (a === undefined) return label + " = undefined (기대한 값 " + brief(b) + ")" + (label.endsWith(")") ? "\n함수가 값을 반환하지 않았습니다. return을 확인하십시오." : "");
    if (a instanceof Promise) return label + "의 결과가 Promise입니다(기대한 값 " + brief(b) + "). await로 기다렸는지 확인하십시오.";
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return label + "의 길이가 " + a.length + "입니다(기대한 길이 " + b.length + ").\n" + brief(a, 90) + " (기대한 값 " + brief(b, 90) + ")";
      if (depth < 4 && (show(a).length > 60 || show(b).length > 60)) {
        const i = a.findIndex((x, n) => !same(x, b[n], 0));
        if (i >= 0) return differ(at(label, "[" + i + "]"), a[i], b[i], depth + 1);
      }
    } else if (plainObject(a) && plainObject(b)) {
      const lost = Object.keys(b).filter((k) => !hasOwn(a, k));
      const extra = Object.keys(a).filter((k) => !hasOwn(b, k));
      if (lost.length) return label + "에 " + keyText(lost[0]) + " 속성이 없습니다.\n" + brief(a, 90) + " (기대한 값 " + brief(b, 90) + ")";
      if (extra.length) return label + "에 " + keyText(extra[0]) + " 속성이 더 있습니다.\n" + brief(a, 90) + " (기대한 값 " + brief(b, 90) + ")";
      const k = Object.keys(b).find((x) => !same(a[x], b[x], 0));
      if (k !== undefined && depth < 4) return differ(at(label, /^[A-Za-z_$][\w$]*$/.test(k) ? "." + k : "[" + JSON.stringify(k) + "]"), a[k], b[k], depth + 1);
    }
    return label + " = " + brief(a) + " (기대한 값 " + brief(b) + ")";
  }

  /** 채점 코드 안에서만 쓰는 이름을 값이나 원래 식으로 바꾸어 적는다. meta는 lib/jsTools.ts가 붙인다. */
  function labelOf(meta) {
    if (!meta) return "결과";
    const expand = (text, depth) => text.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\x60[^\x60]*\x60|(?<![\w$.])[A-Za-z_$][\w$]*(?!\s*:)(?![\w$])/g, (word) => {
      if (!hasOwn(meta.locals, word)) return word;
      const origin = meta.locals[word];
      if (origin && depth < 3) return expand(origin, depth + 1);
      try {
        const value = meta.see(word);
        if (typeof value === "function" || isNode(value)) return word;
        const text = brief(value, 60);
        return text.length <= 40 ? text : word;
      } catch { return word; }
    });
    let full = expand(meta.text, 0).replace(/\bawait /g, "").replace(/\s+/g, " ").trim();
    for (const [pattern, words] of LABELS) full = full.replace(pattern, words);
    return full.length <= 80 ? full : full.slice(0, 79) + "…";
  }
  /** 식을 값으로 바꾸고 나면 이름과 값이 같아지는 수가 있다. 그때는 "3 = 3"이라고 쓰지 않는다. */
  const nameOf = (meta, value) => {
    const label = labelOf(meta);
    return label === brief(value) ? "결과" : label;
  };
  const SIDES = { width: "너비", height: "높이", left: "왼쪽 위치", right: "오른쪽 위치", top: "위쪽 위치", bottom: "아래쪽 위치" };
  const LABELS = [
    [/^css\("([^"]+)", "([^"]+)"\)$/, "$1의 $2"],
    [/^text\("([^"]+)"\)$/, "$1의 텍스트"],
    [/^box\("([^"]+)"\)\.(\w+)$/, (_, target, side) => target + "의 " + (SIDES[side] || side)],
    [/^\$\$\("([^"]+)"\)\.length$/, "$1에 맞는 요소의 수"],
    [/^\$\$\("([^"]+)"\)\.map\(text\)$/, "$1에 맞는 요소들의 텍스트"],
    [/^\$\("([^"]+)"\)\.(\w+)$/, "$1의 $2"],
  ];
  const withNote = (note, text) => note ? note + "\n" + text : text;

  const query = (selector) => {
    if (typeof selector !== "string") { if (!selector) throw new Failure("확인할 요소가 없습니다."); return selector; }
    const el = document.querySelector(selector);
    if (!el) throw new Failure("화면에서 " + selector + "에 맞는 요소를 찾지 못했습니다.");
    return el;
  };
  const setValue = (el, value) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
  };
  /** 이벤트 처리기가 부른 비동기 코드까지 끝나기를 기다린다. */
  const settle = async () => { await breathe(); await breathe(); };

  function createTools(state, source) {
    const tests = [];
    const tools = {
      test(name, fn) { tests.push({ name, fn }); },
      equal(a, b, note, meta) { if (!same(a, b, 0)) throw new Failure(withNote(note, differ(nameOf(meta, a), a, b, 0))); },
      near(a, b, tolerance, note, meta) {
        if (!(typeof a === "number" && Math.abs(a - b) <= (tolerance || 1e-6))) throw new Failure(withNote(note, nameOf(meta, a) + " = " + brief(a) + " (기대한 값 " + brief(b) + ")"));
      },
      ok(value, note, meta) { if (!value) throw new Failure(note || "만족해야 하는 조건: " + labelOf(meta)); },
      /** fn이 오류를 던지는지. 바라는 글이 있으면 메시지에 들어 있어야 한다. */
      throws(fn, part, meta) {
        let thrown = null;
        try { fn(); } catch (e) { thrown = { e }; }
        checkThrown(thrown, part, meta);
      },
      async rejects(fn, part, meta) {
        let thrown = null;
        try { await fn(); } catch (e) { thrown = { e }; }
        checkThrown(thrown, part, meta);
      },
      wait: realWait, clock, server, storage: store.local,
      /** 조건이 맞을 때까지 기다린다. 이벤트가 늦게 오는 컴퓨터에서도 같은 결과를 읽게 한다. */
      async until(check, limit = 500) {
        const met = () => { try { return !!check(); } catch { return false; } };
        for (let waited = 0; waited < limit && !met(); waited += 10) await realWait(10);
      },
      output: () => captured.lines.join("\n"),
      source, show: brief,
    };
    function checkThrown(thrown, part, meta) {
      const name = labelOf(meta).replace(/^(?:async )?\(\) => /, "");
      if (!thrown) throw new Failure(name + ": 오류를 던져야 하는데 그대로 끝났습니다.");
      const e = thrown.e;
      if (e instanceof ReferenceError || e instanceof Stop) throw e;
      if (part && !String((e && e.message) || e).includes(part)) throw new Failure(name + "이(가) 던진 오류의 메시지: " + brief(String((e && e.message) || e)) + "\n메시지에 " + JSON.stringify(part) + "이(가) 들어 있어야 합니다.");
    }
    if (PAGE) Object.assign(tools, {
      $: query,
      $$: (selector) => Array.from(document.querySelectorAll(selector)),
      text: (target) => query(target).textContent.replace(/\s+/g, " ").trim(),
      css: (target, property) => {
        const value = getComputedStyle(query(target)).getPropertyValue(property);
        if (/^(?:border|outline|column-rule)(?!.*(?:radius|spacing))/.test(property)) return unsnapped(value);
        return value.replace(/-?\d*\.\d+(?=px)/g, (number) => tidy(+number));
      },
      box: (target) => {
        const r = query(target).getBoundingClientRect();
        return Object.fromEntries(["left", "top", "right", "bottom", "width", "height"].map((side) => [side, tidy(r[side])]));
      },
      visible: (target) => { const el = typeof target === "string" ? document.querySelector(target) : target; return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"; },
      async click(target) { query(target).click(); await settle(); },
      async type(target, value) {
        const el = query(target);
        el.focus();
        setValue(el, "");
        for (const ch of value === "" ? [""] : Array.from(value)) {
          setValue(el, el.value + ch);
          el.dispatchEvent(new InputEvent("input", { bubbles: true, data: ch }));
        }
        await settle();
      },
      async choose(target, value) {
        const el = query(target);
        setValue(el, value);
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        await settle();
      },
      async blur(target) {
        const el = query(target);
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.dispatchEvent(new FocusEvent("blur"));
        el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
        await settle();
      },
      /** 키를 누른다. 폼 안의 입력 칸에서 Enter를 누르면 브라우저처럼 폼을 제출한다. */
      async press(target, key) {
        const el = query(target);
        const go = el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
        if (go && key === "Enter" && el.form && el.nodeName === "INPUT") el.form.requestSubmit();
        else if (go && (key === "Enter" || key === " ") && el.nodeName === "BUTTON") el.click();
        el.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
        await settle();
      },
      async submit(target) { query(target).requestSubmit(); await settle(); },
      /** 화면의 폭을 바꾼다(반응형 확인). */
      async resize(width) {
        await host.resize(width);
        for (let i = 0; i < 100 && G.innerWidth !== width; i++) await realWait(10);
      },
      /** 저장소만 남기고 페이지를 새로 연다. */
      async reload() {
        clearTimers();
        left = false;
        writePage(page);
        const again = await evaluate(state.scripts);
        if (again.stopped) throw again.stopped;
      },
      /**
       * 코드로 만들 수 없는 상태를 흉내 낸다. pretend(":hover", ".button")은 마우스를 올린 때, pretend("prefers-reduced-motion: reduce")는 그렇게 설정한 기기의 모양이 된다.
       * CSS의 그 부분을 언제나 맞는 조건으로 바꾸므로 우선순위와 순서는 그대로다. 바뀐 값을 바로 읽도록 전환은 끈다.
       */
      async pretend(state, target) {
        const [feature, wanted] = state.split(":").map((s) => s.trim());
        const names = feature ? [] : state === ":focus-visible" ? [":focus-visible", ":focus", ":focus-within"] : [state];
        if (feature) device[feature] = wanted;
        for (const name of names) acting.add(name);
        dress();
        const still = document.createElement("style");
        still.textContent = "*, *::before, *::after { transition: none !important; }";
        document.head.append(still);
        for (const name of names) {
          const outward = name === ":hover" || name === ":active" || name === ":focus-within"; // 바깥 요소도 함께 그 상태가 된다.
          for (let el = query(target); el; el = outward ? el.parentElement : null) el.setAttribute(markOf(name), "");
        }
      },
      /** 폼 제출이나 링크 때문에 화면을 떠나려 했는가 */
      left: () => left,
      alerts: () => alerts.slice(),
    });
    return { tests, tools };
  }

  /** 앞 항목이 남긴 타이머·저장소·서버 자료를 지운다. */
  function resetWorld() {
    clearTimers();
    store.local.clear();
    store.session.clear();
    data = seed();
    rules = new Map();
    requests.length = 0;
    failures = [];
    alerts = [];
    left = false;
    group = 0;
    lines = 0;
    counts.clear();
    captured = { lines: [], size: 0 };
    device = Object.assign({}, USUAL);
  }

  async function runTest(job, index) {
    resetWorld();
    if (PAGE) writePage(job);
    const state = { scripts: job.scripts };
    const main = await evaluate(job.scripts);
    if (main.syntax) return main;
    const stdout = captured.lines.join("\n");
    let error = null;
    const own = job.scripts.filter((s) => !s.given).map((s) => s.code).join("\n");
    const { tests, tools } = createTools(state, job.source === undefined ? own : job.source);
    try {
      const names = Object.keys(tools);
      main.scope("(function (" + names.join(", ") + ") {" + job.tests + "\n})\n//# sourceURL=" + TESTS)(...names.map((n) => tools[n]));
      host.post({ type: "test-start", index });
      await tests[index].fn();
    } catch (e) { error = { e }; }
    await lastErrors();
    clearTimers();
    // 처리기에서 난 오류가 있으면 그것이 실패의 원인이다.
    const cause = failures.length ? describe(failures[0]) : null;
    if (!error) return { stdout, stopped: main.stopped, ok: !cause, error: cause };
    if (error.e instanceof Failure) return { stdout, stopped: main.stopped, ok: false, message: error.e.message, error: cause };
    const info = describe(error.e);
    if (main.stopped && /not defined|before initialization|find variable/.test(info.message) && !info.line) return { stdout, stopped: main.stopped, ok: false, message: "코드가 앞에서 멈춰 확인하지 못했습니다." };
    return { stdout, stopped: main.stopped, ok: false, error: cause || info };
  }

  return {
    async run(job) {
      grading = false;
      G.console = consoleApi;
      await calibrate();
      if (PAGE) {
        await laidOut();
        for (const [k, v] of Object.entries(job.storage || {})) store.local.setItem(k, v);
        writePage(job);
      } else listen();
      host.post({ type: "started" });
      const main = await evaluate(job.scripts);
      flush();
      if (main.syntax) host.post({ type: "syntax", error: main.syntax });
      else if (main.stopped) host.post({ type: "error", error: describe(main.stopped) });
      if (PAGE) {
        reportHeight();
        native.setInterval(flush, 100);
      } else {
        do {
          while (timers.size > 0) await realWait(5);
          await lastErrors();
        } while (timers.size > 0);
        flush();
      }
      host.post({ type: "done" });
    },
    async grade(job) {
      grading = true;
      G.console = consoleApi;
      await calibrate();
      if (PAGE) {
        const match = G.matchMedia.bind(G);
        G.matchMedia = (query) => match(settled(String(query)));
        // 프레임에 준 배율이 안쪽까지 닿지 않는 브라우저에서는 배율 없이 연다.
        if (!(await laidOut(job.width))) { await host.resize(job.width, true); await laidOut(job.width); }
      } else listen();
      host.post({ type: "started" });
      const all = Array.from({ length: job.total }, (_, i) => i);
      for (const index of job.only === undefined ? all : [job.only]) {
        const r = await runTest(job, index);
        if (r.syntax) { host.post({ type: "syntax", error: r.syntax }); break; }
        if (index === 0) host.post({ type: "main", stdout: r.stdout, stopped: r.stopped ? describe(r.stopped) : null });
        host.post({ type: "test", index, ok: r.ok, message: r.message, error: r.error || undefined });
      }
      host.post({ type: "done" });
    },
    /** 화면을 새로 만들지 않고 모양만 바꾼다. */
    restyle(css) {
      const style = document.querySelector('style[data-from="css"]');
      if (style) style.textContent = css;
      if (page) page.css = css;
      return !!style;
    },
    show,
  };
})
`;
