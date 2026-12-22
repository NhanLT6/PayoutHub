---
title: Workflow hay agent
---

# Workflow hay agent

Trang này trả lời một câu: trong app dùng LLM (large language model), **ai quyết định bước tiếp theo, code bạn viết sẵn hay model?** Code quyết thì gọi là workflow, model quyết thì gọi là agent. Nếu bạn từng viết tool cho model gọi theo [vòng function calling](/ai/llm-tools#loop), bạn đã viết một agent đơn giản: chính model chọn gọi `lookup` trước rồi `report` sau. Trang đi từ cách đơn giản nhất (gọi model một lần) qua năm kiểu workflow tới agent, dùng chung một ví dụ: trợ lý tra cứu vì sao payout của một affiliate bị giữ.

## Bản đồ chủ đề: từ một lần gọi model tới workflow và agent {#topic-map}

**Đi từ trên xuống, model được tự quyết càng nhiều: gọi một lần, rồi workflow (code quyết đường đi), rồi agent (model quyết đường đi).** Mũi tên bên phải là trục của cả trang: [ai quyết định bước tiếp theo](#who-decides). Ba chữ đỏ là bẫy hay gặp ở từng mức: gọi một lần dễ chọn nhầm hồ sơ trùng tên, routing đã chọn nhánh vẫn phải kiểm điều kiện của nhánh, và ở agent một bước sai kéo theo mọi bước sau.

<div class="fig">
<svg viewBox="0 0 570 371" style="min-width:0; max-width:690px; margin-inline:auto" role="group" aria-label="Một yêu cầu tra cứu đi từ lấy dữ liệu một lần đến workflow có đường cố định, rồi đến vòng agent theo kết quả tool.">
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
    <text x="250" y="179" font-size="16" text-anchor="middle" font-weight="700">Workflow · code quyết bước sau</text>
  </a>
  <a :href="$withBase('/ai/agents#prompt-chaining')" style="text-decoration:none" aria-label="Prompt chaining">
    <path class="lnAcc" d="M52 211 h57" marker-end="url(#assistArrow)"/><circle class="boxAcc" cx="71" cy="211" r="5"/><circle class="boxAcc" cx="93" cy="211" r="5"/>
    <text x="80" y="242" font-size="13" text-anchor="middle">Nối bước</text>
  </a>
  <a :href="$withBase('/ai/agents#routing')" style="text-decoration:none" aria-label="Routing">
    <path class="lnAcc" d="M140 211 h20 l24 -12 M160 211 l24 12"/>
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
  <text x="165" y="259" font-size="12" text-anchor="middle" class="badT">Vẫn kiểm điều kiện</text>
  <a :href="$withBase('/ai/agents#who-decides')" style="text-decoration:none" aria-label="Ai quyết định bước tiếp theo: càng xuống dưới model càng tự quyết">
    <text x="522" y="92" font-size="12" text-anchor="middle">code quyết</text>
    <path class="lnAcc" d="M522 102 V322" marker-end="url(#assistArrow)"/>
    <text x="522" y="342" font-size="12" text-anchor="middle" font-weight="700">model quyết</text>
  </a>
  <a :href="$withBase('/ai/agents#agent-loop')" style="text-decoration:none" aria-label="Agent đổi bước theo kết quả tool">
    <rect class="boxAcc" x="80" y="291" width="340" height="68" rx="9"/>
    <path class="lnAcc" d="M143 316 h36" marker-end="url(#assistArrow)"/>
    <path class="lnAcc" d="M179 336 h-36" marker-end="url(#assistArrow)"/>
    <text x="109" y="330" font-size="13">LLM</text><text x="188" y="330" font-size="13">Tool</text>
    <text x="236" y="319" font-size="16" font-weight="700">Model quyết bước sau</text>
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

## 1. Ai quyết định bước tiếp theo: code hay model {#who-decides}

**Workflow và agent đều gọi model và gọi tool; chỗ khác duy nhất là lệnh "làm gì tiếp" nằm trong code của bạn hay trong câu trả lời của model.** So hai đoạn pseudo-code (hai tab) là thấy:

::: code-group

```csharp [Workflow]
// Thứ tự các bước nằm trong code
var fields = await llm.ExtractAsync(question);      // model làm đúng 1 việc
if (fields.AffiliateId is null) return AskAgain();  // code rẽ nhánh
var facts = await payouts.GetHoldAsync(fields);     // code tự gọi tool
return await llm.ExplainAsync(question, facts);     // model làm đúng 1 việc
```

```csharp [Agent]
// Model chọn bước tiếp theo, code chỉ chạy vòng và giữ giới hạn
var reply = await llm.ChatAsync(history, tools);
while (reply.FinishReason == ToolCalls && rounds++ < 8)
{
    history.Add(await RunToolAsync(reply.ToolCall)); // tool nào, tham số gì: model chọn
    reply = await llm.ChatAsync(history, tools);
}
return reply.Text;
```

:::

- Đọc code workflow là biết trước mọi đường đi, vì mỗi nhánh là một `if`. Vì vậy dễ test và dễ đoán chi phí.
- Đọc code agent thì không biết trước sẽ gọi tool nào, gọi mấy lần, vì thứ tự đó model chọn lúc chạy. Vì vậy nó linh hoạt hơn, nhưng code phải đặt trần số vòng và kiểm quyền ở mỗi lần chạy tool.
- Chatbot quay lại vòng mỗi khi `FinishReason = ToolCalls` ở [vòng function calling](/ai/llm-tools#loop) chính là tab Agent. "Có tool" chưa làm nên agent; "model chọn tool tiếp theo" mới làm nên agent.

::: details Câu hỏi thường gặp
- What is the real difference between a workflow and an agent?
- Workflow khác agent ở đâu, nhìn code thế nào?
- Is a function-calling chatbot an agent?
- Chatbot có function calling đã là agent chưa?
:::

## 2. Trợ lý tra cứu back-office: vì sao payout bị giữ {#problem}

**Model không có dữ liệu của hệ thống, nên chỉ đưa câu hỏi thì nó không biết AFF-42 là ai hay payout đang ở trạng thái gì.** Nhân viên back-office hỏi: “Vì sao payout của affiliate AFF-42 ở merchant M-8 đang bị giữ?”. Trợ lý phải đọc dữ liệu thật, trong phạm vi nhân viên đó được xem, rồi trả lời kèm link tới bản ghi để người đọc tự kiểm lại. Các mục dưới giải câu này bằng cách đơn giản nhất trước, và chỉ thêm bước khi cách trước hỏng.

::: details Câu hỏi thường gặp
- Why does an LLM assistant need retrieved data?
- Vì sao chỉ đưa câu hỏi cho model là không đủ?
- What should a back-office lookup assistant return?
- Trợ lý tra cứu payout cần trả về gì?
:::

## 3. Một lần lấy dữ kiện, một lần gọi model {#single-call}

**Khi câu hỏi có sẵn mã, code tự tra dữ liệu rồi đưa cho model viết câu trả lời, nên chỉ cần gọi model một lần.** Bước tra dữ liệu trước khi gọi model gọi là *retrieval*. Ở đây nó chỉ là một truy vấn theo mã affiliate và merchant, chạy sau khi backend kiểm quyền.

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

Cách này hỏng khi người dùng gõ tên thay vì mã (nhiều affiliate trùng tên) hoặc hỏi nhiều ý một lúc. Khi đó một prompt phải vừa đoán đúng hồ sơ vừa viết câu trả lời, và nếu nó đoán sai thì code không có chỗ nào để chặn. Muốn có chỗ chặn thì phải tách thành nhiều bước, tức là chuyển sang workflow.

::: details Câu hỏi thường gặp
- What is retrieval in an LLM app?
- Retrieval là gì, vì sao làm trước khi gọi model?
- When is a single LLM call enough?
- Khi nào một lần gọi model là đủ, khi nào phải tách bước?
:::

## 4. Workflow: code sắp sẵn các bước, model làm từng bước {#workflows}

**Workflow là chuỗi bước do code sắp sẵn: bước nào cũng có thể gọi model, nhưng bước nào chạy sau bước nào thì code quyết.** Anthropic gom thành năm kiểu hay gặp. Mỗi kiểu chữa một chỗ đau khác nhau, nên chọn theo chỗ đang đau, không cần dùng cả năm:

- Model hay chọn nhầm hồ sơ: [prompt chaining](#prompt-chaining), thêm một bước kiểm ở giữa.
- Mỗi loại câu hỏi phải tra một nguồn khác: [routing](#routing).
- Hai việc tra độc lập mà chạy lần lượt thì chậm: [parallelization](#parallelization).
- Không biết trước phải chia câu hỏi thành mấy việc: [orchestrator-workers](#orchestrator-workers).
- Câu trả lời hay sai chi tiết và có tiêu chí để kiểm: [evaluator-optimizer](#evaluator-optimizer).

::: details Câu hỏi thường gặp
- What is an LLM workflow?
- Workflow khác agent ở chỗ ai quyết định bước tiếp theo?
- Which workflow patterns exist?
- Chọn pattern workflow nào cho trợ lý?
:::

### Prompt chaining: kiểm kết quả giữa hai lần gọi model {#prompt-chaining}

**Prompt chaining chia một việc thành nhiều lần gọi model nối nhau, và giữa hai lần gọi code được kiểm kết quả.** Lần gọi đầu chỉ tách mã affiliate, merchant và kỳ từ câu hỏi. Code kiểm ba trường đó: thiếu mã hoặc tên khớp nhiều hồ sơ thì hỏi lại người dùng và dừng. Đủ thì code tra dữ liệu, rồi lần gọi thứ hai mới viết câu trả lời. Cái lợi nằm ở bước kiểm giữa chừng (Anthropic gọi là *gate*): lỗi bị chặn trước khi thành câu trả lời sai.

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

### Routing: phân loại câu hỏi rồi đưa vào nhánh có sẵn {#routing}

**Routing phân loại câu hỏi trước, rồi đưa nó vào một trong vài nhánh đã viết sẵn.** Hỏi “vì sao bị giữ” phải tra bảng payout, hỏi “merchant này trả tiền khi nào” phải tra chính sách merchant. Phân loại được bằng rule (có mã, có từ khoá) thì dùng rule. Phải hiểu câu tự nhiên thì cho model phân loại, nhưng model chỉ được chọn trong danh sách nhánh có sẵn, không khớp nhánh nào thì hỏi lại. Bẫy: model chọn nhánh xong, code vẫn phải kiểm điều kiện của nhánh đó (đã có mã chưa, có quyền chưa) trước khi chạy.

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

### Parallelization: chạy cùng lúc các việc không phụ thuộc nhau {#parallelization}

**Parallelization chạy cùng lúc những việc không phụ thuộc nhau rồi gộp kết quả, nên tổng thời gian bằng việc chậm nhất chứ không bằng tổng các việc.** Đã có mã affiliate thì đọc trạng thái payout và đọc lịch đối soát là hai truy vấn độc lập, chạy cùng lúc được (như [`Task.WhenAll`](/runtime/async#async-exceptions)). Anthropic còn kể một dạng khác: gọi model nhiều lần cho cùng một việc rồi so các kết quả (*voting*), dùng khi muốn nhiều góc đánh giá.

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

### Orchestrator-workers: model lập danh sách việc lúc chạy {#orchestrator-workers}

**Orchestrator-workers dùng khi không biết trước phải chia câu hỏi thành mấy việc: một model (orchestrator) đọc câu hỏi rồi lập danh sách việc, các lần gọi khác (workers) làm từng việc.** “Vì sao ba affiliate này bị giữ ở ba merchant khác nhau?” thành ba việc, câu khác có thể thành năm. Khác parallelization đúng ở chỗ này: ở parallelization danh sách việc viết sẵn trong code, còn ở đây model lập danh sách lúc chạy. Code vẫn kiểm từng việc model đưa ra (nhân viên có quyền xem affiliate đó không) trước khi chạy worker, rồi gộp kết quả theo một khuôn cố định.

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

### Evaluator-optimizer: một lần gọi viết, một lần gọi chấm {#evaluator-optimizer}

**Evaluator-optimizer cho một lần gọi model viết bản nháp, một lần gọi khác chấm theo tiêu chí rõ ràng, rồi viết lại theo lời chấm.** Tiêu chí ở đây: mọi kết luận về AFF-42 phải trỏ tới bản ghi của đúng merchant M-8. Phần kiểm được bằng code (mã trong link có khớp không) thì để code kiểm. Model chấm chỉ lo phần code không kiểm được: lời giải thích có bám dữ kiện không.

```mermaid
sequenceDiagram
    participant V as Model viết
    participant E as Model chấm
    V->>E: Bản nháp và nguồn
    E-->>V: Trích dẫn đang lệch merchant
    V->>E: Bản sửa dùng đúng nguồn
    E-->>V: Đạt tiêu chí
```

Vòng này phải có trần. Sửa quá N lần vẫn chưa đạt thì dừng, trả những gì đã xác nhận và nói rõ phần chưa kết luận được.

::: details Câu hỏi thường gặp
- What is the evaluator-optimizer pattern?
- Evaluator-optimizer là gì?
- How do you stop an endless revise loop?
- Hết lượt sửa mà chưa đạt thì làm gì?
:::

## 5. Agent: model chọn bước tiếp theo theo kết quả tool {#agent-loop}

**Agent là khi model, sau mỗi kết quả tool, tự chọn gọi tool nào tiếp hoặc dừng để trả lời; code chỉ chạy vòng lặp và giữ giới hạn.** Cần agent khi chính kết quả giữa chừng mới cho biết phải làm gì tiếp, nên code không viết sẵn được `if` cho mọi trường hợp. Ví dụ: tra AFF-42 thấy affiliate này từng chuyển merchant, lịch sử chuyển có một mã tham chiếu cũ, phải tra theo mã cũ mới thấy lý do giữ. Không ai biết trước chuỗi này dài mấy bước. Còn nhiều hồ sơ không phân biệt được thì agent dừng và hỏi lại người dùng.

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

- Model chỉ *đề nghị* gọi tool, backend mới là bên chạy tool. Vì vậy [kiểm quyền](/ai/llm-tools#scope) ở mỗi lần chạy và [đặt trần số vòng](/ai/llm-tools#loop-cap) là việc của code. Tool ở trợ lý này chỉ đọc.
- Mỗi vòng, app gửi lại toàn bộ lịch sử cho model; phần model thấy ở một lần gọi gọi là *context*. Vì vậy giữ nó gọn: mã đã xác nhận, dữ kiện đã kiểm, việc còn lại. Bản ghi chi tiết chỉ lấy thêm khi một mã tham chiếu trỏ tới nó.
- Mỗi bước dựa trên kết quả bước trước, nên một bước tra nhầm hồ sơ kéo mọi bước sau đi sai theo. Thêm vòng cũng là thêm chi phí và độ trễ.

::: details Câu hỏi thường gặp
- What makes something an agent rather than a workflow?
- Agent là gì, khác workflow thế nào?
- What is context in an agent loop?
- Rủi ro của agent loop là gì (chi phí, độ trễ, lỗi lan)?
- Agent tự chọn tool thì backend giữ quyền ra sao?
:::

## 6. Trade-off khi chọn workflow, agent hay framework {#trade-offs}

**Bắt đầu bằng cách đơn giản nhất, và chỉ thêm bước hoặc trao quyền cho model khi đo thấy cách hiện tại hỏng ở đâu.**

- Thử một lần gọi model trên các câu hỏi thường gặp trước. Nếu nó hỏng vì tra sai nguồn mà các nguồn đã biết trước, thêm routing là đủ, chưa cần agent (nhận định).
- Gọi API trực tiếp thì thấy rõ prompt và context gửi đi. Framework làm sẵn việc lưu lịch sử, gọi tool, chạy lại vòng bị đứt; đổi lại, khi lỗi bạn phải debug qua thêm một lớp mình không viết.
- Chuyển sang agent thì đo ba thứ: tỷ lệ câu trả lời có căn cứ, số lần gọi model cho mỗi câu, số lần phải hỏi lại người dùng. Chỉ giữ agent khi nó sửa được nhóm lỗi đủ quan trọng so với chi phí tăng thêm (nhận định).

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
Hỏi [ai quyết định bước tiếp theo](#who-decides). Nhánh biết trước để code viết `if` được thì dùng [workflow](#workflows). Phải đợi kết quả tool mới biết làm gì tiếp thì dùng [agent](#agent-loop).
:::

::: details Câu trả lời mẫu (English)
- The question is who picks the next step: my code or the model.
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

4. Chatbot gọi `lookup` rồi `report` theo [vòng function calling](/ai/llm-tools#loop). Nó là workflow hay agent?

   ::: details Đáp án
   Agent, vì model chọn gọi tool nào và khi nào dừng; code chỉ quay lại vòng khi `FinishReason = ToolCalls`. Nếu code luôn tự gọi `lookup` rồi `report` theo thứ tự cố định và chỉ nhờ model viết câu cuối thì đó là workflow (prompt chaining). Xem [Ai quyết định bước tiếp theo](#who-decides).
   :::

## Nguồn {#sources}

- [Building effective agents](https://www.anthropic.com/research/building-effective-agents) trình bày augmented LLM, năm workflow, vòng agent và trade-off khi dùng framework.
- [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) giải thích vì sao phải chọn dữ kiện cho từng lượt và lấy thêm theo tham chiếu.
