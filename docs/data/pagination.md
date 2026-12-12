---
title: "Phân trang: OFFSET, keyset và cursor"
---

# Phân trang: OFFSET, keyset và cursor

Phân trang là chia một danh sách dài thành từng phần nhỏ. Có hai cách hỏi DB "phần tiếp theo": **đếm vị trí** (OFFSET, "bỏ 1.800 dòng đầu") hoặc **neo theo giá trị** (keyset, "lấy sau dòng P50"). Hai cách khác nhau ở tốc độ trang sâu, ở chuyện dòng mới chen vào giữa, và ở việc màn hình có số trang hay không. Cursor pagination trong API là keyset gói lại cho client. Ví dụ xuyên suốt: danh sách payout `Pending` của PayoutHub, mới nhất ở trên, 50 dòng một trang. Trang này cần hiểu index trước: [Index là một danh bạ đã sắp xếp](/data/sql-performance#btree).

## Bản đồ chủ đề: phân trang OFFSET, keyset và cursor {#topic-map}

**Danh sách payout mới nhất ở trên được phân trang theo hai cách: OFFSET đếm từ đầu tới trang 37 (đọc rồi bỏ 1.800 dòng), còn keyset neo ở giá trị của P50, dòng cuối trang 1; cursor pagination gói giá trị đó thành chuỗi `nextCursor` base64 cho client.** Bốn bẫy hay bị hỏi (đánh dấu đỏ): OFFSET đọc rồi bỏ dòng ở trang sâu, dòng mới N đẩy mọi vị trí xuống, client trộn trang của hai thời điểm thì sót P50, và câu thường tra bảng rồi mới bỏ dòng. Góc dưới là năm nấc tối ưu một API `page=37` đang chậm: index, deferred join, `COUNT`, giới hạn trang, thêm cursor.

<div class="fig">
<svg viewBox="0 0 720 330" style="min-width: 0; max-width: 720px; margin-inline: auto" role="group" aria-label="Danh sách payout mới nhất ở trên. OFFSET đếm từ đầu tới trang 37, keyset neo ở P50, dòng mới N chen lên đầu, client giữ cache từng trang và chuỗi nextCursor, góc dưới là các nấc tối ưu một API page=37 đang chậm.">
  <defs>
    <marker id="pgAcc" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker>
    <marker id="pgBad" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker>
  </defs>
  <text x="60" y="30" font-size="13" font-weight="700">Payouts, mới nhất ở trên</text>
  <rect class="box" x="60" y="72" width="160" height="22" rx="4"/><text x="72" y="87" font-size="12">P1</text>
  <rect class="box" x="60" y="100" width="160" height="22" rx="4"/><text x="72" y="115" font-size="12">P2</text>
  <text x="140" y="138" font-size="13" text-anchor="middle" class="muted">⋮</text>
  <rect class="box" x="60" y="146" width="160" height="22" rx="4"/><text x="72" y="161" font-size="12">P49</text>
  <rect class="box" x="60" y="202" width="160" height="22" rx="4"/><text x="72" y="217" font-size="12">P51</text>
  <text x="140" y="240" font-size="13" text-anchor="middle" class="muted">⋮</text>
  <rect class="box" x="60" y="248" width="160" height="22" rx="4"/><text x="72" y="263" font-size="12">P1801 … P1850</text>
  <text x="232" y="263" font-size="12" class="muted">trang 37</text>
  <path class="ln" d="M226 72 H232 V196 H226"/>
  <text x="240" y="138" font-size="12" class="muted">trang 1</text>
  <a style="text-decoration: none" :href="$withBase('/data/pagination#offset')" aria-label="OFFSET đếm vị trí">
    <path class="lnBad dash" d="M40 50 V259 H58" marker-end="url(#pgBad)"/>
    <text x="60" y="300" font-size="12.5" font-weight="700" class="badT">1 · OFFSET 1800: đọc rồi bỏ 1.800 dòng</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/pagination#new-rows')" aria-label="Dòng mới chen vào">
    <rect class="boxBad" x="60" y="44" width="160" height="22" rx="4"/><text x="72" y="59" font-size="12" class="badT">N · vừa tạo</text>
    <text x="232" y="59" font-size="12.5" font-weight="700" class="badT">3 · N đẩy mọi vị trí xuống</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/pagination#keyset')" aria-label="Keyset neo theo giá trị">
    <rect class="boxAcc" x="60" y="174" width="160" height="22" rx="4"/><text x="72" y="189" font-size="12" class="accT">P50 · dòng cuối trang 1</text>
    <path class="lnAcc" d="M244 200 V174 H262 L256 180 L262 186 H244"/>
    <text x="268" y="218" font-size="12.5" font-weight="700" class="accT">2 · keyset: neo ở P50</text>
  </a>
  <rect class="box dash" x="440" y="20" width="260" height="190" rx="10"/>
  <text x="456" y="42" font-size="13" font-weight="700">Client</text>
  <a style="text-decoration: none" :href="$withBase('/data/pagination#cache')" aria-label="Cache từng trang">
    <rect class="box" x="456" y="52" width="228" height="30" rx="6"/><text x="468" y="72" font-size="12">trang 1 · tải lại 10:05 (có N)</text>
    <rect class="box" x="456" y="88" width="228" height="30" rx="6"/><text x="468" y="108" font-size="12">trang 2 · cache 10:00 (từ P51)</text>
    <text x="456" y="138" font-size="12.5" font-weight="700" class="badT">4 · trộn hai lúc: sót P50</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/pagination#cursor')" aria-label="Cursor pagination">
    <path class="lnAcc dash" d="M264 180 L454 172" marker-end="url(#pgAcc)"/>
    <rect class="boxAcc" x="456" y="150" width="228" height="48" rx="6"/>
    <text x="468" y="170" font-size="12.5" font-weight="700" class="accT">5 · nextCursor: "eyJDIjoi…"</text>
    <text x="468" y="188" font-size="11.5">= base64(CreatedAt, Id của P50)</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/pagination#speed-up-offset')" aria-label="Tối ưu API page=37 đang chậm">
    <rect class="box" x="440" y="226" width="260" height="88" rx="10"/>
    <text x="456" y="250" font-size="12.5" font-weight="700">6 · API page=37 chậm: 5 nấc</text>
    <path class="ln" d="M468 262 V306 M492 262 V306 M468 270 H492 M468 279 H492 M468 288 H492 M468 297 H492 M468 306 H492"/>
    <text x="504" y="279" font-size="11.5">index · deferred join · COUNT</text>
    <text x="504" y="299" font-size="11.5">giới hạn trang · thêm cursor</text>
  </a>
</svg>
<p class="fig-caption">Ôn lại: vì sao mũi tên OFFSET phải đi qua từng dòng? Vì sao N làm OFFSET lặp dòng mà keyset thì không? Trang 2 lấy từ cache, trang 1 tải lại: P50 đi đâu?</p>
</div>

::: details Câu hỏi thường gặp
- What is the difference between offset and keyset pagination?
- Phân trang OFFSET và keyset khác nhau thế nào?
- How does cursor-based pagination work?
- Cursor pagination hoạt động ra sao?
- Vì sao trang sâu chậm và dòng bị lặp khi phân trang?
:::

## 1. Vấn đề của phân trang: trang càng sâu càng chậm, và dòng cứ lặp {#problem}

**Phân trang kiểu `?page=37` vừa chậm dần ở trang sâu vừa lặp dòng khi có payout mới, và hai cái đau có chung một gốc: hỏi DB theo vị trí.**

API danh sách payout viết kiểu quen tay: `?page=37&pageSize=50`, bên trong là `Skip((page - 1) * 50).Take(50)`. Hai cái đau xuất hiện khi bảng lớn và có người ghi liên tục:

- Trang 1 trả trong vài ms, trang 37 mất cả giây, trang 2.000 thì timeout. Thêm index không chữa hết.
- Người dùng bấm "trang sau" thì thấy lại một dòng vừa xem ở trang trước, vì giữa hai lần bấm có payout mới được tạo.

Hai cái đau có chung một gốc: hỏi DB theo **vị trí**. Mục 2 nói vì sao vị trí đắt, mục 3 đổi sang hỏi theo **giá trị**.

::: details Câu hỏi thường gặp
- Why do deep pages get slower with Skip and Take?
- Vì sao `Skip/Take` trang càng sâu càng chậm?
- Why do I see the same row on two pages?
- Bấm trang sau lại thấy dòng vừa xem, vì sao?
:::

## 2. OFFSET pagination: đếm vị trí {#offset}

**Index lưu giá trị đã sắp xếp, không lưu số thứ tự của dòng. Muốn tới dòng thứ 1.801 thì phải đi qua 1.800 dòng trước để đếm.** B-tree của SQL Server cho phép seek thẳng tới "dòng có `CreatedAt` = X" vì các page trung gian chứa khoảng giá trị, nhưng không page nào ghi "nhánh này có bao nhiêu dòng". Vì vậy:

- `OFFSET 1800 ROWS FETCH NEXT 50 ROWS ONLY` đọc 1.850 dòng, trả 50. Trang càng sâu, phần đọc rồi bỏ càng lớn. Có index đúng thì chỉ là đọc thừa trên index; `SELECT *` mà index không phủ cột thì mỗi dòng bị bỏ còn có thể tốn thêm một lần tra sang bảng (Key Lookup), hoặc optimizer bỏ index quay về quét cả bảng.
- Màn hình hiện "Trang 37 / 412" còn cần `COUNT(*)`, và câu này đếm **mọi** dòng khớp điều kiện ở mỗi request. Nhiều khi nó chậm hơn chính câu lấy dữ liệu.
- Có dòng mới chen lên đầu thì vị trí của mọi dòng phía sau dịch xuống một, nên "bỏ 50 dòng đầu" lần sau bỏ khác lần trước (mục 4).

```csharp
// page bắt đầu từ 1; ORDER BY phải có Id để thứ tự không đổi giữa hai lần gọi
public Task<List<PayoutRow>> GetPageAsync(int page, CancellationToken ct) =>
    db.Payouts
        .Where(p => p.Status == PayoutStatus.Pending)
        .OrderByDescending(p => p.CreatedAt)
        .ThenByDescending(p => p.Id)
        .Skip((page - 1) * 50)
        .Take(50)
        .Select(p => new PayoutRow(p.Id, p.Amount, p.CreatedAt, p.AffiliateId))
        .ToListAsync(ct);
```

EF Core dịch `Skip/Take` thành `OFFSET ... FETCH`. Thiếu `ThenByDescending(p => p.Id)` thì các dòng trùng `CreatedAt` có thể đổi chỗ giữa hai lần chạy, cùng một dòng hiện ở hai trang.

::: details Câu hỏi thường gặp
- Why is OFFSET slow on deep pages even with an index?
- Vì sao OFFSET chậm ở trang sâu dù có index?
- How does EF Core translate Skip and Take?
- Vì sao `ORDER BY` phải có thêm `Id`?
- `COUNT(*)` cho tổng số trang tốn gì?
:::

### Khi nào OFFSET pagination vẫn là lựa chọn đúng {#when-offset}

**OFFSET không phải lỗi thiết kế: nó trả lời được câu "trang 37 có gì", điều keyset không làm được.** `OFFSET ... FETCH` có từ SQL Server 2012 và theo chuẩn SQL:2008; trước đó người ta tự viết bằng `ROW_NUMBER()`. Chi phí đọc rồi bỏ chỉ đau ở trang sâu, nên:

- **Hợp OFFSET:** màn hình quản trị có số trang và nút nhảy trang, người dùng hầu như chỉ xem vài trang đầu, cho sắp theo nhiều cột tuỳ ý.
- **Hợp keyset/cursor:** cuộn vô hạn, API cho hệ khác kéo hết dữ liệu, export theo lô, bảng lớn mà người dùng đi rất sâu.
- Chọn theo **kiểu màn hình**, không chọn keyset cho mọi chỗ ngay từ đầu (nhận định): keyset cần thứ tự ổn định, index khớp cho từng kiểu sắp, và màn hình mất số trang.

::: details Câu hỏi thường gặp
- When should you still use offset pagination?
- Khi nào vẫn nên dùng OFFSET?
- Should every list use keyset pagination?
- Màn hình quản trị có số trang thì chọn kiểu phân trang nào?
:::

## 3. Keyset pagination: neo theo giá trị của dòng cuối {#keyset}

**Keyset pagination (seek method) nhớ giá trị sắp xếp của dòng cuối trang trước, rồi seek thẳng tới ngay sau nó. Seek tới một giá trị là việc index làm giỏi nhất, nên trang 2 hay trang 2.000 đều là một lần seek và đọc 50 dòng.** Hai giá trị đó do client giữ và gửi lại ở mỗi lần gọi trang sau:

```sql
-- Hai giá trị lấy từ dòng cuối cùng của trang trước (P50)
DECLARE @lastCreatedAt datetime2 = '2026-11-30T09:15:00';
DECLARE @lastId int = 48213;

SELECT TOP (50) Id, AffiliateId, Amount, CreatedAt
FROM Payouts
WHERE
    Status = 'Pending'
    AND (
        CreatedAt < @lastCreatedAt
        -- trùng CreatedAt thì Id quyết định ai đứng sau
        OR (CreatedAt = @lastCreatedAt AND Id < @lastId)
    )
ORDER BY CreatedAt DESC, Id DESC;
```

```csharp
// lastCreatedAt và lastId lấy từ dòng cuối cùng của trang trước
public Task<List<PayoutRow>> GetNextPageAsync(DateTime lastCreatedAt, int lastId, CancellationToken ct) =>
    db.Payouts
        .Where(p => p.Status == PayoutStatus.Pending)
        .Where(p =>
            p.CreatedAt < lastCreatedAt
            || (p.CreatedAt == lastCreatedAt && p.Id < lastId))
        .OrderByDescending(p => p.CreatedAt)
        .ThenByDescending(p => p.Id)
        .Select(p => new PayoutRow(p.Id, p.Amount, p.CreatedAt, p.AffiliateId))
        .Take(50)
        .ToListAsync(ct);
```

- Sắp mới nhất ở trên (`DESC`) nên "sau P50" nghĩa là **nhỏ hơn** P50; sắp tăng dần thì đổi `<` thành `>`.
- `Id` có mặt vì `CreatedAt` có thể trùng: thiếu nó thì dòng trùng thời điểm ở ranh giới trang bị mất hoặc lặp. Index `(Status, CreatedAt)` đã mang sẵn `Id` ở cuối khoá (vì `Id` là khoá của clustered index), nên câu này vẫn là một lần seek. Hai lần `.Where()` được EF Core ghép bằng `AND`, tách ra cho dễ đọc không tốn gì.
- Đổi lại: không nhảy thẳng tới "trang 37" được, không có "Trang 37 / 412". Chỉ có trang sau, trang trước (mục 5) và về đầu.

::: details Câu hỏi thường gặp
- What is keyset pagination (seek method)?
- Keyset pagination là gì?
- Why include Id in the keyset condition?
- Keyset có nhảy tới trang 37 được không?
- Viết keyset pagination bằng EF Core thế nào?
:::

## 4. Dòng mới chen vào giữa hai lần gọi trang {#new-rows}

**OFFSET đếm theo vị trí, keyset neo theo giá trị. Có dòng mới chen lên đầu thì vị trí của mọi dòng phía sau dịch đi, còn giá trị của P50 thì không đổi.** Trang 1 đã trả P1..P50, rồi payout N được tạo:

```text
Trước:   [P1 P2 ... P49 P50] P51 P52 ...        trang 1 = P1..P50
Có N:    N P1 P2 ... P49 [P50 P51 ...]

OFFSET 50   bỏ 50 dòng đầu (N, P1..P49)   → trang 2 bắt đầu bằng P50: lặp lại
Keyset      sau P50                       → trang 2 bắt đầu bằng P51: không lặp
            N nằm trước trang 1 nên không ở trang sau nào; về trang đầu thì thấy
```

- Keyset vẫn **không phải ảnh chụp** dữ liệu. Dòng mới có giá trị sắp xếp nằm sau con trỏ thì vẫn hiện ở trang sau (vd sắp `ASC`, dòng mới vào cuối). Dòng đổi cột sắp xếp hoặc rời điều kiện lọc (payout được duyệt, hết `Pending`) thì biến khỏi các trang sau.
- Cần ảnh chụp thật (export đối soát phải khớp một thời điểm) thì cố định mốc: thêm `CreatedAt <= @snapshotAt` vào mọi trang, hoặc chạy trong một transaction `SNAPSHOT`. Màn hình người xem thường không cần.

::: details Câu hỏi thường gặp
- What happens to pagination when new rows are inserted?
- Có dòng mới chen vào thì OFFSET và keyset khác nhau thế nào?
- Is keyset pagination a snapshot?
- Export đối soát cần ảnh chụp dữ liệu thì làm sao?
:::

### Quay lại trang 1 và cache từng trang khi phân trang {#cache}

**Cursor của trang sau phải lấy từ dòng cuối của trang đang hiển thị. Hai trang lấy ở hai thời điểm khác nhau thì ranh giới giữa chúng không còn khớp.** Người dùng đang ở trang 2 (lấy lúc 10:00, từ P51), bấm về trang 1:

- **Trang 1 lấy từ cache 10:00:** vẫn là P1..P50, khớp với trang 2. Chưa thấy N, nhưng không sót, không lặp.
- **Trang 1 tải lại lúc 10:05:** N, P1..P49. P50 bị đẩy ra khỏi trang 1. Nếu bấm "trang sau" mà dùng lại trang 2 trong cache (bắt đầu từ P51) thì **P50 không nằm ở trang nào**. Cách đúng: tính lại cursor từ dòng cuối của trang 1 mới (P49), trang 2 lấy lại thành P50..P99, bỏ cache trang 2 cũ.
- Với OFFSET thì ngược lại: trang 1 cache cũ (P1..P50) cộng trang 2 lấy mới (`OFFSET 50`, bắt đầu từ P50) cho ra P50 **lặp**.

Cache theo từng cursor không sai, cái sai là ghép trang của hai thời điểm. Danh sách cuộn vô hạn né chuyện này bằng cách không bao giờ tải lại trang đầu: hỏi riêng phần mới phía trên dòng đầu đang hiển thị, hiện nút "Có 3 payout mới", bấm thì chèn lên đầu danh sách:

```sql
-- @firstCreatedAt, @firstId: dòng đầu tiên đang hiển thị (P1)
SELECT COUNT(*)
FROM Payouts
WHERE
    Status = 'Pending'
    AND (
        CreatedAt > @firstCreatedAt
        OR (CreatedAt = @firstCreatedAt AND Id > @firstId)
    );
```

::: details Câu hỏi thường gặp
- Can you cache pages with cursor pagination?
- Cache từng trang thì có bị sót dòng không?
- How does infinite scroll show "3 new items"?
- Tải lại trang 1 rồi dùng trang 2 trong cache thì mất dòng nào?
:::

## 5. Cursor pagination trong API {#cursor}

**<T>Cursor pagination</T> là keyset gói lại: server mã hoá giá trị sắp xếp của dòng cuối thành một chuỗi mờ (opaque), client chỉ việc gửi lại chuỗi đó. Vì client không biết bên trong chứa gì, server đổi được cách sắp mà không phá client.**

```json
{
  "items": [ "... 50 payout ..." ],
  "nextCursor": "eyJDIjoiMjAyNi0xMS0zMFQwOToxNTowMCIsIklkIjo0ODIxMywiUyI6Im5ld2VzdCJ9",
  "hasMore": true
}
```

Chuỗi đó là base64url của `{"C":"2026-11-30T09:15:00","Id":48213,"S":"newest"}`: hai giá trị của P50 cộng tên kiểu sắp. Server giải mã ra `@lastCreatedAt`, `@lastId` rồi chạy đúng câu keyset ở [mục 3](#keyset).

::: code-group

```csharp [PayoutCursor.cs]
using System.Buffers.Text;
using System.Text.Json;

namespace PayoutHub.Api.Paging;

// Giá trị sắp xếp của một dòng + kiểu sắp đã tạo ra cursor
public sealed record PayoutCursor(DateTime C, int Id, string S)
{
    public string Encode() =>
        Base64Url.EncodeToString(JsonSerializer.SerializeToUtf8Bytes(this));

    public static bool TryDecode(string? token, string expectedSort, out PayoutCursor? cursor)
    {
        cursor = null;
        if (string.IsNullOrEmpty(token)) return false;
        try
        {
            cursor = JsonSerializer.Deserialize<PayoutCursor>(Base64Url.DecodeFromChars(token));
        }
        catch (Exception ex) when (ex is FormatException or JsonException)
        {
            return false;
        }
        // cursor tạo cho kiểu sắp khác thì không dùng được
        return cursor is not null && cursor.S == expectedSort;
    }
}
```

```csharp [PayoutsController.cs]
using Microsoft.AspNetCore.Mvc;
using PayoutHub.Api.Paging;

namespace PayoutHub.Api.Controllers;

[ApiController]
[Route("api/payouts")]
public sealed class PayoutsController(PayoutQueries queries) : ControllerBase
{
    private const int PageSize = 50;

    [HttpGet("pending")]
    public async Task<IActionResult> GetPending(string? cursor, CancellationToken ct)
    {
        PayoutCursor? after = null;
        if (cursor is not null && !PayoutCursor.TryDecode(cursor, "newest", out after))
            return Problem(statusCode: 400, title: "Cursor không hợp lệ hoặc đã đổi kiểu sắp.");

        // lấy dư 1 dòng: có dòng thứ 51 nghĩa là còn trang sau
        var rows = await queries.GetPendingAsync(after, PageSize + 1, ct);
        var hasMore = rows.Count > PageSize;
        var items = rows.Take(PageSize).ToList();

        var last = items.LastOrDefault();
        var next = hasMore && last is not null
            ? new PayoutCursor(last.CreatedAt, last.Id, "newest").Encode()
            : null;

        return Ok(new { items, nextCursor = next, hasMore });
    }
}
```

:::

`PayoutQueries.GetPendingAsync` là method `GetNextPageAsync` ở [mục 3](#keyset), chỉ thêm nhánh `after is null` (trang đầu, bỏ điều kiện keyset) và nhận `take`. `Base64Url` có sẵn từ .NET 9.

::: details Câu hỏi thường gặp
- How do you implement cursor pagination in ASP.NET Core?
- Cài cursor pagination trong API thế nào?
- What is inside an opaque cursor?
- Vì sao cursor nên là chuỗi mờ (opaque)?
:::

### Chi tiết cursor pagination: hết trang, trang trước, cursor hỏng {#cursor-details}

**Mọi chi tiết hay bị hỏi của cursor pagination đều suy ra từ việc cursor chỉ chứa giá trị sắp xếp của một dòng (cộng kiểu sắp).**

Chỗ hay bị hỏi khi đi vào chi tiết, mỗi ý suy ra từ việc cursor chỉ chứa **giá trị**:

- **Hết trang:** lấy `PageSize + 1` dòng. Có dòng thừa thì còn trang sau, không cần `COUNT(*)`. Hết thì `nextCursor = null`.
- **Trang trước:** lấy cursor từ dòng **đầu** trang hiện tại, đảo cả phép so sánh lẫn chiều sắp (`>` và `ORDER BY CreatedAt, Id` tăng dần), lấy 50 dòng, rồi đảo lại thứ tự trong bộ nhớ trước khi trả về.
- **Đổi kiểu sắp hoặc bộ lọc:** cursor của "mới nhất" mang giá trị `CreatedAt`, đem dùng cho "số tiền lớn nhất" là vô nghĩa. Vì vậy cursor ghi kèm kiểu sắp (`"S"`), lệch thì trả 400 và client quay về trang đầu. Mỗi kiểu sắp cần cột phá hoà `Id` và index riêng, vd `(Status, Amount, Id)`.
- **Cursor bị sửa hoặc hỏng:** giải mã lỗi thì trả 400, không để thành 500. Sửa giá trị bên trong không gây SQL injection vì chúng đi vào query dưới dạng tham số, và không lộ dữ liệu người khác vì điều kiện phân quyền (vd `AffiliateId = @currentAffiliate`) vẫn nằm trong `WHERE`. Base64 không phải mã hoá: ai cũng đọc được, nên đừng nhét gì bí mật vào. Không muốn client tự chế cursor thì ký thêm <T>HMAC</T> (chữ ký bằng khoá bí mật của server), đa số API không cần.
- **Dòng làm mốc bị xoá:** không sao, vì so theo giá trị, P50 không cần còn tồn tại. Kiểu chỉ gửi Id (như Stripe `starting_after=po_123`) thì server phải tra Id đó ra giá trị sắp xếp trước, thêm một lần seek (nhận định về cách cài đặt).

::: details Câu hỏi thường gặp
- How do you know there is a next page without COUNT?
- Làm sao biết còn trang sau mà không cần `COUNT(*)`?
- How do you implement "previous page" with a cursor?
- Client sửa cursor thì có nguy hiểm không?
- Đổi kiểu sắp thì cursor cũ còn dùng được không?
:::

### Cursor pagination ở các API lớn: Stripe, GraphQL, Microsoft {#cursor-big-apis}

**Stripe, GraphQL Relay và Microsoft REST API Guidelines đều làm cùng một ý cursor pagination, chỉ khác tên tham số.**

- **API lớn làm cùng một ý:** Stripe dùng `limit`, `starting_after`, `ending_before` và trả `has_more`. GraphQL theo Relay connection spec dùng `first`/`after`, `last`/`before` và `pageInfo { hasNextPage endCursor }`. Microsoft REST API Guidelines gọi là server-driven paging: response trả sẵn `@nextLink` là URL đầy đủ của trang sau, client chỉ việc gọi theo.

::: details Câu hỏi thường gặp
- How does Stripe paginate its API?
- GraphQL Relay connection phân trang thế nào?
- What is server-driven paging with nextLink?
- `starting_after` và `has_more` của Stripe là gì?
:::

### Cursor của SQL Server khác cursor pagination {#sql-server-cursor}

**`DECLARE c CURSOR ... FETCH NEXT` là duyệt từng dòng phía server và giữ tài nguyên giữa các lần fetch, nên không dùng cho phân trang web: mỗi trang là một HTTP request riêng, không giữ connection giữa các trang.** Nó hay bị hỏi theo kiểu "vì sao tránh cursor": xử lý từng dòng một chậm hơn nhiều so với một câu lệnh xử lý cả tập dòng (set-based). Trùng tên với cursor pagination là trùng hợp.

::: details Câu hỏi thường gặp
- Is cursor pagination the same as a SQL Server cursor?
- Cursor pagination có phải `DECLARE CURSOR` không?
- Why avoid SQL Server cursors?
- Vì sao nên tránh cursor trong SQL Server?
:::

## 6. Tối ưu một API OFFSET đang chậm {#speed-up-offset}

**Client cũ đã gọi `?page=37`, không đổi API ngay được. Chi phí nằm ở ba chỗ: tìm đúng thứ tự, đọc rồi bỏ dòng, và đếm tổng. Mỗi nấc dưới chữa một chỗ, rẻ trước đắt sau.** Đo trước bằng logical reads ([cách đo](/data/sql-performance#statistics-io)) để biết chậm ở câu lấy dữ liệu hay ở `COUNT(*)`.

::: details Câu hỏi thường gặp
- How do you optimize a slow offset-based API?
- API `page=37` đang chậm thì tối ưu thế nào?
- Where does the cost of OFFSET pagination come from?
- Tối ưu OFFSET mà không đổi API được không?
:::

### Nấc 1 tối ưu OFFSET: index khớp WHERE, ORDER BY và Id {#offset-index}

**Index có thứ tự đúng như `ORDER BY` thì DB đọc ra là đã sắp xong, không phải gom hết rồi Sort.** Với `WHERE Status = 'Pending' ORDER BY CreatedAt DESC, Id DESC`: index `(Status, CreatedAt)` là đủ, vì `Id` đã nằm cuối khoá và SQL Server đọc index ngược được.

- Không tạo index cho mọi kiểu lọc. Index là bản sao phải ghi thêm ở mỗi INSERT/UPDATE; chiều đọc thì câu query chỉ dùng index nó chọn, nhưng index thừa vẫn chiếm RAM và làm ghi chậm. Chọn theo vài query nóng nhất, xoá index không ai đọc: [Giá của index](/data/sql-performance#index-cost).
- Kiểm bằng plan: hết Sort, hết Scan. Xem [Bốn cờ đỏ](/data/sql-performance#red-flags).

::: details Câu hỏi thường gặp
- Which index makes an ORDER BY query avoid a Sort?
- Index nào cho câu `WHERE Status ORDER BY CreatedAt DESC, Id DESC`?
- Should I create an index for every filter?
- Có nên tạo index cho mọi kiểu lọc không?
:::

### Nấc 2 tối ưu OFFSET: bỏ dòng trên index hẹp (deferred join) {#deferred-join}

**Câu OFFSET thường phải Key Lookup sang bảng cho cả những dòng sắp bị bỏ, vì bước bỏ dòng đứng sau bước tra; deferred join bỏ dòng ngay trên index hẹp rồi mới tra đúng 50 `Id`.**

**Index là một bảng nhỏ riêng mà SQL Server tự giữ cho đúng. Câu query không ghi tên index; optimizer tự chọn đọc ở đâu, dựa vào những cột câu đó cần.** Trang này dùng index:

```sql
CREATE INDEX IX_Status_CreatedAt ON Payouts (Status, CreatedAt);
```

- `IX_Status_CreatedAt` chỉ có 3 cột: `Status`, `CreatedAt` và `Id` (SQL Server tự thêm khoá của bảng vào mọi index), sắp sẵn theo đúng thứ tự đó.
- `Payouts` (bảng thật, tức clustered index) có đủ mọi cột, sắp theo `Id`.

Đây là hai vùng dữ liệu riêng trên đĩa, mỗi vùng là một tập page của riêng nó. `CREATE INDEX` chép 3 cột đó ra một vùng mới; từ đó mỗi lần ghi, SQL Server cập nhật cả hai:

```text
IX_Status_CreatedAt (sắp theo Status, CreatedAt)     Payouts (sắp theo Id)
Status    CreatedAt         Id                       Id    AffiliateId  Amount     CreatedAt         Status   Note ...
Pending   2026-11-30 09:15  48213                    17    A-8          1.200.000  2026-01-04 08:00  Paid     ...
Pending   2026-11-30 09:14  48190                    902   A-3          450.000    2026-01-05 10:20  Paid     ...
Pending   2026-11-30 09:10  48177                    ...
```

Trong execution plan, hai vùng hiện thành hai bước có tên riêng: `Index Seek (IX_Status_CreatedAt)` đọc vùng trái, `Key Lookup (PK_Payouts)` hoặc `Clustered Index Seek (PK_Payouts)` đọc vùng phải.

Câu thường lấy thêm `AffiliateId`, `Amount`, mà `IX_Status_CreatedAt` không có. Vì vậy với **mỗi** dòng đọc trong IX, SQL Server cầm `Id` sang `Payouts` lấy hai cột còn thiếu. Bước "cầm Id sang bảng tra" này tên là **Key Lookup**: SQL không có chữ JOIN nào, nhưng plan tự thêm một phép nối ngầm giữa IX và `Payouts`. Mỗi lần tra là một lần seek trong `Payouts`, khoảng 3 page. Plan chạy theo thứ tự: đọc IX, tra `Payouts`, **rồi mới** tới bước OFFSET bỏ dòng. Bước bỏ đứng sau bước tra, nên 1.800 dòng sắp bị bỏ cũng đã bị tra:

<div class="fig">
<svg viewBox="0 0 720 280" style="min-width: 0; max-width: 720px; margin-inline: auto" role="img" aria-label="Câu thường: 1.850 dòng trong IX_Status_CreatedAt đều sang Payouts tra cột, rồi mới bỏ 1.800. Deferred join: bỏ 1.800 dòng ngay trong IX, chỉ 50 Id sang Payouts tra.">
  <defs>
    <marker id="djBad" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker>
    <marker id="djOk" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headOk" d="M0 0L10 5L0 10z"/></marker>
  </defs>
  <text x="20" y="28" font-size="13" font-weight="700" class="badT">Câu thường: tra rồi mới bỏ</text>
  <rect class="box" x="20" y="44" width="140" height="170" rx="6"/>
  <text x="30" y="64" font-size="11" font-weight="600" class="mono">IX_Status_CreatedAt</text>
  <text x="30" y="88" font-size="10.5" class="mono">Pending · Id 17</text>
  <text x="30" y="110" font-size="10.5" class="mono">Pending · Id 902</text>
  <text x="30" y="132" font-size="10.5" class="mono">Pending · Id 4950</text>
  <text x="30" y="154" font-size="12" class="muted">⋮</text>
  <text x="30" y="202" font-size="11" class="muted">đi qua 1.850 dòng</text>
  <rect class="box" x="230" y="44" width="110" height="170" rx="6"/>
  <text x="285" y="64" font-size="12" font-weight="600" text-anchor="middle" class="mono">Payouts</text>
  <text x="285" y="80" font-size="10.5" text-anchor="middle" class="muted">bảng, đủ mọi cột</text>
  <g class="lnMuted"><line x1="242" y1="100" x2="328" y2="100"/><line x1="242" y1="120" x2="328" y2="120"/><line x1="242" y1="140" x2="328" y2="140"/><line x1="242" y1="160" x2="328" y2="160"/><line x1="242" y1="180" x2="328" y2="180"/></g>
  <g class="lnBad"><path d="M160 85 L228 100" marker-end="url(#djBad)"/><path d="M160 107 L228 120" marker-end="url(#djBad)"/><path d="M160 129 L228 140" marker-end="url(#djBad)"/><path d="M160 151 L228 160" marker-end="url(#djBad)"/><path d="M160 173 L228 180" marker-end="url(#djBad)"/></g>
  <text x="196" y="204" font-size="12" font-weight="700" text-anchor="middle" class="badT">tra × 1.850</text>
  <rect class="boxBad" x="20" y="230" width="320" height="36" rx="6"/>
  <text x="180" y="253" font-size="12" text-anchor="middle">rồi mới bỏ 1.800, trả 50 · ≈ 5.500 page</text>
  <line class="lnMuted" x1="360" y1="12" x2="360" y2="270"/>
  <text x="380" y="28" font-size="13" font-weight="700" class="okT">Deferred join: bỏ rồi mới tra</text>
  <rect class="box" x="380" y="44" width="150" height="170" rx="6"/>
  <text x="390" y="64" font-size="11" font-weight="600" class="mono">IX_Status_CreatedAt</text>
  <rect class="box dash" x="390" y="74" width="130" height="78" rx="4"/>
  <text x="455" y="108" font-size="11.5" text-anchor="middle" class="muted">bỏ 1.800 dòng</text>
  <text x="455" y="126" font-size="11.5" text-anchor="middle" class="muted">ngay tại đây</text>
  <rect class="boxOk" x="390" y="162" width="130" height="40" rx="4"/>
  <text x="455" y="187" font-size="11.5" text-anchor="middle" class="okT">50 Id của trang</text>
  <rect class="box" x="600" y="44" width="110" height="170" rx="6"/>
  <text x="655" y="64" font-size="12" font-weight="600" text-anchor="middle" class="mono">Payouts</text>
  <text x="655" y="80" font-size="10.5" text-anchor="middle" class="muted">bảng, đủ mọi cột</text>
  <g class="lnMuted"><line x1="612" y1="100" x2="698" y2="100"/><line x1="612" y1="120" x2="698" y2="120"/><line x1="612" y1="140" x2="698" y2="140"/><line x1="612" y1="160" x2="698" y2="160"/><line x1="612" y1="180" x2="698" y2="180"/></g>
  <g class="lnOk"><path d="M520 174 L598 160" marker-end="url(#djOk)"/><path d="M520 190 L598 180" marker-end="url(#djOk)"/></g>
  <text x="560" y="150" font-size="12" font-weight="700" text-anchor="middle" class="okT">tra × 50</text>
  <rect class="boxOk" x="380" y="230" width="330" height="36" rx="6"/>
  <text x="545" y="253" font-size="12" text-anchor="middle">bỏ không tốn tra · ≈ 160 page</text>
</svg>
<p class="fig-caption">Số page là minh hoạ, cỡ độ lớn. "Tra" = Key Lookup. Ôn lại: vì sao bên trái phải tra cả dòng sắp bị bỏ? Bên phải, bước 1 lấy cột gì mà không cần sang Payouts?</p>
</div>

Hình so sánh hai cách: câu thường cho cả 1.850 dòng trong `IX_Status_CreatedAt` sang `Payouts` tra cột rồi mới bỏ 1.800; deferred join bỏ 1.800 dòng ngay trong IX, chỉ 50 `Id` sang `Payouts` tra.

::: details Câu hỏi thường gặp
- What is a Key Lookup in SQL Server?
- Key Lookup là gì, vì sao làm OFFSET chậm?
- What is a deferred join?
- Index và bảng là hai vùng dữ liệu riêng nghĩa là sao?
:::

### Viết deferred join bằng CTE và EF Core {#deferred-join-query}

**Deferred join viết `Payouts` hai lần: bước 1 chỉ đòi `Id` nên chỉ đọc index, bước 2 mới lấy đủ cột cho đúng 50 `Id`.**

**Vì sao viết `Payouts` hai lần?** SQL không có cú pháp "đọc từ index này", chỉ có tên bảng. Cách để optimizer bỏ 1.800 dòng chỉ trong IX là viết riêng một bước **chỉ đòi cột IX có sẵn** (`Id`): bước đó không cần tra lần nào. Bước sau đòi đủ cột nên mới sang `Payouts`, cho đúng 50 `Id`. Nhìn như một bảng JOIN với chính nó, thực chất bước 1 chỉ đọc vùng `IX_Status_CreatedAt`, bước 2 mới đọc vùng `Payouts`. Viết bằng CTE thì thấy rõ hai bước; kết quả giống hệt câu thường:

::: code-group

```sql [SQL]
-- Bước 1: chỉ cần Id, IX_Status_CreatedAt trả lời một mình, không tra lần nào
WITH PageIds AS (
    SELECT Id
    FROM Payouts
    WHERE Status = 'Pending'
    ORDER BY CreatedAt DESC, Id DESC
    OFFSET 1800 ROWS FETCH NEXT 50 ROWS ONLY
)
-- Bước 2: 50 Id sang bảng Payouts lấy đủ cột (Key Lookup × 50)
SELECT p.Id, p.AffiliateId, p.Amount, p.CreatedAt
FROM PageIds
JOIN Payouts AS p ON p.Id = PageIds.Id
ORDER BY p.CreatedAt DESC, p.Id DESC;
```

```csharp [EF Core]
// Bước 1: chỉ lấy Id, chưa chạy (IQueryable)
var pageIds = db.Payouts
    .Where(p => p.Status == PayoutStatus.Pending)
    .OrderByDescending(p => p.CreatedAt)
    .ThenByDescending(p => p.Id)
    .Skip((page - 1) * 50)
    .Take(50)
    .Select(p => p.Id);

// Bước 2: EF dịch Contains thành WHERE Id IN (bước 1): vẫn là một câu SQL
var rows = await db.Payouts
    .Where(p => pageIds.Contains(p.Id))
    .OrderByDescending(p => p.CreatedAt)
    .ThenByDescending(p => p.Id)
    .Select(p => new PayoutRow(p.Id, p.Amount, p.CreatedAt, p.AffiliateId))
    .ToListAsync(ct);
```

:::

- `IX_Status_CreatedAt` đã `INCLUDE (AffiliateId, Amount)` thì câu thường cũng không phải tra nữa, deferred join hết tác dụng. Nó có ích khi không muốn phình index: màn hình lấy nhiều cột, cột dài, hoặc nhiều màn hình lấy các bộ cột khác nhau.
- Xem SQL EF sinh ra trong log ([EF log](/data/sql-performance#ef-log)) để chắc là một câu, không phải hai.

::: details Câu hỏi thường gặp
- How do you write a deferred join in SQL or EF Core?
- Viết deferred join bằng EF Core thế nào?
- When does a deferred join not help?
- Index đã `INCLUDE` đủ cột thì deferred join còn tác dụng không?
:::

### Nấc 3 tối ưu OFFSET: tổng số trang {#total-count}

**Response cần trả lời hai câu hỏi khác nhau: "trang này có gì" và "tổng cộng bao nhiêu". Gộp kiểu nào thì DB vẫn phải làm cả hai việc, gộp chỉ bớt được round trip (một lần đi về giữa API và DB, khoảng 1 ms trong cùng data center).** Ba cách đưa hai kết quả vào cùng một response:

1. **API gọi DB hai lần**: `CountAsync` rồi lấy trang. Đây là cách mặc định và nên dùng. Hai câu chạy nối tiếp, không chạy song song được trên cùng một `DbContext` (EF Core không cho hai thao tác cùng lúc trên một context).
2. **Một câu, thêm cột tổng vào mỗi dòng**: viết bằng SQL là `COUNT(*) OVER()`, cột này mang cùng một giá trị ở mọi dòng. Bớt một round trip, nhưng DB vẫn phải đếm hết các dòng khớp, thường còn gom chúng vào một bảng tạm (spool) trước khi trả dòng đầu, nên có thể chậm hơn câu `COUNT` riêng. Thêm một lỗi khó thấy: gọi trang quá cuối thì không có dòng nào, nên cũng không có tổng.
3. **Một round trip, hai kết quả**: gửi hai câu `SELECT` trong cùng một lần gọi, đọc lần lượt từng kết quả (Dapper `QueryMultiple`, hoặc ADO.NET `reader.NextResult()`). Không có cột thừa. EF Core không hỗ trợ sẵn, và hiếm khi đáng thêm thư viện chỉ để bớt 1 ms.

```csharp
var total = await query.CountAsync(ct);                       // lần 1: tổng
var items = await query.Skip((page - 1) * 50).Take(50)        // lần 2: trang
    .Select(p => new PayoutRow(p.Id, p.Amount, p.CreatedAt, p.AffiliateId))
    .ToListAsync(ct);
return new PagedResult<PayoutRow>(items, page, 50, total);   // { items, page, pageSize, totalCount }
```

::: details Câu hỏi thường gặp
- Should I return total count in the same query with COUNT(*) OVER()?
- Lấy tổng số và dữ liệu trang trong một câu có nhanh hơn không?
- Can EF Core run CountAsync and the page query in parallel?
- Trả `totalCount` thế nào cho rẻ?
:::

### Đếm ít đi: cache, đếm tới ngưỡng, bỏ tổng số trang {#count-less}

**Phần đáng tối ưu là câu `COUNT(*)`, không phải số lần gọi, nên cách chữa là đếm ít đi: chỉ đếm khi bộ lọc đổi, cache, đếm tới ngưỡng hoặc bỏ tổng.**

Phần đáng tối ưu là câu đếm, không phải số lần gọi: `COUNT(*)` đi qua mọi dòng khớp điều kiện ở mỗi request. Có index `(Status, CreatedAt)` thì nó chỉ đọc index hẹp, nhưng 2 triệu dòng khớp vẫn là 2 triệu entry.

Đếm ít đi, từ đơn giản tới mạnh:

- **Chỉ đếm khi bộ lọc đổi**: trang 1 trả `totalCount`, client giữ lại cho các trang sau.
- **Cache theo bộ lọc** vài phút: "Trang 37 / 412" lệch vài dòng không ai thấy.
- **Đếm tới ngưỡng**: `SELECT COUNT(*) FROM (SELECT TOP (10001) 1 AS x FROM Payouts WHERE ...) AS t`; ra 10.001 thì hiện "hơn 10.000". Câu này dừng sau 10.001 dòng.
- **Bỏ tổng**, chỉ trả `hasMore` (lấy dư 1 dòng như [mục 5](#cursor)).

::: details Câu hỏi thường gặp
- How do you make COUNT(*) cheaper for pagination?
- Làm sao đỡ tốn `COUNT(*)` mỗi request?
- How do you show "more than 10,000 results"?
- Có cần trả tổng số trang không?
:::

### Nấc 4 tối ưu OFFSET: giới hạn độ sâu trang {#max-depth}

**Trang càng sâu càng đắt, và người thật hiếm khi đi quá vài trang, nên chặn ở một ngưỡng là hợp lý.** Quá ngưỡng thì trả 400, gợi ý thêm bộ lọc hoặc dùng export. Elasticsearch làm đúng điều này với `index.max_result_window`, mặc định `from + size` không quá 10.000. Trước khi chặn, xem log ai gọi trang sâu: thường là job đồng bộ kéo hết dữ liệu, chính là đối tượng nên chuyển sang cursor ở nấc 5.

::: details Câu hỏi thường gặp
- Should you limit how deep users can paginate?
- Có nên chặn trang quá sâu không?
- What is Elasticsearch max_result_window?
- Ai hay gọi trang sâu?
:::

### Nấc 5 tối ưu OFFSET: thêm cursor bên cạnh page {#add-cursor}

**Cùng một endpoint, cùng thứ tự sắp, hai cách chỉ chỗ bắt đầu: `page` (vị trí) hoặc `cursor` (giá trị). Vì thứ tự giống nhau, response nào cũng tính được `nextCursor` từ dòng cuối, nên client đang ở trang 37 chuyển sang cursor ngay từ trang 38.**

```text
GET /api/payouts/pending?page=37   → items, totalCount, hasMore, nextCursor
GET /api/payouts/pending?cursor=…  → items, hasMore, nextCursor  (không có totalCount)
Gửi cả hai                          → 400
```

Thứ tự triển khai:

1. **Thống nhất thứ tự sắp trước.** Nhánh `page` phải sắp đúng `CreatedAt DESC, Id DESC` như nhánh cursor. Thiếu `Id` thì cursor tính từ trang `page` có thể bỏ sót dòng trùng `CreatedAt`.
2. **Một query gốc, hai nhánh** (code bên dưới). Bộ lọc và điều kiện phân quyền nằm ở query gốc, nên hai nhánh không lệch nhau.
3. **Chỉ thêm, không đổi.** `nextCursor`, `hasMore` là field mới; client cũ bỏ qua field lạ nên không cần lên version API.
4. **Chuyển client của mình trước**: màn hình cuộn vô hạn và job đồng bộ dùng `cursor` từ trang đầu.
5. **Đo rồi mới siết**: log số lần gọi theo độ sâu `page` và theo client. Khi chỉ còn màn hình quản trị dùng trang nông thì bật nấc 4. Báo trước cho client ngoài bằng header `Deprecation` và `Sunset` trên các response `page` sâu.

::: code-group

```csharp [PayoutQueries.cs]
using Microsoft.EntityFrameworkCore;
using PayoutHub.Api.Paging;
using PayoutHub.Core.Domain;
using PayoutHub.Infrastructure.Persistence;

namespace PayoutHub.Api.Payouts;

public sealed class PayoutQueries(PayoutDbContext db)
{
    public const int PageSize = 50;

    // Query gốc: một bộ lọc, một thứ tự cho cả hai nhánh
    private IQueryable<Payout> PendingOrdered() =>
        db.Payouts
            .Where(p => p.Status == PayoutStatus.Pending)
            .OrderByDescending(p => p.CreatedAt)
            .ThenByDescending(p => p.Id);

    public async Task<PendingPage> ByPageAsync(int page, CancellationToken ct)
    {
        var query = PendingOrdered();
        var total = await query.CountAsync(ct);   // nấc 3: cache số này
        var rows = await query.Skip((page - 1) * PageSize).Take(PageSize + 1)
            .Select(p => new PayoutRow(p.Id, p.Amount, p.CreatedAt, p.AffiliateId))
            .ToListAsync(ct);
        return PendingPage.From(rows, total);
    }

    public async Task<PendingPage> AfterAsync(PayoutCursor after, CancellationToken ct)
    {
        var rows = await PendingOrdered()
            .Where(p =>
                p.CreatedAt < after.C
                || (p.CreatedAt == after.C && p.Id < after.Id))
            .Take(PageSize + 1)
            .Select(p => new PayoutRow(p.Id, p.Amount, p.CreatedAt, p.AffiliateId))
            .ToListAsync(ct);
        return PendingPage.From(rows, total: null);
    }
}

public sealed record PendingPage(List<PayoutRow> Items, bool HasMore, string? NextCursor, int? TotalCount)
{
    // Lấy dư 1 dòng: có dòng thứ 51 thì còn trang sau; cursor luôn tính từ dòng cuối
    public static PendingPage From(List<PayoutRow> rows, int? total)
    {
        var hasMore = rows.Count > PayoutQueries.PageSize;
        var items = rows.Take(PayoutQueries.PageSize).ToList();
        var next = hasMore
            ? new PayoutCursor(items[^1].CreatedAt, items[^1].Id, "newest").Encode()
            : null;
        return new PendingPage(items, hasMore, next, total);
    }
}
```

```csharp [PayoutsController.cs]
using Microsoft.AspNetCore.Mvc;
using PayoutHub.Api.Paging;
using PayoutHub.Api.Payouts;

namespace PayoutHub.Api.Controllers;

[ApiController]
[Route("api/payouts")]
public sealed class PayoutsController(PayoutQueries queries) : ControllerBase
{
    private const int MaxPage = 200;   // nấc 4

    [HttpGet("pending")]
    public async Task<ActionResult<PendingPage>> GetPending(int? page, string? cursor, CancellationToken ct)
    {
        if (page is not null && cursor is not null)
            return Problem(statusCode: 400, title: "Chỉ gửi page hoặc cursor, không gửi cả hai.");

        if (cursor is not null)
        {
            if (!PayoutCursor.TryDecode(cursor, "newest", out var after))
                return Problem(statusCode: 400, title: "Cursor không hợp lệ hoặc đã đổi kiểu sắp.");
            return await queries.AfterAsync(after!, ct);
        }

        var p = page ?? 1;
        if (p < 1 || p > MaxPage)
            return Problem(statusCode: 400, title: $"page phải từ 1 tới {MaxPage}. Trang sâu hơn: dùng cursor.");
        return await queries.ByPageAsync(p, ct);
    }
}
```

```csharp [Program.cs]
builder.Services.AddScoped<PayoutQueries>();
```

:::

`PayoutCursor` là class ở [mục 5](#cursor). Nếu endpoint có bộ lọc (vd `affiliateId`), ghi kèm bộ lọc vào cursor như kiểu sắp, lệch thì trả 400.

::: details Câu hỏi thường gặp
- How do you migrate an offset API to cursor pagination without breaking clients?
- Chuyển API `page` sang cursor mà không phá client cũ thế nào?
- Can one endpoint support both page and cursor?
- Có cần lên version API khi thêm `nextCursor` không?
:::

## Câu hỏi phỏng vấn về phân trang {#interview}

### OFFSET, keyset và cursor khác nhau thế nào? {#offset-keyset-cursor}

::: tip Trả lời nhanh
OFFSET đếm theo vị trí: nhảy được tới trang bất kỳ, nhưng trang sâu phải đọc rồi bỏ, và dòng mới chen vào làm lặp hoặc sót. Keyset neo theo giá trị dòng cuối: luôn là một lần seek, không lặp, nhưng chỉ có trang sau, trang trước. Cursor pagination là keyset gói thành chuỗi mờ cho client. Xem [OFFSET](#offset), [Keyset](#keyset), [Cursor](#cursor).
:::

::: details Câu trả lời mẫu (English)
- OFFSET counts positions; an index stores values, not row numbers, so deep pages read and discard rows, and inserts shift positions so rows repeat.
- Keyset remembers the last row's sort values and seeks past them; one seek per page, but no jumping to page N.
- Cursor pagination is keyset behind an opaque token, so clients don't depend on the sort columns.
- Pick by screen: page numbers for admin grids, keyset or cursor for infinite scroll, APIs and exports.
:::

::: warning Bẫy & follow-up
**"Cursor có phải `DECLARE CURSOR` của SQL Server không?"** Không. Đó là duyệt từng dòng phía server. Xem [Cursor của SQL Server](#sql-server-cursor).

**"Keyset có đảm bảo thấy đúng dữ liệu lúc trang đầu không?"** Không, nó không phải ảnh chụp. Dòng đổi cột sắp xếp hoặc rời điều kiện lọc có thể biến mất khỏi các trang sau. Xem [Dòng mới chen vào](#new-rows).

**"Cache từng trang thì sao?"** Được, miễn là cursor trang sau lấy từ trang đang hiển thị. Xem [Cache](#cache).
:::

::: details Câu hỏi thường gặp
- What is the difference between offset, keyset and cursor pagination?
- OFFSET, keyset và cursor khác nhau thế nào?
- Which pagination would you choose for an infinite scroll?
- Chọn kiểu phân trang nào cho API?
:::

### API có `page=37` đang chậm, tối ưu thế nào? {#slow-deep-page}

::: tip Trả lời nhanh
Đo trước: chậm ở câu lấy dữ liệu hay ở `COUNT(*)`. Rồi leo từng nấc: [index khớp](#offset-index) `WHERE` + `ORDER BY` + `Id`, [deferred join](#deferred-join), [đếm ít đi](#total-count), [giới hạn độ sâu](#max-depth), [thêm `cursor` bên cạnh `page`](#add-cursor).
:::

::: details Câu trả lời mẫu (English)
- Measure first: the data query or the `COUNT(*)`.
- Index matching filter + sort + a unique tie-breaker, so no sort and no scan.
- Deferred join: OFFSET over narrow Ids, then join back for 50 full rows.
- Cache or drop the total; return `hasMore` by fetching one extra row.
- Cap page depth; add a cursor parameter for new clients and sync jobs, keep `page` for old ones.
:::

::: warning Bẫy & follow-up
**"Sao không đổi hết sang keyset?"** Client cũ đang dùng `page`, và màn hình quản trị cần số trang. Thêm `cursor` song song, cùng thứ tự sắp, response nào cũng trả `nextCursor`, rồi chuyển dần. Xem [Nấc 5](#add-cursor).

**"Trả tổng số bằng cột `COUNT(*) OVER()` cho đỡ hai lần query?"** Đỡ một round trip, không đỡ việc đếm: DB vẫn đi qua mọi dòng khớp, và trang rỗng thì mất luôn tổng. Mặc định là hai câu, rồi giảm số lần đếm. Xem [Nấc 3](#total-count).

**"Thêm index rồi mà trang sâu vẫn chậm?"** Index bỏ được Sort nhưng vẫn phải đi qua 1.800 dòng để đếm, vì index không lưu số thứ tự. Xem [OFFSET](#offset).
:::

::: details Câu hỏi thường gặp
- An API with page=37 is slow. How would you optimize it?
- API phân trang trang sâu chậm, tối ưu thế nào?
- How do you speed up deep pagination without changing the API?
- Tối ưu `Skip/Take` trang sâu ra sao?
:::

## Tự kiểm tra: phân trang offset và keyset {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Vì sao có index đúng mà OFFSET 100000 vẫn chậm, còn keyset ở cùng độ sâu thì nhanh?

   ::: details Đáp án
   Index chỉ seek được tới một giá trị, không tới một vị trí, vì không page nào lưu "nhánh này có bao nhiêu dòng". OFFSET phải đi qua 100.000 dòng để đếm; keyset seek thẳng tới giá trị của dòng cuối. Xem [OFFSET pagination](#offset) và [Keyset pagination](#keyset).
   :::

2. Keyset sắp theo CreatedAt mà quên Id. Lỗi gì xảy ra, khi nào?

   ::: details Đáp án
   Nhiều dòng trùng `CreatedAt` ở ranh giới trang: `CreatedAt < @last` bỏ sót các dòng trùng còn lại, `<=` thì lặp chúng. Thêm `Id` làm cột phá hoà. Xem [Keyset pagination](#keyset).
   :::

3. Người dùng tải lại trang 1, rồi bấm "trang sau" và app dùng trang 2 trong cache. Dòng nào bị mất?

   ::: details Đáp án
   Dòng cuối của trang 1 cũ (P50): nó bị dòng mới đẩy ra khỏi trang 1 mới, còn trang 2 cũ bắt đầu từ P51. Cursor trang sau phải tính từ trang 1 đang hiển thị. Xem [Quay lại trang 1 và cache](#cache).
   :::

4. Client gửi một cursor đã sửa tay. Có nguy hiểm không, server nên làm gì?

   ::: details Đáp án
   Không gây SQL injection vì giá trị đi vào tham số, không lộ dữ liệu vì điều kiện phân quyền vẫn trong `WHERE`. Giải mã hỏng hoặc kiểu sắp lệch thì trả 400. Cần chặn tự chế thì ký HMAC. Xem [Chi tiết cursor pagination](#cursor-details).
   :::

5. Deferred join giúp gì, và khi nào gần như không giúp?

   ::: details Đáp án
   Giúp khi index không phủ cột: 1.800 dòng bị bỏ chỉ đọc trên index hẹp, chỉ 50 dòng phải tra sang bảng (Key Lookup). Không giúp mấy khi index đã `INCLUDE` đủ cột, vì khi đó phần bỏ vốn đã chỉ đọc trên index. Xem [Deferred join](#deferred-join).
   :::

## Nguồn {#sources}

- [ORDER BY clause: OFFSET và FETCH](https://learn.microsoft.com/en-us/sql/t-sql/queries/select-order-by-clause-transact-sql) (SQL Server): cú pháp, có từ SQL Server 2012, cần `ORDER BY` duy nhất để kết quả ổn định.
- [Pagination](https://learn.microsoft.com/en-us/ef/core/querying/pagination) (EF Core docs): offset vs keyset, cột phá hoà, index cho keyset.
- [Clustered and nonclustered indexes](https://learn.microsoft.com/en-us/sql/relational-databases/indexes/clustered-and-nonclustered-indexes-described): cấu trúc B-tree, khoá clustered nằm trong index nonclustered.
- [No offset](https://use-the-index-luke.com/no-offset) (Markus Winand): vì sao OFFSET chậm ở trang sâu, seek method.
- [Stripe API: Pagination](https://docs.stripe.com/api/pagination): `starting_after`, `ending_before`, `has_more`.
- [GraphQL Cursor Connections Specification](https://relay.dev/graphql/connections.htm) (Relay): `first/after`, `last/before`, `pageInfo`.
- [Microsoft REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md): server-driven paging với `nextLink`.
- [Elasticsearch: Paginate search results](https://www.elastic.co/guide/en/elasticsearch/reference/current/paginate-search-results.html): giới hạn `index.max_result_window` 10.000.
- Thứ tự các nấc tối ưu, cách xử lý cache và nút "Có X mục mới" là nhận định từ cách làm phổ biến, không có một nguồn chính thức.
