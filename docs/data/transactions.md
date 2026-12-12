---
title: Transaction và lock
---

# Transaction và lock

Hai người cùng bấm Duyệt payout 42. Transaction quyết định những ghi nào cùng commit. Isolation và lock quyết định người đến sau thấy gì, phải chờ ở đâu và còn được duyệt hay không. Ví dụ dùng schema minh hoạ của PayoutHub. Đọc cùng [Concurrency trong EF Core](/data/ef-core#concurrency).

## Bản đồ chủ đề: transaction và lock khi duyệt payout {#topic-map}

**Hai làn A và B cùng bấm Duyệt payout 42 và đi qua các chặng: isolation level quyết định ai đọc thấy `Pending` (RCSI theo từng câu), lock có thể kẹt deadlock khi hai S cùng xin X, chọn chờ (pessimistic) hay làm lại (optimistic), `UPDATE` có điều kiện trả 1 hoặc 0 dòng, và payout cùng audit commit hoặc rollback chung.** Bẫy hay bị hỏi: hai lần `SaveChanges` vẫn duyệt hai lần, và hai khoá S cùng xin X thành deadlock.

::: details Câu hỏi thường gặp
- How do transactions, isolation and locks fit together when two users approve the same row?
- Transaction và lock trong SQL Server gồm những phần nào?
- What prevents double approval of a payout?
- Hai người cùng duyệt một payout thì cần cơ chế gì?
:::

<div class="fig">
<svg viewBox="0 0 440 489" style="min-width: 0; max-width: 530px; margin-inline: auto" role="group" aria-label="Hai làn A và B cùng tiến về payout 42. Bấm từng điểm để xem cơ chế.">
  <defs>
    <marker id="txForward" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker>
    <marker id="txStop" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker>
  </defs>
  <path class="lnAcc" d="M107 49 V63 M333 49 V63 M107 122 V199 M333 122 V199 M107 225 V247 M333 225 V247 M107 290 V305 M333 290 V305"/>
  <path class="lnAcc" d="M107 358 V368 Q107 392 196 392 Q220 392 220 416" marker-end="url(#txForward)"/>
  <path class="lnBad dash" d="M333 358 V395" marker-end="url(#txStop)"/>
  <path class="lnBad" d="M323 395 H343"/>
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
  <a :href="$withBase('/data/transactions#deadlock')" style="text-decoration: none" aria-label="Lock và deadlock">
    <path d="M120 212 C175 172 265 172 320 212 C265 252 175 252 120 212Z" fill="transparent" pointer-events="all"/>
    <path class="lnBad" d="M120 212 C175 172 265 172 320 212" marker-end="url(#txStop)"/>
    <path class="lnBad" d="M320 212 C265 252 175 252 120 212" marker-end="url(#txStop)"/>
    <circle class="boxBad" cx="107" cy="212" r="13"/><circle class="boxBad" cx="333" cy="212" r="13"/>
    <text x="107" y="217" text-anchor="middle" font-size="14" class="badT">S</text>
    <text x="333" y="217" text-anchor="middle" font-size="14" class="badT">S</text>
    <text x="220" y="210" text-anchor="middle" font-size="15" font-weight="700">Deadlock giữa A và B</text>
    <text class="badT" x="220" y="228" text-anchor="middle" font-size="12">Hai S cùng xin X</text>
  </a>
  <a :href="$withBase('/data/transactions#concurrency-strategies')" style="text-decoration: none" aria-label="Pessimistic chờ lượt, optimistic trả xung đột về bên ghi">
    <rect class="box" x="30" y="247" width="380" height="43" rx="9"/>
    <path class="lnAcc" d="M107 254 V272" marker-end="url(#txForward)"/>
    <path class="lnAcc" d="M100 274 H114"/>
    <text x="120" y="270" font-size="12" class="accT">Chờ</text>
    <text x="220" y="273" text-anchor="middle" font-size="15" font-weight="700">Chờ hay làm lại?</text>
    <path class="lnBad" d="M340 254 V271 Q340 281 331 281 Q322 281 322 271 V258" marker-end="url(#txStop)"/>
    <text x="351" y="270" font-size="12" class="badT">Bật lại</text>
  </a>
  <a :href="$withBase('/data/transactions#conditional-update')" style="text-decoration: none" aria-label="UPDATE có điều kiện">
    <rect class="box" x="30" y="305" width="380" height="53" rx="9"/>
    <path class="lnOk" d="M98 328 l7 7 12 -14"/><path class="lnBad" d="M328 323 l10 10 m0 -10 l-10 10"/>
    <text x="220" y="328" text-anchor="middle" font-size="16" font-weight="700">UPDATE có điều kiện</text>
    <text class="okT" x="107" y="350" text-anchor="middle" font-size="13">1 dòng</text><text class="badT" x="333" y="350" text-anchor="middle" font-size="13">0 dòng</text>
  </a>
  <a :href="$withBase('/data/transactions#atomicity')" style="text-decoration: none" aria-label="Commit payout và audit cùng nhau">
    <rect class="boxAcc" x="120" y="416" width="200" height="61" rx="9"/>
    <text x="220" y="439" text-anchor="middle" font-size="18" font-weight="700">Payout 42 + audit</text>
    <text x="220" y="461" text-anchor="middle" font-size="14">Cùng commit / rollback</text>
    <text class="badT" x="77" y="448" text-anchor="middle" font-size="12">Hai lần</text><text class="badT" x="77" y="465" text-anchor="middle" font-size="12">SaveChanges</text>
  </a>
</svg>
</div>

## 1. Hai người cùng duyệt một payout {#problem}

**A và B đều đọc `Pending` trước lần ghi đầu. Với `UPDATE` chỉ lọc theo `Id`, cả hai lần duyệt đều ghi được.** Hai request chạy ở `READ COMMITTED`, mỗi bên dùng một `DbContext`. Cả hai thêm một audit, tức bản ghi ai đã duyệt và khi nào.

::: details Câu hỏi thường gặp
- Why can two users both approve the same payout?
- Vì sao hai người cùng duyệt một payout đều ghi được?
- What is a lost update / race condition on approval?
- UPDATE chỉ lọc theo Id thì có vấn đề gì?
:::

## 2. Tất cả hoặc không gì {#atomicity}

**Gom payout và audit vào một transaction để lỗi khi ghi audit không để lại payout đã duyệt thiếu lịch sử.**

```mermaid
sequenceDiagram
    participant A as Request A
    participant D as SQL Server
    A->>D: Ghi Approved
    A->>D: Ghi audit
    D--xA: Audit lỗi
    A->>D: Rollback
    Note over D: Payout trở về Pending
```

**ACID** gom bốn thuộc tính. **Atomicity** gom hai ghi. **Consistency** giữ các constraint đang được thực thi, chẳng hạn foreign key của audit. **Isolation** quy định request khác thấy gì. **Durability** giữ kết quả sau sự cố với fully durable commit, mặc định của SQL Server.

::: details Câu hỏi thường gặp
- What does atomicity mean in a transaction?
- ACID gồm những gì, ví dụ trong PayoutHub?
- Why group the payout update and the audit in one transaction?
- Audit lỗi thì payout có bị rollback không?
:::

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

::: details Câu hỏi thường gặp
- Is SaveChanges atomic in EF Core?
- Khi nào cần BeginTransaction trong EF Core?
- How do transactions work with EnableRetryOnFailure?
- Exception thoát khỏi scope thì transaction chưa commit ra sao?
:::

## 3. Isolation level: người đọc thấy gì? {#isolation}

**Gom payout và audit đã chặn ghi dở dang. Isolation level quyết định B thấy gì trong lúc A ghi.** Mỗi nhánh dưới đây là một lần thử riêng.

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

::: details Câu hỏi thường gặp
- What are the SQL Server isolation levels?
- Dirty read, non-repeatable read, phantom khác nhau thế nào?
- What is the default isolation level in SQL Server?
- REPEATABLE READ và SERIALIZABLE chặn được gì?
:::

### READ COMMITTED khi bật RCSI {#rcsi}

**`READ_COMMITTED_SNAPSHOT` (RCSI) cho mỗi câu đọc thường ở `READ COMMITTED` xem dữ liệu đã commit tại lúc câu đó bắt đầu.** Khi A đang ghi, B có thể đọc phiên bản `Pending`. Câu sau khi A commit có thể thấy `Approved`. Khi RCSI tắt, câu đọc theo lock có thể phải chờ A.

RCSI mặc định tắt trên SQL Server, bật trên Azure SQL Database. Kiểm tra `sys.databases.is_read_committed_snapshot_on`. Nếu cần góc nhìn theo transaction, bật `ALLOW_SNAPSHOT_ISOLATION` rồi dùng `SNAPSHOT`. Hai writer vẫn tranh quyền ghi.

::: details Câu hỏi thường gặp
- What is Read Committed Snapshot Isolation (RCSI)?
- RCSI khác SNAPSHOT isolation thế nào?
- Is RCSI enabled by default on SQL Server and Azure SQL?
- Bật RCSI thì reader còn phải chờ writer không?
:::

## 4. Đụng nhau thì làm lại hay chờ? {#concurrency-strategies}

**B vẫn có thể ra quyết định từ bản đã cũ. Optimistic phát hiện lúc ghi, pessimistic buộc người ghi sau chờ từ lúc đọc.** Khi ít va chạm, dùng [concurrency token](/data/ef-core#concurrency), tức giá trị phiên bản EF Core so lúc ghi. Khi thường tranh cùng dòng và tính lại tốn kém, cân nhắc `UPDLOCK` trong transaction ngắn (nhận định).

::: details Câu hỏi thường gặp
- What is the difference between optimistic and pessimistic concurrency?
- Khi nào dùng concurrency token, khi nào dùng UPDLOCK?
- How does EF Core detect concurrency conflicts?
- Đụng nhau thì nên làm lại hay chờ?
:::

## 5. UPDATE có điều kiện {#conditional-update}

**Đặt `Pending` trong `WHERE` để SQL Server kiểm cùng lúc ghi.** Với `Id` là primary key và hai request ở `READ COMMITTED`, lần duyệt thứ hai trả 0 dòng nếu lần đầu đã commit. Kết quả 0 cũng có thể là payout không tồn tại.

```sql
UPDATE dbo.Payouts
SET Status = 'Approved'
WHERE Id = @payoutId AND Status = 'Pending';
SELECT @@ROWCOUNT AS UpdatedPayouts;
```

Chỉ ghi audit khi update được một dòng và gom cả hai ghi trong cùng transaction. Xem [ExecuteUpdate trong EF Core 7+](/data/ef-core#conditional-update) và [bậc 1 của Flash sale](/system-design/flash-sale#rung-atomic).

::: details Câu hỏi thường gặp
- How do you prevent double approval with a single SQL statement?
- UPDATE có điều kiện chống duyệt hai lần thế nào?
- What does it mean when the conditional update affects 0 rows?
- Đặt Status trong WHERE có tác dụng gì?
:::

### Tự thử với hai cửa sổ query {#mini-lab}

**Giữ lần ghi đầu chưa commit để thấy bên kia chờ rồi kiểm lại điều kiện.** Trong database lab riêng, cửa sổ A tạo bảng sau. Ở cả hai cửa sổ, dùng `SET TRANSACTION ISOLATION LEVEL READ COMMITTED` và chạy câu update bên trên, thay `@payoutId` bằng `42` và `dbo.Payouts` bằng `dbo.PayoutApprovalLab`.

```sql
CREATE TABLE dbo.PayoutApprovalLab (Id int PRIMARY KEY, Status varchar(12) NOT NULL);
INSERT dbo.PayoutApprovalLab VALUES (42, 'Pending');
```

A mở `BEGIN TRANSACTION`, update và để transaction mở. B update, rồi quay về A chạy `COMMIT` để B trả 0, hoặc `ROLLBACK` để B trả 1. Sau khi cả hai xong, xoá bảng lab.

::: details Câu hỏi thường gặp
- How can I reproduce blocking with two query windows?
- Làm sao thử hai cửa sổ cùng update một payout?
- What happens to the second update after the first commits or rolls back?
- Lab này cho thấy UPDATE có điều kiện chờ và kiểm lại ra sao?
:::

## 6. Lock và deadlock trong SQL Server {#deadlock}

**Nếu chọn đọc giữ khoá rồi mới ghi, A và B có thể kẹt vòng chờ.** Ở `REPEATABLE READ`, mỗi bên giữ khoá đọc S trên cùng key rồi xin khoá ghi X. Hai yêu cầu đều vướng khoá S của bên kia.

```mermaid
flowchart LR
    A["A giữ S"] -->|Xin X, vướng S của B| B["B giữ S"]
    B -->|Xin X, vướng S của A| A
    B -.->|Ví dụ B là victim| C["Rollback B<br/>Lỗi 1205"]
```

::: details Câu hỏi thường gặp
- What is a deadlock in SQL Server?
- Vì sao hai transaction giữ S rồi xin X lại deadlock?
- What is error 1205 and the deadlock victim?
- REPEATABLE READ có làm tăng deadlock không?
:::

### Từ S sang U rồi X {#lock-modes}

**S (shared) tương thích với S và U (update), nhưng hai U xung đột và X (exclusive) cần độc chiếm.** Nếu cả hai lần đọc để sửa cùng xin `UPDLOCK` trên một key trong transaction, B đợi ngay lúc xin U. A có thể chuyển lên X nếu không còn lock xung đột khác. `UPDLOCK` giữ khoá đến cuối transaction. Vòng chờ trên nhiều resource vẫn có thể xảy ra.

::: details Câu hỏi thường gặp
- What are S, U and X locks?
- UPDLOCK hoạt động thế nào?
- Why are two U locks incompatible?
- UPDLOCK có chặn hết deadlock không?
:::

### Đọc deadlock graph theo vòng chờ {#deadlock-graph}

**Nối waiter (session đang chờ) với owner (session đang giữ khoá) để lần ra vòng chờ.**

1. Trên SQL Server 2012+, `system_health` mặc định ghi `xml_deadlock_report`. Nối `victim-list` với `process-list` để tìm session nhận 1205.
2. Trong `resource-list`, đọc `owner-list` và `waiter-list`. Với ví dụ trên A giữ S, xin X vì vướng S của B, và B cũng vậy. `requestType="convert"` là xin đổi lock mode. Với optimized locking có thể gặp resource `xactlock`.
3. Đối chiếu `executionStack`, `inputbuf` và log để tìm câu lệnh và thứ tự lấy khoá. Nếu thử lại, thực hiện lại **cả transaction** theo trạng thái mới.

::: details Câu hỏi thường gặp
- How do you read a SQL Server deadlock graph?
- Tìm deadlock report ở đâu trong SQL Server?
- What do owner-list and waiter-list mean?
- Gặp deadlock thì retry thế nào cho đúng?
:::

## 7. Trade-off khi chọn cách giữ khoá {#trade-offs}

**Điều kiện cần bảo vệ quyết định phạm vi giữ khoá.** Với một chuyển trạng thái, `UPDATE` có điều kiện đủ bảo vệ row. Với thao tác dựa trên bản đã hiển thị, chuyển [token qua request](/data/ef-core#version-round-trip). Với luật phụ thuộc tập dòng, `SERIALIZABLE` có thể bảo vệ phạm vi nhưng tăng chờ. Đo blocking trước khi tăng isolation (nhận định).

::: details Câu hỏi thường gặp
- How do you choose between conditional update, row version and SERIALIZABLE?
- Khi nào nên tăng isolation level?
- What are the costs of SERIALIZABLE?
- Chọn phạm vi giữ khoá dựa vào đâu?
:::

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

::: details Câu hỏi thường gặp
- SaveChanges is atomic, so why can a payout be approved twice?
- SaveChanges atomic rồi sao vẫn duyệt hai lần?
- How do you recheck state at write time?
- Ghi audit khi nào thì đúng?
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

::: details Câu hỏi thường gặp
- What does READ COMMITTED guarantee when RCSI is on?
- RCSI còn chặn dirty read không?
- Statement-level versus transaction-level snapshot?
- Bật RCSI thì hai writer có còn chờ nhau không?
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

::: details Câu hỏi thường gặp
- When do you use a version check versus UPDLOCK?
- Optimistic hay pessimistic cho duyệt payout?
- When is a single conditional UPDATE enough?
- Va chạm thường xuyên thì nên chọn cách nào?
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

::: details Câu hỏi thường gặp
- Why does UPDLOCK avoid S-to-X conversion deadlocks?
- Vì sao UPDLOCK tránh được vòng chờ S sang X?
- Can UPDLOCK still deadlock?
- Hai U lock trên cùng resource thì sao?
:::

## Tự kiểm tra: transaction và lock {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Nếu A rollback, tại sao B ở `READ UNCOMMITTED` có thể từng thấy `Approved`?

   ::: details Đáp án
   `READ UNCOMMITTED` có thể thấy ghi chưa commit (dirty read): B đọc `Approved` khi A chưa commit, rồi A rollback nên giá trị B thấy chưa từng tồn tại. Xem [Isolation level](#isolation).
   :::

2. Nếu A commit giữa hai câu đọc của B, B có thể thấy gì khi bật RCSI?

   ::: details Đáp án
   RCSI cho mỗi câu đọc xem dữ liệu đã commit tại lúc câu đó bắt đầu: câu đầu thấy `Pending`, câu sau khi A commit có thể thấy `Approved`. Muốn góc nhìn theo transaction thì dùng `SNAPSHOT`. Xem [READ COMMITTED khi bật RCSI](#rcsi).
   :::

3. Nếu audit lỗi sau khi câu update đã commit, vì sao rollback lần lưu audit không trả payout về `Pending`?

   ::: details Đáp án
   Câu update đã commit riêng, nên nó không nằm trong transaction đang rollback. Chỉ khi gom payout và audit vào cùng một transaction thì lỗi audit mới đưa payout về `Pending`. Xem [Tất cả hoặc không gì](#atomicity) và [Khi cần BeginTransaction](#ef-transactions).
   :::

## Nguồn {#sources}

- [Transaction locking and row versioning guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver17) và [SET TRANSACTION ISOLATION LEVEL](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-transaction-isolation-level-transact-sql?view=sql-server-ver17).
- [Using Transactions](https://learn.microsoft.com/en-us/ef/core/saving/transactions), [Handling Concurrency Conflicts](https://learn.microsoft.com/en-us/ef/core/saving/concurrency) và [Connection Resiliency](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency#execution-strategies-and-transactions).
- [Table Hints](https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table?view=sql-server-ver17#updlock) và [Deadlocks guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-deadlocks-guide?view=sql-server-ver17#deadlock-extended-event).
- [UPDATE](https://learn.microsoft.com/en-us/sql/t-sql/queries/update-transact-sql?view=sql-server-ver17) và [@@ROWCOUNT](https://learn.microsoft.com/en-us/sql/t-sql/functions/rowcount-transact-sql?view=sql-server-ver17).
