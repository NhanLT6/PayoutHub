---
title: Transaction và lock
---

# Transaction và lock

Hai người cùng bấm Duyệt payout 42. Transaction quyết định những ghi nào cùng commit. Isolation và lock quyết định người đến sau thấy gì, phải chờ ở đâu và còn được duyệt hay không. Ví dụ dùng schema minh hoạ của PayoutHub. Đọc cùng [Concurrency trong EF Core](/data/ef-core#concurrency).

## Bản đồ chủ đề {#topic-map}

<div class="fig">
<svg viewBox="0 0 440 436" style="min-width: 0; max-width: 530px; margin-inline: auto" role="group" aria-label="Hai làn A và B cùng tiến về payout 42. Bấm từng điểm để xem cơ chế.">
  <defs>
    <marker id="txForward" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker>
    <marker id="txStop" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker>
  </defs>
  <path class="lnAcc" d="M107 51 V283 Q107 317 183 338" marker-end="url(#txForward)"/>
  <path class="lnAcc" d="M333 51 V282"/>
  <path class="lnBad dash" d="M333 287 Q333 311 272 328" marker-end="url(#txStop)"/>
  <a :href="$withBase('/data/transactions#problem')" style="text-decoration: none" aria-label="A và B cùng bấm duyệt">
    <circle class="boxAcc" cx="107" cy="30" r="19"/><circle class="boxAcc" cx="333" cy="30" r="19"/>
    <text x="107" y="36" font-size="17" text-anchor="middle" font-weight="700">A</text><text x="333" y="36" font-size="17" text-anchor="middle" font-weight="700">B</text>
    <text x="220" y="35" font-size="15" text-anchor="middle">Cùng bấm Duyệt</text>
  </a>
  <a :href="$withBase('/data/transactions#isolation')" style="text-decoration: none" aria-label="Isolation level">
    <rect class="box" x="42" y="63" width="356" height="59" rx="9"/>
    <path class="lnAcc" d="M90 89 q17 -14 34 0 q-17 14 -34 0 M316 89 q17 -14 34 0 q-17 14 -34 0"/><circle class="headAcc" cx="107" cy="89" r="3"/><circle class="headAcc" cx="333" cy="89" r="3"/>
    <text x="220" y="87" font-size="16" text-anchor="middle" font-weight="700">Đọc Pending</text>
    <text class="badT" x="220" y="108" font-size="13" text-anchor="middle">RCSI theo từng câu</text>
  </a>
  <a :href="$withBase('/data/transactions#concurrency-strategies')" style="text-decoration: none" aria-label="Optimistic và pessimistic">
    <rect class="box" x="25" y="139" width="165" height="69" rx="9"/>
    <path class="lnAcc" d="M50 169 H87 M124 160 V177 H149 M124 169 H149" marker-end="url(#txForward)"/>
    <text x="107" y="194" text-anchor="middle" font-size="15" font-weight="700">Chờ hay làm lại?</text>
  </a>
  <a :href="$withBase('/data/transactions#deadlock')" style="text-decoration: none" aria-label="Lock và deadlock">
    <rect class="box" x="250" y="139" width="165" height="69" rx="9"/>
    <path class="lnBad" d="M306 156 Q333 141 360 156" marker-end="url(#txStop)"/>
    <path class="lnBad" d="M359 162 Q333 176 307 162" marker-end="url(#txStop)"/>
    <text x="333" y="184" text-anchor="middle" font-size="15" font-weight="700">Vòng chờ lock</text>
    <text class="badT" x="333" y="200" text-anchor="middle" font-size="12">Hai S cùng xin X</text>
  </a>
  <a :href="$withBase('/data/transactions#conditional-update')" style="text-decoration: none" aria-label="UPDATE có điều kiện">
    <rect class="box" x="30" y="232" width="380" height="53" rx="9"/>
    <path class="lnOk" d="M98 255 l7 7 12 -14"/><path class="lnBad" d="M328 250 l10 10 m0 -10 l-10 10"/>
    <text x="220" y="255" text-anchor="middle" font-size="16" font-weight="700">UPDATE có điều kiện</text>
    <text class="okT" x="107" y="277" text-anchor="middle" font-size="13">1 dòng</text><text class="badT" x="333" y="277" text-anchor="middle" font-size="13">0 dòng</text>
  </a>
  <a :href="$withBase('/data/transactions#atomicity')" style="text-decoration: none" aria-label="Commit payout và audit cùng nhau">
    <rect class="boxAcc" x="120" y="342" width="200" height="61" rx="9"/>
    <text x="220" y="365" text-anchor="middle" font-size="18" font-weight="700">Payout 42 + audit</text>
    <text x="220" y="387" text-anchor="middle" font-size="14">Cùng commit / rollback</text>
    <text class="badT" x="77" y="374" text-anchor="middle" font-size="12">Hai lần</text><text class="badT" x="77" y="391" text-anchor="middle" font-size="12">SaveChanges</text>
  </a>
  <a :href="$withBase('/data/transactions#trade-offs')" style="text-decoration: none" aria-label="Biến thể và trade-off">
    <rect class="box" x="112" y="408" width="216" height="25" rx="6"/><path class="ln" d="M124 423 l23 -5 m-12 2 l-4 7 h8 z"/>
    <text x="232" y="425" text-anchor="middle" font-size="14">Chọn mức bảo vệ</text>
  </a>
</svg>
</div>

## 1. Hai người cùng duyệt một payout {#problem}

**Hai request có thể cùng đọc `Pending` trước khi ai kịp ghi, nên nếu câu `UPDATE` chỉ lọc theo `Id` thì cả hai có thể ghi `Approved` và mỗi bên thêm một audit.** Xét hai request ở `READ COMMITTED`, mỗi bên dùng một `DbContext`, ví dụ chưa có concurrency token hay constraint chặn audit trùng.

## 2. Tất cả hoặc không gì {#atomicity}

**Khi payout và audit cùng transaction, lỗi ở một ghi có thể huỷ cả hai.**

```mermaid
flowchart LR
    A["Ghi Approved"] --> B["Ghi audit"]
    B -->|Thành công| C["Commit cả hai"]
    B -->|Thất bại| D["Rollback Approved"]
```

**ACID** gom bốn thuộc tính. **Atomicity** gom hai ghi. **Consistency** giữ các constraint đang được thực thi, chẳng hạn foreign key của audit. **Isolation** quy định request khác thấy gì. **Durability** giữ kết quả sau sự cố với fully durable commit, mặc định của SQL Server.

### Khi cần BeginTransaction {#ef-transactions}

**EF Core mặc định bảo đảm một `SaveChanges` là nguyên tử với provider hỗ trợ transaction.** Nếu một câu SQL đã có transaction ngầm, EF có thể không cần mở transaction tường minh. Dùng `BeginTransaction` khi cần cùng commit qua nhiều lời gọi.

```csharp
await using var tx = await db.Database.BeginTransactionAsync(ct);
await db.SaveChangesAsync(ct); // Ghi payout đã được cập nhật trong change tracker
db.ApprovalAudits.Add(audit);
await db.SaveChangesAsync(ct);
await tx.CommitAsync(ct);
```

Đoạn trích giả định cùng `DbContext` và có lý do cần hai lần flush. Nếu exception thoát khỏi scope, dispose rollback transaction chưa commit. Nếu bật `EnableRetryOnFailure`, bọc cả đơn vị công việc bằng [execution strategy](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency#execution-strategies-and-transactions).

## 3. Isolation level: người đọc thấy gì? {#isolation}

**Isolation level quy định giá trị và tập dòng B được đọc khi A xen vào.** Mỗi nhánh trong hình là một lần thử riêng ở màn hình duyệt.

```mermaid
sequenceDiagram
    participant A as A ghi
    participant B as B kiểm tra
    alt Dirty read
        A->>A: Ghi Approved, chưa commit
        B->>B: Đọc thấy Approved
        A->>A: Rollback
    else Non-repeatable read
        B->>B: Đọc 42 thấy Pending
        A->>A: Duyệt 42 và commit
        B->>B: Đọc lại thấy Approved
    else Phantom
        B->>B: Đọc danh sách Pending
        A->>A: Thêm payout Pending và commit
        B->>B: Đọc lại thấy thêm dòng
    end
```

- `READ UNCOMMITTED` có thể thấy ghi chưa commit. `READ COMMITTED`, mặc định của SQL Server, chặn dirty read. Hai câu đọc vẫn có thể thấy lần commit nằm giữa.
- `REPEATABLE READ` giữ shared lock trên các dòng đã đọc đến cuối transaction, nên chặn sửa payout 42. Một insert khớp predicate vẫn có thể xuất hiện.
- `SERIALIZABLE` bảo vệ cả phạm vi đã đọc đến cuối transaction, nên chặn insert tạo phantom trong phạm vi.

### READ COMMITTED khi bật RCSI {#rcsi}

**`READ_COMMITTED_SNAPSHOT` (RCSI) cho mỗi câu đọc thường ở `READ COMMITTED` xem dữ liệu đã commit tại lúc câu đó bắt đầu.** Khi A đang ghi, B có thể đọc phiên bản `Pending`. Câu sau khi A commit có thể thấy `Approved`. Khi RCSI tắt, câu đọc theo lock có thể phải chờ A.

RCSI mặc định tắt trên SQL Server, bật trên Azure SQL Database. Kiểm tra `sys.databases.is_read_committed_snapshot_on`. Nếu cần góc nhìn theo transaction, bật `ALLOW_SNAPSHOT_ISOLATION` rồi dùng `SNAPSHOT`. Hai writer vẫn tranh quyền ghi.

## 4. Đụng nhau thì làm lại hay chờ? {#concurrency-strategies}

**Optimistic trả giá khi va chạm, còn pessimistic trả giá từ lúc đọc để sửa.** Khi va chạm hiếm, cấu hình [concurrency token](/data/ef-core#concurrency) để EF Core phát hiện lần ghi dùng version cũ. Nếu va chạm thường xuyên và tính lại tốn kém, cân nhắc `UPDLOCK` trong transaction ngắn để request sau chờ từ lúc đọc (nhận định).

## 5. UPDATE có điều kiện {#conditional-update}

**Đặt `Pending` trong `WHERE` để SQL Server kiểm cùng lúc ghi.** Với `Id` là primary key và hai request ở `READ COMMITTED`, lần duyệt thứ hai trả 0 dòng nếu lần đầu đã commit. Kết quả 0 cũng có thể là payout không tồn tại.

```sql
UPDATE dbo.Payouts
SET Status = 'Approved'
WHERE Id = @payoutId AND Status = 'Pending';
SELECT @@ROWCOUNT AS UpdatedPayouts;
```

Chỉ ghi audit khi update được một dòng và gom cả hai ghi trong cùng transaction. Xem [ExecuteUpdate trong EF Core 7+](/data/ef-core#conditional-update) và [bậc 1 của Flash sale](/system-design/flash-sale#rung-atomic).

### Tự thử với hai cửa sổ query {#mini-lab}

**Giữ lần ghi đầu chưa commit để thấy bên kia chờ rồi kiểm lại điều kiện.** Trong database lab riêng, cửa sổ A tạo bảng sau. Ở cả hai cửa sổ, dùng `SET TRANSACTION ISOLATION LEVEL READ COMMITTED` và chạy câu update bên trên, thay `@payoutId` bằng `42` và `dbo.Payouts` bằng `dbo.PayoutApprovalLab`.

```sql
CREATE TABLE dbo.PayoutApprovalLab (Id int PRIMARY KEY, Status varchar(12) NOT NULL);
INSERT dbo.PayoutApprovalLab VALUES (42, 'Pending');
```

A mở `BEGIN TRANSACTION`, update và để transaction mở. B update, rồi quay về A chạy `COMMIT` để B trả 0, hoặc `ROLLBACK` để B trả 1. Sau khi cả hai xong, xoá bảng lab.

## 6. Lock và deadlock trong SQL Server {#deadlock}

**Deadlock là vòng chờ, ví dụ A và B cùng giữ S trên một key trong `REPEATABLE READ` rồi cùng xin X.**

```mermaid
flowchart LR
    A["A giữ S"] -->|Xin X, vướng S của B| B["B giữ S"]
    B -->|Xin X, vướng S của A| A
    B -.->|Ví dụ B là victim| C["Rollback B<br/>Lỗi 1205"]
```

### Từ S sang U rồi X {#lock-modes}

**S (shared) tương thích với S và U (update), nhưng hai U xung đột và X (exclusive) cần độc chiếm.** Nếu cả hai lần đọc để sửa cùng xin `UPDLOCK` trên một key trong transaction, B đợi ngay lúc xin U. A có thể chuyển lên X nếu không còn lock xung đột khác. `UPDLOCK` giữ khoá đến cuối transaction. Vòng chờ trên nhiều resource vẫn có thể xảy ra.

### Đọc deadlock graph theo vòng chờ {#deadlock-graph}

**Nối waiter với owner để lần ra vòng chờ.**

1. Trên SQL Server 2012+, `system_health` mặc định ghi `xml_deadlock_report`. Nối `victim-list` với `process-list` để tìm session nhận 1205.
2. Trong `resource-list`, đọc `owner-list` và `waiter-list`. Với ví dụ trên A giữ S, xin X vì vướng S của B, và B cũng vậy. `requestType="convert"` là xin đổi lock mode. Với optimized locking có thể gặp resource `xactlock`.
3. Đối chiếu `executionStack`, `inputbuf` và log để tìm câu lệnh và thứ tự lấy khoá. Nếu thử lại, thực hiện lại **cả transaction** theo trạng thái mới.

## 7. Biến thể và trade-off {#trade-offs}

**Điều kiện cần bảo vệ quyết định phạm vi giữ khoá.** Với một chuyển trạng thái, `UPDATE` có điều kiện đủ bảo vệ row. Với thao tác dựa trên bản đã hiển thị, chuyển [token qua request](/data/ef-core#version-round-trip). Với luật phụ thuộc tập dòng, `SERIALIZABLE` có thể bảo vệ phạm vi nhưng tăng chờ. Đo blocking trước khi tăng isolation (nhận định).

## Câu hỏi phỏng vấn {#interview}

### SaveChanges đã atomic, vì sao vẫn có hai lần duyệt? {#why-double-approval}

::: tip Trả lời nhanh
Mỗi request commit payout và audit của mình. Cả hai có thể thấy cùng `Pending` từ trước. Đưa trạng thái mong đợi vào [WHERE](#conditional-update).
:::

::: details Câu trả lời mẫu (English)
- Atomicity covers each save.
- Recheck state in the write predicate.
:::

::: warning Bẫy & follow-up
Chỉ ghi audit khi update thắng. Giữ cả hai ghi trong cùng transaction.
:::

### READ COMMITTED giữ được gì khi bật RCSI? {#read-committed-vs-rcsi}

::: tip Trả lời nhanh
[RCSI](#rcsi) vẫn chặn dirty read, mỗi câu đọc có snapshot riêng.
:::

::: details Câu trả lời mẫu (English)
- Statement-level committed view.
- Separate database option for transaction-level snapshot.
:::

::: warning Bẫy & follow-up
Hai writer trên cùng payout vẫn có thể phải chờ nhau.
:::

### Khi nào check version, khi nào dùng UPDLOCK? {#choose-concurrency-control}

::: tip Trả lời nhanh
Va chạm hiếm thì kiểm version khi ghi. Va chạm thường xuyên và tính lại đắt thì cân nhắc giữ [U lock](#concurrency-strategies) lúc đọc.
:::

::: details Câu trả lời mẫu (English)
- Optimistic detects stale writes.
- Pessimistic serializes readers that intend to write.
:::

::: warning Bẫy & follow-up
Nếu rule nằm trong một predicate, dùng một `UPDATE` có điều kiện.
:::

### Vì sao UPDLOCK tránh vòng chờ S sang X? {#why-updlock}

::: tip Trả lời nhanh
Hai U không cùng tồn tại trên một resource nên bên thứ hai [chờ từ lúc đọc](#lock-modes).
:::

::: details Câu trả lời mẫu (English)
- Compatible S locks can lead to conversion deadlocks.
- U locks serialize competing updaters on the same resource.
:::

::: warning Bẫy & follow-up
Dùng lock trên nhiều resource theo thứ tự khác nhau vẫn có thể deadlock.
:::

## Tự kiểm tra {#self-check}

- Nếu A rollback, tại sao B ở `READ UNCOMMITTED` có thể từng thấy `Approved`?
- Nếu A commit giữa hai câu đọc của B, B có thể thấy gì khi bật RCSI?
- Nếu audit lỗi sau khi câu update đã commit, vì sao rollback lần lưu audit không trả payout về `Pending`?

## Nguồn {#sources}

- [Transaction locking and row versioning guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver17) và [SET TRANSACTION ISOLATION LEVEL](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-transaction-isolation-level-transact-sql?view=sql-server-ver17).
- [Using Transactions](https://learn.microsoft.com/en-us/ef/core/saving/transactions), [Handling Concurrency Conflicts](https://learn.microsoft.com/en-us/ef/core/saving/concurrency) và [Connection Resiliency](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency#execution-strategies-and-transactions).
- [Table Hints](https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table?view=sql-server-ver17#updlock) và [Deadlocks guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-deadlocks-guide?view=sql-server-ver17#deadlock-extended-event).
- [UPDATE](https://learn.microsoft.com/en-us/sql/t-sql/queries/update-transact-sql?view=sql-server-ver17) và [@@ROWCOUNT](https://learn.microsoft.com/en-us/sql/t-sql/functions/rowcount-transact-sql?view=sql-server-ver17).
