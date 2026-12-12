---
title: Workflow hay agent
---

# Workflow hay agent

Nhân muốn trợ lý tra cứu affiliate và merchant cho back-office. Bắt đầu bằng một lượt lấy dữ liệu rồi gọi LLM (large language model). Tách thành workflow khi các bước đã rõ. Chỉ giao quyền chọn bước tiếp theo cho agent khi kết quả giữa đường thật sự quyết định việc phải làm. Vòng gọi tool đã có ở [Thiết kế tool cho LLM](/ai/llm-tools#loop).

## Bản đồ chủ đề: từ một lần gọi model tới workflow và agent {#topic-map}

**Một câu hỏi tra cứu đi qua ba mức: lấy dữ kiện rồi gọi model một lần, workflow do code giữ đường đi (nối bước, rẽ nhánh, chạy song song, chia việc, chấm rồi sửa), và agent tự chọn bước theo kết quả tool.** Ba bẫy đánh dấu đỏ: một lần gọi dễ nhầm hồ sơ trùng tên, nhánh biết trước vẫn cần kiểm điều kiện, và ở vòng agent lỗi của một lượt lan sang các vòng sau.

<div class="fig">
<svg viewBox="0 0 500 371" style="min-width:0; max-width:610px; margin-inline:auto" role="group" aria-label="Một yêu cầu tra cứu đi từ lấy dữ liệu một lần đến workflow có đường cố định, rồi đến vòng agent theo kết quả tool.">
  <defs><marker id="assistArrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs>
  <path class="lnAcc" d="M250 58 V76" marker-end="url(#assistArrow)"/>
  <path class="lnAcc" d="M250 134 V155" marker-end="url(#assistArrow)"/>
  <path class="lnAcc" d="M250 270 V291" marker-end="url(#assistArrow)"/>
  <a :href="$withBase('/ai/agents#problem')" style="text-decoration:none" aria-label="Câu hỏi tra cứu back-office">
    <rect class="boxAcc" x="80" y="14" width="340" height="44" rx="9"/>
    <text x="250" y="42" font-size="17" text-anchor="middle" font-weight="700">Vì sao affiliate bị giữ payout?</text>
  </a>
  <a :href="$withBase('/ai/agents#single-call')" style="text-decoration:none" aria-label="Một lượt retrieval và một lượt gọi model">
    <rect class="box" x="80" y="76" width="340" height="58" rx="9"/>
    <path class="lnAcc" d="M105 104 h23 m-17 -6 h11 m-11 12 h11 m11 -6 h36" marker-end="url(#assistArrow)"/>
    <text x="186" y="103" font-size="16" font-weight="700">Lấy dữ kiện · gọi một lần</text>
    <text class="badT" x="186" y="122" font-size="13">Nhầm hồ sơ trùng tên</text>
  </a>
  <rect class="box" x="25" y="155" width="450" height="115" rx="10"/>
  <a :href="$withBase('/ai/agents#workflows')" style="text-decoration:none" aria-label="Workflow do code điều phối">
    <text x="250" y="179" font-size="16" text-anchor="middle" font-weight="700">Workflow · code giữ đường đi</text>
  </a>
  <a :href="$withBase('/ai/agents#prompt-chaining')" style="text-decoration:none" aria-label="Prompt chaining">
    <path class="lnAcc" d="M52 211 h57" marker-end="url(#assistArrow)"/><circle class="boxAcc" cx="71" cy="211" r="5"/><circle class="boxAcc" cx="93" cy="211" r="5"/>
    <text x="80" y="242" font-size="13" text-anchor="middle">Nối bước</text>
  </a>
  <a :href="$withBase('/ai/agents#routing')" style="text-decoration:none" aria-label="Routing">
    <path class="lnAcc" d="M140 211 h20 l24 -12 M160 211 l24 12"/>
    <path class="lnBad" d="M187 218 v10"/>
    <text x="165" y="242" font-size="13" text-anchor="middle">Rẽ nhánh</text>
  </a>
  <a :href="$withBase('/ai/agents#parallelization')" style="text-decoration:none" aria-label="Parallelization">
    <path class="lnAcc" d="M226 211 l12 -12 h24 l12 12 -12 12 h-24 z"/>
    <text x="250" y="242" font-size="13" text-anchor="middle">Chạy song song</text>
  </a>
  <a :href="$withBase('/ai/agents#orchestrator-workers')" style="text-decoration:none" aria-label="Orchestrator-workers">
    <circle class="boxAcc" cx="335" cy="197" r="6"/><path class="lnAcc" d="M335 203 l-19 18 m19 -18 v18 m0 -18 l19 18"/>
    <text x="335" y="242" font-size="13" text-anchor="middle">Chia việc</text>
  </a>
  <a :href="$withBase('/ai/agents#evaluator-optimizer')" style="text-decoration:none" aria-label="Evaluator-optimizer">
    <path class="lnAcc" d="M441 205 a19 12 0 1 0 0 12" marker-end="url(#assistArrow)"/>
    <text x="420" y="242" font-size="13" text-anchor="middle">Chấm rồi sửa</text>
  </a>
  <text x="250" y="259" font-size="12" text-anchor="middle" class="badT">Nhánh biết trước vẫn cần kiểm điều kiện</text>
  <a :href="$withBase('/ai/agents#agent-loop')" style="text-decoration:none" aria-label="Agent đổi bước theo kết quả tool">
    <rect class="boxAcc" x="80" y="291" width="340" height="68" rx="9"/>
    <path class="lnAcc" d="M143 316 h36" marker-end="url(#assistArrow)"/>
    <path class="lnAcc" d="M179 336 h-36" marker-end="url(#assistArrow)"/>
    <text x="109" y="330" font-size="13">LLM</text><text x="188" y="330" font-size="13">Tool</text>
    <text x="236" y="319" font-size="16" font-weight="700">Agent chọn bước</text>
    <text class="badT" x="236" y="341" font-size="13">Lỗi lan qua vòng sau</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- When should you use a workflow versus an agent?
- Workflow và agent khác nhau thế nào?
- What are the common agentic patterns for LLM apps?
- Có những pattern nào khi xây trợ lý dùng LLM?
:::

## 1. Trợ lý tra cứu back-office: vì sao payout bị giữ {#problem}

**Chỉ đưa câu hỏi cho model thì nó thiếu dữ kiện để biết affiliate nào và payout đang ở trạng thái gì.** Với câu “Vì sao payout của affiliate AFF-42 ở merchant M-8 đang bị giữ?”, trợ lý cần đọc thông tin mà nhân viên hiện tại được phép xem. Đầu ra là giải thích có căn cứ và link đến bản ghi, để người đọc truy lại được.

::: details Câu hỏi thường gặp
- Why does an LLM assistant need retrieved data?
- Vì sao chỉ đưa câu hỏi cho model là không đủ?
- What should a back-office lookup assistant return?
- Trợ lý tra cứu payout cần trả về gì?
:::

## 2. Một lần lấy dữ kiện, một lần gọi model {#single-call}

**Khi đã có mã tra cứu, code tìm đúng dữ kiện trước rồi đưa cho LLM viết câu trả lời.** *Retrieval* là bước truy xuất dữ liệu liên quan, ở đây là truy vấn theo mã affiliate và merchant. Backend kiểm quyền, lấy trạng thái và lý do giữ payout rồi mới gọi model.

```mermaid
sequenceDiagram
    participant U as Nhân viên
    participant S as Backend
    participant D as Dữ liệu payout
    participant L as LLM
    U->>S: Vì sao AFF-42 ở M-8 bị giữ?
    S->>D: Tra đúng mã trong phạm vi đã cấp quyền
    D-->>S: Trạng thái và mã lý do
    S->>L: Câu hỏi, dữ kiện, link nguồn
    L-->>S: Giải thích ngắn
```

Một lượt đủ với câu hỏi có mã rõ. Khi người dùng nhập tên dễ trùng hoặc hỏi nhiều ý một lúc, khó bắt một prompt vừa xác định hồ sơ vừa tự kiểm kết luận. Đó là chỗ tách bước.

::: details Câu hỏi thường gặp
- What is retrieval in an LLM app?
- Retrieval là gì, vì sao làm trước khi gọi model?
- When is a single LLM call enough?
- Khi nào một lần gọi model là đủ, khi nào phải tách bước?
:::

## 3. Workflow: tách việc khi đường đi đã biết {#workflows}

**Workflow giữ luồng điều phối trong code. Model xử lý từng việc được giao, còn app quyết định bước nào có thể chạy.** Năm cách dưới đây chữa những điểm đau khác nhau của cùng trợ lý. Chọn theo việc đang vướng.

::: details Câu hỏi thường gặp
- What is an LLM workflow?
- Workflow khác agent ở chỗ ai giữ luồng điều phối?
- Which workflow patterns exist?
- Chọn pattern workflow nào cho trợ lý?
:::

### Prompt chaining: qua cổng kiểm trước khi tóm tắt {#prompt-chaining}

**Prompt chaining đưa kết quả của lần gọi trước sang lần gọi sau.** Lượt đầu tách affiliate, merchant và kỳ cần tra. Code kiểm chúng trước khi tra dữ liệu. Lượt sau mới viết câu trả lời.

```mermaid
sequenceDiagram
    participant S as Backend
    participant L as LLM
    S->>L: Tách trường từ câu hỏi
    L-->>S: Affiliate, merchant, kỳ
    alt Đủ và hợp lệ
        S->>L: Viết từ dữ kiện đã truy xuất
    else Trùng tên hoặc thiếu mã
        Note over S: Hỏi lại, dừng trước lượt viết
    end
```

::: details Câu hỏi thường gặp
- What is prompt chaining?
- Prompt chaining là gì?
- Why add a gate between chained LLM calls?
- Vì sao code kiểm kết quả trước khi gọi lượt sau?
:::

### Routing: đưa câu hỏi về đúng nguồn {#routing}

**Routing chọn một nhánh từ những nhánh đã định.** Tra cứu lý do giữ payout và tra điều kiện của merchant dùng nguồn khác nhau. Với mã rõ, dùng rule. Nếu cần phân loại câu tự nhiên, model chỉ chọn trong danh sách nhánh hợp lệ.

```mermaid
flowchart LR
    Q{"Câu hỏi về gì?"} -->|Lý do giữ| P[("Payout")]
    Q -->|Điều kiện merchant| M[("Chính sách")]
    Q -. Chưa rõ .-> C["Hỏi thêm mã"]
```

::: details Câu hỏi thường gặp
- What is routing in an LLM workflow?
- Routing là gì?
- Should routing use rules or a model?
- Khi nào phân nhánh bằng rule, khi nào để model chọn?
:::

### Parallelization: lấy hai phần độc lập cùng lúc {#parallelization}

**Parallelization chạy những phần đã biết cùng lúc rồi gom kết quả.** Ví dụ kiểm trạng thái payout và kỳ đối soát cùng lúc khi đã đủ khoá và hai truy vấn độc lập. Luồng tổng hợp vẫn chờ phần bắt buộc chậm nhất.

```mermaid
sequenceDiagram
    participant S as Backend
    participant P as Payout
    participant M as Kỳ đối soát
    par Các nhánh đã định
        S->>P: Đọc trạng thái
        P-->>S: Held
    and
        S->>M: Đọc lịch đối soát
        M-->>S: Kỳ hiện tại
    end
    Note over S: Ghép dữ kiện sau khi đủ cả hai
```

::: details Câu hỏi thường gặp
- What is parallelization in LLM workflows?
- Parallelization là gì?
- When can LLM subtasks run in parallel?
- Chạy song song thì luồng tổng hợp chờ đến khi nào?
:::

### Orchestrator-workers: chia việc theo câu hỏi lần này {#orchestrator-workers}

**Orchestrator là model chia việc, workers là các lượt xử lý từng phần.** Câu “vì sao ba affiliate bị giữ ở các merchant khác nhau?” có số nhóm và nguồn tra khác nhau theo đầu vào. Model đầu chia nhóm. App kiểm các nhóm, chạy worker và gom kết quả theo cấu trúc định sẵn.

```mermaid
sequenceDiagram
    participant S as Backend
    participant O as Model chia việc
    participant W as Workers
    S->>O: Câu hỏi nhiều affiliate
    O-->>S: Danh sách nhóm thay đổi theo đầu vào
    loop Mỗi nhóm đã kiểm quyền
        S->>W: Tra cứu phạm vi nhóm
        W-->>S: Dữ kiện có nguồn
    end
    Note over S: Gom theo affiliate
```

::: details Câu hỏi thường gặp
- What is the orchestrator-workers pattern?
- Orchestrator-workers là gì?
- How does an orchestrator split tasks?
- Ai kiểm quyền khi model tự chia việc?
:::

### Evaluator-optimizer: chấm bản nháp rồi sửa {#evaluator-optimizer}

**Evaluator-optimizer cho một model viết và một model chấm theo tiêu chí có thể kiểm.** Bản nháp báo AFF-42 bị giữ phải trỏ tới bản ghi đúng merchant. Code kiểm được mã. Model chấm phần diễn giải có bám dữ kiện hay không.

```mermaid
sequenceDiagram
    participant V as Model viết
    participant E as Model chấm
    V->>E: Bản nháp và nguồn
    E-->>V: Trích dẫn đang lệch merchant
    V->>E: Bản sửa dùng đúng nguồn
    E-->>V: Đạt tiêu chí
```

Đặt trần số lần sửa. Nếu hết lượt mà chưa đạt, đưa nguồn đã xác nhận cho người dùng và nêu phần chưa kết luận được.

::: details Câu hỏi thường gặp
- What is the evaluator-optimizer pattern?
- Evaluator-optimizer là gì?
- How do you stop an endless revise loop?
- Hết lượt sửa mà chưa đạt thì làm gì?
:::

## 4. Agent: để kết quả quyết định bước kế tiếp {#agent-loop}

**Agent chọn tool và bước tiếp theo dựa trên kết quả vừa nhận.** Một lần tra cho thấy AFF-42 có lịch sử chuyển merchant. Lịch sử mới chỉ ra một mã tham chiếu cũ. Agent chọn tra theo mã đó khi cần, hoặc dừng để hỏi người dùng nếu còn nhiều hồ sơ không phân giải được.

```mermaid
sequenceDiagram
    participant L as LLM
    participant S as Backend
    participant T as Tool tra cứu
    L->>S: Đề nghị xem lịch sử merchant
    S->>T: Kiểm quyền rồi tra
    T-->>L: Mã tham chiếu cũ
    L->>S: Chọn tra tiếp theo mã vừa thấy
    S->>T: Kiểm quyền lần nữa rồi tra
    T-->>L: Hồ sơ khớp hoặc chưa rõ
    Note over L,S: Trả lời, hỏi lại, hoặc dừng khi hết lượt
```

- Tool chỉ đọc. Backend thực thi [kiểm quyền](/ai/llm-tools#scope) và [giới hạn số vòng](/ai/llm-tools#loop-cap).
- *Context* là phần thông tin model thấy ở lượt hiện tại. Qua mỗi lượt, giữ mã nguồn, dữ kiện đã kiểm và điều cần làm tiếp. Lấy thêm bản ghi khi mã tham chiếu chỉ tới nó.
- Lời gọi nối tiếp tăng chi phí và độ trễ. Sai liên kết ở một lượt có thể kéo các lượt sau sang sai hồ sơ.

::: details Câu hỏi thường gặp
- What makes something an agent rather than a workflow?
- Agent là gì, khác workflow thế nào?
- What is context in an agent loop?
- Rủi ro của agent loop là gì (chi phí, độ trễ, lỗi lan)?
- Agent tự chọn tool thì backend giữ quyền ra sao?
:::

## 5. Trade-off khi chọn workflow, agent hay framework {#trade-offs}

**Chỉ tăng độ tự do khi các câu hỏi thật cần bước đi chưa thể định trước.**

- Đo trợ lý một lượt trên các câu thường gặp. Nếu hỏng ở khâu chọn nguồn mà nhánh đã biết, thử routing trước (nhận định).
- Gọi API trực tiếp để kiểm soát cách ghép context ở workflow ngắn. Framework có thể gánh ghi lịch sử, gọi tool hoặc khôi phục vòng chạy, đổi lại thêm một lớp cần hiểu khi debug.
- Với agent, đo cả tỷ lệ trả lời có căn cứ, số lượt gọi và trường hợp phải hỏi lại. Chọn bản phức tạp hơn khi nó chữa được nhóm lỗi đủ quan trọng (nhận định).

::: details Câu hỏi thường gặp
- When is it worth adding an agent?
- Khi nào nên tăng độ tự do cho trợ lý?
- Should you use an agent framework or call the API directly?
- Dùng framework hay gọi API trực tiếp?
- What should you measure when moving to an agent?
:::

## Câu hỏi phỏng vấn về workflow và agent {#interview}

### Khi nào workflow đủ, khi nào cần agent? {#workflow-vs-agent}

::: tip Trả lời nhanh
Dùng [workflow](#workflows) khi code biết các nhánh. Dùng [agent](#agent-loop) khi kết quả tra cứu quyết định phải làm gì tiếp.
:::

::: details Câu trả lời mẫu (English)
- Start with one grounded model call.
- Use a fixed workflow for predictable branches.
- Introduce agent control for outcome-dependent decisions.
:::

::: warning Bẫy & follow-up
Có tool chưa đủ để gọi là agent. Hỏi ai quyết định bước kế tiếp.
:::

::: details Câu hỏi thường gặp
- When is a workflow enough and when do you need an agent?
- Khi nào workflow đủ, khi nào cần agent?
- Is any LLM app with tools an agent?
- Có tool thì đã là agent chưa?
:::

### Parallelization khác orchestrator-workers ở đâu? {#parallel-vs-orchestrator}

::: tip Trả lời nhanh
[Parallelization](#parallelization) chạy các phần đã định. [Orchestrator](#orchestrator-workers) quyết định phải chia những phần nào từ yêu cầu hiện tại.
:::

::: details Câu trả lời mẫu (English)
- Fixed subtasks can run in parallel.
- An orchestrator derives subtasks from the input.
- Keep scope checks in the application for either design.
:::

::: warning Bẫy & follow-up
Chạy nhiều lượt song song chỉ có ích nếu các việc độc lập hoặc đang lấy nhiều góc đánh giá.
:::

::: details Câu hỏi thường gặp
- What is the difference between parallelization and orchestrator-workers?
- Parallelization khác orchestrator-workers ở đâu?
- Who decides the subtasks in each pattern?
- Chạy song song nhiều lượt khi nào mới có ích?
:::

### Khi nào framework đáng dùng? {#framework-or-direct}

::: tip Trả lời nhanh
Bắt đầu bằng [workflow nhỏ gọi API trực tiếp](#trade-offs). Cân nhắc framework khi nó giải quyết nhu cầu vận hành đã thấy, chẳng hạn lưu trạng thái để khôi phục.
:::

::: details Câu trả lời mẫu (English)
- Keep simple paths observable.
- Adopt framework features for concrete operational needs.
- Inspect prompts, tool calls, and outcomes underneath.
:::

::: warning Bẫy & follow-up
Framework không thay việc xác định quyền, giới hạn hay tiêu chí kết thúc.
:::

::: details Câu hỏi thường gặp
- When is an agent framework worth using?
- Khi nào nên dùng framework cho agent?
- What does a framework not replace?
- Framework có thay được việc xác định quyền và giới hạn không?
:::

## Tự kiểm tra: workflow hay agent {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Nếu câu hỏi đã có mã affiliate và merchant, bước nào thực sự cần model?

   ::: details Đáp án
   Chỉ bước viết câu trả lời. Code tự kiểm quyền, tra trạng thái và lý do giữ payout theo mã, rồi mới đưa dữ kiện cho LLM viết giải thích. Xem [Một lần lấy dữ kiện, một lần gọi model](#single-call).
   :::

2. Nếu tra lịch sử trả về nhiều hồ sơ trùng tên, dữ liệu nào giúp chọn bước kế tiếp?

   ::: details Đáp án
   Dữ kiện vừa tra được, ví dụ lịch sử chuyển merchant chỉ ra một mã tham chiếu cũ: agent tra tiếp theo mã đó. Nếu vẫn còn nhiều hồ sơ không phân giải được thì dừng và hỏi lại người dùng. Xem [Agent](#agent-loop) và [Prompt chaining](#prompt-chaining).
   :::

3. Nếu một lượt chấm phản hồi không có tiêu chí cụ thể, vì sao vòng sửa dễ tốn thêm mà không tốt lên?

   ::: details Đáp án
   Evaluator-optimizer chỉ có ích khi model chấm theo tiêu chí kiểm được (vd trích dẫn phải đúng merchant), vì phản hồi đó cho model viết biết phải sửa gì. Không có tiêu chí thì mỗi vòng chỉ thêm lượt gọi; vì vậy phải đặt trần số lần sửa. Xem [Evaluator-optimizer](#evaluator-optimizer).
   :::

## Nguồn {#sources}

- [Building effective agents](https://www.anthropic.com/research/building-effective-agents) trình bày augmented LLM, năm workflow, vòng agent và trade-off khi dùng framework.
- [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) giải thích vì sao phải chọn dữ kiện cho từng lượt và lấy thêm theo tham chiếu.
