---
title: "RAG và reranking cho chatbot hỗ trợ vận hành"
---

# RAG và reranking cho chatbot hỗ trợ vận hành

> **Nhân viên vận hành** — Payout 42 gửi đi rồi, màn hình cứ quay. Giờ bấm gửi lại được chưa?

Nếu chatbot tìm thấy hướng dẫn “Gửi lại email thông báo”, nó có thể trả lời rất trôi chảy và khiến người dùng gửi lệnh chuyển tiền lần thứ hai.

**RAG** (Retrieval-Augmented Generation) là cách ứng dụng tìm thông tin liên quan rồi đưa vào ngữ cảnh cho model soạn câu trả lời. Trong ví dụ giả định này, chatbot PayoutHub tra quy trình nội bộ. Muốn biết riêng lệnh 42 đã tới đâu, ứng dụng còn cần [tool tra trạng thái](/ai/llm-tools#tool-types).

## Bản đồ chủ đề {#topic-map}

**Một câu hỏi có thể cần hai nguồn khác nhau để trả lời đúng và đủ.**

<div class="fig">
<svg style="min-width:0;max-width:620px;margin:auto" viewBox="0 0 420 250" role="group" aria-label="Tìm quy trình, xếp lại ba ứng viên rồi ghép hướng dẫn với trạng thái payout từ hệ thống.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/ai/retrieval#retrieval')">
<text x="94" y="20" font-weight="bold">Tìm tài liệu</text>
<text x="94" y="50" class="badT">1 · Gửi lại email</text>
<text x="94" y="78">2 · Tạo payout</text>
<text x="94" y="106" class="accT">3 · Mất phản hồi</text>
</a>
<path class="ln" d="M168 45L252 73 M168 73L252 101"/>
<path class="lnAcc" d="M168 101L252 45"/>
<a style="text-decoration:none" :href="$withBase('/ai/retrieval#reranking')">
<text x="326" y="20" font-weight="bold">Chấm lại</text>
<text x="326" y="50" class="accT">1 · Mất phản hồi</text>
<text x="326" y="78">2 · Gửi lại email</text>
<text x="326" y="106">3 · Tạo payout</text>
</a>
<a style="text-decoration:none" :href="$withBase('/ai/retrieval#diagnosis')"><text class="badT" x="210" y="136">Chỉ lấy hai đoạn đầu sẽ mất quy trình</text></a>
<a style="text-decoration:none" :href="$withBase('/ai/retrieval#gate')">
<rect class="boxAcc" x="6" y="154" width="194" height="58" rx="8"/>
<text x="103" y="177" class="accT">Quy trình</text><text x="103" y="198">Cần kiểm tra gì?</text>
</a>
<a style="text-decoration:none" :href="$withBase('/ai/retrieval#evidence')">
<rect class="box" x="220" y="154" width="194" height="58" rx="8"/>
<text x="317" y="177">Tra cứu lệnh 42</text><text x="317" y="198">Đã có kết quả chưa?</text>
</a>
<a style="text-decoration:none" :href="$withBase('/ai/retrieval#not-measured')"><text class="badT" x="210" y="238">Mất phản hồi chưa đủ để kết luận thất bại</text></a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- What does retrieval contribute to a chatbot?
- Chatbot lấy quy trình ở đâu?
- Khi nào cần tra dữ liệu đang chạy?
:::

## 1. Vì sao hỏi chuyển tiền lại ra bài gửi email? {#retrieval}

**Retrieval tìm những đoạn có liên quan đến câu hỏi, nên cách chia tài liệu quyết định model còn thấy được những điều kiện nào.**

Giả sử Nhân lập chỉ mục cho ba hướng dẫn nội bộ. Mỗi phần có thể tìm riêng gọi là một *chunk*. Đây là nội dung rút gọn của ba chunk trong ví dụ.

| Mục | Nội dung |
|---|---|
| Gửi lại email | Nếu người nhận chưa thấy email thông báo, bấm Gửi lại. |
| Tạo payout | Kiểm tra người nhận và số tiền trước khi gửi lệnh. |
| Mất phản hồi | Khi đã gửi lệnh chuyển tiền nhưng chưa rõ kết quả, giữ trạng thái chờ xác minh. Tra theo mã tham chiếu trước khi quyết định bước tiếp theo. |

Nếu tách riêng câu “bấm Gửi lại”, chatbot mất điều kiện quan trọng nhất là **gửi lại thứ gì**. Khi lập chỉ mục, giữ tiêu đề và điều kiện cùng thao tác. Lưu thêm đường dẫn đến mục gốc để người đọc kiểm tra câu trả lời.

::: details Câu hỏi thường gặp
- How should I chunk a runbook?
- Vì sao cần giữ tiêu đề khi cắt đoạn?
- Tại sao tìm đúng từ mà sai thao tác?
:::

### Kết hợp từ khóa và tìm theo nghĩa {#vocabulary-gap}

**Tìm theo từ khóa giữ được cụm từ chính xác, còn tìm theo nghĩa giúp nối lời người dùng với cách viết trong tài liệu.**

BM25 chấm điểm dựa trên từ khớp, độ hiếm của từ và độ dài đoạn. “Bấm gửi lại” có thể đưa bài email lên đầu. Trong khi đó, người dùng nói “màn hình cứ quay” dù quy trình viết “chưa nhận được phản hồi”.

Bi-encoder mã hóa riêng câu hỏi và đoạn văn thành vector, gọi là *embedding*. Ta tính sẵn vector tài liệu. *Vector store* lưu các vector cùng mã đoạn và metadata để tìm những đoạn gần truy vấn. Lúc hỏi, chatbot mã hóa câu hỏi rồi so độ gần với các vector đã lưu, chẳng hạn bằng cosine.

Một cách gộp hai danh sách là **RRF** (Reciprocal Rank Fusion). Với hằng số giả định 60, mỗi lần xuất hiện ở hạng `r` đóng góp `1 / (60 + r)`. Ví dụ tính trên hai danh sách đã cắt ngắn.

- Email đứng thứ nhất theo từ khóa, vắng ở danh sách vector, được `1/61 ≈ 0,0164`.
- Mất phản hồi đứng thứ ba theo từ khóa và thứ nhất theo vector, được `1/63 + 1/61 ≈ 0,0323`.

Trong ví dụ này, gộp hạng đã đưa đúng mục lên đầu. Nếu cả hai danh sách đều ưu tiên bài email, ta cần xem xét kỹ hơn từng cặp câu hỏi và tài liệu.

::: details Câu hỏi thường gặp
- Why combine keyword and vector search?
- Embedding được tính lúc nào?
- RRF gộp hai thang điểm thế nào?
:::

## 2. Khi nào cần chấm lại kết quả? {#reranking}

**Reranking dùng một phép chấm thứ hai để đổi thứ tự trong danh sách ứng viên.**

Giả sử lần tìm đầu trả về thứ tự như bản đồ. Cross-encoder đọc chung câu hỏi với từng đoạn. Nhờ đó model có thể xét quan hệ giữa “payout”, “gửi đi rồi” và “chưa rõ kết quả” trong cùng một lần chấm.

```text
Câu hỏi + gửi lại email   → hạng 1 xuống 2
Câu hỏi + tạo payout      → hạng 2 xuống 3
Câu hỏi + mất phản hồi    → hạng 3 lên 1
```

<span id="missing"></span>

Nếu chỉ đưa hai đoạn đầu cho reranker, cả hai đều thiếu cách xử lý lệnh đã gửi. Muốn biết nên tăng số ứng viên hay đổi model, trước hết hãy [tìm hạng của đoạn đúng](#diagnosis).

::: details Câu hỏi thường gặp
- What does a cross-encoder see?
- Vì sao reranker bỏ sót quy trình?
- Khi nào cần chấm lại kết quả tìm kiếm?
:::

### Chọn số ứng viên và số đoạn gửi cho model {#pilot}

**Số cặp cần chấm quyết định khối lượng xử lý của reranker, còn số đoạn gửi đi quyết định lượng ngữ cảnh model phải đọc.**

<span id="top-k"></span>

Ví dụ giả định, ứng dụng tìm 20 đoạn, chấm lại 20 cặp rồi gửi 3 đoạn đầu cho model. Tăng từ 3 lên 5 đoạn giữ nguyên 20 cặp, nhưng prompt dài hơn và có thể lẫn hướng dẫn gửi email. Tăng từ 20 lên 40 ứng viên thì số cặp cần chấm tăng gấp đôi. Thời gian thực tế còn tùy độ dài đoạn, phần cứng và cách gom cặp thành batch.

<span id="no-help"></span>

Nếu tìm kiếm ban đầu đã đưa đủ quy trình vào prompt, thử bỏ reranker và so chất lượng câu trả lời cùng độ trễ trên cùng tập câu hỏi. Khi chất lượng tương đương, có thể tiết kiệm một lần xử lý.

::: details Câu hỏi thường gặp
- Does doubling candidates double latency?
- Top k ở bước nào?
- Khi nào bỏ được reranker?
:::

## 3. Sửa ở đâu khi chatbot vẫn trả lời sai? {#diagnosis}

**Theo dấu đoạn “Mất phản hồi” qua từng bước giúp Nhân khoanh vùng lỗi.**

| Quan sát | Kiểm tra tiếp |
|---|---|
| Tìm trực tiếp trong kho cũng thiếu mục này | Tài liệu nguồn, phiên bản và lần lập chỉ mục gần nhất |
| Kho có, danh sách ứng viên thiếu | Bộ lọc quyền truy cập, cách cắt đoạn và câu truy vấn |
| Có trong ứng viên, mất khỏi prompt | Thứ tự sau reranking và giới hạn ngữ cảnh |
| Prompt đủ quy trình, bot vẫn bảo gửi lại | Nguồn mâu thuẫn, chỉ dẫn cho model và [câu trả lời cuối](#not-measured) |

<span id="ranking-gap"></span>

Trong ví dụ, đoạn đúng đứng thứ ba trước khi chấm lại. Nếu hệ thống chỉ lấy hai ứng viên, tăng lên ba đã tạo cơ hội sửa lỗi. Nếu đoạn đúng nằm sẵn trong prompt, tăng số ứng viên chưa giải thích được vì sao bot khuyên gửi lại.

::: details Câu hỏi thường gặp
- How do I debug a wrong RAG answer?
- Đọc log retrieval từ đâu?
- Khi nào nên kiểm tra prompt?
:::

## 4. Làm sao tìm được quy trình khi người hỏi chỉ kể triệu chứng? {#what-helped}

**Nếu nhiều câu cùng trượt vì lệch cách diễn đạt, có thể bổ sung cách hỏi ngay lúc lập chỉ mục.**

<span id="symptom-hints"></span><span id="hint-writing"></span>

Với mục “Mất phản hồi”, viết thêm một câu tìm kiếm, gọi là *hint*.

> Tôi đã nhấn chuyển tiền, chờ mãi vẫn chưa thấy báo thành công hay thất bại.

Hint giữ cả hai điều kiện “đã gửi” và “chưa biết kết quả”. Câu “app bị chậm” quá rộng, còn “ngân hàng từ chối lệnh” lại mô tả trường hợp đã biết kết quả.

<span id="expansion-variants"></span><span id="hint-cost"></span>

[Doc2Query](https://arxiv.org/abs/1904.08375) thêm truy vấn dự đoán vào tài liệu trước khi lập chỉ mục. Một biến thể cho chatbot này là lưu vector của từng hint kèm ID đoạn gốc. Khi tìm trúng hint, lấy **đoạn gốc** làm căn cứ trả lời. Cách này tốn công tạo và cập nhật hint khi quy trình đổi, nhưng tránh phải gọi model viết lại câu hỏi ở mỗi lượt chat.

::: details Câu hỏi thường gặp
- What is document expansion?
- Vì sao hint cần giữ điều kiện đã gửi lệnh?
- Có nên trích dẫn hint cho người dùng?
:::

### Đổi model viết hint có tìm đúng hơn không? {#hint-model}

**Muốn biết bộ hint nào giúp tìm đúng đoạn, hãy giữ nguyên công thức xếp hạng và chỉ thay hint.**

Trong phép đo local của MeetA, Codex viết lại hint cho 1.208 mục theo cùng quy tắc với gpt-oss-120b, không được xem bộ câu hỏi. Bảng đếm số câu có ít nhất một mục đúng trong nhóm kết quả đầu. MRR là trung bình nghịch đảo thứ hạng của mục đúng đầu tiên, nên đưa mục đúng lên đầu sẽ được tính điểm cao hơn.

| Phép đo | Codex | gpt-oss-120b |
|---|---:|---:|
| Qua luồng tìm kiếm của ứng dụng, top 1 / 3 / 5 / 10 | 65 / 84 / 86 / 91 | 69 / 83 / 89 / 92 |
| MRR qua cùng luồng | 0,761 | 0,804 |
| Chỉ dùng hint, top 1 / 3 | 30 / 48 | 47 / 66 |
| Dùng chính hint để tìm lại mục gốc trong top 10 | 39% | 66% |

**Đổi hint còn ảnh hưởng đến [cổng quyết định dùng nguồn](/ai/retrieval#gate).** AUC đo khả năng phân biệt câu có nguồn và câu ngoài phạm vi qua nhiều ngưỡng. Hai bộ gần ngang nhau (0,980 và 0,981), nhưng ở ngưỡng 0,63 chỉ 84/96 câu có nguồn qua cổng với hint Codex, so với 92/96 với hint 120b. Đổi hint thì phải hiệu chỉnh lại ngưỡng.

MeetA giữ hint 120b vì chưa có bằng chứng model mạnh hơn giúp tìm tốt hơn. Mới thử hai bộ hint. Bộ câu hỏi do một model viết nên có thể thiên về hint cùng văn phong (nhận định).

::: details Câu hỏi thường gặp
- Why recalibrate the threshold after changing hints?
- Vì sao top 3 tăng mà MRR giảm?
- Đo chất lượng hint bằng cách nào?
:::

## 5. Khi nào chatbot có đủ căn cứ để trả lời? {#gate}

**Đoạn đứng đầu có thể giải thích quy trình mà vẫn thiếu dữ liệu để kết luận về một giao dịch cụ thể.**

<span id="gate-old"></span><span id="gate-score"></span>

Nếu kho chỉ có bài email và tạo payout, một trong hai vẫn đứng đầu. Ứng dụng có thể đặt ngưỡng điểm để loại kết quả yếu. Chọn ngưỡng bằng [câu có và thiếu nguồn](#eval-set) cho bộ tìm kiếm đang dùng. Điểm RRF phụ thuộc vào thứ hạng và số danh sách, nên không thể đọc nó như xác suất trả lời đúng.

::: details Câu hỏi thường gặp
- Why can the highest-ranked result be irrelevant?
- Chọn ngưỡng bằng những câu nào?
- Có thể đọc điểm RRF như xác suất đúng không?
:::

### Khi nào phải tra trạng thái giao dịch? {#evidence}

**Quy trình cho biết cần làm gì, còn kết quả tra cứu mới cho biết lệnh cụ thể đang ở đâu.**

Với câu hỏi ban đầu, thiết kế chatbot có thể xử lý theo ba trường hợp.

- **Thiếu chi tiết.** Nếu người dùng chỉ hỏi “gửi lại được chưa?”, hỏi họ muốn gửi lại email hay lệnh chuyển tiền.
- **Có quy trình, thiếu trạng thái.** Giải thích cách [xử lý khi mất phản hồi](/architecture/resilience#fallback). Nếu có tool tra cứu, server kiểm tra [quyền xem payout](/ai/llm-tools#scope) trước khi trả dữ liệu.
- **Thiếu quy trình áp dụng.** Nêu rõ phần chưa xác minh được và chuyển cho bộ phận vận hành. Tránh suy ra cách xử lý tiền từ bài email.

Ví dụ khi có quy trình và chưa tra được trạng thái lệnh 42, chatbot có thể trả lời như sau.

> Chưa nên gửi lại lệnh 42. Màn hình chờ lâu vẫn có thể xảy ra khi ngân hàng đã nhận lệnh nhưng phản hồi chưa về. Mình chưa xác minh được kết quả của lệnh này. Hãy tra theo mã tham chiếu hoặc nhờ bộ phận đối soát kiểm tra.
>
> Nguồn — [Xử lý khi chưa rõ kết quả chuyển tiền](/architecture/resilience#fallback).

::: details Câu hỏi thường gặp
- When should a chatbot ask a follow-up?
- Có tài liệu rồi vì sao còn cần tool?
- Điểm tìm kiếm cao có chứng minh lệnh đã thất bại?
:::

## 6. Đo xem thay đổi retrieval có giúp chatbot trả lời tốt hơn không {#eval-set}

**Đo riêng việc tìm được nguồn và việc dùng đúng nguồn giúp phát hiện thay đổi chỉ cải thiện một bước.**

<span id="eval-build"></span><span id="eval-traps"></span>

Lấy câu hỏi từ hội thoại đã loại thông tin nhạy cảm. Giữ cách người dùng nói “màn hình cứ quay”. Nếu sửa thành “đối soát sau timeout”, câu hỏi đã chứa từ khóa của đáp án. Với mỗi câu, ghi các mục có thể trả lời và điều bot cần làm. Thêm cả câu thiếu nguồn, chẳng hạn “ngân hàng thu phí bao nhiêu?” khi kho chỉ có quy trình xử lý lỗi.

<span id="process"></span>

Đếm số câu có ít nhất một đoạn phù hợp trong top k, tức k đoạn đầu. So danh sách ứng viên với các đoạn thực sự vào prompt để biết nguồn bị mất ở bước nào. Với câu cần nhiều nguồn, chấm thêm xem đã lấy đủ chưa.

::: details Câu hỏi thường gặp
- What does hit rate at k measure?
- Vì sao cần câu ngoài phạm vi?
- Làm sao biết lỗi nằm ở bước xếp hạng?
:::

### Chấm câu trả lời cuối và quyết định triển khai {#not-measured}

**Trích đúng tài liệu vẫn có thể dẫn đến câu trả lời sai nếu model suy diễn thêm.**

Câu “Theo quy trình đối soát, lệnh 42 đã thất bại” có thể trỏ đúng trang nhưng khẳng định quá mức. Khi [đánh giá chatbot](/ai/evals), dùng ba câu hỏi để chấm ví dụ này.

1. Bot có giải thích vì sao mất phản hồi vẫn chưa biết kết quả không?
2. Nếu bot khẳng định trạng thái lệnh 42, dữ liệu tra cứu nào xác nhận điều đó?
3. Bot có hướng dẫn bước kiểm tra tiếp theo và dẫn đúng mục quy trình không?

Trên nhóm thiếu nguồn, đếm số lần bot tự đưa ra câu trả lời thiếu căn cứ. Trên nhóm đủ nguồn, đếm số lần bot từ chối nhầm. Chọn ngưỡng trên tập phát triển, rồi so hai cấu hình trên tập câu hỏi độc lập. Xem cả câu cải thiện, câu tệ đi và thời gian người dùng phải chờ trước khi quyết định giữ reranker.

::: details Câu hỏi thường gặp
- Can an answer cite the right source and still be wrong?
- Chấm câu từ chối thế nào?
- Khi nào nên triển khai reranker?
:::

### Đo câu trả lời qua ba lượt xen kẽ {#llm-eval}

**Một lượt chạy LLM chưa cho biết mức tăng điểm có lớn hơn dao động giữa các lượt hay không.**

MeetA chạy xen kẽ hai cấu hình, mỗi bên ba lượt trên cùng 146 câu. Kho notes đã loại `ai/retrieval` và `ai/evals` vì hai trang này bàn về cách đo. Model gpt-oss-20b trả lời, gpt-oss-120b làm giám khảo (judge).

- **Cũ** dùng RRF, lấy top 3 và xét ngưỡng cosine.
- **Mới** dùng hint triệu chứng, lấy top 5 và xét ngưỡng điểm xếp hạng.

| Kết quả từng lượt | Cũ | Mới |
|---|---:|---:|
| Điểm judge trên 96 câu triệu chứng có nguồn | 4,33 / 4,30 / 4,29 | 4,52 / 4,57 / 4,55 |
| Trung bình ba lượt | 4,31 | 4,55 |
| Số câu có điểm ≤ 2 | 11 / 10 / 11 | 6 / 5 / 7 |
| Màn hình báo đúng “không có trong notes” mỗi lượt | 33/50 | 44/50 |

Lấy điểm trung bình ba lượt của từng câu rồi ghép cặp cũ và mới, mức tăng là **+0,24 điểm** (khoảng tin cậy 95% xấp xỉ +0,05 đến +0,43). Có 31 câu tốt hơn, 16 xấu hơn và 49 giữ nguyên.

Bản mới đạt điểm cao hơn trong cả ba cặp lượt. Độ lệch giữa các lượt cùng cấu hình chỉ khoảng 0,02 đến 0,03 điểm. Với 50 câu ngoài phạm vi, kết quả trên màn hình giống nhau cả ba lượt vì cổng ra cùng quyết định khi đầu vào giữ nguyên.

Phép đo cho biết hiệu quả của cả cấu hình. Muốn biết riêng hint đóng góp bao nhiêu, cần giữ cố định số đoạn và quy tắc mở cổng.

::: details Câu hỏi thường gặp
- Why alternate runs of both configurations?
- Vì sao phải ghép điểm theo từng câu?
- Cổng cho kết quả giống nhau mà điểm judge vẫn đổi vì sao?
:::

### Hai điều chưa cải thiện {#eval-trade-offs}

**Điểm trung bình cao hơn chưa chứng minh model bớt bịa, và người dùng phải chờ token đầu lâu hơn.**

| Kết quả từng lượt | Cũ | Mới |
|---|---:|---:|
| Câu có nguồn bị judge coi là bịa | 6 / 8 / 6 | 7 / 4 / 7 |
| Thời gian tới token đầu, p50 (ms) | 836 / 816 / 914 | 891 / 979 / 942 |

- **Độ trung thực.** Số câu bị judge coi là bịa dao động giữa các lượt nhiều hơn chênh lệch giữa hai cấu hình. Chưa có bằng chứng lỗi này giảm.
- **Độ trễ.** Trung bình các giá trị p50 (trung vị từng lượt) tăng khoảng 80 ms. Prompt chứa 5 đoạn thay vì 3 có thể làm model mất thêm thời gian đọc (nhận định). Phép đo chưa tách được nguyên nhân.

::: details Câu hỏi thường gặp
- Does a higher judge score mean fewer hallucinations?
- Vì sao cần đo thời gian tới token đầu?
- Có thể quy độ trễ tăng cho prompt dài hơn không?
:::

### Việc còn lại — đo bộ định tuyến câu hỏi {#routing}

**Nếu chọn sai kho ngay từ đầu, reranker có thể mất cơ hội đọc đúng nguồn.**

MeetA dùng regex để định tuyến tới tài liệu kỹ thuật (technical), trải nghiệm cá nhân (story) hoặc thuật ngữ (glossary). Thử nhanh 15 câu cho thấy các trường hợp sau. Độ chính xác trên bộ có nhãn **chưa được đo**.

- “Em có làm về X chưa?”, “Em biết gì về X không?” và “Do you have experience with X?” đều vào `Technical`.
- “Hãy kể về một dự án bạn làm thất bại” vào `Unknown`. Vì câu mệnh lệnh thiếu dấu hiệu câu hỏi, bước kiểm tra regex hành vi bị bỏ qua.
- Chỉ “Em từng xử lý ... chưa?” được nhận là `Behavioral`.

**Nhận định.** Câu hỏi về kinh nghiệm với một công nghệ cần cả story notes để kể việc đã làm và tech notes để giải thích kỹ thuật. Hướng dự kiến là thử so vector câu hỏi với câu mẫu có nhãn tiếng Anh và tiếng Việt. Dùng lại embedding của câu hỏi có thể giúp giữ độ trễ tăng thêm ở mức rất thấp. Cách này chưa triển khai, cần đo cả độ chính xác và độ trễ trên bộ có nhãn trước khi áp dụng.

::: details Câu hỏi thường gặp
- Can one question need multiple sources?
- Vì sao câu mệnh lệnh rơi vào Unknown?
- Đo bộ định tuyến bằng cách nào?
:::

## Câu hỏi phỏng vấn {#interview}

### Vì sao không chạy cross-encoder trên cả kho? {#cost}

::: tip Trả lời nhanh
**Mỗi đoạn cần được chấm chung với câu hỏi mới.** Tính sẵn vector tài liệu rồi [chấm lại danh sách ngắn](/ai/retrieval#reranking) để giới hạn chi phí.
:::

::: details Câu trả lời mẫu (English)
- Precompute passage embeddings
- Retrieve candidates and score shortlisted pairs
:::

::: warning Bẫy & follow-up
Rút danh sách còn hai đoạn sẽ loại mất quy trình cần tìm trong ví dụ.
:::

::: details Câu hỏi thường gặp
- Why not run a cross-encoder over the whole corpus?
- Sao không dùng reranker chấm toàn bộ kho tài liệu?
- Bi-encoder vs cross-encoder cost
- Chấm lại từng đoạn với câu hỏi thì quá chậm
:::

### Reranker có sửa được mọi lỗi tìm kiếm? {#limits}

::: tip Trả lời nhanh
**Reranker chỉ đổi thứ tự các ứng viên đã có.** Kiểm tra [đoạn đúng biến mất ở đâu](/ai/retrieval#diagnosis).
:::

::: details Câu trả lời mẫu (English)
- Check candidate coverage first
- Inspect filtering and chunk boundaries
:::

::: warning Bẫy & follow-up
Nếu prompt đã đủ tài liệu, hãy đọc lại câu trả lời và kiểm tra từng khẳng định.
:::

::: details Câu hỏi thường gặp
- Can a reranker fix every retrieval failure?
- Reranker có cứu được khi đoạn đúng không nằm trong ứng viên?
- Why reranking doesn't improve recall
- Đã thêm reranker mà bot vẫn không tìm ra quy trình
:::

### Khi nào chatbot cần hỏi lại hoặc tra cứu thêm? {#abstain}

::: tip Trả lời nhanh
**Câu hỏi mơ hồ cần làm rõ ý định, còn trạng thái giao dịch cần dữ liệu từ hệ thống.** [Quy trình](/ai/retrieval#gate) cho biết phải kiểm tra gì.
:::

::: details Câu trả lời mẫu (English)
- Clarify which action the user means
- Verify transaction status through an authorized lookup
:::

::: warning Bẫy & follow-up
Một kết quả tìm kiếm điểm cao vẫn có thể nói về gửi email.
:::

::: details Câu hỏi thường gặp
- When should a chatbot ask a clarifying question or look up more data?
- Khi nào bot nên hỏi lại thay vì trả lời luôn?
- RAG abstention and clarification
- Hỏi “sao chưa nhận tiền” mà bot trả lời bằng quy trình gửi email
:::

### Người dùng chỉ mô tả triệu chứng thì tìm thế nào? {#symptom-gap}

::: tip Trả lời nhanh
**Tìm theo nghĩa giúp khớp hai cách diễn đạt khác nhau.** Nếu vẫn trượt, thử [thêm câu hỏi dự đoán](/ai/retrieval#what-helped) khi lập chỉ mục.
:::

::: details Câu trả lời mẫu (English)
- Combine lexical and semantic search
- Retrieve the original passage through a generated query
:::

::: warning Bẫy & follow-up
Một hint ghi “đã bị từ chối” sẽ làm lẫn hai tình huống có và chưa có kết quả.
:::

::: details Câu hỏi thường gặp
- How to retrieve docs when users only describe symptoms?
- Người dùng chỉ kể triệu chứng thì tìm tài liệu kiểu gì?
- Vocabulary mismatch in retrieval, doc2query
- Hỏi “tiền treo mãi” mà không ra trang chờ xác minh
:::

### Làm sao biết một thay đổi retrieval tốt hơn? {#measure-change}

::: tip Trả lời nhanh
**So hai cấu hình trên cùng câu hỏi, giữ cố định các yếu tố khác.** Đo cả [độ phủ nguồn](/ai/retrieval#eval-set), chất lượng trả lời và độ trễ.
:::

::: details Câu trả lời mẫu (English)
- Compare paired wins and losses
- Validate answers on held-out questions
:::

::: warning Bẫy & follow-up
Số câu có nguồn trong top 3 tăng vẫn có thể đi kèm nhiều câu trả lời suy diễn hơn.
:::

::: details Câu hỏi thường gặp
- How do you know a retrieval change is actually better?
- Đổi cách tìm kiếm thì đo thế nào cho chắc?
- Evaluating retrieval changes with paired comparison
- Top 3 tăng mà câu trả lời lại suy diễn nhiều hơn
:::

## Tự kiểm tra {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

- Quy trình đứng hạng 12. Chatbot tìm 10 ứng viên rồi gửi 3 đoạn. Tăng số đoạn gửi lên 5 có giúp không?

::: details Đáp án
Không. Cần đưa quy trình vào tập ứng viên trước, chẳng hạn thử mở rộng từ 10 lên 20 rồi đo lại thứ hạng và độ trễ.
:::

- Tool tra trạng thái cũng bị timeout. Chatbot còn trả lời được gì?

::: details Đáp án
Bot vẫn giải thích được quy trình chờ xác minh và cách đối soát. Lần tra cứu thất bại để ngỏ kết quả của lệnh chuyển tiền.
:::

## Nguồn {#sources}

- Microsoft Learn về [RAG](https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview), [hybrid search và RRF](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking) và [đánh giá từng bước của RAG](https://learn.microsoft.com/en-us/azure/ai-foundry/concepts/evaluation-evaluators/rag-evaluators).
- Sentence Transformers về [retrieval và reranking](https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html).
- Nogueira và cộng sự về [Document Expansion by Query Prediction](https://arxiv.org/abs/1904.08375).
- Tình huống giả định dựa trên [payout bị mất phản hồi](/architecture/resilience#fallback) và [thiết kế tool tra cứu](/ai/llm-tools#scope) trong giáo trình.
- Số đo MeetA lấy từ `eval/retrieval/README.md`, mục “Eval có LLM, ba lượt mỗi bên” và “Hint của model mạnh hơn”. Các ví dụ định tuyến là quan sát từ lần thử nhanh riêng.
