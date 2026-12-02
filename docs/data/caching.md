---
title: Cache trong PayoutHub
---

# Cache trong PayoutHub

Màn hình back-office mở một báo cáo tổng hợp payout, và mỗi lần refresh lại chạy cùng một query. Cache giữ bản sao để lần đọc sau có thể bỏ qua query đó. Bài này đi theo một báo cáo minh hoạ từ một instance đến nhiều instance, rồi xem chuyện gì xảy ra khi bản sao hết hạn hoặc payout vừa được duyệt. Nếu query cơ bản đã chậm, bắt đầu bằng [SQL chậm và index](/data/sql-performance#slow-query).

## Bản đồ chủ đề {#topic-map}

<div class="fig">
<svg viewBox="0 0 460 420" style="min-width:0; max-width:550px; margin-inline:auto" role="group" aria-label="Các instance đọc báo cáo qua cache, về SQL khi miss, và vô hiệu hoá bản sao khi ghi.">
  <defs><marker id="cacheArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs>
  <path class="lnAcc" d="M107 48 V73 M354 48 V73 M107 135 L189 169 M354 135 L268 169 M227 231 V349" marker-end="url(#cacheArrow)"/>
  <a :href="$withBase('/data/caching#problem')" style="text-decoration:none" aria-label="Báo cáo lặp query">
    <rect class="boxAcc" x="94" y="8" width="270" height="39" rx="8"/>
    <path class="lnAcc" d="M110 34 v-12 h5 v12 m5 0 v-18 h5 v18 m5 0 v-9 h5 v9"/>
    <text x="246" y="33" font-size="17" font-weight="700" text-anchor="middle">Refresh báo cáo tuần</text>
  </a>
  <a :href="$withBase('/data/caching#cache-layers')" style="text-decoration:none" aria-label="RAM từng instance và cache chung">
    <rect class="box" x="29" y="76" width="156" height="58" rx="8"/><rect class="box" x="276" y="76" width="156" height="58" rx="8"/>
    <rect class="boxAcc" x="44" y="90" width="28" height="25" rx="4"/><rect class="boxAcc" x="291" y="90" width="28" height="25" rx="4"/>
    <text x="86" y="101" font-size="15" font-weight="700">Instance A</text><text x="333" y="101" font-size="15" font-weight="700">Instance B</text>
    <text x="86" y="120" class="badT" font-size="12">RAM riêng</text><text x="333" y="120" class="badT" font-size="12">RAM riêng</text>
  </a>
  <a :href="$withBase('/data/caching#cache-aside')" style="text-decoration:none" aria-label="Cache-aside: hit trả sớm, miss đọc SQL">
    <rect class="boxAcc" x="135" y="165" width="182" height="68" rx="8"/>
    <path class="lnAcc" d="M154 197 h27 m-23 -10 h19 m-19 20 h19"/>
    <text x="196" y="195" font-size="16" font-weight="700">Cache-aside</text>
    <text x="196" y="216" font-size="13">Hit / Miss</text>
  </a>
  <a :href="$withBase('/data/caching#stampede')" style="text-decoration:none" aria-label="Stampede và HybridCache">
    <rect class="box" x="20" y="250" width="188" height="64" rx="8"/>
    <path class="lnAcc" d="M33 266 l20 11 m-20 0 h20 m-20 11 l20 -11 h17" marker-end="url(#cacheArrow)"/>
    <text x="78" y="278" font-size="15" font-weight="700">HybridCache</text>
    <text class="badT" x="36" y="301" font-size="12">Gộp miss trong một instance</text>
  </a>
  <a :href="$withBase('/data/caching#expiration-invalidation')" style="text-decoration:none" aria-label="Expiration và invalidation">
    <rect class="box" x="251" y="250" width="188" height="64" rx="8"/>
    <circle class="lnAcc" cx="273" cy="274" r="10"/><path class="lnAcc" d="M273 267 v8 h6"/>
    <text x="294" y="279" font-size="15" font-weight="700">Hết hạn / xoá</text>
    <text class="badT" x="266" y="301" font-size="12">DB đổi, bản sao còn cũ</text>
  </a>
  <a :href="$withBase('/data/caching#http-caching')" style="text-decoration:none" aria-label="Cache cả HTTP response">
    <path class="ln" d="M40 350 h18 l6 6 v21 H40 z m5 -11 h14 m-14 5 h14"/>
    <text x="73" y="368" font-size="14">Cache HTTP</text>
  </a>
  <a :href="$withBase('/data/caching#trade-offs')" style="text-decoration:none" aria-label="Chọn khi nào bỏ qua cache">
    <rect class="boxOk" x="164" y="348" width="265" height="49" rx="8"/>
    <text x="183" y="369" font-size="16" font-weight="700">SQL Server</text>
    <text x="183" y="387" font-size="13">Đọc gốc khi cần dữ liệu mới nhất</text>
  </a>
</svg>
</div>

## 1. Mỗi lần refresh, cùng một query {#problem}

**Khi nhiều request đọc cùng một bản tổng hợp trong lúc dữ liệu ít thay đổi, mỗi lần tính lại tạo thêm tải DB mà kết quả thường giống nhau.** Giả sử PayoutHub có endpoint báo cáo tuần, trả tổng tiền và số payout theo trạng thái cho một tenant. Giả sử các nhân viên đã được phân quyền xem cùng một báo cáo và màn hình chấp nhận số liệu trễ trong một khoảng ngắn.

```mermaid
sequenceDiagram
    participant U as Màn hình báo cáo
    participant P as PayoutHub
    participant D as SQL Server
    U->>P: Mở báo cáo tuần
    P->>D: Tính tổng theo trạng thái
    D-->>P: Kết quả
    U->>P: Refresh cùng bộ lọc
    P->>D: Lại tính cùng báo cáo
```

Đo latency query và tần suất lặp theo cùng bộ lọc. Nếu đa số key chỉ được đọc một lần, cache ít có cơ hội tạo hit (nhận định).

## 2. Cache-aside: chỉ đọc DB khi miss {#cache-aside}

**App tra cache trước và chỉ tự nạp từ DB khi thiếu key, nên lượt thứ hai có thể dùng kết quả của lượt đầu.**

```mermaid
sequenceDiagram
    participant A as PayoutHub
    participant C as Cache
    participant D as SQL Server
    A->>C: GET tổng hợp tenant và tuần
    alt Hit
        C-->>A: Trả bản sao
    else Miss
        C-->>A: Chưa có
        A->>D: Chạy query tổng hợp
        D-->>A: Kết quả
        A->>C: Lưu bản sao với TTL
    end
```

- **Hit** dùng bản sao còn hạn. **Miss** chạy query gốc, lưu kết quả rồi trả. TTL (time to live) là thời gian bản sao được phép sống theo policy đã chọn.
- Key minh hoạ là `payout-summary:v1:{tenantId}:{week}`. Kiểm quyền trước khi đọc cache. Thêm bộ lọc hoặc phạm vi quyền vào key nếu chúng làm response thay đổi.
- Cache-aside là cách app nạp dữ liệu. Có thể giữ bản sao trong RAM hoặc một cache chia sẻ. SQL Server vẫn là nguồn dữ liệu gốc.

## 3. Một hay nhiều instance? {#cache-layers}

**`IMemoryCache` giữ bản sao trong process, nên mỗi instance có thể hit hoặc miss độc lập. Dùng cache chia sẻ khi muốn cả hai tra cùng key ở một nơi.**

```mermaid
flowchart TB
    A["Instance A"] --> LA["RAM A"]
    B["Instance B"] --> LB["RAM B"]
    A -. Khi dùng cache chung .-> R[("Redis")]
    B -. Khi dùng cache chung .-> R
    R -. Miss thì app query .-> D[("SQL Server")]
```

- Một instance có thể bắt đầu với `IMemoryCache`. Hit tránh gọi mạng, lưu object trong RAM, và entry mất khi process restart.
- Hai instance dùng `IDistributedCache` với Redis thì chia sẻ bản sao qua mạng. App xử lý serialization khi dùng API `IDistributedCache` trực tiếp. Đổi lại cần vận hành cache và tính latency của nó.
- `AddDistributedMemoryCache()` cung cấp API `IDistributedCache` nhưng dữ liệu vẫn nằm trong process. Nó phù hợp với local dev hoặc một instance, chứ không tạo cache chia sẻ giữa các host.

## 4. Key hết hạn, DB bị dội {#stampede}

**Nếu nhiều request cùng thấy cache miss, tất cả có thể tự query DB. Gộp các miss của cùng key trong một instance để một lần nạp phục vụ nhiều caller.**

```mermaid
sequenceDiagram
    participant U as Nhiều request
    participant A as HybridCache trên A
    participant R as Redis nếu có
    participant D as SQL Server
    U->>A: Cùng hỏi báo cáo tuần
    A->>A: RAM miss, gộp theo key
    A->>R: Tra cache chia sẻ
    R-->>A: Miss
    A->>D: Một factory đọc SQL
    D-->>A: Kết quả
    A->>R: Lưu bản sao chung
    A-->>U: Các caller nhận cùng kết quả
```

- `HybridCache` có một tầng cache trong process và dùng `IDistributedCache` làm tầng hai nếu đã đăng ký. Thư viện ra cùng dòng .NET 9 và Microsoft công bố phát hành chính thức tháng 3/2025. Cần thêm package `Microsoft.Extensions.Caching.Hybrid` và đăng ký service.
- `GetOrCreateAsync` gộp caller đồng thời cho cùng key **trong cùng HybridCache instance**. A và B cùng cold miss Redis vẫn có thể mỗi bên chạy một factory. Đây là phạm vi của bảo vệ chống cache stampede.
- Nếu nhiều key hết hạn cùng lúc thì mỗi key vẫn có thể cần một lần nạp. Có thể rải thời điểm hết hạn hoặc làm mới một số key nóng trước hạn nếu DB có đủ chỗ xử lý (nhận định).

### Gắn cache vào lượt đọc {#hybridcache-example}

**Khi cả hai tầng miss, factory đọc SQL. Khi hit, app dùng cùng đoạn gọi mà không chạy factory.** Ví dụ .NET 10 dưới đây dùng hai package `Microsoft.Extensions.Caching.Hybrid` và `Microsoft.Extensions.Caching.StackExchangeRedis`. Cấu hình Redis khi có nhiều instance. Các giá trị 2 phút và 20 giây là giả định theo mức trễ báo cáo chấp nhận.

::: code-group

```csharp [Program.cs]
using Microsoft.Extensions.DependencyInjection;

builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = builder.Configuration.GetConnectionString("Redis")
        ?? throw new InvalidOperationException("Missing Redis connection string.");
});
builder.Services.AddHybridCache();
```

```csharp [Đoạn trích ở endpoint]
using Microsoft.Extensions.Caching.Hybrid;

// cache được inject; tenantId và week đã được kiểm tra và chuẩn hoá.
var summary = await cache.GetOrCreateAsync(
    $"payout-summary:v1:{tenantId}:{week}",
    token => new ValueTask<PayoutSummary>(
        reports.ReadWeeklySummaryAsync(tenantId, week, token)),
    new HybridCacheEntryOptions
    {
        Expiration = TimeSpan.FromMinutes(2),
        LocalCacheExpiration = TimeSpan.FromSeconds(20)
    },
    cancellationToken: ct);
```

:::

`reports.ReadWeeklySummaryAsync` trong ví dụ là query trả `Task<PayoutSummary>`. `Expiration` đặt thời hạn entry ở tầng chia sẻ, còn `LocalCacheExpiration` đặt thời hạn ở RAM của instance. Nếu chỉ cần tầng cục bộ, có thể đăng ký `AddHybridCache()` mà không thêm Redis.

## 5. Khi nào bản sao hết hạn, khi nào xoá? {#expiration-invalidation}

**Hết hạn đặt giới hạn tuổi của bản sao. Invalidation yêu cầu bỏ bản sao khi biết dữ liệu gốc đã đổi.**

### Hạn cố định và hạn trượt {#expiration}

**Absolute expiration đặt mốc tối đa từ lúc lưu. Sliding expiration đếm thời gian không có lượt truy cập.**

```mermaid
flowchart LR
    W["Lưu báo cáo"] --> H["Có lượt đọc"]
    W --> A["Hạn tuyệt đối giữ nguyên"]
    H --> S["Hạn trượt tính lại từ lượt đọc"]
    A --> E["Hết ở mốc đến trước"]
    S --> E
```

Trong `IMemoryCache`, nếu chỉ dùng `SlidingExpiration` thì key nóng có thể không bao giờ hết hạn khi luôn được chạm trong khoảng đó. Đặt thêm hạn tuyệt đối khi nghiệp vụ cần chặn tuổi tối đa. Hạn tuyệt đối không tự làm mới bản sao khi DB vừa đổi.

### Ghi DB trước, xoá cache sau {#invalidation}

**Commit trước khi xoá để lượt miss sau khi xoá có thể đọc dữ liệu đã commit.**

```mermaid
sequenceDiagram
    participant W as Luồng duyệt
    participant D as SQL Server
    participant C as Cache
    participant R as Luồng báo cáo
    W->>D: Commit Approved
    W->>C: Xoá key báo cáo tương ứng
    R->>C: Đọc key, nhận miss
    R->>D: Tính lại theo DB
```

- Nếu xoá trước commit, một lượt đọc có thể nạp lại bản cũ. Commit rồi xoá giảm cửa sổ đó. Vẫn có race nếu caller đã đọc bản cũ trước commit và tới sau mới ghi nó vào cache, hoặc lệnh xoá cache thất bại.
- Khi gọi `HybridCache.RemoveAsync`, instance thực hiện lệnh và tầng chia sẻ bị invalidated. RAM của instance khác có thể phục vụ bản cũ cho đến khi entry cục bộ hết hạn hoặc có cơ chế invalidation riêng.
- Báo cáo có thể chấp nhận TTL ngắn theo yêu cầu nghiệp vụ. Điều kiện duyệt payout phải kiểm trên DB qua [UPDATE có điều kiện](/data/transactions#conditional-update).

### Tự thử với một key nóng {#cache-lab}

**Đếm số lần factory chạy để thấy phạm vi gộp miss.** Giả sử endpoint lab đã có cấu hình HybridCache ở trên và có log ngay đầu factory.

1. Trên A, dùng một key chưa có, gửi nhiều request đồng thời cùng key. Giữ factory đủ lâu để các request chồng lên nhau. Khi tất cả tới cùng HybridCache instance, log chỉ có một lượt nạp.
2. Dùng key mới và lặp lại với hai instance chia sẻ Redis. Nếu cả hai đọc Redis trước khi bên kia kịp lưu, có thể thấy hai lượt nạp.
3. Sau khi cache đã ấm, commit đổi một payout rồi xoá key từ A. Query ở B trước và sau hạn cache cục bộ để thấy bản sao ở RAM có vòng đời riêng.

Nếu cần quan sát race khi xoá key, log cả thời điểm đọc SQL lẫn thời điểm ghi cache. Hai mốc này có thể nằm ở hai phía của lần commit (nhận định).

## 6. Output caching và response caching {#http-caching}

**Cache cả HTTP response có thể bỏ qua việc chạy endpoint, vì middleware trả lại kết quả đã tạo.** Output caching có từ ASP.NET Core 7, bật qua `AddOutputCache`, `UseOutputCache` và policy áp dụng cho endpoint. Mặc định chỉ cache kết quả 200 từ GET/HEAD, không cache response đặt cookie hoặc request đã đăng nhập. Với báo cáo back-office đã xác thực, giữ cache ở lớp data sau kiểm quyền là phương án trong ví dụ (nhận định).

Response Caching Middleware tuân theo HTTP cache headers như `Cache-Control` và `Vary`. Khi client gửi `no-cache` hợp lệ, middleware phải tôn trọng yêu cầu xác thực lại. Output caching dùng policy phía server khi mục tiêu là kiểm soát tải ứng dụng.

## 7. Biến thể và trade-off {#trade-offs}

**Cache có ích khi có đọc lặp và nghiệp vụ chấp nhận cửa sổ dữ liệu cũ.**

- Với màn hình báo cáo, kiểm hit rate, latency và số query DB khi cache ấm lẫn khi cache lạnh. So với chi phí truy vấn gốc và chi phí vận hành Redis.
- Nếu phải thấy trạng thái vừa ghi ngay, ví dụ xác nhận payout đã được duyệt, dùng trạng thái từ thao tác ghi hoặc đọc nguồn gốc (nhận định).
- Nếu cache từ xa lỗi và app luôn fallback về DB, tải có thể đổ dồn. Chỉ bật fallback khi đã tính giới hạn tải phù hợp cho DB. Với dữ liệu ít tái sử dụng, có thể giữ query có index và bỏ hẳn cache (nhận định).

## Câu hỏi phỏng vấn {#interview}

### Caching trong ASP.NET Core nên bắt đầu ở đâu? {#caching}

::: tip Trả lời nhanh
Với dữ liệu đọc lặp và chấp nhận trễ, dùng [cache-aside](#cache-aside). Một instance có thể dùng `IMemoryCache`. Khi cần chia sẻ bản sao giữa nhiều instance, dùng Redis qua [IDistributedCache](#cache-layers).
:::

::: details Câu trả lời mẫu (English)
- Measure repeated reads and define acceptable staleness.
- Start with an in-process cache on one node.
- Use a distributed cache when nodes need a shared copy.
:::

::: warning Bẫy & follow-up
`AddDistributedMemoryCache()` vẫn dùng RAM riêng của process. Kiểm tra provider thực sự được đăng ký.
:::

### Khi cache hết hạn, HybridCache có bảo đảm chỉ một query trên cả cụm? {#cache-stampede}

::: tip Trả lời nhanh
[HybridCache](#stampede) gộp caller cùng key trong một instance. Hai instance cùng miss Redis vẫn có thể mỗi bên query.
:::

::: details Câu trả lời mẫu (English)
- Cold misses can multiply database work.
- Coalesce concurrent calls per key within one cache instance.
- A shared secondary cache does not provide a cluster-wide lock.
:::

::: warning Bẫy & follow-up
Gộp theo key. Nhiều key hết hạn cùng lúc vẫn có thể gây tải đồng thời.
:::

### Đã xoá cache sau khi commit, tại sao vẫn đọc bản cũ? {#stale-after-write}

::: tip Trả lời nhanh
Có thể còn RAM trên node khác hoặc một reader đã đọc bản cũ đang nạp lại key. Xem [invalidation](#invalidation).
:::

::: details Câu trả lời mẫu (English)
- Commit the source change before invalidating its cached copy.
- In-flight readers and remote local caches can retain stale data.
- Use the source for strict freshness requirements.
:::

::: warning Bẫy & follow-up
TTL là chính sách tuổi của entry. Quyết định duyệt tiền vẫn dựa trên điều kiện ghi ở database.
:::

## Tự kiểm tra {#self-check}

- Nếu hai instance dùng `IMemoryCache`, tại sao A hit và B miss dù query giống nhau?
- Nếu các entry chỉ có sliding expiration và luôn được truy cập trước hạn, chuyện gì xảy ra với báo cáo key nóng?
- Nếu A commit rồi xoá key trên HybridCache và B đang có RAM warm, vì sao B vẫn có thể trả số cũ?
- Nếu endpoint trả dữ liệu khác nhau theo tenant, phải kiểm quyền và đặt key ở đâu trước khi lookup?

## Nguồn {#sources}

- [Caching in .NET](https://learn.microsoft.com/en-us/dotnet/core/extensions/caching), [Cache in-memory](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/memory?view=aspnetcore-10.0) và [Distributed caching](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/distributed?view=aspnetcore-10.0).
- [HybridCache trong ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid?view=aspnetcore-10.0) và [Thông báo HybridCache phát hành chính thức](https://devblogs.microsoft.com/dotnet/hybrid-cache-is-now-ga/).
- [Azure Cache-Aside](https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside), [Output caching middleware](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output?view=aspnetcore-10.0) và [Response caching](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/response?view=aspnetcore-10.0).
