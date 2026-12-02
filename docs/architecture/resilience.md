---
title: Resilience khi gọi ra ngoài
---

# Resilience khi gọi ra ngoài

PayoutHub gửi lệnh chuyển tiền sang FakeBank. Mạng có thể trả lỗi ngay, chậm, hoặc mất response sau khi phía ngân hàng đã nhận lệnh. Resilience là cách đặt giới hạn chờ, thử lại có điều kiện và cô lập phần lỗi để các chức năng khác còn chạy. FakeBank trong repo hiện là khung API. Các endpoint, độ trễ, lỗi ngẫu nhiên và hợp đồng tra cứu trong bài là giả định cho lab. Đọc cùng [cascading failure](/architecture/microservices#cascading-failure) và [idempotency](/aspnet-core/rest-api#idempotency).

## Bản đồ chủ đề {#topic-map}

<div class="fig">
<svg viewBox="0 0 450 416" style="min-width:0; max-width:540px; margin-inline:auto" role="group" aria-label="Đường gọi từ PayoutHub qua các chốt đến FakeBank, với nhánh đối soát khi kết quả chưa rõ.">
  <defs><marker id="bankArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs>
  <path class="lnAcc" d="M109 47 V361" marker-end="url(#bankArrow)"/>
  <path class="lnAcc dash" d="M203 236 H239 Q260 236 260 261" marker-end="url(#bankArrow)"/>
  <a :href="$withBase('/architecture/resilience#problem')" style="text-decoration:none" aria-label="PayoutHub gọi FakeBank">
    <rect class="boxAcc" x="31" y="8" width="156" height="39" rx="8"/>
    <text x="109" y="33" font-size="17" text-anchor="middle" font-weight="700">PayoutHub</text>
  </a>
  <a :href="$withBase('/architecture/resilience#bulkhead')" style="text-decoration:none" aria-label="Bulkhead">
    <rect class="box" x="22" y="66" width="174" height="53" rx="8"/>
    <path class="lnAcc" d="M35 82 h11 m-11 10 h11 m-11 10 h11 m5 -22 v25"/>
    <text x="66" y="99" font-size="16" font-weight="700">Bulkhead</text>
  </a>
  <a :href="$withBase('/architecture/resilience#timeout')" style="text-decoration:none" aria-label="Timeout">
    <rect class="box" x="22" y="132" width="174" height="53" rx="8"/>
    <circle class="lnAcc" cx="44" cy="159" r="11"/><path class="lnAcc" d="M44 152 v8 h6"/>
    <text x="66" y="155" font-size="16" font-weight="700">Timeout</text>
    <text class="badT" x="66" y="175" font-size="12">Tiền đã đi chưa?</text>
  </a>
  <a :href="$withBase('/architecture/resilience#retry')" style="text-decoration:none" aria-label="Retry và idempotency">
    <rect class="box" x="22" y="198" width="174" height="53" rx="8"/>
    <path class="lnAcc" d="M51 217 a10 10 0 1 0 1 11 m0 -12 v8 h-8"/>
    <text x="66" y="220" font-size="16" font-weight="700">Retry</text>
    <text class="badT" x="66" y="240" font-size="12">POST có thể trùng</text>
  </a>
  <a :href="$withBase('/architecture/resilience#circuit-breaker')" style="text-decoration:none" aria-label="Circuit breaker">
    <rect class="box" x="22" y="264" width="174" height="53" rx="8"/>
    <path class="lnAcc" d="M33 294 h9 l12 -13 m1 13 h7"/>
    <text x="69" y="287" font-size="15" font-weight="700">Circuit breaker</text>
    <text class="badT" x="69" y="306" font-size="12">Thiếu mẫu vẫn đóng</text>
  </a>
  <a :href="$withBase('/architecture/resilience#pipeline')" style="text-decoration:none" aria-label="Thứ tự pipeline">
    <path class="lnAcc" d="M274 80 h-22 v122 h22"/>
    <text x="287" y="122" font-size="16" font-weight="700">Thứ tự pipeline</text>
    <text x="287" y="145" font-size="13">Budget cả request</text>
    <text x="287" y="168" font-size="13">Budget mỗi lần gọi</text>
  </a>
  <a :href="$withBase('/architecture/resilience#configuration')" style="text-decoration:none" aria-label="Đăng ký client FakeBank">
    <path class="lnAcc" d="M280 183 l-7 7 7 7 m20 -14 l7 7 -7 7"/>
    <text x="315" y="196" font-size="14">Cấu hình client</text>
  </a>
  <a :href="$withBase('/architecture/resilience#fallback')" style="text-decoration:none" aria-label="Fallback">
    <rect class="boxBad" x="239" y="265" width="193" height="53" rx="8"/>
    <text x="335" y="287" text-anchor="middle" font-size="16" font-weight="700">Fallback</text>
    <text class="badT" x="335" y="307" text-anchor="middle" font-size="12">Chờ xác minh</text>
  </a>
  <a :href="$withBase('/architecture/resilience#trade-offs')" style="text-decoration:none" aria-label="Chọn theo nghiệp vụ">
    <path class="ln" d="M245 363 h24 m-12 -12 v24 m18 -12 h16"/>
    <text x="303" y="368" font-size="14">Chọn theo nghiệp vụ</text>
  </a>
  <rect class="boxAcc" x="33" y="364" width="152" height="39" rx="8"/>
  <text x="109" y="389" font-size="17" text-anchor="middle" font-weight="700">FakeBank</text>
</svg>
<p class="fig-caption">Timeout có hai phạm vi. Xem vị trí chính xác trong pipeline ở mục 7.</p>
</div>

## 1. Mất response thì payout đang ở đâu? {#problem}

**Khi caller mất response, trạng thái của lệnh ở phía bên kia có thể đã đổi.** Trong lab, payout 42 vừa được worker gửi sang FakeBank. Server có thể đã ghi nhận lệnh trước khi kết nối đứt.

```mermaid
sequenceDiagram
    participant W as Worker
    participant B as FakeBank
    W->>B: Gửi lệnh payout 42
    B->>B: Ghi nhận lệnh
    B--xW: Mất response
    Note over W: Kết quả chưa rõ
```

- Nếu sự cố chỉ kéo dài ngắn, lần đọc trạng thái tiếp theo có thể thành công.
- Nếu FakeBank chậm kéo dài, số lệnh đang chờ tăng. Worker vẫn giữ công việc đang xử lý và tài nguyên liên quan ngay cả khi dùng async. Xem [cascading failure](/architecture/microservices#cascading-failure).
- Với lệnh chuyển tiền, kết quả chưa rõ cần đối soát theo mã tham chiếu (nhận định cho ví dụ). Xem [tránh trả tiền hai lần](/system-design/framework#double-payout).

## 2. Timeout trước tiên {#timeout-retry}

**Chặn thời gian chờ trước khi thêm retry, vì nhiều lần thử có thể cộng dồn vượt thời gian nghiệp vụ chịu được.**

### Giới hạn cả lần thử lẫn cả lời gọi {#timeout}

**Attempt timeout cắt một lần thử. Total timeout giới hạn tất cả lần thử và thời gian backoff nằm trong nó.** Giả sử worker cần hoàn tất phần chờ HTTP trong 5 giây. Mỗi attempt có giới hạn 2 giây.

```mermaid
sequenceDiagram
    participant W as Worker
    participant B as FakeBank
    W->>B: GET trạng thái, lần 1
    Note over W,B: Tối đa 2 giây mỗi attempt
    B--xW: Attempt timeout
    Note over W: Backoff trước lần 2
    W->>B: GET trạng thái, lần 2
    B-->>W: Đã ghi nhận
```

- Hai lần chờ có thể dùng đến `2 + 2 = 4` giây. Khoảng còn lại trong budget giả định là `5 - 4 = 1` giây cho backoff và chi phí phát sinh.
- Cancellation ở caller giới hạn thời gian caller chờ. FakeBank có thể vẫn xử lý một request đã tới nơi, nên timeout của lệnh ghi mang nghĩa **chưa rõ kết quả**.
- Giữ timeout theo thời gian caller chấp nhận và latency đo được. Nếu người dùng không cần kết quả ngay, để worker xử lý ngoài HTTP request (nhận định).

### Retry khi thao tác gửi lại an toàn {#retry}

**Retry chỉ đáng chạy nếu lỗi có thể qua đi và lần gửi lại giữ đúng hiệu ứng nghiệp vụ.**

```mermaid
flowchart LR
    E["Lỗi từ FakeBank"] --> T{"Có thể hồi phục?"}
    T -->|Có| I{"Gửi lại an toàn?"}
    T -->|Không| F["Trả lỗi"]
    I -->|Có| R["Backoff + jitter<br/>Thử lại trong budget"]
    I -->|Chưa rõ| Q["Đối soát mã lệnh"]
```

- Exponential backoff giãn các lần thử dần. Jitter làm các worker lệch nhịp, giảm việc cùng thử lại một lúc. Với `429`, tôn trọng `Retry-After` nếu dependency trả và ngân sách còn đủ. Handler HTTP chuẩn có cơ chế đọc header này khi bật `ShouldRetryAfterHeader`, mặc định bật ở API được mô tả.
- `GET` tra trạng thái có thể retry nếu endpoint giữ ngữ nghĩa đọc. `POST` chuyển tiền chỉ retry nếu hợp đồng phía nhận bảo đảm khử trùng và worker dùng lại **cùng** idempotency key cho cùng lệnh. Đặt header ở client chỉ có tác dụng khi server thực thi hợp đồng đó.
- Nếu hết budget hoặc lỗi không tạm thời, dừng. Với trạng thái chưa rõ của lệnh ghi, đi [đối soát](#fallback). [Idempotency](/aspnet-core/rest-api#idempotency) giải thích hợp đồng phía nhận.

## 3. Circuit breaker {#circuit-breaker}

**Khi đủ mẫu cho thấy FakeBank đang lỗi, breaker ngắt lời gọi mới để worker không lặp lại các lần chờ vô ích.**

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: Đủ mẫu và chạm ngưỡng lỗi
    Open --> HalfOpen: Hết thời gian ngắt và có request mới
    HalfOpen --> Closed: Probe thành công
    HalfOpen --> Open: Probe thất bại
```

- **Closed** cho lời gọi đi qua và ghi nhận kết quả được cấu hình. **Open** chặn sớm, Polly trả `BrokenCircuitException` khi từ chối gọi. **Half-open** thăm dò bằng lời gọi giới hạn khi đã hết thời gian ngắt.
- Breaker của standard handler đứng trong retry, nên nó quan sát mỗi attempt được chuyển xuống. Vì break theo cửa sổ lấy mẫu và minimum throughput, một integration ít traffic có thể chưa đủ mẫu dù tỷ lệ lỗi cao.
- Retry hướng tới sự cố ngắn. Breaker hướng tới một chuỗi lỗi đủ lâu để bỏ qua các lời gọi mới. Standard retry mặc định không xử lý `BrokenCircuitException`.

## 4. Bulkhead giữ chỗ cho phần còn khoẻ {#bulkhead}

**Đặt giới hạn riêng cho FakeBank để lệnh chậm chỉ giữ tài nguyên trong phần dành cho nó.**

```mermaid
flowchart LR
    W["PayoutHub"] --> B["Budget riêng cho FakeBank"]
    W --> L["Budget riêng cho tra cứu"]
    B --> S["FakeBank chậm"]
    L --> D["Tra cứu vẫn chạy"]
```

- Trong standard handler, limiter giữ permit theo request logic trong khi request đó có thể retry. Dedicated handler giới hạn số lời gọi đồng thời của luồng FakeBank trên mỗi pipeline instance.
- Với queue limit 0, khi hết permit thì từ chối ngay. Queue dài tiêu thêm thời gian trước cả total timeout của standard handler vì limiter đứng ngoài. Đây là giới hạn đồng thời, không phải quota requests/giây.
- Nếu worker và luồng tra cứu vẫn chia chung tài nguyên khác như DB, limiter HTTP chỉ cô lập phần gọi HTTP. Muốn cô lập tiếp, cân nhắc queue hoặc pool riêng cho phần thực sự bị tranh (nhận định).

## 5. Fallback giữ đúng trạng thái nghiệp vụ {#fallback}

**Fallback chỉ hữu ích khi kết quả thay thế vẫn nói đúng điều hệ thống biết.**

```mermaid
flowchart LR
    F["Timeout lệnh ghi<br/>Kết quả chưa rõ"] --> P["Lưu chờ xác minh"]
    P --> Q["Tra theo mã tham chiếu"]
    Q -->|Đã xác nhận| C["Cập nhật theo kết quả thật"]
    Q -->|Chưa rõ| P
```

- Với đọc trạng thái, có thể hiển thị bản đã biết gần nhất kèm thời điểm quan sát nếu nghiệp vụ cho phép (nhận định).
- Với lệnh chuyển tiền, khi việc gửi có thể đã xảy ra, lưu trạng thái chờ xác minh và tra cứu theo mã tham chiếu nếu hợp đồng hỗ trợ. Nếu chưa có đường tra cứu thì đưa vào quy trình đối soát nghiệp vụ (nhận định).
- Có thể đặt Polly fallback ở ngoài phần retry khi nó trả kết quả thay thế đúng kiểu và đúng nghĩa. Với payout, xử lý trạng thái ở layer nghiệp vụ vì HTTP handler không sở hữu quyết định cập nhật payout (nhận định).

## 6. Ví dụ đăng ký client FakeBank {#configuration}

**Gắn policy theo client để chế độ retry của FakeBank không lan sang các integration khác.** Dùng `Microsoft.Extensions.Http.Resilience`, dòng package có từ .NET 8. Đoạn sau minh hoạ app .NET 10 với package tương ứng đã cài. Địa chỉ lấy từ cấu hình `FakeBank:BaseUrl`. Các limit trong ví dụ là giả định, gồm 5 giây tổng, 2 giây mỗi attempt và 1 retry.

::: code-group

```csharp [Program.cs]
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Http.Resilience;
using Polly;

builder.Services.AddHttpClient("FakeBank", client =>
    {
        client.BaseAddress = new Uri(builder.Configuration["FakeBank:BaseUrl"]!);
    })
    .AddStandardResilienceHandler(options =>
    {
        options.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(5);
        options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(2);

        options.Retry.MaxRetryAttempts = 1;
        options.Retry.Delay = TimeSpan.FromMilliseconds(250);
        options.Retry.BackoffType = DelayBackoffType.Exponential;
        options.Retry.UseJitter = true;
        options.Retry.DisableForUnsafeHttpMethods();

        options.RateLimiter.DefaultRateLimiterOptions.PermitLimit = 8;
        options.RateLimiter.DefaultRateLimiterOptions.QueueLimit = 0;
    });
```

```csharp [Đoạn trích ở worker]
// factory là IHttpClientFactory được inject vào worker.
using var bank = factory.CreateClient("FakeBank");
using var response = await bank.GetAsync(
    "/transfers/by-reference/payout-42", cancellationToken);
response.EnsureSuccessStatusCode();
```

:::

Endpoint `GET` ở trên là hợp đồng giả định. Đoạn đăng ký chặn retry tự động với `POST`, `PATCH`, `PUT`, `DELETE` và `CONNECT`. Đây là nhóm HTTP unsafe, nghĩa là không có ngữ nghĩa chỉ đọc. Ví dụ `PUT` có thể idempotent và vẫn nằm trong nhóm này. Xem [IHttpClientFactory](/aspnet-core/questions#httpclientfactory).

## 7. Thứ tự pipeline nào? {#pipeline}

**Từ ngoài vào trong là phạm vi bao ngày càng hẹp.** Với một `AddStandardResilienceHandler`, pipeline đi qua các lớp sau.

```mermaid
flowchart TB
    L["Limiter<br/>1.000 permit, queue 0"] --> T["Total timeout<br/>30 giây"]
    T --> R["Retry<br/>Tối đa 3 lần thử lại"]
    R --> B["Circuit breaker<br/>Mẫu của từng attempt"]
    B --> A["Attempt timeout<br/>10 giây"]
    A --> H["HTTP transport"]
```

- Mặc định retry dùng exponential với delay cơ sở 2 giây và jitter bật. Ba retry là tối đa bốn attempts tính cả lần đầu. Theo mặc định handler xét mọi HTTP method.
- Breaker mặc định dùng tỷ lệ lỗi 10%, tối thiểu 100 lượt trong cửa sổ 30 giây, ngắt 5 giây. Cả retry và breaker mặc định xét `408`, `429`, `5xx`, `HttpRequestException` và `TimeoutRejectedException`.
- Vì retry bọc breaker và attempt timeout, nó có thể chạy lại một attempt theo budget tổng. Fallback nghiệp vụ ở ngoài pipeline và cần giữ tín hiệu caller cancellation. Tránh chồng hai resilience handler cho cùng client.

## 8. Biến thể và trade-off {#trade-offs}

**Cấu hình theo loại lỗi và trạng thái nghiệp vụ mà caller có thể trả.**

- Lỗi business rõ ràng, ví dụ beneficiary không hợp lệ, xử lý kết quả đó ngay. Retry giống hệt chỉ thêm tải.
- Tách budget gửi lệnh và tra cứu nếu cả hai tranh cùng permit và tra cứu cần được ưu tiên (nhận định). Đo số attempt mỗi lệnh, latency, số lần hết permit và số payout chờ đối soát.
- Nếu bước gọi ra ngoài được xử lý bền vững qua queue, tránh retry dài cả ở HTTP lẫn worker. Nếu mỗi tầng đều thử lại, số attempt nhân nhau. Đặt phần thử dài hạn ở worker (nhận định).

## Câu hỏi phỏng vấn {#interview}

### Timeout sau POST chuyển tiền thì có gửi lại không? {#retry-transfer}

::: tip Trả lời nhanh
Timeout chỉ nói caller chưa nhận kết quả. [Retry](#retry) cùng key khi phía ngân hàng bảo đảm idempotency. Khi chưa có hợp đồng đó, tra theo mã lệnh hoặc đối soát.
:::

::: details Câu trả lời mẫu (English)
- A timeout leaves the transfer outcome unknown.
- Retry only when the bank deduplicates the same operation key.
- Reconcile the original transfer reference when uncertain.
:::

::: warning Bẫy & follow-up
Retry mặc định của standard handler bao gồm `POST`. Kiểm cấu hình trước khi nối vào luồng tiền.
:::

### Vì sao đã retry còn cần circuit breaker? {#retry-and-breaker}

::: tip Trả lời nhanh
Retry chờ lỗi tạm qua. [Breaker](#circuit-breaker) ngắt lời gọi mới khi chuỗi lỗi đã đủ mẫu và chạm ngưỡng để bảo vệ caller.
:::

::: details Câu trả lời mẫu (English)
- Retry addresses transient faults within a budget.
- Open circuits fail fast; half-open calls probe recovery.
- A low-volume client may never reach minimum throughput.
:::

::: warning Bẫy & follow-up
Dưới minimum throughput, nhiều lỗi liên tiếp chưa chắc mở breaker.
:::

### Vì sao cần cả total timeout và attempt timeout? {#two-timeouts}

::: tip Trả lời nhanh
[Attempt timeout](#timeout) chặn mỗi lần thử. Total timeout chặn cả chuỗi thử và các khoảng đợi bên trong. Xem [thứ tự](#pipeline).
:::

::: details Câu trả lời mẫu (English)
- Bound each network attempt.
- Include retries and delays in an overall budget.
- Apply a separate concurrency limit to protect capacity.
:::

::: warning Bẫy & follow-up
Standard handler đặt limiter ngoài total timeout. Nếu tăng queue limit, cần tính cả thời gian xếp hàng trong budget của caller.
:::

## Tự kiểm tra {#self-check}

- Nếu FakeBank đã nhận payout 42 rồi mất response, vì sao timeout dài hơn vẫn không giải quyết được việc gửi trùng?
- Nếu breaker cần tối thiểu 100 lượt trong cửa sổ nhưng chỉ có 20 lượt, vì sao lỗi cả 20 chưa đủ để mở?
- Nếu queue của limiter được bật, vì sao chỉ đo total timeout của handler chưa đủ để biết thời gian chờ cuối cùng?
- Nếu cả worker và HTTP handler đều thử lại ba lần, số lần gọi tối đa là bao nhiêu? Giả sử mỗi lần worker chạy lại đều dùng hết bốn HTTP attempts, kết quả là `4 × 4 = 16`.

## Nguồn {#sources}

- [Build resilient HTTP apps](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience) và [ShouldRetryAfterHeader](https://github.com/dotnet/dotnet-api-docs/blob/main/xml/Microsoft.Extensions.Http.Resilience/HttpRetryStrategyOptions.xml) và [giới thiệu package .NET 8](https://devblogs.microsoft.com/dotnet/building-resilient-cloud-services-with-dotnet-8/) mô tả pipeline, mặc định và xử lý `Retry-After`.
- [Polly Retry](https://www.pollydocs.org/strategies/retry.html), [Circuit Breaker](https://www.pollydocs.org/strategies/circuit-breaker.html) và [Fallback](https://www.pollydocs.org/strategies/fallback.html) mô tả cách các strategy chạy.
- [Azure Retry](https://learn.microsoft.com/en-us/azure/architecture/patterns/retry), [Circuit Breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) và [Bulkhead](https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead) giải thích chọn pattern theo dạng lỗi và mức cô lập cần thiết.
