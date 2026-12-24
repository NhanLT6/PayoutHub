---
title: "Chọn model AI theo chi phí mỗi tác vụ đạt"
---

# Chọn model AI theo chi phí mỗi tác vụ đạt

Trong một thiết kế minh họa cho MeetA, cùng một model xử lý cả câu hỏi ngắn lẫn cuộc trao đổi nhiều chủ đề. Nhân dùng [eval](/ai/evals) để tìm cấu hình đáp ứng yêu cầu nhắc đúng, nhắc kịp và có nguồn.

## Bản đồ chủ đề về chọn model và chi phí {#topic-map}

**Bộ eval đo chất lượng trước khi tính chi phí và chọn đường gọi model.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Bộ eval đo chất lượng trước khi tính chi phí và chọn đường gọi model.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/ai/model-selection#scorecard')">
<path class="lnAcc" d="M25 78h110m-96 0V46m40 32V33m40 45V57"/>
<text x="80" y="101">Eval cùng bộ câu</text><text x="80" y="124" class="badT">Đủ đúng, đủ nhanh?</text>
</a>
<path class="ln" d="M135 78h33m0 0-7-5m7 5-7 5"/>
<a style="text-decoration:none" :href="$withBase('/ai/model-selection#cost')">
<path class="lnAcc" d="M177 78h94"/>
<text x="224" y="63">Tổng chi</text><text x="224" y="100">Lượt đạt</text><text x="224" y="124" class="badT">Tính cả retry</text>
</a>
<path class="ln" d="M280 78h31l28-34m-28 34 28 35"/>
<a style="text-decoration:none" :href="$withBase('/ai/model-selection#routing')">
<text x="387" y="42">Lượt thường</text><text x="387" y="122">Lượt khó</text>
<text x="387" y="79" class="badT">Sai route?</text>
</a>
<a style="text-decoration:none" :href="$withBase('/ai/model-selection#caching-batch')">
<path class="lnAcc" d="M85 158h130m-130 14h80m-80 14h80m50-14h45m-45 14h80"/>
<text x="220" y="212">Prefix lặp · Batch chạy nền</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you pick an LLM for production?
- Chọn model theo giá token hay theo tác vụ?
- Khi nào cần route sang model khác?
:::

## 1. So model trên cùng bộ eval và cùng yêu cầu độ trễ {#scorecard}

**Cùng một bộ eval giúp so chất lượng giữa các cấu hình, còn độ trễ cho biết gợi ý có đến kịp lúc sử dụng hay không.**

Trong ví dụ MeetA, Nhân lấy câu hỏi ngắn, câu diễn đạt gián tiếp và câu ngoài tài liệu. Tiêu chí đạt gồm đúng ý, có nguồn và biết dừng khi thiếu căn cứ. Giữ cố định bộ câu, cách chấm và retrieval khi so model. Đo *p95 latency*, tức mốc độ trễ mà khoảng 95% lượt nằm dưới hoặc bằng. Đo cả luồng nếu gợi ý phải chờ tìm tài liệu, model và bước kiểm nguồn.

::: details Câu hỏi thường gặp
- How do you compare model quality and latency?
- P95 latency là gì?
- Đổi model thì nên giữ nguyên biến nào khi đo?
:::

## 2. Tính chi phí trên mỗi tác vụ đạt tiêu chí {#cost}

**Chi phí mỗi tác vụ đạt chia toàn bộ chi phí thử cho số tác vụ thành công, nên phản ánh cả lượt lỗi và lần gọi lại.**

Giả định mỗi cấu hình chạy cùng 100 câu, chi phí đã gồm retry và fallback. A tốn `0,80 USD` và đạt 60 câu. B tốn `1,00 USD` và đạt 85 câu.

```text
A: 0,80 / 60 ≈ 0,0133 USD mỗi câu đạt
B: 1,00 / 85 ≈ 0,0118 USD mỗi câu đạt
```

B tốn nhiều hơn trên toàn bộ lượt thử nhưng rẻ hơn trên mỗi câu đạt. Chỉ xếp theo chỉ số này sau khi lọc cấu hình qua ngưỡng chất lượng và độ trễ (nhận định).

::: details Câu hỏi thường gặp
- Why measure cost per successful task?
- Model rẻ hơn mỗi lần gọi có luôn rẻ hơn không?
- Retry và fallback tính vào chi phí nào?
:::

## 3. Chỉnh reasoning effort trước khi đổi model {#effort}

**Reasoning effort điều chỉnh lượng suy luận ở model có hỗ trợ, nên một model có thể cho nhiều điểm cân bằng chất lượng, thời gian và chi phí.**

Trên model OpenAI hỗ trợ `reasoning.effort`, Nhân thử các mức được chính model đó công bố. Dùng cùng eval để xem câu gián tiếp có thực sự tăng tỷ lệ đạt. Điều chỉnh effort ít có ích với lỗi retrieval làm rơi tài liệu ngay bước đầu. Ca đó cần [chẩn đoán retrieval](/ai/retrieval#diagnosis).

::: details Câu hỏi thường gặp
- What does reasoning effort change?
- Khi nào tăng effort không giúp?
- Effort ảnh hưởng gì đến chi phí và độ trễ?
:::

## 4. Prompt caching cho tiền tố lặp và Batch cho việc chờ được {#caching-batch}

**Prompt caching tiết kiệm xử lý tiền tố trùng ở lượt tương tác, còn Batch giảm chi phí cho các tác vụ chạy bất đồng bộ đủ điều kiện.**

Với OpenAI Prompt Caching, cache hit cần phần đầu prompt khớp chính xác và đủ điều kiện của model. Đặt hướng dẫn ổn định và ví dụ dùng chung trước. Đặt transcript và tài liệu vừa tìm sau. Cache xử lý lại phần đầu, model vẫn sinh kết quả mới.

Dùng Batch API cho việc chấm lại bộ eval qua đêm. Lượt nhắc chữ trực tiếp vẫn dùng đường gọi tương tác vì thời điểm nhận gợi ý là một phần kết quả.

::: details Câu hỏi thường gặp
- How does prompt caching differ from response caching?
- Vì sao đưa transcript xuống cuối prompt?
- Eval chạy đêm có phù hợp Batch API không?
:::

## 5. Trade-off khi route câu khó sang model khác {#routing}

**Model routing tiết kiệm lượt gọi đắt nếu bộ định tuyến đưa đủ câu khó tới model có khả năng xử lý chúng.**

Ví dụ luồng nhỏ xử lý câu tra cứu rõ nguồn. Luồng mạnh hơn nhận ca nhiều bước sau khi được phân loại. *Fallback* là đường gọi dự phòng sau lỗi hoặc sau khi lượt đầu không đạt kiểm tra. Vì fallback trả tiền cho cả hai lượt, đo chất lượng, độ trễ và chi phí của cả pipeline. Giữ một model nếu routing chưa cải thiện các chỉ số này (nhận định).

::: details Câu hỏi thường gặp
- When does model routing save money?
- Routing và fallback khác nhau ở thời điểm nào?
- Tính p95 của luồng có fallback thế nào?
:::

## Câu hỏi phỏng vấn về chọn model và chi phí {#interview}

**Chốt tiêu chí đạt trước khi so giá, rồi đo chi phí và độ trễ theo luồng thực tế.**

### Model có giá token thấp hơn có chắc tiết kiệm hơn không? {#cheaper-q}

**Model giá token thấp chỉ tiết kiệm nếu tổng chi trên mỗi tác vụ đạt cũng thấp hơn.**

::: tip Trả lời nhanh
Tính cả lượt lỗi, retry và fallback rồi chia cho số tác vụ đạt. [Xem cơ chế](/ai/model-selection#cost).
:::

::: details Câu trả lời mẫu (English)
- Set a quality floor
- Measure full cost per successful task
:::

::: warning Bẫy & follow-up
Một cấu hình thật rẻ mà không đưa gợi ý kịp thời vẫn không đạt.
:::

::: details Câu hỏi thường gặp
- Is a cheaper per-token model always cheaper overall?
- Model rẻ hơn có thật sự tiết kiệm không?
- Cost per successful task vs token price
- Đổi sang model rẻ mà hóa đơn không giảm vì retry nhiều
:::

### Prompt caching giảm chi phí ở bước nào? {#cache-q}

**Prompt caching tái sử dụng phần xử lý đầu vào ổn định ở những lượt khớp tiền tố.**

::: tip Trả lời nhanh
Đặt system instructions chung trước transcript thay đổi. [Xem cơ chế](/ai/model-selection#caching-batch).
:::

::: details Câu trả lời mẫu (English)
- Stable prefix first
- Generate a fresh answer each time
:::

::: warning Bẫy & follow-up
Sửa phần đầu prompt có thể làm mất cache hit.
:::

::: details Câu hỏi thường gặp
- Where does prompt caching save cost?
- Prompt caching giảm chi phí ở phần nào?
- How to structure prompts for cache hits?
- Sửa system prompt xong thì cache hit tụt hẳn
:::

### Làm sao chứng minh route qua hai model tốt hơn một model? {#route-q}

**Routing phải được chấm theo kết quả cuối và tính đủ chi phí của bộ định tuyến cùng các lần gọi lại.**

::: tip Trả lời nhanh
So trên cùng bộ eval, gồm ca gắn nhầm nhánh. [Xem cơ chế](/ai/model-selection#routing).
:::

::: details Câu trả lời mẫu (English)
- Evaluate routed answers end to end
- Include routing and fallback cost
:::

::: warning Bẫy & follow-up
Đo riêng chất lượng model mạnh sẽ bỏ qua câu khó bị chuyển nhầm sang nhánh nhỏ.
:::

::: details Câu hỏi thường gặp
- How do you prove routing between two models beats one model?
- Route câu dễ sang model nhỏ có tốt hơn thật không?
- Evaluating model routing end to end
- Câu khó bị chuyển nhầm sang model nhỏ nên trả lời sai
:::

## Tự kiểm tra về chọn model và chi phí {#self-check}

**Nhân kiểm tra lựa chọn model bằng dữ liệu đo và bằng khả năng giải thích mỗi khoản chi.**

Một câu thất bại vì tài liệu đúng chưa vào prompt. Nhân thử tăng effort hay kiểm retrieval trước?

::: details Đáp án
Kiểm retrieval trước. Cấu hình suy luận không làm xuất hiện bằng chứng chưa được truyền vào lượt gọi.
:::

Đổi thứ tự đặt transcript lên trước system instructions ổn định tác động gì đến cache?

::: details Đáp án
Tiền tố chung bị rút ngắn hoặc mất đi khi mỗi transcript khác nhau. Kiểm số token được cache rồi đo lại.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [OpenAI · Model optimization](https://developers.openai.com/api/docs/guides/model-optimization)
- [OpenAI · Reasoning models](https://developers.openai.com/api/docs/guides/reasoning)
- [OpenAI · Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)
- [OpenAI · Batch API](https://developers.openai.com/api/docs/guides/batch)
