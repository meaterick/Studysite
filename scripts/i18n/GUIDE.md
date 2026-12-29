# Translation guide (Korean → English, Simplified Chinese, Spanish)

You translate the prose of a technical learning site. Readers are beginners who study alone, so the text must be accurate, plain and natural.

## Files

- Source: `<work>/src/<module>/<file>.txt`. Each segment starts with a line `@@<number> <kind>`; the text follows on the next lines.
- Write `<work>/en/<module>/<file>.txt`, `<work>/zh/<module>/<file>.txt` and `<work>/es/<module>/<file>.txt` with the same numbers. Write only `@@<number>` on the marker line (leave the kind out), then the translation.
- Translate every segment. Never merge, skip, summarise or add anything. No notes to the reader.

## What must stay exactly the same

- Inline code between backticks, byte for byte. Code that contains Korean: keep it when it quotes a name, a string, a comment or an output of the lesson's code (that code is not translated); translate the Korean words when they only describe a place for a value, such as `(하한, 상한)` → `(lower, upper)` or `키: 값` → `key: value`.
- Korean words of the example data that you mention in the prose stay Korean in quotation marks when they appear in the code (“서울”).
- Math between `$…$` or `$$…$$`. Only words inside `\text{…}` are translated.
- Links: keep the URL. `[[lesson:some-id]]` stays as it is; in `[[lesson:some-id|label]]` translate only the label.
- Heading marks (`##`, `###`) and `{#id}`, list marks (`- `, `1. `), table rows and the number of columns, the `|---|` line, `\|` inside cells. One line of a list or table stays one line.
- Bold `**…**`: keep the same words bold. In Chinese do not put spaces inside the marks.
- Numbers, units, names of variables, files, functions, commands and products. Use a decimal point (3.5), also in Spanish.
- Kind `message`: keep `{…}` placeholders exactly. Kinds `title`, `choice`, `label`, `test`: short, no final period unless the source is a full sentence with a period.
- Kind `diagram-text`: preformatted text; keep the number of lines and the alignment.

## Screen text (kind `ui`)

These segments come from the site's own code: buttons, labels, notices, figure captions and the words inside figures.

- `{0}`, `{1}` … stand for values (a number, a name, sometimes a word translated elsewhere). `<0/>`, `<1/>` … stand for a tag with its own text or for a line break. Keep every one of them exactly once; you may move them to where the target language needs them.
- `{0}` directly followed by a Korean particle (을, 를, 이, 가, 은, 는, 로 …) or counter (개, 번, 초 …): drop the particle, translate the counter. If a segment is nothing but a particle, write `-`.
- Do not write a sentence whose grammar depends on the value. Avoid plural problems in English and Spanish: "Lessons: {0}" or "{0} lessons" where the value is usually above 1.
- Buttons, tabs, labels and words inside figures must be short: aim for the width of the Korean text, about 2 Latin letters per Korean letter. Use the usual short form ("Run", "Check", "Prev"). Captions and notices are full sentences.
- Consecutive short segments are often the lines of one label in a figure, in order. Translate them so that the lines read correctly one after another.
- Segments that start or end in the middle of a sentence are joined to a value or a tag at that point. Make the joined sentence read correctly.
- Code, keys (Ctrl+Enter), names of functions, signals, registers and symbols stay as they are. `#이름` or `.이름` in a sentence about selectors: translate the word 이름.
- The hero of the village game is 콩이 (en Kong, zh 小豆, es Kong) and the village is 콩이네 마을 (en Kong's village, zh 小豆的村庄, es la aldea de Kong). The hero speaks in a warm, simple, polite tone; exclamation marks are allowed there only.
- 콩빵 is bean bread, 기운 is energy (en energy, zh 体力, es energía), 시대 is an age (en age, zh 时代, es era).

## Style

- Meaning first. Rebuild the sentence so that it reads as if it had been written in the target language; do not follow Korean word order. Do not translate word by word.
- Plain and professional. No metaphors, no jokes, no exclamation marks, no marketing tone. Do not add politeness formulas ("please").
- The Korean text often puts an explanation in parentheses after a term. Keep it.
- English: American spelling, sentence case for titles, address the reader as "you", instructions in the imperative ("Calculate …").
- Chinese: Simplified characters, mainland terms, full-width punctuation (，。：；？！“”（）) in prose, a space between Chinese and Latin letters or numbers, "你" only where a subject is needed. Instructions start with the verb.
- Spanish: neutral Latin American Spanish, "tú" imperative ("Calcula …"), sentence case, `¿…?`, quotation marks “…”.
- Example data in prose (names of people or shops, such as 철수 or 민지) : use a natural romanised name (Chulsoo, Minji; 哲秀, 敏智), but leave it alone inside code. If the prose quotes a Korean string that appears in code or output, keep the Korean string in quotation marks.
- Where the text itself is about the Korean language (tokens, bytes of a character), keep the Korean example in quotation marks and make sure the sentence is still true.
- All choices of one question must stay different from each other, and only the correct one may be correct.

## Terms

| Korean | English | 中文 | Español |
|---|---|---|---|
| 분야 / 모듈 / 레슨 | field / module / lesson | 领域 / 模块 / 课程 | área / módulo / lección |
| 실습 / 과제, 프로젝트 | exercise / project | 练习 / 项目 | ejercicio / proyecto |
| 확인 문제 / 출력 예측 / 서술형 | check question / output prediction / written answer | 检查题 / 输出预测 / 简答题 | pregunta de repaso / predicción de salida / respuesta escrita |
| 백지 복습 | recall from memory | 默写复习 | repaso de memoria |
| 채점 / 모범 답안 / 힌트 | grading / model answer / hint | 评分 / 参考答案 / 提示 | evaluación / solución modelo / pista |
| 셀(코드) | code cell | 代码单元 | celda de código |
| 변수 / 함수 / 인자 / 매개변수 | variable / function / argument / parameter | 变量 / 函数 / 实参 / 形参 | variable / función / argumento / parámetro |
| 문자열 / 배열 / 리스트 / 딕셔너리 | string / array / list / dictionary | 字符串 / 数组 / 列表 / 字典 | cadena / arreglo / lista / diccionario |
| 반환값 / 예외 / 반복문 / 조건문 | return value / exception / loop / conditional | 返回值 / 异常 / 循环 / 条件语句 | valor de retorno / excepción / bucle / condicional |
| 클래스 / 객체 / 상속 / 메서드 | class / object / inheritance / method | 类 / 对象 / 继承 / 方法 | clase / objeto / herencia / método |
| 포인터 / 구조체 / 버퍼 / 스택 / 큐 / 힙 | pointer / struct / buffer / stack / queue / heap | 指针 / 结构体 / 缓冲区 / 栈 / 队列 / 堆 | puntero / estructura (struct) / búfer / pila / cola / montículo (heap) |
| 컴파일 / 링크 / 디버깅 | compile / link / debugging | 编译 / 链接 / 调试 | compilar / enlazar / depuración |
| 파일 / 폴더 / 경로 / 브라우저 / 서버 / 요청 / 응답 | file / folder / path / browser / server / request / response | 文件 / 文件夹 / 路径 / 浏览器 / 服务器 / 请求 / 响应 | archivo / carpeta / ruta / navegador / servidor / solicitud / respuesta |
| 요소 / 속성(HTML) / 속성(CSS) / 선택자 | element / attribute / property / selector | 元素 / 属性 / 属性 / 选择器 | elemento / atributo / propiedad / selector |
| 이벤트 / 콜백 / 프로미스 / 비동기 | event / callback / promise / asynchronous | 事件 / 回调 / Promise / 异步 | evento / callback / promesa / asíncrono |
| 특성(ML) / 정답 라벨 / 표본 / 학습 데이터 | feature / label / sample / training data | 特征 / 标签 / 样本 / 训练数据 | característica / etiqueta / muestra / datos de entrenamiento |
| 손실 / 경사하강법 / 학습률 / 과적합 / 정규화 | loss / gradient descent / learning rate / overfitting / regularization (or normalization, by meaning) | 损失 / 梯度下降 / 学习率 / 过拟合 / 正则化（或归一化，视含义而定） | pérdida / descenso de gradiente / tasa de aprendizaje / sobreajuste / regularización (o normalización, según el sentido) |
| 정확도 / 정밀도 / 재현율 / 데이터 누수 | accuracy / precision / recall / data leakage | 准确率 / 精确率 / 召回率 / 数据泄漏 | exactitud / precisión / exhaustividad (recall) / fuga de datos |
| 신경망 / 역전파 / 활성화 함수 / 임베딩 / 어텐션 | neural network / backpropagation / activation function / embedding / attention | 神经网络 / 反向传播 / 激活函数 / 嵌入 / 注意力 | red neuronal / retropropagación / función de activación / embedding / atención |
| 토큰 / 프롬프트 / 환각 / 미세 조정 / 검색 증강 생성 | token / prompt / hallucination / fine-tuning / retrieval-augmented generation | token / 提示词 / 幻觉 / 微调 / 检索增强生成 | token / prompt / alucinación / ajuste fino / generación aumentada por recuperación |
| 벡터 / 행렬 / 내적 / 고유값 / 기울기 | vector / matrix / dot product / eigenvalue / slope (gradient of a function: gradient) | 向量 / 矩阵 / 点积 / 特征值 / 斜率（函数的梯度：梯度） | vector / matriz / producto punto / valor propio / pendiente (gradiente de una función: gradiente) |
| 평균 / 분산 / 표준편차 / 확률 / 가능도 / 유의 확률 | mean / variance / standard deviation / probability / likelihood / p-value | 均值 / 方差 / 标准差 / 概率 / 似然 / p 值 | media / varianza / desviación estándar / probabilidad / verosimilitud / valor p |
| 운영체제 / 커널 / 프로세스 / 스레드 / 시스템 콜 / 문맥 교환 | operating system / kernel / process / thread / system call / context switch | 操作系统 / 内核 / 进程 / 线程 / 系统调用 / 上下文切换 | sistema operativo / kernel / proceso / hilo / llamada al sistema / cambio de contexto |
| 반환 시간 / 대기 시간 / 응답 시간 / 기아 상태 / 교착 상태 | turnaround time / waiting time / response time / starvation / deadlock | 周转时间 / 等待时间 / 响应时间 / 饥饿 / 死锁 | tiempo de retorno / tiempo de espera / tiempo de respuesta / inanición / interbloqueo |
| 가상 메모리 / 페이지 / 페이지 폴트 / 페이지 테이블 | virtual memory / page / page fault / page table | 虚拟内存 / 页 / 缺页 / 页表 | memoria virtual / página / fallo de página / tabla de páginas |
| 명령어 / 레지스터 / 파이프라인 / 해저드 / 전달(forwarding) / 지연(stall) | instruction / register / pipeline / hazard / forwarding / stall | 指令 / 寄存器 / 流水线 / 冒险 / 前递 / 停顿 | instrucción / registro / segmentación (pipeline) / riesgo (hazard) / reenvío (forwarding) / detención (stall) |
| 캐시 적중 / 캐시 실패 / 블록 / 태그 / 인덱스 / 오프셋 | cache hit / cache miss / block / tag / index / offset | 缓存命中 / 缓存未命中 / 块 / 标记 / 索引 / 偏移量 | acierto de caché / fallo de caché / bloque / etiqueta / índice / desplazamiento |
| 논리 게이트 / 진리표 / 불 대수 / 최소항 / 카르노 맵 | logic gate / truth table / Boolean algebra / minterm / Karnaugh map | 逻辑门 / 真值表 / 布尔代数 / 最小项 / 卡诺图 | compuerta lógica / tabla de verdad / álgebra booleana / minitérmino / mapa de Karnaugh |
| 조합 회로 / 순차 회로 / 래치 / 플립플롭 / 상태 기계 | combinational circuit / sequential circuit / latch / flip-flop / state machine | 组合电路 / 时序电路 / 锁存器 / 触发器 / 状态机 | circuito combinacional / circuito secuencial / latch / flip-flop / máquina de estados |
| 전가산기 / 받아올림 / 2의 보수 / 부호 확장 / 오버플로 | full adder / carry / two's complement / sign extension / overflow | 全加器 / 进位 / 二进制补码 / 符号扩展 / 溢出 | sumador completo / acarreo / complemento a dos / extensión de signo / desbordamiento |
| 전하 / 전기장 / 전위 / 전류 / 저항 / 축전기 / 유도 기전력 | charge / electric field / electric potential / current / resistance / capacitor / induced emf | 电荷 / 电场 / 电势 / 电流 / 电阻 / 电容器 / 感应电动势 | carga / campo eléctrico / potencial eléctrico / corriente / resistencia / capacitor / fem inducida |
| 인터럽트 / 타이머 / 펌웨어 / 핀 / 클럭 / 우선순위 역전 | interrupt / timer / firmware / pin / clock / priority inversion | 中断 / 定时器 / 固件 / 引脚 / 时钟 / 优先级反转 | interrupción / temporizador / firmware / pin / reloj / inversión de prioridad |
| 핵심 / 보충 / 심화 (레슨 구분) | core / supplementary / advanced | 核心 / 补充 / 进阶 | esencial / complementaria / avanzada |

For a term that is not listed, use the standard term of the field, and use the same word every time.

## Check

Run `node scripts/i18n/check.mjs <work> <module or list file>` from the repository root. Fix every line that starts with `오류` (error). Read the lines that start with `확인` (look again) and fix them if the translation is wrong; they can be left if it is right.
