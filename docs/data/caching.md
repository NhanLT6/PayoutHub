---
title: Cache trong PayoutHub
---

# Cache trong PayoutHub

Nhân refresh báo cáo payout theo tuần. Theo một báo cáo từ lúc mỗi lượt đọc đều chạy SQL đến lúc dùng cache chung, rồi xử lý key hết hạn và số liệu cũ sau khi duyệt.

## Bản đồ chủ đề {#topic-map}

<div class="fig">
<svg viewBox="0 0 460 420" style="min-width:0; max-width:550px; margin-inline:auto" role="group" aria-label="Các instance đọc báo cáo qua cache, về SQL khi miss, và vô hiệu hoá bản sao khi ghi.">
  <defs><marker id="cacheArrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs>
  <path class="lnAcc" d="M229 47 V58 H107 V76" marker-end="url(#cacheArrow)"/>
  <path class="lnAcc" d="M229 58 H354 V76" marker-end="url(#cacheArrow)"/>
  <path class="lnAcc" d="M107 134 C107 151 196 148 196 165" marker-end="url(#cacheArrow)"/>
  <path class="lnAcc" d="M354 134 C354 151 256 148 256 165" marker-end="url(#cacheArrow)"/>
  <path class="lnAcc" d="M226 233 V327 H296.5 V348" marker-end="url(#cacheArrow)"/>
  <text x="233" y="247" font-size="12" class="muted">Miss</text>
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
    <text class="badT" x="36" y="301" font-size="12">Chỉ gộp trong một instance</text>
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

## 1. Refresh là tính lại từ đầu {#problem}

**Mỗi lần Nhân refresh báo cáo tuần, SQL Server lại cộng tiền và đếm payout theo trạng thái.** Hai nhân viên cùng xem một tenant và một tuần, nên query làm cùng việc hai lần. Sửa query và [xem execution plan](/data/sql-performance#read-plan) trước nếu từng lượt đọc đã chậm. Cache có ích khi vẫn còn nhiều lượt đọc trùng.

## 2. Giữ báo cáo trong RAM {#cache-aside}

**Cache-aside là để app tìm bản sao trước, chỉ đọc SQL khi thiếu.** Một instance giữ bản sao bằng `IMemoryCache`. *Hit* là tìm thấy bản sao dùng được. *Miss* là phải nạp lại.

```mermaid
sequenceDiagram
    participant P as PayoutHub
    participant M as RAM của A
    participant D as SQL Server
    P->>M: Lượt đầu tra báo cáo tuần
    M--xP: Miss
    P->>D: Cộng tiền và đếm payout
    D-->>P: Kết quả
    P->>M: Lưu bản sao
    P->>M: Lượt sau tra cùng báo cáo
    M-->>P: Hit, bỏ qua SQL
```

Key dùng tenant, tuần và các bộ lọc ảnh hưởng kết quả. Kiểm quyền trước khi tra cache. Cách này bỏ được query ở lượt sau, nhưng khi có instance B thì B chưa có gì trong RAM của mình.

## 3. Cho A và B đọc chung một bản {#cache-layers}

**Hai process có hai RAM. Đưa key sang Redis qua `IDistributedCache` để A và B tra cùng bản sao.** A vừa nạp báo cáo thì B có thể hit Redis ở lượt tiếp theo. So với RAM, mỗi lượt tra Redis thêm một lần gọi mạng. Khi dùng `IDistributedCache` trực tiếp, app serialize dữ liệu thành byte để lưu và giải mã khi đọc. `AddDistributedMemoryCache()` vẫn lưu trong từng process.

## 4. Redis hết hạn, SQL nhận cả đợt {#stampede}

**Một key nóng hết hạn làm nhiều request cùng thấy miss. HybridCache gộp chúng để một lượt nạp trả kết quả cho nhiều caller.** Giả định 100 request cùng miss trước khi ai kịp lưu, bản Redis đơn giản có thể phát `100 × 1 = 100` query. Hiện tượng đó gọi là *cache stampede*.

```mermaid
sequenceDiagram
    participant A as Request đầu trên A
    participant B as Request sau trên A
    participant C as HybridCache trên A
    participant D as SQL Server
    A->>C: Cùng miss một key
    C->>D: Một lần nạp báo cáo
    B->>C: Cùng key khi SQL đang chạy
    Note over B,C: B chờ kết quả của A
    D-->>C: Kết quả
    C-->>A: Trả báo cáo
    C-->>B: Trả cùng kết quả
```

- *Factory* là hàm app tự viết để nạp dữ liệu khi miss. `GetOrCreateAsync` chỉ cho một caller chạy factory cho cùng key trong **một HybridCache instance**.
- HybridCache ra trong dòng .NET 9, phát hành chính thức tháng 3/2025. Nó dùng RAM trước rồi mới tra `IDistributedCache` nếu đã đăng ký. Hai instance cùng miss Redis vẫn có thể mỗi bên chạy một factory.

### Gắn HybridCache vào lượt đọc {#hybridcache-example}

**Cùng một lời gọi xử lý hit, miss và chờ lượt nạp của request trước.** Ví dụ .NET 10 dùng package `Microsoft.Extensions.Caching.Hybrid` và `Microsoft.Extensions.Caching.StackExchangeRedis`. TTL (time to live) là thời gian bản sao được giữ. Hai TTL dưới đây là giả định của báo cáo.

::: code-group

```csharp [Program.cs]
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

`Expiration` đặt hạn bản sao ở Redis. `LocalCacheExpiration` đặt hạn bản sao trong RAM. Bỏ đăng ký Redis khi bài lab chỉ cần RAM.

## 5. Duyệt payout xong, báo cáo vẫn cũ {#expiration-invalidation}

**Gộp miss giảm tải khi nạp. Nó không báo cho cache biết SQL Server vừa đổi.** Expiration là hết hạn theo đồng hồ. Invalidation là chủ động bỏ bản sao sau khi dữ liệu gốc đổi.

### Mốc trượt chạy theo lượt đọc {#expiration}

**Trong `IMemoryCache`, mỗi lượt đọc đưa mốc sliding ra xa. Mốc absolute đứng yên.** Giả định lưu ngày 1, sliding là 3 ngày và absolute là ngày 5. Lượt đọc ngày 2 đẩy hạn trượt đến `2 + 3 = 5`. Lượt đọc ngày 3 đẩy đến `3 + 3 = 6`.

```mermaid
gantt
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    tickInterval 1day
    todayMarker off
    section Sliding
    Lúc lưu          : 2026-01-01, 2026-01-04
    Sau đọc ngày 2   : 2026-01-02, 2026-01-05
    Sau đọc ngày 3   : 2026-01-03, 2026-01-06
    section Absolute
    Mốc đứng yên     : crit, 2026-01-01, 2026-01-05
```

Đặt cả hai thì ngày 5 đến trước. Chỉ đặt sliding thì key nóng có thể sống mãi nếu luôn được đọc trước hạn.

### Ghi DB trước, xoá cache sau {#invalidation}

**Commit payout trước khi xoá key, để request thấy miss sau đó đọc được bản đã commit.**

```mermaid
sequenceDiagram
    participant W as Luồng duyệt
    participant D as SQL Server
    participant C as Cache
    participant R as Luồng báo cáo
    W->>D: Commit Approved
    W->>C: Xoá key báo cáo tuần
    R->>C: Miss key
    R->>D: Tính lại theo trạng thái mới
```

- Xoá trước commit để ngỏ một lượt miss đọc bản cũ. Commit rồi xoá thu hẹp cửa sổ đó. Vẫn còn race nếu một reader đã lấy bản cũ trước commit nhưng đến sau mới ghi cache, hoặc nếu xoá cache thất bại.
- `HybridCache.RemoveAsync` xoá bản sao ở instance gọi và tầng chia sẻ. Instance B còn bản cũ trong RAM sẽ giữ đến hạn cục bộ hoặc đến khi nhận cơ chế invalidation riêng.

### Tự thử trên báo cáo tuần {#cache-lab}

**Đếm log của factory để thấy phạm vi gộp miss.** Gửi đồng thời cùng key mới vào A khi factory còn chạy và kiểm chỉ có một lượt nạp. Lặp trên cả A và B cùng Redis. Nếu hai bên cùng miss trước lần lưu đầu, thấy hai lượt nạp. Sau đó xoá key từ A và đọc B trước lẫn sau hạn RAM.

## 6. Khi cache cả HTTP response {#http-caching}

**Output caching có thể bỏ qua cả endpoint khi policy phía server cho phép.** Từ ASP.NET Core 7, bật bằng `AddOutputCache`, `UseOutputCache` và policy. Mặc định chỉ cache GET/HEAD trả 200, bỏ qua request đã xác thực và response đặt cookie. Response caching tuân theo HTTP headers như `Cache-Control` và `Vary`, kể cả chỉ thị `no-cache` hợp lệ từ client.

## 7. Biến thể và trade-off {#trade-offs}

**Giữ bản sao khi lượt đọc lặp đủ nhiều và số cũ trong một khoảng ngắn vẫn dùng được.** Báo cáo tuần trả từ cache sau bước kiểm quyền. Màn hình xác nhận duyệt cần trạng thái vừa ghi thì dùng kết quả ghi hoặc đọc nguồn (nhận định). Điều kiện duyệt đặt ngay ở [UPDATE có điều kiện](/data/transactions#conditional-update). Đo hit rate và lượng query khi cache lạnh trước khi mở rộng cache.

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

## Nguồn {#sources}

- [Caching in .NET](https://learn.microsoft.com/en-us/dotnet/core/extensions/caching), [Cache in-memory](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/memory?view=aspnetcore-10.0) và [Distributed caching](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/distributed?view=aspnetcore-10.0).
- [HybridCache trong ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid?view=aspnetcore-10.0) và [Thông báo HybridCache phát hành chính thức](https://devblogs.microsoft.com/dotnet/hybrid-cache-is-now-ga/).
- [Azure Cache-Aside](https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside), [Output caching middleware](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output?view=aspnetcore-10.0) và [Response caching](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/response?view=aspnetcore-10.0).
