---
title: "Context engineering: model thấy gì khi trả lời?"
---

# Context engineering: model thấy gì khi trả lời?

Trợ lý PayoutHub đang giúp Nhân tìm quy trình xử lý payout bị treo. Mỗi lượt gọi model cần đủ ngữ cảnh để nhận ra đúng giao dịch, đúng phiên bản quy trình và điều còn chưa biết. [RAG và reranking](/ai/retrieval) giải phần tìm tài liệu. Trang này đi tiếp từ lúc chọn dữ liệu tới lúc hội thoại kéo dài.

## Bản đồ chủ đề về context engineering {#topic-map}

**Ngữ cảnh thay đổi khi trợ lý lấy nguồn mới, trả kết quả tool và nén lịch sử.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Ngữ cảnh thay đổi khi trợ lý lấy nguồn mới, trả kết quả tool và nén lịch sử.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/ai/context#context-rot')">
<text x="215" y="22" class="badT">Nhét cả lịch sử</text>
<path class="ln" d="M42 34h350m-350 6h350m-350 6h350m-350 6h350m-350 6h350"/>
<text x="215" y="80" class="badT">Quy tắc cũ lẫn với quy tắc mới</text>
</a>
<path class="ln" d="M220 90v18"/>
<a style="text-decoration:none" :href="$withBase('/ai/context#just-in-time')">
<path class="lnAcc" d="M38 112v42h114v-42m16 0v42h98v-42m16 0v42h120v-42"/>
<text x="95" y="138">Câu hỏi</text><text x="217" y="138">Quy trình</text><text x="342" y="138">Trạng thái</text>
</a>
<path class="ln" d="M220 154v16"/>
<a style="text-decoration:none" :href="$withBase('/ai/context#compaction')">
<text x="220" y="187" class="accT">Nén thành quyết định + nguồn</text>
<text x="220" y="210" class="badT">Đừng làm rơi điều kiện</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- What goes into an LLM context window?
- Model thấy gì sau nhiều lượt trao đổi?
- Tóm tắt lịch sử ở đâu trong luồng?
:::

## 1. Vì sao cửa sổ context dài vẫn bỏ sót quy trình? {#context-rot}

**Context window giới hạn lượng token model xử lý trong một lượt, còn context rot làm giảm khả năng tìm đúng chi tiết khi đầu vào dài hơn.**

Nhân hỏi tiếp “giờ gửi lại được chưa?” sau nhiều lượt bàn từ Payout 42 sang các ca khác. App nối nguyên lịch sử, nên số 42, trạng thái cũ và bản quy trình mới cùng xuất hiện. Context engineering là việc chọn những gì model thấy ở lượt này. *Attention budget* là cách nói về khả năng chú ý hữu hạn của model, không phải một giới hạn token thứ hai.

```text
Lượt đầu    Payout 42 + quy trình cũ
Lượt giữa   Tra thêm nhiều ca khác
Lượt cuối   Payout 42 + quy trình mới + cả lịch sử cũ
```

::: details Câu hỏi thường gặp
- Why does context rot happen?
- Vì sao tăng context window vẫn bỏ sót?
- Attention budget khác giới hạn token thế nào?
:::

## 2. Lấy quy trình và trạng thái khi câu hỏi cần {#just-in-time}

**Just-in-time retrieval đưa bằng chứng vào ngữ cảnh ở lượt cần nó, nên model dành ít chỗ hơn cho tài liệu không liên quan.**

Với “gửi lại được chưa?”, Nhân giữ mã payout và điều kiện của câu hỏi. App tìm mục “chưa rõ kết quả chuyển tiền” bằng [RAG](/ai/retrieval#retrieval), rồi dùng tool chỉ đọc để tra trạng thái hiện tại. Hướng dẫn cho biết **phải kiểm tra gì**. Tool cho biết **giao dịch này đang ở đâu**.

```mermaid
sequenceDiagram
    participant A as Trợ lý
    participant D as Kho quy trình
    participant P as Payout API
    A->>D: Tìm quy trình mất phản hồi
    D-->>A: Kiểm tra theo mã tham chiếu
    A->>P: Đọc trạng thái payout 42
    P-->>A: Đang đối soát
```

::: details Câu hỏi thường gặp
- What is just-in-time retrieval?
- Vì sao phải tra trạng thái ngoài RAG?
- Tool nên trả mấy trường để model đủ căn cứ?
:::

## 3. Nén lịch sử và giữ quyết định qua nhiều lượt {#compaction}

**Compaction rút lịch sử thành bản tóm tắt, nên lượt sau còn chỗ cho bằng chứng mới nhưng phụ thuộc vào chi tiết bản tóm tắt giữ lại.**

Khi hội thoại dài, thay các lần tra cứu đã qua bằng ghi chú có cấu trúc. *Compaction* là nén đoạn hội thoại để tiếp tục trong cửa sổ mới. Ghi chú bền nằm ngoài context, app nạp lại khi mở phiên tiếp. Ghi trạng thái kèm thời điểm hoặc mã nguồn để app biết khi nào cần tra lại.

```text
Payout 42 · đang đối soát ở lần đọc gần nhất
Quyết định · chờ kết quả theo mã tham chiếu
Điều còn thiếu · kết quả xác nhận từ ngân hàng
```

::: details Câu hỏi thường gặp
- What should compaction preserve?
- Nén context khác lưu ghi chú thế nào?
- Vì sao nên giữ mã nguồn và thời điểm đọc?
:::

## 4. Trade-off khi tách việc cho sub-agent {#trade-offs}

**Sub-agent có context riêng, nên một nhánh nghiên cứu dài chỉ đưa kết luận và nguồn trở lại luồng chính.**

Khi cần so hai bộ quy trình độc lập, mỗi sub-agent có thể đọc một bộ rồi trả điều kiện áp dụng và đường dẫn. Một lượt truy xuất đủ tài liệu cho câu hỏi về Payout 42 thì giữ luồng đơn giản. Nhánh phụ thêm lượt gọi và có thể làm rơi chi tiết khi bàn giao. Dùng [eval](/ai/evals) để kiểm chứng một vụ từng bị mất điều kiện trước khi triển khai (nhận định).

::: details Câu hỏi thường gặp
- When do sub-agents help with context?
- Khi nào cần một lượt RAG là đủ?
- Tách context phải bàn giao gì?
:::

## Câu hỏi phỏng vấn về context engineering {#interview}

**Một context tốt giữ dữ liệu đúng phạm vi, đúng thời điểm và còn truy được nguồn.**

### Vì sao model vẫn bỏ sót dữ kiện dù context window còn chỗ? {#long-context-q}

**Khả năng truy đúng chi tiết có thể giảm khi nhiều token cạnh tranh trong cùng context.**

::: tip Trả lời nhanh
Minh họa bằng hai phiên bản quy trình và nhiều kết quả tool cũ. [Xem cơ chế](/ai/context#context-rot).
:::

::: details Câu trả lời mẫu (English)
- Keep only relevant evidence
- Measure recall on real cases
:::

::: warning Bẫy & follow-up
Context rot phụ thuộc model và dữ liệu thử. Dùng eval để tìm ngưỡng hữu ích của hệ thống.
:::

::: details Câu hỏi thường gặp
- Why does the model miss facts even though the context window isn't full?
- Context còn chỗ mà model vẫn bỏ sót dữ kiện, vì sao?
- What is context rot?
- Nhét càng nhiều tool result cũ vào prompt thì bot càng trả lời lệch
- Bot đọc nhầm phiên bản quy trình cũ dù bản mới có trong prompt
:::

### Khi nào đưa sẵn dữ liệu và khi nào lấy đúng lúc? {#retrieval-q}

**Tài liệu ổn định có thể nạp sẵn, còn trạng thái thay đổi cần tra ở lượt sử dụng.**

::: tip Trả lời nhanh
Giữ hướng dẫn cố định trong prompt, tìm quy trình theo câu hỏi rồi đọc trạng thái hiện tại. [Xem cơ chế](/ai/context#just-in-time).
:::

::: details Câu trả lời mẫu (English)
- Stable instructions upfront
- Fetch task-specific evidence when needed
:::

::: warning Bẫy & follow-up
Lookup trạng thái vẫn cần server kiểm quyền và phạm vi.
:::

::: details Câu hỏi thường gặp
- Should I preload data into the prompt or fetch it just in time?
- Khi nào nạp sẵn tài liệu, khi nào tra lúc cần?
- Just-in-time retrieval vs upfront context
- Bot trả lời trạng thái payout cũ vì dữ liệu nạp từ đầu phiên
:::

### Compaction cần giữ gì để lượt sau không trả lời sai? {#compaction-q}

**Bản nén cần giữ quyết định, điều kiện, việc còn thiếu và tham chiếu nguồn.**

::: tip Trả lời nhanh
Minh họa bằng ghi chú giữ mã payout và lý do phải chờ đối soát. [Xem cơ chế](/ai/context#compaction).
:::

::: details Câu trả lời mẫu (English)
- Preserve decisions and open questions
- Retain source references
:::

::: warning Bẫy & follow-up
Nếu trạng thái có thể đã đổi, tra lại trước khi trả lời.
:::

::: details Câu hỏi thường gặp
- What should a compaction summary keep?
- Nén hội thoại thì giữ lại gì để không trả lời sai?
- How to summarize long agent context safely?
- Sau khi tóm tắt, bot quên mất lý do payout đang chờ đối soát
:::

## Tự kiểm tra về context engineering {#self-check}

**Nhân có thể kiểm tra context bằng cách lần theo từng bằng chứng model dùng để kết luận.**

Sau khi nén, ghi chú còn “chờ” nhưng mất mã payout. Nhân sửa gì?

::: details Đáp án
Giữ mã payout cùng trạng thái và điều kiện chờ. Lượt sau cần đúng mã để tra lại.
:::

Nếu model cứ trích quy trình đã bị thay thế thì sửa ở đâu?

::: details Đáp án
Kiểm tra retrieval có lọc phiên bản đang hiệu lực và lịch sử còn chứa trích đoạn cũ hay không.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [Anthropic · Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- [Anthropic · Writing effective tools for AI agents](https://www.anthropic.com/research/writing-tools-for-agents)
