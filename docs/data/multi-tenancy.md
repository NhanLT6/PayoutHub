---
title: "Multi-tenancy: tách dữ liệu khách trong một hệ thống"
---

# Multi-tenancy: tách dữ liệu khách trong một hệ thống

Multi-tenancy là khi **một hệ thống phục vụ nhiều khách (tenant)**, và mỗi khách chỉ được thấy dữ liệu của mình. Câu hỏi cốt lõi là ranh giới giữa các khách nằm ở đâu: ở database riêng, ở schema riêng, hay chỉ là một cột `TenantId` trong bảng dùng chung. Trang này đi từ lỗi đau nhất (khách A thấy payout của khách B), qua ba mô hình tách dữ liệu theo Azure Architecture Center, rồi tới các lớp chặn trong mô hình chung bảng: tenant id lấy từ claim, global query filter của EF Core, Row-Level Security của SQL Server, và noisy neighbor.

Trong PayoutHub, giả định **mỗi merchant là một tenant**: merchant đăng nhập để xem conversion và payout của affiliate làm cho mình. Bảng `Conversions` đã có cột `MerchantId`, nên nó chính là tenant id. Liên quan: [authorization](/aspnet-core/authorization), [JWT và claim](/aspnet-core/authentication-jwt#claims-principal), [EF Core](/data/ef-core), [sharding](/data/large-tables#sharding).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="mtInk" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: một request của merchant A đi xuống bảng dùng chung {#topic-map}

**Request của merchant A mang tenant id trong token, EF Core thêm điều kiện tenant vào mọi query, SQL Server chặn thêm một lớp bằng RLS, và dòng của khách B nằm cạnh dòng của A trong cùng một bảng.** Bên phải là ba mô hình tách dữ liệu; bản đồ vẽ mô hình chung bảng vì nó rẻ nhất và dễ lộ nhất. Bốn bẫy đỏ: lấy tenant id từ query string, `IgnoreQueryFilters` bỏ luôn filter tenant, connection trong pool giữ context cũ, và một khách lớn làm chậm mọi khách.

<div class="fig">
<svg viewBox="0 0 460 372" style="min-width:0; max-width:600px; margin-inline:auto" role="group" aria-label="Token mang tenant id A, EF Core query filter thêm điều kiện, SQL Server RLS chặn thêm, bảng Payouts dùng chung có dòng của A và B. Bên phải: ba mô hình tách dữ liệu.">
  <path class="lnAcc" d="M230 54 V94" marker-end="url(#mtInk)"/>
  <path class="lnAcc" d="M230 146 V184" marker-end="url(#mtInk)"/>
  <path class="lnAcc" d="M230 232 V268" marker-end="url(#mtInk)"/>
  <a :href="$withBase('/data/multi-tenancy#tenant-from-claim')" style="text-decoration:none" aria-label="Tenant id lấy từ claim trong token">
    <rect class="boxAcc" x="130" y="14" width="200" height="40" rx="8"/>
    <text x="230" y="39" font-size="12" text-anchor="middle" class="mono">claim merchant_id = A</text>
    <circle class="dotBad" cx="220" cy="74" r="4"/><text x="212" y="78" font-size="12" text-anchor="end" class="badT">Không lấy từ ?merchantId=</text>
  </a>
  <a :href="$withBase('/data/multi-tenancy#query-filter')" style="text-decoration:none" aria-label="EF Core global query filter">
    <rect class="box" x="110" y="96" width="240" height="50" rx="8"/>
    <text x="230" y="116" font-size="13" text-anchor="middle">EF Core query filter</text>
    <text x="230" y="135" font-size="11" text-anchor="middle" class="mono">WHERE MerchantId = @A</text>
  </a>
  <a :href="$withBase('/data/multi-tenancy#ignore-filters')" style="text-decoration:none" aria-label="IgnoreQueryFilters bỏ cả filter tenant">
    <circle class="dotBad" cx="220" cy="162" r="4"/><text x="212" y="166" font-size="12" text-anchor="end" class="badT">IgnoreQueryFilters bỏ cả tenant</text>
  </a>
  <a :href="$withBase('/data/multi-tenancy#row-level-security')" style="text-decoration:none" aria-label="Row-Level Security trong SQL Server">
    <rect class="box" x="110" y="186" width="240" height="46" rx="8"/>
    <path class="ln" d="M128 200 h14 v8 h-14 z M131 200 v-4 a4 4 0 0 1 8 0 v4"/>
    <text x="240" y="205" font-size="13" text-anchor="middle">SQL Server RLS</text>
    <text x="240" y="223" font-size="11" text-anchor="middle" class="mono">SESSION_CONTEXT</text>
    <circle class="dotBad" cx="220" cy="250" r="4"/><text x="212" y="254" font-size="12" text-anchor="end" class="badT">Pool giữ context cũ</text>
  </a>
  <a :href="$withBase('/data/multi-tenancy#shared-table')" style="text-decoration:none" aria-label="Bảng Payouts dùng chung cho mọi merchant">
    <rect class="box" x="60" y="270" width="340" height="74" rx="8"/>
    <text x="230" y="287" font-size="12" text-anchor="middle">Bảng Payouts dùng chung</text>
    <rect class="boxAcc" x="76" y="296" width="150" height="16" rx="3"/><text x="151" y="308" font-size="10" text-anchor="middle" class="mono">A · 500 USD</text>
    <rect class="boxAcc" x="76" y="318" width="150" height="16" rx="3"/><text x="151" y="330" font-size="10" text-anchor="middle" class="mono">A · 120 USD</text>
  </a>
  <a :href="$withBase('/data/multi-tenancy#noisy-neighbor')" style="text-decoration:none" aria-label="Khách lớn làm chậm khách khác">
    <rect class="boxBad" x="240" y="296" width="144" height="38" rx="3"/><text x="312" y="319" font-size="10" text-anchor="middle" class="mono">B · 2 triệu dòng</text>
    <text x="230" y="362" font-size="12" text-anchor="middle" class="badT">Khách B lớn làm chậm khách A</text>
  </a>
  <a :href="$withBase('/data/multi-tenancy#tenancy-models')" style="text-decoration:none" aria-label="Ba mô hình: DB riêng, schema riêng, chung bảng">
    <text x="410" y="88" font-size="11" text-anchor="middle" class="muted">3 mô hình</text>
    <rect class="box" x="370" y="96" width="80" height="34" rx="6"/><text x="410" y="117" font-size="11" text-anchor="middle">DB riêng</text>
    <rect class="box" x="370" y="140" width="80" height="34" rx="6"/><text x="410" y="161" font-size="11" text-anchor="middle">Schema riêng</text>
    <rect class="boxAcc" x="370" y="184" width="80" height="34" rx="6"/><text x="410" y="205" font-size="11" text-anchor="middle">Chung bảng</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you isolate tenant data in a multitenant app?
- Multi-tenancy là gì, tách dữ liệu khách bằng những cách nào?
- Request của một tenant đi qua những lớp kiểm tra nào?
:::

## 1. Khách A thấy payout của khách B: vấn đề {#problem}

**Trong bảng dùng chung, mọi query thiếu điều kiện tenant đều trả về dữ liệu của tất cả khách, và lỗi này không ném exception nào.** Ví dụ endpoint `GET /payouts?merchantId=7` đọc `merchantId` từ query string. Merchant A đổi `7` thành `8` trên thanh địa chỉ và thấy payout của merchant B. Hoặc một dev viết thêm màn hình export, quên `.Where(p => p.MerchantId == ...)`, và file CSV chứa payout của mọi merchant.

- Lỗi này là lỗi bảo mật kiểu IDOR (insecure direct object reference: đổi id trên URL là đọc được đồ của người khác), không phải lỗi logic.
- Vì nó im lặng, test happy path với một merchant không bao giờ bắt được.
- Các mục sau đẩy điều kiện tenant ra khỏi tay từng dev: tenant id lấy từ token, filter tự thêm vào query, và database tự chặn lần cuối.

::: details Câu hỏi thường gặp
- Why can tenant A see tenant B's data?
- Khách A thấy payout của khách B là lỗi gì?
- What is IDOR in a multitenant API?
- Quên Where theo tenant thì hậu quả thế nào?
:::

## 2. Ba mô hình tách dữ liệu: DB riêng, schema riêng, chung bảng {#tenancy-models}

**Ranh giới tenant càng nằm sâu ở hạ tầng thì cách ly càng mạnh và càng tốn tiền; càng nằm trong code thì càng rẻ và càng dễ lộ.** Azure Architecture Center xếp các cách lưu dữ liệu theo trục mật độ: nhiều tenant trên một tài nguyên thì rẻ, ít thì cách ly tốt.

::: details Câu hỏi thường gặp
- What are the tenancy models for storing multitenant data?
- Database per tenant, schema per tenant và shared table khác nhau ở đâu?
- Chọn mô hình tenancy theo tiêu chí nào?
:::

### Chung bảng có TenantId: rẻ nhất, dễ lộ nhất {#shared-table}

**Mọi khách nằm chung một database và một bảng, phân biệt bằng một cột tenant id, nên chỉ code mới giữ ranh giới.** Đây là mô hình PayoutHub đang có sẵn (cột `MerchantId`). Mật độ cao nhất, chi phí thấp nhất, migration chỉ chạy một lần. Đổi lại: một khách lớn ảnh hưởng mọi khách ([noisy neighbor](#noisy-neighbor)), khó đo tài nguyên theo từng khách, và khôi phục dữ liệu cho riêng một khách thường phải restore cả database ra chỗ khác rồi chép lại.

::: details Câu hỏi thường gặp
- What is the shared database, shared table tenancy model?
- Chung bảng có TenantId thì rủi ro gì?
- Khôi phục dữ liệu một tenant trong bảng chung thế nào?
:::

### Schema riêng cho mỗi khách: EF Core không hỗ trợ {#schema-per-tenant}

**Mỗi khách có một schema SQL riêng (`tenant_a.Payouts`, `tenant_b.Payouts`) trong cùng database, nên tách được về tên nhưng vẫn chung tài nguyên.** Tài liệu multi-tenancy của EF Core ghi rõ cách này **không được hỗ trợ và không khuyến nghị**: model EF Core được build một lần và cache, nên đổi schema theo request phải tự xử lý cache model. Azure Architecture Center còn xếp "mỗi tenant một bảng" vào antipattern. Vì vậy khi phỏng vấn, đây thường là phương án nhắc tới để loại (nhận định).

::: details Câu hỏi thường gặp
- Does EF Core support schema per tenant?
- Schema riêng cho mỗi tenant có nên dùng không?
- Why is table per tenant an antipattern?
:::

### Database riêng cho mỗi khách: cách ly mạnh nhất {#db-per-tenant}

**Mỗi khách một database, chọn bằng connection string theo tenant, nên lỗi quên filter không thể lộ dữ liệu sang khách khác.** Khách lớn có thể có cấu hình riêng, khôi phục riêng, khoá mã hoá riêng. Cái giá là chi phí và vận hành: 200 khách là 200 database phải chạy migration, cần pipeline tự động và theo dõi phiên bản schema của từng database (xem [migration bundle](/data/migrations#bundle)). Azure SQL elastic pool cho nhiều database chia chung một phần compute để giảm chi phí, hợp khi các khách dùng ít và đỉnh tải không trùng nhau.

::: details Câu hỏi thường gặp
- When should each tenant get its own database?
- Database per tenant thì migration chạy thế nào?
- Elastic pool giúp gì cho database per tenant?
:::

## 3. Tenant id lấy từ claim, không lấy từ request {#tenant-from-claim}

**Tenant id phải đến từ thứ client không sửa được, tức claim trong token đã được server kiểm chữ ký, không phải query string hay body.** Một service scoped đọc claim một lần cho mỗi request:

```csharp
using System.Security.Claims;
using Microsoft.AspNetCore.Http;

namespace PayoutHub.Api.Tenancy;

public interface ITenantContext
{
    int MerchantId { get; }
}

public sealed class ClaimsTenantContext(IHttpContextAccessor accessor) : ITenantContext
{
    public int MerchantId =>
        int.TryParse(accessor.HttpContext?.User.FindFirstValue("merchant_id"), out var id)
            ? id
            : throw new UnauthorizedAccessException("Token has no merchant_id claim.");
}
```

```csharp
// Program.cs
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ITenantContext, ClaimsTenantContext>();
```

- Claim chỉ đáng tin khi JwtBearer đã kiểm chữ ký, `iss`, `aud`, `exp` ([các bước](/aspnet-core/authentication-jwt#jwt-validation)).
- Thiếu claim thì ném lỗi, không mặc định về tenant 0 hay "tất cả".
- Background worker không có `HttpContext`: worker phải tự đặt tenant id cho từng việc nó xử lý, hoặc dùng một context riêng có chủ đích bỏ filter.

::: details Câu hỏi thường gặp
- Where should the tenant id come from in an API?
- Tenant id lấy từ claim hay từ query string?
- How do background jobs know the current tenant?
- Worker không có HttpContext thì lấy tenant ở đâu?
:::

## 4. EF Core global query filter tự thêm điều kiện tenant {#query-filter}

**Global query filter là điều kiện khai báo một lần trong model, EF Core tự ghép nó vào mọi query LINQ trên entity đó.** Filter tham chiếu field của `DbContext`, nên mỗi instance context (mỗi request) dùng giá trị tenant của chính nó:

```csharp
public class PayoutDbContext(
    DbContextOptions<PayoutDbContext> options,
    ITenantContext tenant) : DbContext(options)
{
    private readonly int _merchantId = tenant.MerchantId;

    public DbSet<Conversion> Conversions => Set<Conversion>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PayoutDbContext).Assembly);
        modelBuilder.Entity<Conversion>()
            .HasQueryFilter("Tenant", c => c.MerchantId == _merchantId);
    }
}
```

- `context.Conversions.Where(c => c.Status == ...)` giờ sinh SQL có `WHERE [c].[MerchantId] = @__merchantId`, dù dev không viết.
- Filter chỉ chạy khi **đọc**. Lúc thêm dòng mới, code vẫn phải gán `MerchantId`, ví dụ trong `SaveChanges` hoặc constructor của entity.
- Entity bắt buộc (required navigation) bị filter loại thì INNER JOIN loại luôn dòng cha. Đặt filter giống nhau trên các entity liên quan.
- Tên filter (`"Tenant"`) là tính năng của EF Core 10. Trước EF Core 10, gọi `HasQueryFilter` lần hai sẽ ghi đè filter trước.

::: details Câu hỏi thường gặp
- How do global query filters implement multitenancy in EF Core?
- Global query filter hoạt động thế nào?
- Does a query filter apply to inserts?
- Filter có tự gán TenantId khi thêm dòng không?
:::

### IgnoreQueryFilters bỏ luôn filter tenant {#ignore-filters}

**`IgnoreQueryFilters()` không bật hay tắt gì toàn cục; nó chỉ bỏ filter cho đúng query đó, nhưng không truyền tên thì bỏ tất cả filter, kể cả filter tenant.** Triệu chứng hay được kể là "IgnoreQueryFilters quên bật lại": thật ra không có gì để bật lại. Lỗi thật là dev muốn xem cả dòng đã xoá mềm, gọi `IgnoreQueryFilters()` và vô tình đọc luôn dữ liệu mọi merchant.

```csharp
// Sai: bỏ cả filter soft delete lẫn filter tenant
var all = await db.Conversions.IgnoreQueryFilters().ToListAsync();

// EF Core 10: chỉ bỏ filter soft delete, filter tenant vẫn giữ
var withDeleted = await db.Conversions
    .IgnoreQueryFilters(["SoftDelete"])
    .ToListAsync();
```

Một cách giữ an toàn là tìm `IgnoreQueryFilters()` không tham số trong code review, vì mỗi chỗ như vậy phải có lý do rõ ràng (nhận định).

::: details Câu hỏi thường gặp
- Does IgnoreQueryFilters disable filters globally?
- IgnoreQueryFilters quên bật lại thì sao?
- How do I ignore only the soft delete filter in EF Core 10?
- Named query filter trong EF Core 10 là gì?
:::

## 5. Row-Level Security: SQL Server chặn lớp cuối {#row-level-security}

**Row-Level Security (RLS, có từ SQL Server 2016) gắn một hàm điều kiện vào bảng, nên mọi câu lệnh, kể cả raw SQL hay Dapper, đều bị lọc theo tenant.** App đặt tenant vào `SESSION_CONTEXT` mỗi lần mở connection; policy so cột `MerchantId` với giá trị đó.

```sql
CREATE FUNCTION Security.fn_tenant(@MerchantId int)
    RETURNS TABLE
    WITH SCHEMABINDING
AS
    RETURN SELECT 1 AS ok
    WHERE @MerchantId = CAST(SESSION_CONTEXT(N'MerchantId') AS int);
GO

CREATE SECURITY POLICY Security.TenantPolicy
    ADD FILTER PREDICATE Security.fn_tenant(MerchantId) ON dbo.Conversions,
    ADD BLOCK PREDICATE Security.fn_tenant(MerchantId) ON dbo.Conversions AFTER INSERT
    WITH (STATE = ON);

-- App chạy câu này ngay sau khi mở connection
EXEC sp_set_session_context @key = N'MerchantId', @value = 7, @read_only = 1;
```

- Filter predicate lọc im lặng khi `SELECT`, `UPDATE`, `DELETE`; block predicate báo lỗi khi `INSERT` dòng của tenant khác.
- Connection pool tái dùng connection, nên tenant phải được đặt lại mỗi lần mở; `@read_only = 1` khoá giá trị tới khi connection trả về pool.
- Azure Architecture Center nhắc RLS khó thiết kế, test và bảo trì vì identity phải đi theo mọi query, nên nhiều hệ thống chỉ dùng filter ở app. Dùng nó như hàng rào thứ hai cho dữ liệu tiền là hợp lý (nhận định).

::: details Câu hỏi thường gặp
- What is Row-Level Security in SQL Server?
- RLS khác global query filter của EF Core thế nào?
- How does SESSION_CONTEXT work with connection pooling?
- Filter predicate và block predicate khác nhau ở đâu?
:::

## 6. Noisy neighbor: một khách lớn làm chậm mọi khách {#noisy-neighbor}

**Khi các khách chia chung CPU, IO và connection, một khách chạy báo cáo nặng sẽ lấy phần tài nguyên của những khách còn lại.** Merchant B có 2 triệu conversion, mở báo cáo năm và quét cả bảng; merchant A chỉ mở màn hình 50 dòng mà cũng chờ.

- Chữa trong mô hình chung: index bắt đầu bằng `MerchantId` để query của A không quét dòng của B, rate limit theo tenant ([rate limit](/aspnet-core/api-security#rate-limiting)), và đẩy báo cáo nặng sang [read model](/system-design/read-models#projection).
- Khách quá lớn thì tách riêng: đưa B sang database riêng hoặc shard riêng, các khách nhỏ vẫn ở chung. Đây là mô hình lai, rất hay gặp (xem [sharding](/data/large-tables#sharding)).

::: details Câu hỏi thường gặp
- What is the noisy neighbor problem?
- Một tenant lớn làm chậm tenant khác thì xử lý thế nào?
- When should a big tenant move to its own database?
:::

## 7. Trade-off khi chọn mô hình tenancy {#trade-offs}

**Chọn mô hình là chọn ranh giới đặt ở đâu, nên quyết theo yêu cầu cách ly của khách và số lượng khách cần vận hành.**

- Nhiều khách nhỏ, dữ liệu cùng cấu trúc: chung bảng + query filter + RLS. Rẻ, một migration, nhưng mọi lớp chặn phải có test chéo tenant.
- Khách lớn hoặc có yêu cầu hợp đồng (dữ liệu tách hẳn, khoá mã hoá riêng): database riêng, chấp nhận pipeline migration cho nhiều database.
- Không cần multi-tenancy khi chỉ có một khách hoặc mỗi khách cài một bản riêng; thêm `TenantId` sớm chỉ thêm độ phức tạp (nhận định).

::: details Câu hỏi thường gặp
- How do you choose between shared and dedicated tenant databases?
- Khi nào không cần thiết kế multi-tenant?
- Mô hình lai giữa shared và dedicated là gì?
:::

## Câu hỏi phỏng vấn về multi-tenancy {#interview}

**Hai câu hay gặp: chọn mô hình tách dữ liệu, và chặn rò rỉ dữ liệu giữa các khách trong bảng chung.**

### Thiết kế SaaS nhiều tenant, bạn tách dữ liệu khách thế nào? {#choose-tenancy-model}

::: tip Trả lời nhanh
Nêu ba mô hình (chung bảng, schema riêng, DB riêng), chọn theo yêu cầu cách ly và chi phí, thường là chung bảng cho khách nhỏ và DB riêng cho khách lớn. Xem [ba mô hình](#tenancy-models).
:::

::: details Câu trả lời mẫu (English)
- It's a trade-off between density (cost) and isolation.
- Shared tables with a tenant column: cheapest, one migration, but isolation lives in code.
- Database per tenant: strongest isolation, per-tenant restore, but many databases to migrate.
- Schema per tenant is not supported by EF Core, so I rarely pick it.
- Often a hybrid: small tenants shared, big or regulated tenants dedicated.
:::

::: warning Bẫy & follow-up
- Follow-up: "200 database thì migrate thế nào?" Pipeline chạy bundle cho từng database, ghi phiên bản schema theo tenant, app phải tương thích hai phiên bản trong lúc chạy dở.
:::

::: details Câu hỏi thường gặp
- How would you design data isolation for a multitenant SaaS?
- Thiết kế SaaS nhiều khách hàng thì tách dữ liệu thế nào?
- Shared database hay database per tenant?
:::

### Làm sao chắc chắn khách A không bao giờ thấy dữ liệu của khách B? {#prevent-cross-tenant}

::: tip Trả lời nhanh
Nhiều lớp: tenant id lấy từ claim, global query filter tự thêm điều kiện, RLS ở SQL Server chặn cả raw SQL, và test chéo tenant. Xem [claim](#tenant-from-claim), [query filter](#query-filter), [RLS](#row-level-security).
:::

::: details Câu trả lời mẫu (English)
- Never trust a tenant id from the URL or body; read it from a validated token claim.
- A global query filter adds the tenant predicate to every LINQ query.
- Inserts are not filtered, so the tenant id is set server-side on save.
- Row-Level Security in SQL Server is the last line of defence, also for raw SQL.
- Integration tests log in as tenant A and assert tenant B's ids return 404.
:::

::: warning Bẫy & follow-up
- "Có query filter rồi là đủ": raw SQL, Dapper và `IgnoreQueryFilters()` không tên đều đi vòng qua nó.
- Trả 404 thay vì 403 khi id thuộc tenant khác, để không lộ rằng id đó tồn tại.
:::

::: details Câu hỏi thường gặp
- How do you prevent cross-tenant data leaks?
- Chặn khách A xem dữ liệu khách B bằng những lớp nào?
- Global query filter có đủ để bảo vệ tenant không?
:::

## Tự kiểm tra: multi-tenancy {#self-check}

**Mỗi câu kiểm một cơ chế trên trang, thử trả lời trước khi mở đáp án.**

1. Vì sao filter `c => c.MerchantId == _merchantId` vẫn đúng tenant cho từng request, dù model EF Core chỉ build một lần?

::: details Đáp án
Filter tham chiếu field của instance `DbContext`; EF Core thay field đó bằng tham số lấy từ instance đang chạy query. Mỗi request có một `DbContext` scoped với `_merchantId` riêng.
:::

2. Nếu worker chạy nền tạo conversion mới và không có `HttpContext`, chuyện gì xảy ra với `ClaimsTenantContext`?

::: details Đáp án
Không có claim nên nó ném `UnauthorizedAccessException`. Worker cần một cách đặt tenant riêng cho từng việc, không được mặc định "mọi tenant".
:::

3. Đặt `SESSION_CONTEXT` một lần lúc app khởi động có đủ cho RLS không?

::: details Đáp án
Không. Session context gắn với từng connection, và pool cấp connection khác nhau cho các request. Phải đặt mỗi lần mở connection, theo tenant của request đó.
:::

## Nguồn {#sources}

- [Azure Architecture Center · Tenancy models for a multitenant solution](https://learn.microsoft.com/en-ca/azure/architecture/guide/multitenant/considerations/tenancy-models)
- [Azure Architecture Center · Architectural approaches for storage and data in multitenant solutions](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data): chung bảng, DB riêng, elastic pool, noisy neighbor, antipattern bảng riêng mỗi tenant, RLS.
- [Azure Architecture Center · Multitenancy and Azure SQL Database](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/service/sql-database)
- [Microsoft Learn · EF Core Multi-tenancy](https://learn.microsoft.com/en-us/ef/core/miscellaneous/multitenancy): schema riêng không được hỗ trợ, tenant service scoped.
- [Microsoft Learn · EF Core Global Query Filters](https://learn.microsoft.com/ef/core/querying/filters): named filter EF Core 10, `IgnoreQueryFilters`, required navigation.
- [Microsoft Learn · Row-level security (SQL Server)](https://learn.microsoft.com/en-us/sql/relational-databases/security/row-level-security): filter và block predicate, `SESSION_CONTEXT`, `@read_only`.
- Nhận định: schema riêng thường bị loại khi phỏng vấn, review `IgnoreQueryFilters()` không tham số, dùng RLS cho dữ liệu tiền, không thêm `TenantId` khi chỉ có một khách.
