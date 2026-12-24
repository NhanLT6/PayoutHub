---
title: "Audit log: ai sửa gì, lúc nào"
---

# Audit log: ai sửa gì, lúc nào

Audit log là **bản ghi nghiệp vụ trả lời được câu "ai đã đổi dữ liệu này, đổi từ gì sang gì, lúc nào"**, và bản ghi đó không ai sửa được sau khi đã ghi. Với hệ thống trả tiền như PayoutHub, nó là thứ kế toán và kiểm toán hỏi đầu tiên khi một con số lệch. Trang này đi theo một cái thang: ghi tay trong từng method, rồi để `SaveChanges` interceptor của EF Core ghi mọi thay đổi, rồi khoá bảng audit thành append-only, và cuối cùng là temporal table của SQL Server. Sau đó tách audit log khỏi hai thứ hay bị nhầm: log ứng dụng và event sourcing.

PayoutHub hiện chưa có bảng audit dữ liệu. Mục "Middleware audit" trong M2 của [plan](/progress/plan) ghi **request** (method, path, status), không ghi giá trị cũ và mới của dòng dữ liệu; trang này nói về loại thứ hai. Liên quan: [EF Core change tracking](/data/ef-core#change-tracking), [transaction](/data/transactions#atomicity), [PII](/aspnet-core/api-security#data-security).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="auInk" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: số tiền bị đổi đi vào đâu {#topic-map}

**Một lần đổi số tiền đi qua `SaveChanges`, interceptor chép giá trị cũ và mới vào bảng audit chỉ cho INSERT, còn temporal table để SQL Server tự giữ mọi phiên bản dòng.** Hàng dưới là hai thứ không phải audit log: log ứng dụng và event sourcing. Bốn bẫy đỏ: không biết ai đổi, `ExecuteUpdate` đi vòng qua interceptor, temporal table không ghi người sửa, và chép số tài khoản ngân hàng vào audit.

<div class="fig">
<svg viewBox="0 0 460 345" style="min-width:0; max-width:600px; margin-inline:auto" role="group" aria-label="Conversion 42 đổi từ 500 xuống 450. Interceptor ghi vào bảng audit append-only; temporal table giữ lịch sử dòng. Hàng dưới: log ứng dụng và event sourcing không phải audit log.">
  <path class="lnAcc" d="M160 41 H198" marker-end="url(#auInk)"/>
  <path class="lnAcc" d="M320 66 V104" marker-end="url(#auInk)"/>
  <path class="lnAcc" d="M90 66 V104" marker-end="url(#auInk)"/>
  <a :href="$withBase('/data/audit-log#problem')" style="text-decoration:none" aria-label="Số tiền bị đổi, không ai biết ai đổi">
    <rect class="boxAcc" x="20" y="16" width="140" height="50" rx="8"/>
    <text x="90" y="36" font-size="13" text-anchor="middle">Conversion 42</text>
    <text x="90" y="56" font-size="11" text-anchor="middle" class="mono">500 → 450 USD</text>
  </a>
  <a :href="$withBase('/data/audit-log#savechanges-interceptor')" style="text-decoration:none" aria-label="SaveChanges interceptor">
    <rect class="box" x="200" y="16" width="240" height="50" rx="8"/>
    <text x="320" y="36" font-size="13" text-anchor="middle">SaveChanges interceptor</text>
    <text x="320" y="56" font-size="10" text-anchor="middle" class="mono">ChangeTracker.Entries()</text>
  </a>
  <a :href="$withBase('/data/audit-log#interceptor-gaps')" style="text-decoration:none" aria-label="ExecuteUpdate đi vòng qua interceptor">
    <circle class="dotBad" cx="336" cy="84" r="4"/><text x="344" y="88" font-size="11" class="badT">ExecuteUpdate lọt</text>
  </a>
  <a :href="$withBase('/data/audit-log#append-only')" style="text-decoration:none" aria-label="Bảng audit append-only">
    <rect class="box" x="200" y="106" width="240" height="56" rx="8"/>
    <path class="ln" d="M218 128 h16 v12 h-16 z M221 128 v-5 a5 5 0 0 1 10 0 v5"/>
    <text x="330" y="128" font-size="13" text-anchor="middle">AuditEntries</text>
    <text x="330" y="148" font-size="11" text-anchor="middle" class="mono">chỉ INSERT</text>
  </a>
  <a :href="$withBase('/data/audit-log#no-pii')" style="text-decoration:none" aria-label="Không ghi PII vào audit">
    <circle class="dotBad" cx="216" cy="180" r="4"/><text x="224" y="184" font-size="11" class="badT">Không chép số tài khoản</text>
  </a>
  <a :href="$withBase('/data/audit-log#temporal-table')" style="text-decoration:none" aria-label="Temporal table giữ lịch sử dòng">
    <rect class="box" x="20" y="106" width="140" height="56" rx="8"/>
    <circle class="ln" cx="40" cy="134" r="9"/><path class="ln" d="M40 128 v6 h5"/>
    <text x="98" y="130" font-size="12" text-anchor="middle">Temporal</text>
    <text x="98" y="148" font-size="9" text-anchor="middle" class="mono">_History</text>
    <circle class="dotBad" cx="28" cy="180" r="4"/><text x="36" y="184" font-size="11" class="badT">Không biết ai sửa</text>
  </a>
  <text x="230" y="210" font-size="11" text-anchor="middle" class="muted">Không phải audit log</text>
  <a :href="$withBase('/data/audit-log#vs-logging')" style="text-decoration:none" aria-label="Log ứng dụng khác audit log">
    <rect class="box dash" x="20" y="220" width="200" height="50" rx="8"/>
    <text x="120" y="241" font-size="13" text-anchor="middle">Log ứng dụng</text>
    <text x="120" y="259" font-size="10" text-anchor="middle" class="mono">ILogger · xoá sau N ngày</text>
  </a>
  <a :href="$withBase('/data/audit-log#vs-logging')" style="text-decoration:none" aria-label="Event sourcing khác audit log">
    <rect class="box dash" x="240" y="220" width="200" height="50" rx="8"/>
    <text x="340" y="241" font-size="13" text-anchor="middle">Event sourcing</text>
    <text x="340" y="259" font-size="10" text-anchor="middle" class="mono">event = nguồn sự thật</text>
  </a>
  <a :href="$withBase('/data/audit-log#what-to-record')" style="text-decoration:none" aria-label="Một dòng audit gồm ai, gì, lúc nào, vì sao">
    <rect class="boxAcc" x="100" y="290" width="260" height="40" rx="8"/>
    <text x="230" y="315" font-size="13" text-anchor="middle">Ai · Gì · Cũ → mới · Lúc nào</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you implement an audit log for data changes?
- Audit log gồm những phần nào?
- Audit trail trong .NET và SQL Server làm thế nào?
:::

## 1. Số tiền payout bị đổi, không ai biết ai đổi {#problem}

**Bảng nghiệp vụ chỉ giữ trạng thái hiện tại, nên mỗi lần `UPDATE` xoá mất giá trị cũ và mất luôn dấu vết người sửa.** Affiliate khiếu nại: commission của conversion 42 tuần trước là 500 USD, hôm nay chỉ còn 450, payout tháng bị thiếu. Trong bảng `Conversions` chỉ có số 450. Không biết ai đổi, đổi lúc nào, qua màn hình nào hay qua script tay, và đổi có được duyệt không.

- Log ứng dụng có thể có dòng "PUT /conversions/42 200", nhưng không có giá trị cũ, và đã bị xoá theo hạn lưu.
- Vì tiền đi ra ngoài thật, kiểm toán cần chứng cứ, không cần phỏng đoán.

::: details Câu hỏi thường gặp
- Someone changed the payout amount and nobody knows who: how to prevent this?
- Số tiền payout bị đổi, không ai biết ai đổi thì làm sao?
- Why can't application logs answer who changed a row?
:::

## 2. Một dòng audit trả lời ai, sửa gì, từ gì sang gì, lúc nào {#what-to-record}

**Mỗi dòng audit phải đọc riêng vẫn hiểu được, nên nó chứa đủ thực thể, khoá, giá trị cũ và mới, người làm và thời điểm.** Một dòng cho conversion 42:

```json
{
  "entity": "Conversion",
  "key": "42",
  "action": "Modified",
  "changes": { "Commission.Amount": { "old": 500.00, "new": 450.00 } },
  "userId": "finance-user-17",
  "atUtc": "2026-12-18T07:02:11Z",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736"
}
```

- `userId` lấy từ claim của người đang đăng nhập, không lấy từ input.
- `traceId` nối dòng audit với log ứng dụng của cùng request khi cần điều tra sâu hơn.
- "Vì sao" (lý do điều chỉnh) chỉ use case biết, nên nó phải được truyền xuống từ màn hình, ví dụ một field `Reason` bắt buộc khi điều chỉnh tiền.

::: details Câu hỏi thường gặp
- What fields should an audit log entry contain?
- Một dòng audit log cần ghi những gì?
- Có nên ghi lý do thay đổi vào audit không?
:::

## 3. Bậc 1: ghi audit tay trong từng method nghiệp vụ {#manual-audit}

**Ghi audit ngay trong method `AdjustCommission` rõ ràng và có lý do nghiệp vụ, nhưng chỉ đúng ở những chỗ dev nhớ viết.** Một tháng sau có thêm endpoint import CSV sửa commission hàng loạt; dev mới không biết phải ghi audit, và lỗ hổng ở bước 1 quay lại. Cái đau của bậc này là **phụ thuộc trí nhớ**, giống script SQL tay ở [trang migration](/data/migrations#vs-manual-sql). Bậc 2 đẩy việc ghi xuống một chỗ mà mọi thay đổi đều phải đi qua.

::: details Câu hỏi thường gặp
- Should audit logging be done in each service method?
- Ghi audit tay trong từng method có vấn đề gì?
- How do you make sure every change is audited?
:::

## 4. Bậc 2: SaveChanges interceptor ghi mọi thay đổi qua EF Core {#savechanges-interceptor}

**Interceptor chạy ngay trước khi `SaveChanges` gửi SQL, lúc change tracker còn giữ cả giá trị gốc lẫn giá trị mới của mọi entity đã đổi.** Vì vậy nó ghi được audit cho mọi đường sửa đi qua EF Core mà không cần dev nhớ:

```csharp
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace PayoutHub.Infrastructure.Persistence.Auditing;

public sealed class AuditInterceptor(ICurrentUser currentUser, TimeProvider clock) : SaveChangesInterceptor
{
    private static readonly HashSet<string> Masked = ["BankAccountNumber"];

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData, InterceptionResult<int> result)
    {
        AddAuditEntries(eventData.Context);
        return result;
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData, InterceptionResult<int> result, CancellationToken ct = default)
    {
        AddAuditEntries(eventData.Context);
        return ValueTask.FromResult(result);
    }

    private void AddAuditEntries(DbContext? db)
    {
        if (db is null) return;
        db.ChangeTracker.DetectChanges();

        var entries = db.ChangeTracker.Entries()
            .Where(e => e.Entity is not AuditEntry)
            .Where(e => e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .ToList();

        foreach (var e in entries)
        {
            var changes = e.Properties
                .Where(p => e.State != EntityState.Modified || p.IsModified)
                .ToDictionary(
                    p => p.Metadata.Name,
                    p => Masked.Contains(p.Metadata.Name)
                        ? new { old = (object?)"***", @new = (object?)"***" }
                        : new { old = p.OriginalValue, @new = p.CurrentValue });

            db.Add(new AuditEntry(
                entity: e.Metadata.ClrType.Name,
                key: string.Join(",", e.Properties.Where(p => p.Metadata.IsPrimaryKey()).Select(p => p.CurrentValue)),
                action: e.State.ToString(),
                changesJson: JsonSerializer.Serialize(changes),
                userId: currentUser.Id,
                atUtc: clock.GetUtcNow()));
        }
    }
}
```

```csharp
// Program.cs (ICurrentUser đọc user id từ claim, giống ITenantContext ở trang multi-tenancy)
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<AuditInterceptor>();
builder.Services.AddDbContext<PayoutDbContext>((sp, options) => options
    .UseSqlServer(connectionString)
    .AddInterceptors(sp.GetRequiredService<AuditInterceptor>()));
```

- Dòng audit được `Add` vào **cùng context**, nên nó đi cùng transaction với thay đổi: save lỗi thì cả hai cùng rollback. Ví dụ trên Microsoft Learn ghi audit qua một context riêng để ghi được cả lần save thất bại; đổi lại audit và dữ liệu không còn chung transaction.
- Interceptor đăng ký scoped vì nó giữ `ICurrentUser` của request; Microsoft Learn cũng nhắc interceptor có state không được dùng chung giữa các context.
- Entity `Added` dùng khoá identity thì lúc này khoá còn là giá trị tạm. Muốn có id thật, ghi ở `SavedChangesAsync` hoặc dùng khoá sinh sẵn ở app (GUID).

::: details Câu hỏi thường gặp
- How do you write an EF Core SaveChanges interceptor for auditing?
- SaveChanges interceptor hoạt động thế nào?
- Should audit rows be saved in the same transaction?
- Audit ghi cùng transaction hay context riêng?
:::

### Thay đổi đi vòng qua interceptor: ExecuteUpdate và raw SQL {#interceptor-gaps}

**Interceptor chỉ thấy những gì đi qua change tracker, nên `ExecuteUpdate`, `ExecuteDelete`, raw SQL và script tay đều không để lại dòng audit.** `ExecuteUpdate` gửi thẳng một câu `UPDATE` xuống database mà không nạp entity, nên không có giá trị gốc nào để so. Đây là chỗ nó rất nhanh ở [UPDATE có điều kiện](/data/transactions#conditional-update), và cũng là chỗ audit lọt.

- Với dữ liệu tiền, chọn một luật: mọi thay đổi số tiền đi qua entity và `SaveChanges`, hoặc chỗ dùng `ExecuteUpdate` phải tự ghi audit trong cùng transaction.
- Người sửa thẳng trong SSMS thì app không bao giờ biết. Lớp chặn cho trường hợp này nằm ở database: [temporal table](#temporal-table) và quyền.

::: details Câu hỏi thường gặp
- Does ExecuteUpdate trigger SaveChanges interceptors?
- ExecuteUpdate có ghi audit không?
- Sửa thẳng trong SSMS thì audit có bắt được không?
:::

## 5. Bậc 3: bảng audit append-only, chỉ cho INSERT {#append-only}

**Audit log chỉ đáng tin khi chính người bị kiểm tra không sửa được nó, nên tài khoản của app chỉ được INSERT vào bảng audit.**

```sql
-- payouthub_app là login app dùng để chạy
GRANT INSERT, SELECT ON dbo.AuditEntries TO payouthub_app;
DENY UPDATE, DELETE ON dbo.AuditEntries TO payouthub_app;
```

- Code không có method sửa hay xoá `AuditEntry`; quyền ở database đảm bảo cả khi có code lỗi hoặc ai đó dùng connection string của app.
- DBA và `sysadmin` vẫn sửa được. SQL Server 2022 và Azure SQL có **append-only ledger table**: chặn `UPDATE`, `DELETE` ở mức hệ thống, kể cả với người có quyền cao, và cho kiểm chứng dữ liệu không bị sửa.
- Bảng audit lớn rất nhanh vì chỉ tăng; partition theo tháng và archive như [bảng click](/data/large-tables#archive).

::: details Câu hỏi thường gặp
- How do you make an audit table tamper-proof?
- Bảng audit append-only là gì?
- What is a SQL Server ledger table?
- DBA có sửa được audit log không?
:::

## 6. Temporal table: SQL Server tự giữ mọi phiên bản dòng {#temporal-table}

**Temporal table (có từ SQL Server 2016) chép phiên bản cũ của dòng sang bảng history mỗi lần `UPDATE` hoặc `DELETE`, nên mọi đường sửa đều để lại dấu vết, kể cả SSMS.** EF Core cấu hình và truy vấn được nó:

```csharp
// ConversionConfiguration.cs
builder.ToTable("Conversions", t => t.IsTemporal());

// Xem mọi phiên bản của conversion 42
var history = await db.Conversions
    .TemporalAll()
    .Where(c => c.Id == 42)
    .OrderBy(c => EF.Property<DateTime>(c, "PeriodStart"))
    .ToListAsync();
```

- Mỗi phiên bản có `PeriodStart`, `PeriodEnd` (UTC, lấy theo thời điểm bắt đầu transaction); `TemporalAsOf(t)` trả dòng như tại thời điểm `t`.
- Temporal table **chỉ ghi khoảng thời gian**, không ghi ai sửa. Muốn biết người sửa, thêm cột `ModifiedBy` do app gán mỗi lần lưu; với `DELETE`, dòng history vẫn mang `ModifiedBy` của lần sửa trước, không phải người xoá.
- Vì vậy temporal table bổ sung cho bảng audit, không thay nó: một bên chắc chắn bắt mọi thay đổi, một bên biết ai và vì sao.

::: details Câu hỏi thường gặp
- What is a SQL Server temporal table?
- Temporal table có ghi ai sửa không?
- How do I query history with EF Core temporal tables?
- Temporal table hay bảng audit riêng?
:::

## 7. Audit log khác log ứng dụng và event sourcing {#vs-logging}

**Ba thứ đều ghi lại chuyện đã xảy ra, nhưng khác nhau ở người đọc, thời gian giữ, và việc nó có phải nguồn sự thật hay không.**

- **Log ứng dụng** ghi những gì code đang làm để dev điều tra lỗi, nên nó bị lọc theo log level, cắt bớt và xoá sau một thời gian. Audit log phục vụ nghiệp vụ và kiểm toán, phải đủ từng thay đổi và giữ theo chính sách, thường nhiều năm. Hai thứ nối nhau qua trace id ([logging](/aspnet-core/logging#scopes)).
- **Event sourcing** dùng chuỗi event làm dữ liệu chính, trạng thái được dựng lại bằng replay. PayoutHub vẫn coi bảng `Conversions` là nguồn chính; xoá bảng audit thì app vẫn chạy. Event sourcing cho lịch sử đầy đủ nhưng đổi cả cách lưu và đọc dữ liệu, nên không chọn nó chỉ để có audit ([event sourcing](/system-design/read-models#event-sourcing)).

::: details Câu hỏi thường gặp
- Audit log vs application log vs event sourcing?
- Dùng ILogger hay Serilog làm audit log được không?
- Có cần event sourcing để có audit log không?
:::

## 8. Không ghi PII vào audit log {#no-pii}

**Audit log giữ lâu và được nhiều người đọc, nên mọi dữ liệu cá nhân chép vào đó sống lâu hơn và lộ rộng hơn bản gốc.** Số tài khoản ngân hàng, email, số giấy tờ của affiliate (PII: personally identifiable information, thông tin định danh cá nhân) bị che trong code ở trên bằng `***`.

- Ghi "trường `BankAccountNumber` đã đổi" là đủ cho kiểm toán; không cần giá trị.
- Bảng append-only không xoá được, nên khi affiliate yêu cầu xoá dữ liệu cá nhân thì PII đã chép vào audit thành vấn đề. Không chép ngay từ đầu là cách dễ nhất (nhận định).
- Phân loại dữ liệu nhạy cảm xem ở [data security](/aspnet-core/api-security#data-classification).

::: details Câu hỏi thường gặp
- Should audit logs contain personal data?
- Audit log có nên ghi PII không?
- How do you handle GDPR erasure with an append-only audit table?
:::

## 9. Trade-off khi chọn cách ghi audit {#trade-offs}

**Mỗi bậc bắt được nhiều đường sửa hơn bậc trước, nhưng biết ít hơn về ý định nghiệp vụ, nên dữ liệu tiền thường cần hai lớp.**

- Interceptor biết ai sửa và qua request nào, nhưng lọt `ExecuteUpdate` và SSMS. Temporal table bắt mọi đường, nhưng không biết ai và vì sao.
- Với PayoutHub: interceptor + bảng append-only cho mọi bảng có tiền, temporal table cho `Conversions` và `Payouts` (nhận định).
- Bảng tra cứu (danh mục quốc gia, cấu hình hiển thị) thường không cần audit; thêm vào chỉ làm bảng audit phình nhanh.

::: details Câu hỏi thường gặp
- Interceptor or temporal table for auditing?
- Bảng nào cần audit, bảng nào không?
- How much does auditing cost in storage and performance?
:::

## Câu hỏi phỏng vấn về audit log {#interview}

**Câu hay gặp nhất là thiết kế audit cho dữ liệu tiền; câu phân biệt với event sourcing nằm ở [read model](/system-design/read-models#event-source-q).**

### Thiết kế audit log cho hệ thống trả tiền thế nào? {#design-audit-log}

::: tip Trả lời nhanh
Ghi ai, thực thể, khoá, giá trị cũ và mới, lúc nào, lý do; ghi tự động bằng `SaveChanges` interceptor trong cùng transaction; bảng chỉ cho INSERT; thêm temporal table để bắt cả đường sửa ngoài app; không chép PII. Xem [interceptor](#savechanges-interceptor) và [append-only](#append-only).
:::

::: details Câu trả lời mẫu (English)
- Each entry: who, entity, key, old and new values, when, reason, trace id.
- A SaveChanges interceptor reads the change tracker, so no developer has to remember.
- Same transaction as the change: both commit or both roll back.
- The app login can only INSERT into the audit table; a ledger table if admins must not edit it.
- ExecuteUpdate and raw SQL bypass it, so temporal tables catch everything at the database level.
- Mask personal data like bank account numbers.
:::

::: warning Bẫy & follow-up
- Follow-up: "ExecuteUpdate có bị audit không?" Không, vì nó không đi qua change tracker.
- Follow-up: "Audit ghi lỗi thì có chặn thay đổi không?" Cùng transaction thì có; đó là lựa chọn có chủ đích với dữ liệu tiền.
:::

::: details Câu hỏi thường gặp
- How would you build an audit trail with EF Core?
- Thiết kế audit trail cho payout thế nào?
- Audit log nên nằm cùng transaction không?
:::

## Tự kiểm tra: audit log {#self-check}

**Mỗi câu kiểm một cơ chế trên trang, thử trả lời trước khi mở đáp án.**

1. Vì sao interceptor phải chạy ở `SavingChanges` (trước khi lưu) chứ không chỉ ở `SavedChanges` (sau khi lưu)?

::: details Đáp án
Trước khi lưu, change tracker còn giữ giá trị gốc và cờ `IsModified`. Sau khi lưu xong, EF Core chấp nhận thay đổi và giá trị gốc thành giá trị mới, nên không còn "giá trị cũ" để ghi.
:::

2. Nếu một job gọi `ExecuteUpdate` để giảm commission hàng loạt, interceptor ghi được gì?

::: details Đáp án
Không ghi gì, vì `ExecuteUpdate` gửi thẳng SQL mà không qua change tracker. Job phải tự ghi audit trong cùng transaction, hoặc dựa vào temporal table để có lịch sử dòng.
:::

3. Đã có temporal table thì có cần bảng audit riêng không?

::: details Đáp án
Thường vẫn cần. Temporal table chỉ ghi khoảng thời gian của từng phiên bản, không ghi người sửa và lý do. Bảng audit (hoặc cột `ModifiedBy` do app gán) bù phần đó.
:::

## Nguồn {#sources}

- [Microsoft Learn · EF Core Interceptors](https://learn.microsoft.com/ef/core/logging-events-diagnostics/interceptors): `SaveChangesInterceptor`, ví dụ auditing dùng context riêng, interceptor có state.
- [Microsoft Learn · ExecuteUpdate and ExecuteDelete](https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete): không đi qua change tracker.
- [Microsoft Learn · Temporal tables (SQL Server)](https://learn.microsoft.com/en-us/sql/relational-databases/tables/temporal-tables)
- [Microsoft Learn · EF Core SQL Server temporal tables](https://learn.microsoft.com/en-us/ef/core/providers/sql-server/temporal-tables): `IsTemporal`, `TemporalAll`, `TemporalAsOf`, `PeriodStart`.
- [Microsoft Learn · Ledger overview](https://learn.microsoft.com/en-us/sql/relational-databases/security/ledger/ledger-overview): append-only ledger table, SQL Server 2022+.
- Nhận định: PII trong bảng append-only khó xoá, lựa chọn hai lớp audit cho PayoutHub.
