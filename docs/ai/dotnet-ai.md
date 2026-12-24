---
title: "Gọi LLM trong .NET với Microsoft.Extensions.AI"
---

# Gọi LLM trong .NET với Microsoft.Extensions.AI

Trong ví dụ PayoutHub, Nhân thêm gợi ý xử lý payout chỉ đọc. `Microsoft.Extensions.AI` cung cấp interface gọi model và pipeline bọc quanh client. Trang này đi từ một lượt gọi tới kiểm output và quan sát ở production. [Thiết kế tool cho LLM](/ai/llm-tools) đi sâu phần cấp quyền và vòng lặp tool.

## Bản đồ chủ đề về gọi LLM trong .NET {#topic-map}

**Lượt gọi model có điểm lọc dữ liệu ở đầu vào, kiểm kết quả ở đầu ra và trace xuyên suốt.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Lượt gọi model có điểm lọc dữ liệu ở đầu vào, kiểm kết quả ở đầu ra và trace xuyên suốt.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/ai/dotnet-ai#redaction')">
<path class="ln" d="M20 48h75m-75 14h70m-70 14h57"/>
<path class="lnAcc" d="M95 42l25 43 25-43z"/>
<text x="78" y="113">Lọc input</text><text x="78" y="137" class="badT">PII ra ngoài</text>
</a>
<path class="ln" d="M120 85l43-25-9 0m9 0-5 7"/>
<a style="text-decoration:none" :href="$withBase('/ai/dotnet-ai#client')">
<rect class="boxAcc" x="163" y="43" height="34" width="113" rx="7"/>
<text x="220" y="65">IChatClient</text>
</a>
<a style="text-decoration:none" :href="$withBase('/ai/dotnet-ai#transport')">
<path class="ln" d="M276 60h43m0 0 18-25m-18 25 18 25"/>
<text x="381" y="36">Provider A</text><text x="381" y="90">Provider B</text>
<text x="363" y="115" class="badT">Khác khả năng</text>
</a>
<a style="text-decoration:none" :href="$withBase('/ai/dotnet-ai#output')">
<path class="lnAcc" d="M220 77v26l38 23m-38-23-38 23"/>
<text x="220" y="152">Schema / streaming</text><text x="220" y="175" class="badT">Vẫn kiểm đầu ra</text>
</a>
<a style="text-decoration:none" :href="$withBase('/ai/dotnet-ai#telemetry')">
<path class="ln" d="M24 178v15h394v-15"/><text x="220" y="214">Trace cả lượt gọi</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- Where does IChatClient fit in a .NET app?
- Lọc PII trước hay sau khi gọi LLM?
- Trace nằm ở đâu trong pipeline?
:::

## 1. Dùng IChatClient để giữ code nghiệp vụ ngoài SDK provider {#client}

**IChatClient chuẩn hóa bề mặt gọi chat và streaming, nên code nghiệp vụ có thể nhận client qua dependency injection.**

Một service chuẩn bị câu hỏi về payout. Đăng ký adapter đúng provider vào container, rồi inject `IChatClient`. Với `Microsoft.Extensions.AI` 10.x, dùng `GetResponseAsync` cho lượt nhận kết quả đầy đủ và `GetStreamingResponseAsync` cho lượt nhận từng cập nhật. Khả năng gọi tool, schema hoặc streaming vẫn tùy adapter và model.

::: details Câu hỏi thường gặp
- What does Microsoft.Extensions.AI abstract?
- IChatClient giúp đổi gì khi thay provider?
- Đăng ký client ở đâu trong app .NET?
:::

## 2. Structured output để parse và streaming để hiển thị sớm {#output}

**Structured output định hình dữ liệu để app parse, còn streaming chia kết quả thành nhiều cập nhật để giao diện hiển thị dần.**

Ví dụ `PayoutHint` gồm mã payout, gợi ý và mã tài liệu. Extension `GetResponseAsync<T>` yêu cầu output theo kiểu `T`. Chỉ ép native JSON Schema khi provider và model hỗ trợ. Structured output vẫn cần kiểm mã payout hợp lệ, đúng quyền và đúng nguồn trước khi dùng.

```csharp
var response = await client.GetResponseAsync<PayoutHint>(
    messages,
    cancellationToken: cancellationToken);
```

`client` là `IChatClient` đã inject, `messages` là dữ liệu đã lọc. Với streaming qua `await foreach`, UI có thể hiện lời giải thích dần. Chờ dữ liệu cấu trúc hoàn tất trước khi validate và dùng.

::: details Câu hỏi thường gặp
- What is structured output in IChatClient?
- Streaming có phải nhận JSON hoàn chỉnh từng chunk không?
- Vì sao parse thành công vẫn cần validate nghiệp vụ?
:::

## 3. Lọc dữ liệu nhận dạng trước khi gửi sang provider {#redaction}

**Lọc dữ liệu đầu vào giảm dữ liệu nhận dạng rời hệ thống, còn redaction trong telemetry bảo vệ đường ghi log riêng.**

PII (Personally Identifiable Information) là dữ liệu có thể nhận dạng cá nhân. Lấy trường cần dùng theo danh sách cho phép, bỏ số tài khoản đầy đủ và giá trị nhận dạng thừa ở cả câu hỏi, tài liệu tìm được và output tool. *Redaction* là che hoặc thay giá trị nhạy cảm. SDK redaction trong log không tự lọc request gửi model.

::: details Câu hỏi thường gặp
- Where should I redact PII in an AI pipeline?
- Che PII trong log thì prompt đã an toàn chưa?
- Tool result nào phải lọc trước khi gửi tiếp?
:::

## 4. Rate limit và fallback theo khả năng của provider {#transport}

**Giới hạn tốc độ và số lượt đồng thời giữ chi phí và tải trong ngân sách, còn fallback chỉ hữu ích khi provider dự phòng đáp ứng đúng hợp đồng.**

Dùng ngân sách theo tenant và theo provider. Với `429`, tôn trọng `Retry-After` nếu provider trả, và giữ deadline toàn lượt. Fallback là đường dự phòng khi lượt chính gặp lỗi đã chọn. Chỉ đổi sang provider có schema, chính sách dữ liệu và khả năng phù hợp. Với luồng đã stream một phần, báo lỗi hoặc cho người dùng khởi động lượt mới thay vì nối âm thầm output của hai model (nhận định).

::: details Câu hỏi thường gặp
- How should an AI app handle provider rate limits?
- Có nên fallback giữa chừng khi đang stream?
- Hai provider cùng IChatClient có thật sự thay thế được nhau?
:::

## 5. Trade-off khi bật trace lời gọi LLM {#telemetry}

**Trace giúp tách thời gian chờ provider khỏi phần còn lại của request, và có thể thu metadata mà không thu toàn bộ prompt.**

Dùng `UseOpenTelemetry` trong chat client pipeline và cấu hình OpenTelemetry để thu source phù hợp. *Trace* là tập các span, mỗi span ghi thời gian và trạng thái của một công đoạn. Ghi model, độ trễ, lỗi, lượng token khi adapter có trả usage, và trace ID để nối với request. `EnableSensitiveData` điều khiển việc thu nội dung nhạy cảm của chat client, mặc định tắt. Chỉ bật ghi nội dung trong môi trường debug kiểm soát được phạm vi (nhận định).

::: details Câu hỏi thường gặp
- How do I trace LLM calls in .NET?
- EnableSensitiveData ảnh hưởng gì?
- Đo token và lỗi theo provider ở đâu?
:::

## Câu hỏi phỏng vấn về gọi LLM trong .NET {#interview}

**Dùng interface cho tích hợp và xác thực theo hợp đồng nghiệp vụ ở cả hai phía lời gọi.**

### Dùng IChatClient thì đổi provider có trong suốt không? {#provider-q}

**IChatClient thống nhất chữ ký gọi, còn schema và khả năng model vẫn phải thử theo adapter.**

::: tip Trả lời nhanh
Kiểm streaming, structured output và hành vi lỗi trước khi đổi. [Xem cơ chế](/ai/dotnet-ai#client).
:::

::: details Câu trả lời mẫu (English)
- Shared client abstraction
- Validate provider capabilities with evals
:::

::: warning Bẫy & follow-up
Fallback sang model thiếu hỗ trợ schema có thể phá hợp đồng của endpoint.
:::

::: details Câu hỏi thường gặp
- Does IChatClient make switching LLM providers transparent?
- Đổi provider qua IChatClient có cần test lại không?
- Microsoft.Extensions.AI provider portability
- Đổi sang model khác là structured output bị hỏng
:::

### Có thể dùng dữ liệu cấu trúc ngay khi bắt đầu streaming không? {#stream-q}

**App chỉ nên dùng đối tượng cấu trúc sau khi đã nhận đủ và qua kiểm tra nghiệp vụ.**

::: tip Trả lời nhanh
UI hiện lời giải thích dần, còn dữ liệu mà code dùng phải hoàn tất rồi validate. [Xem cơ chế](/ai/dotnet-ai#output).
:::

::: details Câu trả lời mẫu (English)
- Stream progress or text
- Validate the final structured payload
:::

::: warning Bẫy & follow-up
JSON hợp lệ vẫn có thể chỉ đến payout ngoài phạm vi người dùng.
:::

::: details Câu hỏi thường gặp
- Can I use structured output while it's still streaming?
- Đang stream JSON thì dùng object luôn được không?
- Streaming and structured output validation in .NET
- UI hiện dần câu trả lời nhưng code đọc JSON dở dang bị lỗi
:::

### Trace LLM cần thu gì khi prompt chứa PII? {#trace-q}

**Metadata cho biết model, lỗi và độ trễ mà không cần chép nội dung nhạy cảm của cuộc gọi.**

::: tip Trả lời nhanh
Ghép trace ID với thời gian, model và lượng token có sẵn. [Xem cơ chế](/ai/dotnet-ai#telemetry).
:::

::: details Câu trả lời mẫu (English)
- Record timing and usage
- Leave sensitive content capture disabled
:::

::: warning Bẫy & follow-up
Lọc prompt trước provider và lọc telemetry là hai điểm xử lý khác nhau.
:::

::: details Câu hỏi thường gặp
- What should LLM telemetry capture when prompts contain PII?
- Trace LLM có nên ghi nội dung prompt không?
- OpenTelemetry for LLM calls without sensitive data
- Log chứa nguyên prompt có thông tin cá nhân của affiliate
:::

## Tự kiểm tra về gọi LLM trong .NET {#self-check}

**Nhân có thể lần lượt kiểm dữ liệu rời app, output quay lại và thông tin đi vào telemetry.**

Model trả đúng JSON nhưng mã tài liệu chưa từng được retrieve. App dùng kết quả không?

::: details Đáp án
Loại kết quả hoặc yêu cầu lại qua luồng được thiết kế. Validate mã tài liệu dựa trên nguồn thực tế đã chọn.
:::

Đã tắt thu prompt trong trace. Tool trả số tài khoản đầy đủ thì chuyện gì xảy ra?

::: details Đáp án
Số tài khoản vẫn có thể vào request gửi model. Giảm trường tool trả hoặc lọc chúng trước lượt gọi tiếp theo.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [Microsoft Learn · Microsoft.Extensions.AI libraries](https://learn.microsoft.com/en-us/dotnet/ai/microsoft-extensions-ai)
- [Microsoft Learn · GetResponseAsync structured output](https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.ai.chatclientstructuredoutputextensions.getresponseasync)
- [Microsoft Learn · IChatClient.GetStreamingResponseAsync](https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.ai.ichatclient.getstreamingresponseasync)
- [Microsoft Learn · OpenTelemetryChatClient.EnableSensitiveData](https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.ai.opentelemetrychatclient.enablesensitivedata)
- [Microsoft Learn · Data redaction in .NET](https://learn.microsoft.com/en-us/dotnet/core/extensions/data-redaction)
- [Azure Architecture Center · Throttling](https://learn.microsoft.com/en-us/azure/architecture/patterns/throttling)
