---
title: Transaction và lock
---

# Transaction và lock

Transaction gom các thay đổi của một lần duyệt payout. Isolation và lock quyết định người duyệt thứ hai có thể đọc gì và lúc nào họ phải chờ. Nhân sẽ theo hai request trong PayoutHub, từ lúc cả hai thấy cùng một payout đang chờ duyệt đến lúc SQL Server chỉ cho một request đổi trạng thái. Ví dụ dùng schema minh hoạ, cùng tình huống với [Concurrency trong EF Core](/data/ef-core#concurrency) và [tranh một dòng trong Flash sale](/system-design/flash-sale#rung-atomic).

## Bản đồ chủ đề {#topic-map}

<div class="fig">
<svg viewBox="0 0 480 476" style="min-width: 0; max-width: 560px; margin-inline: auto" role="group" aria-label="Bản đồ Transaction và lock. Mỗi ô dẫn tới phần giải thích tương ứng.">
<defs>
  <marker id="txArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="head" d="M0 0L10 5L0 10z"/></marker>
  <marker id="txWait" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker>
</defs>
<a style="text-decoration: none" :href="$withBase('/data/transactions#atomicity')" aria-label="Tất cả hoặc không gì">
  <rect class="box" x="8" y="8" width="226" height="146" rx="10"/>
  <text x="22" y="34" font-size="17" font-weight="700">Commit hoặc rollback</text>
  <rect class="boxAcc dash" x="22" y="48" width="113" height="62" rx="7"/>
  <text x="31" y="72" font-size="14">Duyệt</text>
  <text x="31" y="97" font-size="14">Ghi audit</text>
  <path class="lnAcc" d="M103 66 H114 V95 H103 M114 80 H145" marker-end="url(#txArrow)"/>
  <path class="lnOk" d="M162 78 l9 9 17 -20"/>
  <circle class="dotBad" cx="24" cy="133" r="4"/>
  <text x="35" y="138" class="badT" font-size="13">Hai lần SaveChanges</text>
</a>
<a style="text-decoration: none" :href="$withBase('/data/transactions#isolation')" aria-label="Isolation level">
  <rect class="box" x="246" y="8" width="226" height="146" rx="10"/>
  <text x="260" y="34" font-size="17" font-weight="700">Isolation level</text>
  <path class="lnMuted" d="M261 85 H454" marker-end="url(#txArrow)"/>
  <path class="lnAcc" d="M281 86 V65 H310 V86 M409 86 V65 H438 V86"/>
  <circle class="headOk" cx="362" cy="85" r="6"/>
  <text x="295" y="58" text-anchor="middle" font-size="13">Đọc</text>
  <text x="362" y="109" text-anchor="middle" font-size="13">Commit</text>
  <text x="424" y="58" text-anchor="middle" font-size="13">Đọc lại</text>
  <circle class="dotBad" cx="262" cy="133" r="4"/>
  <text x="273" y="138" class="badT" font-size="13">RCSI theo từng câu</text>
</a>
<a style="text-decoration: none" :href="$withBase('/data/transactions#concurrency-strategies')" aria-label="Optimistic và pessimistic">
  <rect class="box" x="8" y="166" width="226" height="146" rx="10"/>
  <text x="22" y="192" font-size="17" font-weight="700">Chờ hay làm lại?</text>
  <text x="22" y="228" font-size="14">Optimistic</text>
  <path class="lnAcc" d="M118 223 H201" marker-end="url(#txArrow)"/>
  <path class="lnBad" d="M207 213 V233"/>
  <text x="22" y="272" font-size="14">Pessimistic</text>
  <path class="lnAcc" d="M118 267 H201" marker-end="url(#txArrow)"/>
  <rect class="boxBad" x="131" y="257" width="13" height="20" rx="2"/>
</a>
<a style="text-decoration: none" :href="$withBase('/data/transactions#conditional-update')" aria-label="UPDATE có điều kiện">
  <rect class="box" x="246" y="166" width="226" height="146" rx="10"/>
  <text x="260" y="192" font-size="17" font-weight="700">UPDATE có điều kiện</text>
  <path class="ln" d="M265 223 L326 245 M265 276 L326 254" marker-end="url(#txArrow)"/>
  <rect class="boxAcc" x="334" y="229" width="55" height="42" rx="6"/>
  <text x="361" y="254" text-anchor="middle" font-size="12" class="mono">WHERE</text>
  <path class="lnOk" d="M393 242 H426" marker-end="url(#txArrow)"/>
  <text x="439" y="247" font-size="15" class="okT">1</text>
  <path class="lnBad" d="M393 262 H426" marker-end="url(#txWait)"/>
  <text x="439" y="267" font-size="15" class="badT">0</text>
</a>
<a style="text-decoration: none" :href="$withBase('/data/transactions#deadlock')" aria-label="Lock và deadlock">
  <rect class="box" x="8" y="324" width="226" height="146" rx="10"/>
  <text x="22" y="350" font-size="17" font-weight="700">Lock và deadlock</text>
  <circle class="boxAcc" cx="67" cy="399" r="17"/>
  <circle class="boxAcc" cx="175" cy="399" r="17"/>
  <text x="67" y="404" font-size="14" text-anchor="middle">A</text>
  <text x="175" y="404" font-size="14" text-anchor="middle">B</text>
  <path class="lnBad" d="M86 390 Q121 364 155 390" marker-end="url(#txWait)"/>
  <path class="lnBad" d="M156 408 Q121 434 87 408" marker-end="url(#txWait)"/>
  <circle class="dotBad" cx="24" cy="449" r="4"/>
  <text x="35" y="454" class="badT" font-size="13">Hai khoá S cùng đòi X</text>
</a>
<a style="text-decoration: none" :href="$withBase('/data/transactions#trade-offs')" aria-label="Biến thể và trade-off">
  <rect class="box" x="246" y="324" width="226" height="146" rx="10"/>
  <text x="260" y="350" font-size="17" font-weight="700">Biến thể và trade-off</text>
  <path class="ln" d="M300 405 L417 389 M359 397 L345 425 H373 Z"/>
  <path class="lnAcc" d="M311 403 V380 M405 391 V372"/>
  <text x="311" y="376" text-anchor="middle" font-size="13">Chờ</text>
  <text x="405" y="367" text-anchor="middle" font-size="13">Làm lại</text>
</a>
</svg>
</div>

## 1. Hai người cùng duyệt một payout {#problem}

**Khi app đọc trạng thái rồi ghi bằng khoá chính, cả hai request có thể ra quyết định từ cùng trạng thái cũ.** Giả sử payout 42 đang `Pending`. Mỗi request ghi `Approved` kèm một dòng audit gồm người duyệt, cùng một lần `SaveChanges`. Ví dụ này chưa có concurrency token hay constraint giới hạn số audit duyệt.

```mermaid
sequenceDiagram
    participant A as Người duyệt A
    participant DB as SQL Server
    participant B as Người duyệt B
    A->>DB: Đọc payout 42
    DB-->>A: Pending
    B->>DB: Đọc payout 42
    DB-->>B: Pending
    A->>DB: Ghi Approved và audit A
    B->>DB: Ghi Approved và audit B
    Note over DB: Một payout, hai audit duyệt
```

SQL Server tuần tự hoá hai lần ghi xung đột. Câu `UPDATE` chỉ lọc theo `Id` nên lần ghi thứ hai vẫn khớp dù payout đã được duyệt.

## 2. Tất cả hoặc không gì {#atomicity}

**Commit và rollback áp dụng cho cả nhóm thay đổi trong cùng transaction, nên trạng thái payout và audit có thể cùng thành công hoặc cùng bị huỷ.**

```mermaid
flowchart LR
    A["Ghi Approved"] --> B["Ghi audit"]
    B -->|Thành công| C["Commit cả hai"]
    B -->|Thất bại| D["Rollback Approved"]
```

- **Atomicity** gom hai ghi thành một đơn vị. **Consistency** giữ các constraint đang được thực thi, ví dụ audit phải tham chiếu payout tồn tại nếu có foreign key. Luật «chỉ duyệt một lần» cần được biểu đạt bằng điều kiện ghi hoặc constraint phù hợp.
- **Isolation** quyết định thứ transaction khác nhìn thấy khi hai request xen kẽ. **Durability** giữ kết quả đã commit sau sự cố theo cơ chế recovery khi dùng commit fully durable, mặc định của SQL Server. Bốn thuộc tính này gọi tắt là ACID.
- **EF Core mặc định** gom các thay đổi của một `SaveChanges` khi provider hỗ trợ transaction, như SQL Server. Một lệnh SQL vốn chạy trong transaction ngầm có thể không cần EF mở thêm transaction tường minh.

### Khi cần BeginTransaction {#ef-transactions}

**Một transaction tường minh mở rộng ranh giới commit qua nhiều lời gọi, nên lỗi ở lần ghi sau có thể huỷ cả lần ghi trước.** Đoạn trích giả định application dùng cùng `DbContext`, đã có entity và lệnh sửa trạng thái, và chưa bật execution strategy tự retry.

```csharp
await using var tx = await db.Database.BeginTransactionAsync(ct);

await db.SaveChangesAsync(ct); // Flush thay đổi payout đã được track
db.ApprovalAudits.Add(audit);
await db.SaveChangesAsync(ct);

await tx.CommitAsync(ct);
```

- Nếu audit có thể được thêm vào context trước lần lưu đầu tiên, một `SaveChangesAsync` là đủ cho hai thay đổi. Đoạn trên minh hoạ trường hợp thực sự cần hai lần flush.
- Nếu một lần lưu thất bại và exception thoát khỏi scope, dispose sẽ rollback transaction chưa commit. Nếu bật `EnableRetryOnFailure`, dùng [execution strategy của EF Core](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency#execution-strategies-and-transactions) để chạy lại cả đơn vị công việc.
- Transaction chỉ bao được các thao tác đã tham gia vào nó. Xem ranh giới với lời gọi bank trong [Trả tiền hai lần](/system-design/framework#double-payout).

## 3. Isolation level: người đọc thấy gì? {#isolation}

**Isolation quy định giá trị và tập dòng mỗi lần đọc được phép thấy, nên đổi mức isolation sẽ đổi kết quả của cùng một lịch chạy.** Trong ba lần thử độc lập, B kiểm payout 42 và danh sách payout `Pending`. A lần lượt thử duyệt payout đó hoặc thêm một payout mới vào danh sách.

```mermaid
sequenceDiagram
    participant B as B kiểm tra payout
    participant A as Session A
    alt Dirty read
        A->>A: Đổi 42 sang Approved
        B->>B: Đọc 42 thấy Approved
        A->>A: Rollback về Pending
    else Non-repeatable read
        B->>B: Đọc 42 thấy Pending
        A->>A: Duyệt 42 rồi commit
        B->>B: Đọc lại 42 thấy Approved
    else Phantom
        B->>B: Đọc danh sách Pending
        A->>A: Thêm payout Pending rồi commit
        B->>B: Query lại thấy thêm một dòng
    end
```

- **Dirty read** có thể xảy ra ở `READ UNCOMMITTED` vì B được đọc thay đổi chưa commit của A. `READ COMMITTED`, mặc định của SQL Server, chặn hiện tượng đó nhưng vẫn cho phép hai kết quả còn lại: A đã commit giữa hai câu đọc của B.
- **Non-repeatable read** là cùng khoá 42 nhưng giá trị đổi. `REPEATABLE READ` giữ shared lock trên dữ liệu đã đọc tới cuối transaction của B, nên A phải chờ để sửa dòng đó.
- **Phantom** là cùng predicate nhưng tập dòng đổi. `REPEATABLE READ` vẫn cho phép phantom. `SERIALIZABLE` bảo vệ cả phạm vi của predicate đến hết transaction, nên lần insert khớp phạm vi phải chờ.

### READ COMMITTED khi bật RCSI {#rcsi}

**Khi bật `READ_COMMITTED_SNAPSHOT` (RCSI), mỗi câu đọc ở `READ COMMITTED` thấy các phiên bản đã commit tại lúc câu đó bắt đầu.**

```mermaid
sequenceDiagram
    participant A as A ghi payout 42
    participant B as B đọc với RCSI
    A->>A: Ghi Approved
    B->>B: SELECT 1 thấy Pending
    A->>A: Commit Approved
    B->>B: SELECT 2 thấy Approved
```

- RCSI mặc định **tắt** trên SQL Server và **bật** trên Azure SQL Database. Khi tắt, câu đọc theo `READ COMMITTED` có thể phải chờ write lock. Trên database đang dùng, kiểm tra `sys.databases.is_read_committed_snapshot_on`.
- Vì mốc phiên bản tính theo từng câu, RCSI vẫn cho phép non-repeatable read và phantom giữa hai câu đọc. `SNAPSHOT` giữ góc nhìn theo transaction, cần bật `ALLOW_SNAPSHOT_ISOLATION` rồi chọn isolation level `SNAPSHOT`.
- Versioning giúp câu đọc thông thường tránh chờ write lock trên dữ liệu. Hai request cùng ghi payout vẫn phải tranh quyền ghi.

## 4. Đụng nhau thì làm lại hay chờ? {#concurrency-strategies}

**Optimistic kiểm tra dữ liệu lúc ghi, còn pessimistic giữ quyền ưu tiên ghi từ lúc đọc. Xác suất va chạm quyết định mình trả chi phí làm lại hay chờ.**

```mermaid
flowchart TB
    Start["A và B cùng nhắm payout 42"]
    Start --> Opt["Cả hai đọc<br/>A ghi trước"]
    Start --> Pes["A đọc với UPDLOCK<br/>B đợi quyền đọc để sửa"]
    Opt --> Conflict["B ghi với version cũ<br/>Phát hiện xung đột"]
    Pes --> Fresh["A commit<br/>B đọc trạng thái mới"]
```

- **Va chạm hiếm:** optimistic cho hai người đọc mà không giữ khoá để dành lượt ghi. Khi đã cấu hình concurrency token, EF Core so version gốc lúc `SaveChanges` và báo xung đột bằng `DbUpdateConcurrencyException` nếu update không khớp. Xem [RowVersion và vòng đi qua client](/data/ef-core#concurrency).
- **Va chạm thường xuyên, ra quyết định lại tốn kém:** nếu cần đọc rồi tính trước khi ghi, pessimistic có thể buộc request sau đợi từ lúc đọc với `UPDLOCK`. Cách này đổi công làm lại lấy thời gian giữ khoá. Đây là một lựa chọn cho transaction ngắn (nhận định).
- Với nút Duyệt, predicate chỉ cần `Status = 'Pending'` thì có thể để một câu SQL quyết định ngay lúc ghi.

## 5. UPDATE có điều kiện: kiểm và ghi trong một câu {#conditional-update}

**Đưa trạng thái mong đợi vào `WHERE` khiến SQL Server chỉ ghi khi điều kiện vẫn đúng ở bước cập nhật.**

```sql
UPDATE dbo.Payouts
SET Status = 'Approved'
WHERE Id = @payoutId AND Status = 'Pending';

SELECT @@ROWCOUNT AS UpdatedPayouts;
```

Giả sử `Id` là primary key và hai request chạy ở `READ COMMITTED`. Khi lần duyệt thứ nhất commit, lần thứ hai cập nhật **0 dòng** vì trạng thái đã đổi. Kết quả 0 cũng có thể là payout không tồn tại. Nếu cần phân biệt, kiểm tra thêm thay vì diễn giải 0 thành «đã duyệt».

Nếu phải ghi audit, giữ câu `UPDATE` và audit trong cùng [transaction](#ef-transactions) và chỉ thêm audit khi update được một dòng. Xem [ExecuteUpdate trong EF Core 7+](/data/ef-core#conditional-update) và cùng cơ chế ở [bậc 1 của Flash sale](/system-design/flash-sale#rung-atomic).

### Tự thử với hai cửa sổ query {#mini-lab}

**Giữ lần ghi đầu chưa commit giúp Nhân thấy lần ghi thứ hai chờ và kiểm điều kiện trên trạng thái mới.** Dùng một database lab riêng chưa có bảng `dbo.PayoutApprovalLab`. Mở hai cửa sổ query kết nối cùng database.

```sql
-- Cửa sổ A, chạy trước
CREATE TABLE dbo.PayoutApprovalLab (
    Id int NOT NULL PRIMARY KEY,
    Status varchar(12) NOT NULL
);
INSERT dbo.PayoutApprovalLab VALUES (42, 'Pending');

SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN TRANSACTION;
UPDATE dbo.PayoutApprovalLab SET Status = 'Approved'
WHERE Id = 42 AND Status = 'Pending';
SELECT @@ROWCOUNT AS UpdatedPayouts; -- 1
-- Để transaction mở ở đây
```

```sql
-- Cửa sổ B, chạy khi A vẫn giữ transaction
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
UPDATE dbo.PayoutApprovalLab SET Status = 'Approved'
WHERE Id = 42 AND Status = 'Pending';
SELECT @@ROWCOUNT AS UpdatedPayouts;
```

- Quay về A chạy `COMMIT`. B trả `0` khi A đã duyệt. Nếu A chạy `ROLLBACK` thay cho commit, B trả `1` vì trạng thái gốc vẫn còn.
- Sau khi cả hai cửa sổ hoàn tất, xoá bảng lab bằng `DROP TABLE dbo.PayoutApprovalLab`. Các số trong lab là mã và số dòng của dữ liệu minh hoạ.

## 6. Lock và deadlock trong SQL Server {#deadlock}

**Deadlock xảy ra khi yêu cầu khoá tạo thành vòng chờ, nên một transaction phải bị rollback để vòng chờ đứt.** Xét cùng index key của payout 42. Trong lịch minh hoạ này, cả hai transaction dùng `REPEATABLE READ` và giữ khoá đọc đến cuối transaction.

```mermaid
flowchart LR
    A["A giữ S"] -->|"1. A xin X, vướng S của B"| B["B giữ S"]
    B -->|"2. B xin X, vướng S của A"| A
    B -.->|"3. SQL Server chọn B trong ví dụ"| V["Rollback B<br/>Lỗi 1205"]
```

### Từ S sang U rồi X {#lock-modes}

**Trên cùng resource, `S` (shared) tương thích với `S` và `U` (update), còn `U` chỉ có một người giữ và `X` (exclusive) cần quyền độc chiếm.**

```mermaid
sequenceDiagram
    participant A as A giữ lượt
    participant DB as Key payout 42
    participant B as B chờ lượt
    A->>DB: SELECT WITH UPDLOCK
    DB-->>A: Cấp U
    B->>DB: SELECT WITH UPDLOCK
    Note over DB,B: B chờ U
    A->>DB: UPDATE, chuyển U sang X
    A->>DB: COMMIT
    DB-->>B: Cấp U, đọc Approved
```

Cả hai đường đọc để sửa phải xin `U` ngay từ đầu **trong transaction**. Khi đó B chờ trước khi giữ khoá đọc trên key ấy, nên A có thể lên `X` trong lịch chạy trên. `UPDLOCK` giữ khoá update tới cuối transaction. Một reader khác giữ `S` lâu vẫn có thể chặn `X`, và các transaction chạm nhiều resource vẫn có thể deadlock.

### Đọc deadlock graph theo vòng chờ {#deadlock-graph}

**Mỗi resource ghi ai đang giữ và ai đang đợi, nên nối `waiter-list` với `owner-list` sẽ dựng lại vòng chờ.** Đây là trích đoạn minh hoạ, đã lược bớt trường của báo cáo thật.

```xml
<deadlock>
  <victim-list><victimProcess id="B" /></victim-list>
  <process-list>
    <process id="A" spid="61" lockMode="X" />
    <process id="B" spid="62" lockMode="X" />
  </process-list>
  <resource-list>
    <keylock objectname="dbo.Payouts" indexname="PK_Payouts" mode="S">
      <owner-list><owner id="A" mode="S" /><owner id="B" mode="S" /></owner-list>
      <waiter-list>
        <waiter id="A" mode="X" requestType="convert" />
        <waiter id="B" mode="X" requestType="convert" />
      </waiter-list>
    </keylock>
  </resource-list>
</deadlock>
```

1. **Tìm sự kiện.** Trên SQL Server 2012+, session Extended Events `system_health` mặc định ghi `xml_deadlock_report`. Trong báo cáo, nối ID ở `victim-list` với `process-list` để tìm session nhận lỗi 1205.
2. **Dựng vòng.** `resource-list` cho biết index đang bị tranh và `requestType="convert"` là xin đổi mode khoá đang giữ. `KEY` trong graph là resource của index. Muốn biết payout nào, đối chiếu câu lệnh, tham số và ngữ cảnh ghi log.
3. **Tìm chỗ sửa.** Xem `executionStack` và `inputbuf` trong báo cáo thật, rồi đối chiếu các lệnh trước đó để biết khoá được lấy ở đâu. Nếu lỗi 1205 và nghiệp vụ cho phép thử lại, chạy lại toàn bộ transaction với trạng thái mới.

Các hình trên chỉ xét S/U/X trên cùng một key. Mode chờ thực tế phụ thuộc vào câu lệnh và plan. Khi database bật optimized locking, báo cáo còn có thể hiện `xactlock` với resource bên dưới.

## 7. Biến thể và trade-off {#trade-offs}

**Chọn cơ chế theo điều cần giữ đúng và thời gian cần giữ nó.**

- Nếu nhu cầu chỉ là chuyển `Pending` sang `Approved`, một [UPDATE có điều kiện](#conditional-update) đủ giữ luật trên dòng đó. Nếu audit cũng phải đi cùng, transaction cần ôm cả hai ghi.
- Nếu nút Duyệt phải dựa trên đúng bản đã hiển thị, giữ [concurrency token qua request](/data/ef-core#version-round-trip). Thời gian người dùng xem màn hình nằm ngoài transaction SQL.
- Nếu luật dựa trên cả tập dòng, chẳng hạn tổng payout đang chờ trong một kỳ, khoá một payout chỉ bảo vệ dòng đó. Isolation theo phạm vi như `SERIALIZABLE` có thể giữ tập dòng khi cần đọc rồi ghi, đổi lại transaction khác có thể phải chờ. Đo blocking và soi deadlock graph trước khi mở rộng mức isolation (nhận định).

## Câu hỏi phỏng vấn {#interview}

### SaveChanges đã atomic, vì sao vẫn có hai lần duyệt? {#why-double-approval}

::: tip Trả lời nhanh
Mỗi request giữ payout và audit của mình cùng commit. Cả hai vẫn có thể đọc `Pending` và câu ghi chỉ theo `Id` sẽ cho cả hai qua. Đưa trạng thái cũ vào `WHERE` rồi kiểm số dòng. Xem [Transaction](#atomicity) và [UPDATE có điều kiện](#conditional-update).
:::

::: details Câu trả lời mẫu (English)
- One `SaveChanges` is atomic by default with a transactional provider.
- Both requests can make a decision based on the same committed state.
- Put the expected status in the write predicate and check affected rows.
:::

::: warning Bẫy & follow-up
Nếu update chạy trước `SaveChanges` để thêm audit, cần mở transaction chứa cả hai. Chỉ ghi audit khi update thắng.
:::

### READ COMMITTED giữ được gì khi bật RCSI? {#read-committed-vs-rcsi}

::: tip Trả lời nhanh
Cả hai cấu hình chặn dirty read. Khi bật RCSI, một câu đọc thông thường thấy phiên bản đã commit tại lúc câu đọc bắt đầu. Hai câu trong cùng transaction vẫn có thể thấy khác nhau. Xem [Isolation](#isolation) và [RCSI](#rcsi).
:::

::: details Câu trả lời mẫu (English)
- SQL Server defaults to `READ COMMITTED` with RCSI off.
- RCSI gives each statement a committed snapshot.
- `SNAPSHOT` uses a transaction-level view and requires a separate database option.
:::

::: warning Bẫy & follow-up
Hai request cùng update một payout vẫn tranh quyền ghi, dù reader dùng phiên bản.
:::

### Khi nào check version, khi nào dùng UPDLOCK? {#choose-concurrency-control}

::: tip Trả lời nhanh
Nếu va chạm hiếm, kiểm version lúc ghi để tránh giữ khoá suốt lúc đọc và tính. Nếu thường tranh cùng dòng và tính lại đắt, có thể để bên đến sau chờ từ lúc đọc trong transaction ngắn. Xem [Optimistic và pessimistic](#concurrency-strategies).
:::

::: details Câu trả lời mẫu (English)
- Optimistic concurrency detects stale writes at save time.
- Pessimistic concurrency takes an update lock before deciding.
- Prefer a conditional write when the state transition fits one statement.
:::

::: warning Bẫy & follow-up
Nếu màn hình Duyệt phải khớp phiên bản người dùng đã xem, mang token qua request. `UPDLOCK` chỉ giữ quyền trong transaction đang mở.
:::

### Vì sao UPDLOCK tránh vòng chờ S sang X? {#why-updlock}

::: tip Trả lời nhanh
Hai `S` có thể cùng tồn tại nên hai lần chuyển lên `X` có thể chặn lẫn nhau. Khi cả hai đọc để sửa đều xin `U` trên cùng key, lần đọc sau phải chờ từ đầu. Xem [S, U và X](#lock-modes) và [đọc graph](#deadlock-graph).
:::

::: details Câu trả lời mẫu (English)
- Shared locks are compatible with each other.
- Only one updater can hold a U lock on the same resource.
- Read owners and waiters to reconstruct the cycle; error 1205 identifies the victim.
:::

::: warning Bẫy & follow-up
Nếu A và B xin hai resource theo thứ tự ngược nhau, vẫn có thể hình thành vòng chờ. Đối chiếu thứ tự lấy khoá trong cả transaction.
:::

## Tự kiểm tra {#self-check}

::: details Nếu A đổi payout rồi rollback, tại sao B vẫn có thể từng thấy Approved?
Nếu B đọc ở `READ UNCOMMITTED` trước lúc A rollback, nó có thể thấy thay đổi chưa commit. Xem [Isolation](#isolation).
:::

::: details Nếu B đọc Pending dưới RCSI rồi chạy lại SELECT sau khi A commit, B thấy gì?
Câu mới lấy ảnh chụp mới nên thấy `Approved`, giả sử A đã commit trước lúc câu mới bắt đầu. Xem [RCSI](#rcsi).
:::

::: details Nếu update thành công nhưng audit lỗi, khi nào payout trở lại Pending?
Khi cả hai nằm trong cùng transaction và toàn bộ transaction rollback. Nếu update đã commit riêng, audit lỗi sau đó không huỷ được update. Xem [BeginTransaction](#ef-transactions).
:::

::: details Tại sao A giữ U và B đang xin U chưa đủ để gọi là deadlock?
Chỉ có cạnh B đợi A. Cần thêm đường chờ từ A quay về B thì mới có vòng. Xem [Lock và deadlock](#deadlock).
:::

## Nguồn {#sources}

- [Transaction locking and row versioning guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver17) giải thích ACID, lock mode, chuyển khoá và cách SQL Server chọn dòng để update.
- [SET TRANSACTION ISOLATION LEVEL](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-transaction-isolation-level-transact-sql?view=sql-server-ver17) mô tả hiện tượng đọc, mặc định và phạm vi snapshot.
- [Using Transactions trong EF Core](https://learn.microsoft.com/en-us/ef/core/saving/transactions) mô tả transaction mặc định, transaction tường minh và ranh giới commit.
- [Handling Concurrency Conflicts trong EF Core](https://learn.microsoft.com/en-us/ef/core/saving/concurrency) mô tả concurrency token và cách xử lý lần ghi xung đột.
- [Connection Resiliency trong EF Core](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency#execution-strategies-and-transactions) mô tả replay cả nhóm thao tác có transaction tường minh.
- [Table Hints trong SQL Server](https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table?view=sql-server-ver17#updlock) định nghĩa phạm vi và thời gian giữ `UPDLOCK`.
- [Deadlocks guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-deadlocks-guide?view=sql-server-ver17#deadlock-extended-event) hướng dẫn lấy báo cáo, đọc owner và waiter, và xử lý lỗi 1205.
- [UPDATE](https://learn.microsoft.com/en-us/sql/t-sql/queries/update-transact-sql?view=sql-server-ver17) và [@@ROWCOUNT](https://learn.microsoft.com/en-us/sql/t-sql/functions/rowcount-transact-sql?view=sql-server-ver17) mô tả predicate và số dòng bị ảnh hưởng.
