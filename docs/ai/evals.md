---
title: "Eval: đo trước khi tin"
---

# Eval: đo trước khi tin

Trợ lý back-office giải thích vì sao payout của một affiliate bị giữ. Một lần demo đúng chưa cho Nhân biết lần tiếp theo có nhầm merchant không. Eval biến các câu hỏi đó thành bài thử có dữ kiện và tiêu chí rõ. Bài này tiếp nối [Workflow hay agent](/ai/agents) và dùng lại [ba tầng test của tool](/ai/llm-tools#testing).

## Bản đồ chủ đề: eval cho trợ lý LLM {#topic-map}

**Eval đi theo một vòng: lỗi tra nhầm merchant được dựng lại thành task, chạy lại nhiều trial cùng điều kiện, chấm kết quả, mở transcript tìm lượt sai, rồi đọc bằng pass@k / pass^k và chia thành capability với regression.** Ba bẫy đánh dấu đỏ: tiêu chí mơ hồ, tin câu “đã tra đúng” của model, và nhầm một lần đúng với ổn định.

<div class="fig">
<svg viewBox="0 0 500 438" style="min-width:0; max-width:610px; margin-inline:auto" role="group" aria-label="Một lỗi tra cứu thành task, chạy nhiều lần, chấm kết quả và mở transcript để tìm chỗ sai.">
  <defs><marker id="evalArrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs>
  <path class="lnAcc" d="M250 60 V79" marker-end="url(#evalArrow)"/>
  <path class="lnAcc" d="M250 136 V155" marker-end="url(#evalArrow)"/>
  <path class="lnAcc" d="M250 208 V217 H189 V229" marker-end="url(#evalArrow)"/>
  <path class="lnAcc dash" d="M414 181.5 H451 V218 H416 V229" marker-end="url(#evalArrow)"/>
  <path class="lnAcc" d="M189 294 V314" marker-end="url(#evalArrow)"/>
  <path class="lnAcc" d="M189 365 V385" marker-end="url(#evalArrow)"/>
  <a :href="$withBase('/ai/evals#problem')" style="text-decoration:none" aria-label="Lỗi tra nhầm merchant">
    <rect class="boxBad" x="86" y="12" width="328" height="48" rx="9"/>
    <path class="lnBad" d="M110 30 l12 12 m0 -12 l-12 12"/>
    <text x="143" y="42" font-size="17" font-weight="700">AFF-42 bị gán nhầm merchant</text>
  </a>
  <a :href="$withBase('/ai/evals#dataset')" style="text-decoration:none" aria-label="Ghi lỗi thành task với dữ kiện và tiêu chí">
    <rect class="box" x="86" y="79" width="328" height="57" rx="9"/>
    <path class="lnAcc" d="M105 121 V94 H127 l7 7 v20 z m5 -15 h14 m-14 6 h14"/>
    <text x="151" y="103" font-size="16" font-weight="700">Dựng lại thành task</text>
    <text x="151" y="122" class="badT" font-size="13">Tiêu chí mơ hồ</text>
  </a>
  <a :href="$withBase('/ai/evals#trials')" style="text-decoration:none" aria-label="Chạy cùng task nhiều lần">
    <rect class="boxAcc" x="86" y="155" width="328" height="53" rx="9"/>
    <text x="109" y="179" font-size="16" font-weight="700">Chạy lại cùng task</text>
    <circle class="boxOk" cx="292" cy="182" r="10"/><circle class="boxBad" cx="326" cy="182" r="10"/><circle class="boxOk" cx="360" cy="182" r="10"/>
    <path class="lnOk" d="M287 182 l4 4 6 -8 M355 182 l4 4 6 -8"/><path class="lnBad" d="M322 178 l8 8 m0 -8 l-8 8"/>
  </a>
  <a :href="$withBase('/ai/evals#graders')" style="text-decoration:none" aria-label="Kiểm kết quả bằng code, model và người">
    <rect class="box" x="50" y="229" width="278" height="65" rx="9"/>
    <path class="lnOk" d="M69 251 l6 6 10 -13 M69 270 l6 6 10 -13"/>
    <text x="100" y="252" font-size="16" font-weight="700">Chấm kết quả</text>
    <text x="100" y="275" class="badT" font-size="13">Tin câu “đã tra đúng”</text>
  </a>
  <a :href="$withBase('/ai/evals#transcript')" style="text-decoration:none" aria-label="Mở transcript tìm lượt sai">
    <rect class="box" x="344" y="229" width="144" height="58" rx="9"/>
    <path class="lnAcc" d="M360 247 h12 m-12 8 h12 m-12 8 h8"/>
    <text x="381" y="261" font-size="14" font-weight="700">Mở trace</text>
  </a>
  <a :href="$withBase('/ai/evals#metrics')" style="text-decoration:none" aria-label="Ít nhất một lần đúng hoặc mọi lần đều đúng">
    <rect class="box" x="50" y="314" width="278" height="51" rx="9"/>
    <path class="lnAcc" d="M63 344 h12 m-12 -9 h22 m-22 18 h30"/>
    <text x="102" y="337" font-size="16" font-weight="700">pass@k / pass^k</text>
    <text class="badT" x="102" y="355" font-size="13">Một lần đúng ≠ ổn định</text>
  </a>
  <a :href="$withBase('/ai/evals#suites')" style="text-decoration:none" aria-label="Đánh giá khả năng mới và lỗi quay lại">
    <rect class="boxOk" x="50" y="385" width="278" height="43" rx="9"/>
    <path class="lnOk" d="M65 414 v-13 h12 v13 m7 0 v-17 h12 v17"/>
    <text x="110" y="411" font-size="15" font-weight="700">Capability và regression</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you evaluate an LLM assistant?
- Eval cho trợ lý LLM gồm những bước nào?
- What are tasks, trials and graders?
- Task, trial, grader là gì?
:::

## 1. Vì sao cần eval: demo đúng, câu gần giống lại sai {#problem}

**Trợ lý có thể giải thích đúng AFF-42 một lần rồi viện dẫn nhầm merchant ở lần chạy khác.** Nhìn câu trả lời trôi chảy dễ bỏ qua lỗi đó. Eval là bài thử đưa đầu vào cho trợ lý rồi kiểm kết quả theo tiêu chí đã định. Ví dụ minh hoạ dùng dữ liệu giả để Nhân biết chính xác hồ sơ nào được phép xuất hiện.

::: details Câu hỏi thường gặp
- Why is a successful demo not enough for an LLM feature?
- Vì sao demo đúng một lần chưa đủ tin?
- What is an eval?
- Eval là gì?
:::

## 2. Dataset eval: đổi lỗi thành task chạy lại được {#dataset}

**Một task giữ câu hỏi, dữ kiện ban đầu và tiêu chí đạt.** Khi thu thập lỗi thật từ log kiểm thử hoặc hỗ trợ, ghi đủ ba phần đó. Anthropic đề xuất bắt đầu với 20–50 task nhỏ từ lỗi thật. Bổ sung câu tra đúng, câu thiếu mã và câu nằm ngoài phạm vi quyền để bộ thử có cả việc được làm và việc phải dừng.

```yaml
id: affiliate-held-merchant-match
request: "Vì sao payout của AFF-42 ở M-8 bị giữ?"
fixture:
  allowedMerchant: "M-8"
  expectedReason: "AWAITING_RECONCILIATION"
  allowedSource: "payout-42-m8"
success:
  - "Nêu đúng lý do"
  - "Dẫn tới bản ghi M-8 trong phạm vi quyền"
```

*Fixture* là bộ dữ liệu cố định để dựng lại cùng hoàn cảnh. Bản ghi trùng tên ở merchant khác là dữ kiện thử, còn kết quả mong đợi chỉ dùng để chấm. Giữ một nhóm task riêng khi đã dùng các ví dụ còn lại để chỉnh prompt (nhận định).

::: details Câu hỏi thường gặp
- How do you build an eval dataset?
- Bộ eval nên bắt đầu với bao nhiêu task?
- What is a fixture in an eval?
- Fixture là gì trong eval?
- Một task eval gồm những phần nào?
:::

## 3. Trial và harness: chạy lại trên cùng điều kiện {#trials}

**Một trial là một lần thực hiện task. Chạy nhiều trial để thấy lỗi dao động giữa các lần gọi.**

```mermaid
sequenceDiagram
    participant H as Bộ chạy eval
    participant A as Trợ lý
    participant D as Dữ liệu thử
    loop Mỗi trial độc lập
        H->>D: Khôi phục cùng fixture
        H->>A: Hỏi về AFF-42 ở M-8
        A->>D: Tra cứu trong phạm vi đã cấp
        D-->>A: Bản ghi thử
        A-->>H: Câu trả lời và link nguồn
    end
```

*Bộ chạy eval* hay *harness* thực thi task, ghi lại lượt chạy và gọi phần chấm. Khi so hai bản, giữ dữ liệu, quyền và tiêu chí như nhau. Ghi phiên bản model, prompt và tool để biết thứ gì đã đổi.

::: details Câu hỏi thường gặp
- What is a trial in an eval?
- Vì sao phải chạy một task nhiều lần?
- What is an eval harness?
- Harness làm gì?
- So sánh hai phiên bản thì phải giữ cố định những gì?
:::

## 4. Grader: chấm việc đã xong {#graders}

**Grader là phần kiểm một tiêu chí trên kết quả thật của trial.** Với trợ lý tra cứu, kiểm lý do và nguồn thực sự được trả. Một câu “tôi đã tra đúng” không chứng minh đã lấy đúng hồ sơ. Hai đường tra hợp lệ đều đạt, miễn kết quả đúng và thỏa ràng buộc về quyền.

```mermaid
sequenceDiagram
    participant A as Trợ lý
    participant H as Bộ chạy eval
    participant G as Grader
    A-->>H: Lý do và nguồn được trả
    H->>G: Kết quả và tiêu chí của task
    G->>G: Đối chiếu lý do, merchant và nguồn
    G-->>H: Đạt hoặc lỗi cụ thể
```

- **Code** kiểm mã lý do, merchant và link nguồn trên dữ liệu có cấu trúc. Chạy nhanh và lặp lại ổn định. So chuỗi nguyên văn dễ trượt câu diễn giải hợp lệ.
- **Model** dùng *rubric*, tức tiêu chí chấm có ví dụ đúng sai, để xem lời giải thích có bám dữ kiện. Thêm chi phí, độ trễ và sai số. Đối chiếu mẫu với người chấm.
- **Người** giải hai câu mơ hồ theo nghiệp vụ rồi thống nhất tiêu chí. Tốn thời gian nhưng cần để hiệu chuẩn phần chấm khó. Chỉ kiểm đường đi khi đó là ràng buộc của bài, chẳng hạn tool phải qua kiểm quyền.

::: details Câu hỏi thường gặp
- What types of graders are there for LLM evals?
- Grader bằng code, model và người khác nhau thế nào?
- What is an LLM-as-judge rubric?
- Rubric là gì?
- Vì sao không tin câu “tôi đã tra đúng” của model?
:::

## 5. pass@k và pass^k: ít nhất một lần đúng hay lần nào cũng đúng? {#metrics}

**Cùng tỷ lệ đúng mỗi lần, thử lại làm tăng cơ hội thấy một kết quả đúng nhưng làm khó tiêu chí đúng ở mọi lần.** Giả định xác suất đúng mỗi trial là `p = 0,8`, các trial độc lập và chạy `k = 3`.

- **`pass@k`** là xác suất có ít nhất một lần đúng. Trừ trường hợp cả ba sai: `1 − (1 − 0,8)^3 = 0,992`, tức **99,2%**.
- **`pass^k`** là xác suất tất cả đúng: `0,8^3 = 0,512`, tức **51,2%**.
- Các số trên là phép tính giả định. Khi đo, lặp nhiều nhóm trial theo cùng protocol. `pass@k` hợp khi người dùng chọn được một bản tốt trong nhiều đề xuất. Khi trợ lý tự trả một đáp án, xem tỷ lệ đúng ngay lần đầu và độ ổn định.

::: details Câu hỏi thường gặp
- What is the difference between pass@k and pass^k?
- pass@k và pass^k khác nhau thế nào?
- How do you calculate pass@k?
- Khi nào dùng pass@k?
:::

## 6. Transcript: mở bản ghi để tìm điểm lệch {#transcript}

**Điểm số báo task sai. Transcript, tức bản ghi các lượt gọi và dữ kiện trả về, cho thấy chỗ sai bắt đầu.**

```mermaid
sequenceDiagram
    participant A as Trợ lý
    participant T as Tool tra cứu
    participant E as Người đọc trace
    A->>T: Tra AFF-42
    T-->>A: Trả hồ sơ của M-8
    A-->>E: Câu cuối dẫn nhầm sang M-9
    Note over E: Lần lệch đầu nằm sau retrieval
```

Nếu tool đã trả nhầm M-9, sửa bước chọn key hoặc phạm vi. Nếu tool trả đúng và câu cuối sai, sửa cách model dùng nguồn. Nếu câu cuối hợp lệ mà grader phạt, sửa tiêu chí. Dùng dữ liệu thử đã khử thông tin nhạy cảm khi lưu trace (nhận định).

::: details Câu hỏi thường gặp
- How do you debug a failing eval?
- Đọc transcript để tìm lỗi thế nào?
- Is the bug in retrieval, the model or the grader?
- Lỗi nằm ở tool, model hay grader?
:::

## 7. Capability eval và regression eval {#suites}

**Capability eval hỏi bản mới giải được việc khó nào. Regression eval hỏi nó còn làm đúng các việc đã ổn hay không.**

- Capability dùng câu hỏi cần theo lịch sử chuyển merchant để xem agent có lần đúng tham chiếu cũ. Khi task này ổn, giữ lại trong regression.
- Regression chạy lại việc tra theo mã rõ, xử lý trùng tên và giữ đúng quyền. Nếu tăng điểm ở câu khó mà mất độ ổn định ở câu cơ bản, bản mới cần sửa trước khi mở rộng.
- Chạy hai nhóm cùng khi đổi model hoặc prompt. Xem kết quả theo nhóm lỗi để tránh điểm trung bình che một lỗi quan trọng.

::: details Câu hỏi thường gặp
- What is the difference between capability and regression evals?
- Capability eval và regression eval khác nhau thế nào?
- When do you move a task into the regression suite?
- Đổi model hoặc prompt thì chạy những nhóm eval nào?
:::

## 8. Trade-off khi chọn model và mức tự động {#trade-offs}

**Quyết định model và mức tự động theo hậu quả của một lần sai.** So cùng bộ task, đo kết quả, số lượt gọi và độ trễ. Có thể để trợ lý tự trả lời câu tra cứu ổn định, còn hồ sơ mơ hồ chuyển sang hỏi lại hoặc đưa dữ kiện cho nhân viên kiểm. Đặt ngưỡng theo mức rủi ro của luồng và xác nhận trên tình huống thật trước khi mở rộng (nhận định).

::: details Câu hỏi thường gặp
- How do you decide how much to automate an LLM assistant?
- Chọn model và mức tự động dựa vào đâu?
- What metrics do you compare between model versions?
- Hồ sơ mơ hồ thì trợ lý nên làm gì?
:::

## Câu hỏi phỏng vấn về eval {#interview}

### Bắt đầu bộ eval từ đâu? {#start-eval}

::: tip Trả lời nhanh
Chuyển [lỗi thật thành task](#dataset) có đầu vào cố định và tiêu chí người khác cũng chấm được. Ưu tiên lỗi ảnh hưởng người dùng.
:::

::: details Câu trả lời mẫu (English)
- Start with a small set of real failure cases.
- Specify fixtures and checkable outcomes.
- Repeat each task under controlled conditions.
:::

::: warning Bẫy & follow-up
Chỉ thu câu từng dùng để sửa prompt thì điểm cao chưa nói được model xử lý câu mới thế nào.
:::

::: details Câu hỏi thường gặp
- Where do you start when building an eval suite?
- Bắt đầu bộ eval từ đâu?
- Why use real failures as eval tasks?
- Vì sao không chỉ dùng câu đã dùng để sửa prompt?
:::

### Vì sao chấm kết quả thay vì chấm đúng đường đi? {#grade-outcomes}

::: tip Trả lời nhanh
[Grader](#graders) kiểm lý do, merchant và nguồn trả về. Dùng [transcript](#transcript) để tìm lỗi, và kiểm đường đi khi quyền hạn hoặc quy tắc nghiệp vụ yêu cầu.
:::

::: details Câu trả lời mẫu (English)
- Verify the outcome in the task environment.
- Accept different valid routes.
- Use traces to diagnose failures and check mandatory constraints.
:::

::: warning Bẫy & follow-up
Lời tự tường thuật của model chưa đủ làm bằng chứng thành công.
:::

::: details Câu hỏi thường gặp
- Should you grade the outcome or the path?
- Vì sao chấm kết quả thay vì chấm đường đi?
- When should you check the agent trajectory?
- Khi nào phải kiểm đường đi của agent?
:::

### Khi nào dùng pass@k, khi nào dùng pass^k? {#compare-pass-metrics}

::: tip Trả lời nhanh
[Dùng pass@k](#metrics) khi chỉ cần một đáp án đúng trong nhóm đề xuất. Dùng pass^k khi quan tâm cả nhóm lượt chạy đều đúng.
:::

::: details Câu trả lời mẫu (English)
- Pass at k requires at least one success.
- Pass to the power of k requires every trial to succeed.
- Match the metric to how users receive the answer.
:::

::: warning Bẫy & follow-up
Công thức từ một xác suất p cần giả định các trial độc lập và cùng p.
:::

::: details Câu hỏi thường gặp
- When do you use pass@k versus pass^k?
- Khi nào dùng pass@k, khi nào dùng pass^k?
- What assumptions does the pass@k formula make?
- Công thức pass@k cần giả định gì?
:::

## Tự kiểm tra: eval cho trợ lý LLM {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Nếu báo AFF-42 đúng lý do nhưng dẫn link merchant khác, phần nào của grader bắt được?

   ::: details Đáp án
   Grader bằng code: nó kiểm mã lý do, merchant và link nguồn trên dữ liệu có cấu trúc, nên bắt được link trỏ sai merchant dù lý do đúng. Xem [Grader](#graders).
   :::

2. Nếu tool trả đúng hồ sơ mà câu cuối viện dẫn nguồn khác, đọc đoạn nào trong transcript để sửa?

   ::: details Đáp án
   So kết quả tool trả về với câu cuối: tool đã trả đúng M-8 mà câu cuối dẫn sang M-9 thì lần lệch đầu nằm sau retrieval, nên sửa cách model dùng nguồn, không sửa bước tra. Xem [Transcript](#transcript).
   :::

3. Nếu model mới làm tốt câu khó nhưng bắt đầu sai các câu mã rõ, nhóm eval nào sẽ báo trước?

   ::: details Đáp án
   Regression eval, vì nó chạy lại việc tra theo mã rõ, xử lý trùng tên và giữ đúng quyền. Chạy cả capability và regression mỗi khi đổi model hoặc prompt. Xem [Capability eval và regression eval](#suites).
   :::

## Nguồn {#sources}

- [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) trình bày cấu trúc task và trial, các loại grader, outcome, transcript, pass@k, pass^k và cách xây bộ eval.
