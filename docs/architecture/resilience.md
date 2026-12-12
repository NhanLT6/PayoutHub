---
title: Resilience khi gọi ra ngoài
---

# Resilience khi gọi ra ngoài

PayoutHub gửi payout 42 sang FakeBank (bank giả lập trong repo). Theo một lệnh qua sáu bậc để thấy mỗi thay đổi giải quyết lỗi nào và để lại rủi ro gì. Đọc cùng [cascading failure](/architecture/microservices#cascading-failure).

## Bản đồ chủ đề: các lớp resilience quanh lời gọi FakeBank {#topic-map}

**Lời gọi từ worker tới FakeBank đi qua các lớp bọc đồng tâm, từ ngoài vào trong: bulkhead (giữ số vé vào cửa), timeout tổng, retry, circuit breaker, rồi timeout cho từng lượt; kết quả chưa rõ thì rẽ sang đối soát theo cùng mã lệnh.** Ba bẫy đánh dấu đỏ: timeout tổng vẫn có thể mất response, retry có thể gửi POST trùng, và breaker không mở khi thiếu mẫu.

<div class="fig">
<svg viewBox="0 0 464 377" style="min-width:0; max-width:560px; margin-inline:auto" role="group" aria-label="Request từ worker đi qua các lớp bọc đồng tâm đến FakeBank. Kết quả chưa rõ rẽ sang đối soát.">
  <defs>
    <marker id="bankOut" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker>
    <marker id="bankBack" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker>
  </defs>
  <a :href="$withBase('/architecture/resilience#problem')" style="text-decoration:none" aria-label="Worker gửi payout 42">
    <rect class="boxAcc" x="66" y="8" width="192" height="36" rx="7"/>
    <text x="162" y="31" font-size="16" font-weight="700" text-anchor="middle">Worker · payout 42</text>
  </a>
  <a :href="$withBase('/architecture/resilience#bulkhead')" style="text-decoration:none" aria-label="Bulkhead giữ số vé vào cửa">
    <rect class="lnAcc" x="18" y="61" width="288" height="304" rx="16"/>
    <text x="32" y="82" font-size="15" font-weight="700">Bulkhead</text>
    <path class="lnAcc" d="M111 73 h13 m-13 7 h13 m3 -10 v13"/>
  </a>
  <a :href="$withBase('/architecture/resilience#timeout-retry')" style="text-decoration:none" aria-label="Timeout tổng giới hạn cả chuỗi retry">
    <rect class="lnAcc" x="36" y="101" width="252" height="244" rx="14"/>
    <text x="49" y="124" font-size="14" font-weight="700">Timeout tổng</text>
    <text x="180" y="123" class="badT" font-size="12">Mất response</text>
  </a>
  <a :href="$withBase('/architecture/resilience#retry')" style="text-decoration:none" aria-label="Retry với backoff và jitter">
    <rect class="lnAcc" x="54" y="141" width="216" height="184" rx="12"/>
    <text x="68" y="164" font-size="14" font-weight="700">Retry</text>
    <text x="180" y="164" class="badT" font-size="12">POST trùng</text>
  </a>
  <a :href="$withBase('/architecture/resilience#circuit-breaker')" style="text-decoration:none" aria-label="Breaker mở khi đủ mẫu và chạm ngưỡng">
    <rect class="lnAcc" x="72" y="181" width="180" height="124" rx="10"/>
    <text x="84" y="202" font-size="14" font-weight="700">Breaker</text>
    <text x="175" y="202" class="badT" font-size="12">Thiếu mẫu</text>
  </a>
  <a :href="$withBase('/architecture/resilience#timeout')" style="text-decoration:none" aria-label="Timeout riêng cho mỗi attempt">
    <rect class="lnAcc" x="90" y="218" width="144" height="72" rx="8"/>
    <text x="148" y="240" text-anchor="end" font-size="12" font-weight="700">Từng lượt</text>
  </a>
  <rect class="boxAcc" x="111" y="253" width="102" height="25" rx="6"/>
  <text x="162" y="271" font-size="14" font-weight="700" text-anchor="middle">FakeBank</text>
  <path class="lnAcc" d="M162 44 V61 M162 61 V101 M162 101 V141 M162 141 V181 M162 181 V218 M162 218 V253" marker-end="url(#bankOut)"/>
  <path class="lnBad dash" d="M288 223 H306 M306 223 H326" marker-end="url(#bankBack)"/>
  <a :href="$withBase('/architecture/resilience#fallback')" style="text-decoration:none" aria-label="Idempotency và đối soát theo mã lệnh">
    <rect class="boxBad" x="326" y="198" width="128" height="50" rx="8"/>
    <text x="390" y="220" font-size="15" font-weight="700" text-anchor="middle">Đối soát</text>
    <text x="390" y="238" font-size="12" text-anchor="middle">Cùng mã lệnh</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- What resilience strategies do you put around an outbound HTTP call?
- Gọi API bên ngoài thì cần những lớp resilience nào?
- In what order are bulkhead, timeout, retry and circuit breaker applied?
- Retry, circuit breaker, bulkhead, timeout lồng nhau theo thứ tự nào?
:::

## 1. Payout 42 bị trả tiền hai lần {#problem}

**FakeBank đã chuyển payout 42 nhưng mất response. Worker tưởng lần gửi thất bại, gửi lại thành một lệnh mới, và payout 42 bị trả hai lần.** Đây là tình huống lab với một bank chưa khử trùng theo mã lệnh.

```mermaid
sequenceDiagram
    participant W as Worker
    participant B as FakeBank
    W->>B: Gửi payout 42
    B->>B: Chuyển tiền lần 1
    B--xW: Mất response
    W->>B: Gửi lại thành lệnh mới
    B->>B: Chuyển tiền lần 2
```

**Bậc 1 · Chưa đặt giới hạn.** `HttpClient.Timeout` mặc định 100 giây. Nếu bank chậm, worker giữ lượt xử lý và tài nguyên kết nối trong lúc đợi. Code đồng bộ còn có thể giữ thread, còn `await` nhả thread lúc chờ I/O. Xem [cascading failure](/architecture/microservices#cascading-failure).

::: details Câu hỏi thường gặp
- How can a lost response cause a double payment?
- Vì sao mất response lại làm payout bị trả hai lần?
- What is the default HttpClient timeout?
- `HttpClient.Timeout` mặc định là bao nhiêu, chờ lâu thì tốn gì?
:::

## 2. Timeout: cắt lần gọi bị treo {#timeout-retry}

**Timeout trả lại lượt xử lý cho worker sớm hơn. FakeBank vẫn có thể đã chuyển tiền trước khi caller ngừng chờ.**

::: details Câu hỏi thường gặp
- Why add a timeout to an outbound call?
- Đặt timeout cho lời gọi ra ngoài để làm gì?
- Does a timeout mean the bank did not transfer the money?
- Timeout rồi thì bank đã chuyển tiền hay chưa?
:::

### Hai đồng hồ: attempt timeout và total timeout {#timeout}

**Attempt timeout chặn từng lần gọi, total timeout bao cả lần thử lại và khoảng đợi.** Giả định 5 giây tổng, 2 giây mỗi lần. Hai lần hết timeout dùng `2 + 2 = 4` giây, còn `5 - 4 = 1` giây cho thời gian đợi và chi phí phát sinh. Truyền cancellation token của caller để dừng cả phần xử lý response ngoài handler.

::: details Câu hỏi thường gặp
- What is the difference between attempt timeout and total timeout?
- Attempt timeout khác total timeout thế nào?
- How do you budget timeouts when retries are involved?
- Có retry thì chia thời gian timeout ra sao?
:::

## 3. Retry: thử lại khi đường truyền chập chờn {#retry}

**Retry gọi lại sau lỗi tạm thời. Với POST chuyển tiền, lần gọi lại phá đúng luật mà payout 42 cần giữ.** Thử lại lệnh đọc trạng thái giữ ngữ nghĩa đọc. Standard handler mặc định xét **mọi HTTP method**, bao gồm POST.

- **Exponential backoff** kéo dài dần khoảng đợi. **Jitter** thêm độ lệch ngẫu nhiên để các worker không thử lại cùng lúc.
- Khi nhận `429`, dùng `Retry-After` nếu còn budget. Handler đọc header này khi `ShouldRetryAfterHeader` bật, mặc định là bật.
- Dừng khi hết budget hoặc gặp lỗi nghiệp vụ rõ ràng, chẳng hạn tài khoản nhận không hợp lệ.

::: details Câu hỏi thường gặp
- Should you retry a POST request?
- Có nên retry request POST chuyển tiền không?
- What are exponential backoff and jitter?
- Exponential backoff và jitter là gì?
- Nhận `429` thì retry thế nào?
:::

## 4. Idempotency key và fallback: gửi lại cùng mã, đối soát khi chưa rõ {#fallback}

**Một idempotency key định danh cùng một lệnh. Chỉ retry POST nếu bank cam kết khử trùng theo key đó.**

```mermaid
sequenceDiagram
    participant W as Worker
    participant B as FakeBank có khử trùng
    W->>B: POST với key payout-42
    B->>B: Ghi nhận lệnh
    B--xW: Mất response
    W->>B: Gửi lại cùng key payout-42
    B-->>W: Kết quả của lệnh cũ
```

- Chưa có hợp đồng khử trùng thì giữ **chờ xác minh** và tra trạng thái bằng mã tham chiếu khi bank hỗ trợ. Chuyển sang đối soát thủ công khi thiếu kênh tra cứu (nhận định).
- **Fallback** là kết quả thay thế khi lần gọi không hoàn tất. Trạng thái “chờ xác minh” phản ánh đúng điều worker biết.
- Khử trùng bảo vệ tiền. Khi bank sập hẳn, mỗi lần retry vẫn tốn tài nguyên. Xem [Idempotency](/aspnet-core/rest-api#idempotency).

::: details Câu hỏi thường gặp
- How does an idempotency key make retries safe?
- Idempotency key giúp retry an toàn thế nào?
- What do you do when the outcome of a payment call is unknown?
- Không biết lệnh chuyển tiền đã thành công chưa thì xử lý sao?
- Fallback là gì trong resilience?
:::

## 5. Circuit breaker: ngắt đường gọi khi bank sập {#circuit-breaker}

**Circuit breaker nhìn một cửa sổ kết quả. Khi đã đủ mẫu và chạm ngưỡng lỗi, nó chặn các lời gọi mới.**

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: Đủ mẫu và chạm ngưỡng lỗi
    Open --> HalfOpen: Hết thời gian ngắt và có request mới
    HalfOpen --> Closed: Lần thăm dò thành công
    HalfOpen --> Open: Lần thăm dò thất bại
```

**Closed** cho qua. **Open** từ chối ngay bằng `BrokenCircuitException`. **Half-open** cho một *probe*, tức lần gọi thăm dò. Standard retry mặc định bỏ qua lỗi circuit đang mở. Nếu bank chỉ chậm rải rác và chưa đủ mẫu, breaker vẫn cho các lời gọi tới.

::: details Câu hỏi thường gặp
- How does a circuit breaker work?
- Circuit breaker hoạt động thế nào?
- What are the closed, open and half-open states?
- Trạng thái closed, open, half-open nghĩa là gì?
- Vì sao lỗi liên tục mà breaker vẫn chưa mở?
:::

## 6. Bulkhead: giữ chỗ cho luồng tra cứu {#bulkhead}

**Bulkhead tách phần tài nguyên dành cho từng luồng. Khi gửi tiền chậm, luồng tra cứu vẫn có chỗ chạy nếu mỗi luồng có giới hạn riêng.** Một *permit* là một vé vào cửa. Cấu hình hàng chờ bằng 0 để từ chối ngay khi hết vé. Đăng ký client khác cho luồng cần giới hạn độc lập. Nếu cả hai vẫn dùng chung DB, giới hạn HTTP chỉ bảo vệ phần gọi HTTP.

::: details Câu hỏi thường gặp
- What is the bulkhead pattern?
- Bulkhead pattern là gì?
- How do you stop a slow payment flow from starving other calls?
- Luồng gửi tiền chậm thì làm sao luồng tra cứu vẫn chạy?
:::

### Đăng ký FakeBank với standard resilience handler {#configuration}

**Cấu hình trên client có tên để các integration khác chọn giới hạn riêng.** Dùng package `Microsoft.Extensions.Http.Resilience`, ra cùng .NET 8. Ví dụ dùng bản 10.0.0. Budget 5 giây, mỗi attempt 2 giây, một retry và tám vé là cấu hình giả định.

```csharp [Program.cs]
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Http.Resilience;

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
        options.Retry.DisableForUnsafeHttpMethods();
        options.RateLimiter.DefaultRateLimiterOptions.PermitLimit = 8;
        options.RateLimiter.DefaultRateLimiterOptions.QueueLimit = 0;
    });
```

Worker lấy client bằng `factory.CreateClient("FakeBank")`. `DisableForUnsafeHttpMethods` chặn retry cho POST, PATCH, PUT, DELETE và CONNECT. “Unsafe” chỉ việc method có thể thay đổi dữ liệu. PUT vẫn có thể idempotent. Xem [IHttpClientFactory](/aspnet-core/questions#httpclientfactory).

::: details Câu hỏi thường gặp
- How do you configure AddStandardResilienceHandler?
- Cấu hình `AddStandardResilienceHandler` cho một named client thế nào?
- How do you disable retries for POST in the standard handler?
- Tắt retry cho POST bằng cách nào?
:::

### Thứ tự pipeline và giá trị mặc định của standard handler {#pipeline}

**Lớp ngoài quản cả lời gọi, lớp trong nhìn từng attempt.** Thứ tự của standard handler là **limiter → total timeout → retry → breaker → attempt timeout**.

- Limiter mặc định có **1.000 vé**, hàng chờ **0**. Nó giữ vé qua cả chuỗi retry. Nếu bật hàng chờ, thời gian xếp hàng nằm ngoài total timeout mặc định **30 giây**.
- Retry dùng exponential backoff, delay cơ sở **2 giây**, jitter bật, tối đa **3 retry**. Attempt timeout mặc định **10 giây**.
- Breaker quan sát từng attempt. Mặc định cần **100 lượt** trong **30 giây**, tỷ lệ lỗi **10%**, rồi ngắt **5 giây**. Retry và breaker mặc định xét HTTP 408, 429, 5xx, `HttpRequestException` và `TimeoutRejectedException`.

::: details Câu hỏi thường gặp
- What is the order of strategies in the standard resilience handler?
- Standard resilience handler xếp các strategy theo thứ tự nào?
- What are the default retry and circuit breaker settings?
- Mặc định retry, breaker, timeout của standard handler là bao nhiêu?
:::

## 7. Trade-off khi thêm lớp resilience {#trade-offs}

**Thêm lớp bảo vệ khi sự cố còn lại đủ lớn để trả chi phí vận hành.** Nếu luồng ít tải và timeout đã giữ được budget, đo trước khi tách thêm giới hạn (nhận định). Nếu worker có retry riêng, để ý số lần gọi nhân lên. Giả định cả worker và handler đều cho ba retry, trần là `4 × 4 = 16` lần gọi.

::: details Câu hỏi thường gặp
- When is a resilience layer not worth adding?
- Khi nào không cần thêm lớp resilience?
- What happens when the worker and the HTTP handler both retry?
- Worker và handler cùng retry thì số lần gọi nhân lên thế nào?
:::

## Câu hỏi phỏng vấn về resilience {#interview}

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

::: details Câu hỏi thường gặp
- Would you retry a payment POST after a timeout?
- Timeout sau POST chuyển tiền thì có gửi lại không?
- How do you handle an unknown outcome of a money transfer?
- Gọi chuyển tiền bị timeout thì xử lý thế nào?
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

::: details Câu hỏi thường gặp
- Why do you need a circuit breaker if you already retry?
- Đã có retry sao còn cần circuit breaker?
- What is the difference between retry and circuit breaker?
- Retry và circuit breaker khác nhau thế nào?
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

::: details Câu hỏi thường gặp
- Why do you need both a total timeout and an attempt timeout?
- Vì sao cần cả total timeout và attempt timeout?
- Does the total timeout include queueing in the rate limiter?
- Total timeout có tính thời gian xếp hàng ở limiter không?
:::

## Tự kiểm tra: resilience khi gọi ra ngoài {#self-check}

**Bốn câu kiểm tra lại timeout, breaker, limiter và retry nhân lên trên ví dụ payout 42.**

1. Nếu FakeBank đã nhận payout 42 rồi mất response, vì sao timeout dài hơn vẫn không giải quyết được việc gửi trùng?

   ::: details Đáp án
   Timeout chỉ quyết định caller chờ bao lâu; FakeBank vẫn có thể đã chuyển tiền trước khi caller ngừng chờ, và lần gửi lại vẫn là lệnh mới. Chống trùng cần idempotency key hoặc tra trạng thái, đối soát. Xem [Cắt lần gọi bị treo](#timeout-retry) và [Gửi lại cùng mã](#fallback).
   :::

2. Nếu breaker cần tối thiểu 100 lượt trong cửa sổ nhưng chỉ có 20 lượt, vì sao lỗi cả 20 chưa đủ để mở?

   ::: details Đáp án
   Breaker chỉ mở khi đã đủ mẫu và chạm ngưỡng lỗi; 20 lượt chưa đạt minimum throughput nên tỷ lệ lỗi chưa được xét. Xem [Circuit breaker](#circuit-breaker) và [mặc định](#pipeline).
   :::

3. Nếu queue của limiter được bật, vì sao chỉ đo total timeout của handler chưa đủ để biết thời gian chờ cuối cùng?

   ::: details Đáp án
   Limiter nằm ngoài total timeout, nên thời gian xếp hàng chờ vé không được total timeout tính; caller phải cộng thêm phần đó vào budget. Xem [Thứ tự và mặc định](#pipeline).
   :::

4. Nếu cả worker và HTTP handler đều thử lại ba lần, số lần gọi tối đa là bao nhiêu? Giả sử mỗi lần worker chạy lại đều dùng hết bốn HTTP attempts, kết quả là `4 × 4 = 16`.

   ::: details Đáp án
   Mỗi tầng có 1 lần gọi đầu + 3 retry = 4 lần, hai tầng lồng nhau nên trần là `4 × 4 = 16` lần gọi. Xem [Trade-off](#trade-offs).
   :::

## Nguồn {#sources}

- [Build resilient HTTP apps](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience) và [ShouldRetryAfterHeader](https://github.com/dotnet/dotnet-api-docs/blob/main/xml/Microsoft.Extensions.Http.Resilience/HttpRetryStrategyOptions.xml) và [giới thiệu package .NET 8](https://devblogs.microsoft.com/dotnet/building-resilient-cloud-services-with-dotnet-8/) mô tả pipeline, mặc định và xử lý `Retry-After`.
- [Polly Retry](https://www.pollydocs.org/strategies/retry.html), [Circuit Breaker](https://www.pollydocs.org/strategies/circuit-breaker.html) và [Fallback](https://www.pollydocs.org/strategies/fallback.html) mô tả cách các strategy chạy.
- [Azure Retry](https://learn.microsoft.com/en-us/azure/architecture/patterns/retry), [Circuit Breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) và [Bulkhead](https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead) giải thích chọn pattern theo dạng lỗi và mức cô lập cần thiết.
- [HttpClient.Timeout](https://learn.microsoft.com/en-us/dotnet/api/system.net.http.httpclient.timeout?view=net-10.0) ghi mặc định 100 giây.
