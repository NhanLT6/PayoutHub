---
title: "Bài mẫu system design: hệ thống payout cho affiliate"
---

# Bài mẫu system design: hệ thống payout cho affiliate

[Khung làm bài system design](/system-design/framework) đã đi sáu bước trên đề "payout cho 100.000 affiliate" ở mức tổng quan: hỏi yêu cầu, ước lượng ra cổ chai là bank (20 lệnh/s), API có idempotency key, và ADR chọn bảng `Payouts` làm hàng đợi. Trang này là phần **đào sâu** của cùng đề đó, theo đúng đường đi của một payout: máy trạng thái, luồng duyệt → gửi FakeBank (bank giả lập trong repo) → webhook, năm chỗ hỏng và cách chữa từng chỗ, rồi điều gì thay đổi khi quy mô tăng 100 lần. Mỗi cơ chế đã có trang riêng, nên ở đây chỉ nói nó nằm ở đâu trong thiết kế và link sang.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="poInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="poAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: đường đi của payout 42 {#topic-map}

**Payout 42 đi một vòng: finance duyệt, worker nhặt từ bảng và gửi FakeBank, bank trả kết quả qua webhook, outbox báo cho affiliate, và đối soát hằng ngày dò lại cả vòng.** Mỗi chặng có một bẫy đỏ, và mỗi bẫy là một mục ở phần [chỗ hỏng](#failure-modes).

<div class="fig">
<svg viewBox="0 0 720 300" role="img" aria-label="Vòng đi của payout 42. Bước 1 finance duyệt vào SQL Server gồm Payouts, sổ cái, outbox. Bước 2 worker nhặt payout và gửi FakeBank tối đa 20 lệnh mỗi giây. Bước 3 FakeBank chuyển tiền. Bước 4 webhook Paid hoặc Failed quay về DB. Bước 5 outbox gửi email cho affiliate. Đối soát hằng ngày nối DB với FakeBank. Bẫy đỏ: bấm duyệt hai lần, timeout không biết tiền đi chưa, bank sập, webhook trùng hoặc sai thứ tự, DB lưu mà email mất.">
<a :href="$withBase('/system-design/payout-system#double-approve')" style="text-decoration:none"><rect class="box" x="20" y="50" width="110" height="60" rx="8"/><circle class="boxAcc" cx="34" cy="50" r="11"/><text x="34" y="54.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">1</text><text x="75" y="78" font-size="12" text-anchor="middle">Finance</text><text x="75" y="96" font-size="10.5" text-anchor="middle" class="muted">duyệt</text><circle class="dotBad" cx="24" cy="128" r="4"/><text x="32" y="132" font-size="11" class="badT">duyệt 2 lần</text></a>
<line class="ln" x1="130" y1="80" x2="167" y2="80" marker-end="url(#poInk)"/>
<a :href="$withBase('/system-design/payout-system#data-model')" style="text-decoration:none"><text x="255" y="32" font-size="11.5" text-anchor="middle" class="muted">SQL Server</text><rect class="box" x="170" y="40" width="170" height="90" rx="8"/><g font-size="11" class="mono"><rect class="boxAcc" x="182" y="50" width="146" height="20" rx="4"/><text x="255" y="64" text-anchor="middle">Payouts (Approved)</text><rect class="box" x="182" y="75" width="146" height="20" rx="4"/><text x="255" y="89" text-anchor="middle">Sổ cái</text><rect class="box" x="182" y="100" width="146" height="20" rx="4"/><text x="255" y="114" text-anchor="middle">Outbox</text></g></a>
<line class="ln" x1="340" y1="80" x2="377" y2="80" marker-end="url(#poInk)"/>
<a :href="$withBase('/system-design/payout-system#bank-timeout')" style="text-decoration:none"><rect class="box" x="380" y="50" width="120" height="60" rx="8"/><circle class="boxAcc" cx="394" cy="50" r="11"/><text x="394" y="54.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">2</text><text x="440" y="78" font-size="12" text-anchor="middle">Worker</text><text x="440" y="96" font-size="10.5" text-anchor="middle" class="muted">≤ 20 lệnh/s</text><circle class="dotBad" cx="384" cy="128" r="4"/><text x="392" y="132" font-size="11" class="badT">timeout: tiền đi chưa?</text></a>
<line class="ln" x1="500" y1="80" x2="557" y2="80" marker-end="url(#poInk)"/><text x="528" y="72" font-size="9.5" text-anchor="middle" class="mono muted">key</text>
<a :href="$withBase('/system-design/payout-system#bank-down')" style="text-decoration:none"><rect class="box" x="560" y="50" width="140" height="60" rx="8"/><circle class="boxAcc" cx="574" cy="50" r="11"/><text x="574" y="54.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">3</text><text x="630" y="78" font-size="12" text-anchor="middle">FakeBank</text><text x="630" y="96" font-size="10.5" text-anchor="middle" class="muted">chậm, có lúc lỗi</text><circle class="dotBad" cx="600" cy="30" r="4"/><text x="608" y="34" font-size="11" class="badT">sập 30 phút</text></a>
<a :href="$withBase('/system-design/payout-system#webhook-issues')" style="text-decoration:none"><path class="lnAcc" d="M630 110 V160 H300 V133" fill="none" marker-end="url(#poAcc)"/><circle class="boxAcc" cx="465" cy="160" r="11"/><text x="465" y="164.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">4</text><text x="312" y="152" font-size="10.5" class="mono muted">webhook Paid | Failed</text><circle class="dotBad" cx="484" cy="180" r="4"/><text x="492" y="184" font-size="11" class="badT">trùng, sai thứ tự, mất</text></a>
<a :href="$withBase('/system-design/payout-system#outbox')" style="text-decoration:none"><path class="ln" d="M200 130 V150 H85 V197" fill="none" marker-end="url(#poInk)"/><rect class="box" x="20" y="200" width="130" height="50" rx="8"/><circle class="boxAcc" cx="34" cy="200" r="11"/><text x="34" y="204.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">5</text><text x="85" y="223" font-size="12" text-anchor="middle">Email affiliate</text><text x="85" y="240" font-size="10.5" text-anchor="middle" class="muted">"đã trả 500"</text><circle class="dotBad" cx="24" cy="268" r="4"/><text x="32" y="272" font-size="11" class="badT">DB lưu, email mất</text></a>
<a :href="$withBase('/data/ledger#reconciliation')" style="text-decoration:none"><path class="lnOk dash" d="M330 245 H220 V133" fill="none" marker-end="url(#poInk)"/><path class="lnOk dash" d="M550 245 H680 V113" fill="none" marker-end="url(#poInk)"/><rect class="boxOk" x="330" y="220" width="220" height="50" rx="8"/><text x="440" y="242" font-size="12" text-anchor="middle">Đối soát hằng ngày</text><text x="440" y="259" font-size="10.5" text-anchor="middle" class="muted">sổ cái ↔ sao kê bank</text></a>
</svg>
<p class="fig-caption">Đánh số theo thứ tự một payout đi qua. Ô xanh lá không có số vì nó chạy theo lịch, dò lại cả vòng. Tự hỏi: nếu bước 4 không bao giờ tới, chặng nào trên hình sẽ phát hiện ra?</p>
</div>

## 1. Yêu cầu thêm so với khung: phương thức nhận tiền, ngưỡng tối thiểu, kiểm toán {#requirements}

**Phần đào sâu cần thêm vài yêu cầu mà khung chưa hỏi, vì mỗi câu trả lời đổi một bảng hoặc một trạng thái trong thiết kế.** Yêu cầu gốc và cách hỏi nằm ở [bước 1 của khung](/system-design/framework#requirements); dưới đây chỉ là phần mới, kèm câu trả lời giả định theo `docs/progress/plan.md`:

- **Mỗi affiliate nhận tiền qua đâu?** Bank, PayPal hoặc Wise. Thiết kế: mỗi kênh là một provider có giới hạn tốc độ riêng, nên worker cần [bulkhead](/architecture/resilience#bulkhead) theo provider.
- **Số dư nhỏ có trả không?** Dưới `MinAmount` thì không tạo payout, số dư dồn kỳ sau. Thiết kế: số dư phải tính được từ [sổ cái](/data/ledger#balance), không phải từ payout kỳ trước.
- **Ai được duyệt, và có cần truy lại không?** Chỉ role Finance; mọi thay đổi tiền phải truy được về người và thời điểm. Thiết kế: sổ cái chỉ thêm dòng, mỗi giao dịch ghi người tạo.
- **Bao lâu thì phải biết kết quả?** Mọi payout phải về `Paid` hoặc `Failed` trong 24 giờ (giả định). Thiết kế: trạng thái `Processing` có hạn, quá hạn thì hệ thống tự hỏi bank.

::: details Câu hỏi thường gặp
- What extra requirements matter when designing a payout system?
- Thiết kế hệ thống payout cần hỏi thêm những yêu cầu gì?
- How do payout methods like PayPal or Wise change the design?
- Số dư dưới ngưỡng tối thiểu thì xử lý thế nào?
:::

## 2. Ước lượng cho phần đào sâu: webhook, sổ cái, retry {#estimation}

**Khung đã chỉ ra bank là cổ chai; phép tính ở đây trả lời ba câu mới: webhook dồn về bao nhiêu, sổ cái lớn nhanh cỡ nào, và bank sập thì retry nhân tải lên bao nhiêu.** Giả định A1 đến A6 lấy từ [bước 2 của khung](/system-design/framework#estimation).

```text
GIẢ ĐỊNH MỚI (không phải số đo)
  B1  mỗi payout sinh 2 webhook (accepted, paid)                  (giả định)
  B2  mỗi conversion sinh 1 giao dịch sổ cái = 2 bút toán          (từ thiết kế sổ cái)
  B3  worker và HTTP handler cùng retry tối đa 3 lần               (giả định)

WEBHOOK   100.000 × 2 = 200.000 request/đợt; ở trần 20 lệnh/s → ≈ 40 webhook/s
SỔ CÁI    500.000 conversion/ngày × 2 = 1 triệu dòng/ngày ≈ 365 triệu dòng/năm
RETRY     bank sập, mỗi lệnh thử (1 + 3) × (1 + 3) = 16 lần → 20 lệnh/s thành 320 lời gọi/s
```

- **Vì 40 webhook/s là nhỏ**, endpoint webhook không cần queue riêng ở quy mô này; chỉ cần trả 200 nhanh và khử trùng.
- **Vì sổ cái tăng 365 triệu dòng/năm**, số dư không thể `SUM` mỗi lần xem: cần bảng số dư tính sẵn ngay từ đầu ([Sổ cái](/data/ledger#balance)), và partition theo tháng khi bảng lớn ([Partition](/data/large-tables#partition)).
- **Vì retry hai tầng nhân 16 lần**, chỉ để một tầng retry, và phải có [circuit breaker](/architecture/resilience#circuit-breaker) để ngừng gọi khi bank sập.

::: details Câu hỏi thường gặp
- How many webhooks does a payout run generate?
- Đợt payout sinh bao nhiêu webhook, có cần queue không?
- How fast does a ledger table grow?
- Retry hai tầng làm tải lên bank tăng bao nhiêu?
:::

## 3. Data model: Payouts, sổ cái, outbox, BankEvents {#data-model}

**Mỗi luật tiền bạc có một bảng hoặc ràng buộc giữ nó, để luật vẫn đúng khi code có lỗi hoặc hai request chạy cùng lúc.**

```sql
Payouts         (Id, AffiliateId, Period, Amount, Currency, Method, Status, BankReference, RowVersion)
    UNIQUE (AffiliateId, Period)
Conversions     (..., PayoutId NULL)
    -- PayoutHub đã có cột này: một conversion thuộc tối đa một payout
LedgerTransactions (Id, IdempotencyKey, Status, CreatedBy, CreatedAt)
    UNIQUE (IdempotencyKey)
LedgerEntries   (Id, TransactionId, AccountId, Amount, Currency)
OutboxMessages  (Id, Type, PayloadJson, CreatedAt, SentAt NULL)
BankEvents      (BankEventId PK, PayoutId, Type, ReceivedAt)
```

- **Sổ cái** giữ tiền: số dư, bút toán đảo, đối soát. Chi tiết ở trang [Sổ cái và đối soát](/data/ledger).
- **`BankEvents`** giữ luật "một sự kiện của bank chỉ xử lý một lần": webhook tới lần hai thì trùng khoá chính.
- **`OutboxMessages`** giữ luật "đã ghi Paid thì chắc chắn có email": xem [mục outbox](#outbox).

::: details Câu hỏi thường gặp
- What tables does a payout system need?
- Hệ thống payout cần những bảng nào?
- Why store bank events in their own table?
- Vì sao cần bảng BankEvents riêng?
:::

### Máy trạng thái của payout {#state-machine}

**Trạng thái payout chỉ đi tới, và mỗi bước chuyển là một câu `UPDATE ... WHERE Status = trạng thái trước`, nên một sự kiện đến muộn không thể kéo payout lùi lại.**

```mermaid
stateDiagram-v2
    [*] --> Draft: generate theo kỳ
    Draft --> PendingApproval
    PendingApproval --> Approved: Finance duyệt (If-Match)
    Approved --> Processing: worker nhặt, ghi sổ Pending, gửi bank
    Processing --> Paid: webhook Paid / tra trạng thái
    Processing --> Failed: webhook Failed / tra trạng thái
    Failed --> Approved: Finance cho gửi lại
    Paid --> [*]
```

- `Paid` là trạng thái cuối: webhook `Failed` tới sau `Paid` cập nhật 0 dòng, được ghi log để người xem chứ không đổi tiền. Bank thật cũng không bảo đảm thứ tự: Stripe ghi rõ sự kiện có thể tới không theo thứ tự tạo.
- `Failed → Approved` là quyết định của người, không tự động, vì lý do lỗi (sai số tài khoản) thường cần sửa dữ liệu trước.
- Khung gọi `Processing` là `Sending`; trang này dùng tên trong `plan.md`.

::: details Câu hỏi thường gặp
- What states does a payout go through?
- Payout đi qua những trạng thái nào?
- How do you stop a late webhook from moving a payout backwards?
- Webhook Failed tới sau Paid thì xử lý sao?
:::

## 4. Luồng duyệt, gửi FakeBank, nhận webhook {#flow}

**Mỗi chặng của luồng ghi DB trong một transaction rồi mới làm việc ra ngoài, nên nếu process chết giữa chừng thì DB luôn biết payout đang ở chặng nào.**

```mermaid
sequenceDiagram
    participant F as Finance
    participant API as PayoutHub.Api
    participant DB as SQL Server
    participant W as Worker
    participant B as FakeBank
    F->>API: POST /payouts/42/approve (If-Match)
    API->>DB: UPDATE Status=Approved WHERE Status=PendingApproval
    W->>DB: tx: UPDATE Status=Processing WHERE Status=Approved + sổ cái Pending
    W->>B: POST /transfers, Idempotency-Key: payout-42
    B-->>W: 202 Accepted
    B-)API: webhook Paid (ký HMAC)
    API->>DB: tx: INSERT BankEvents + Status=Paid + sổ cái Posted + Outbox
    API-->>B: 200
```

- **Chặng 1, duyệt**: rowversion qua `If-Match` để hai người duyệt cùng lúc không đè nhau ([concurrency](/data/ef-core#concurrency)).
- **Chặng 2, gửi**: ghi `Processing` và bút toán `Pending` **trước** khi gọi bank. Kết quả cuối không lấy từ response của `POST /transfers` mà từ webhook, đúng như [M5 trong plan](/progress/plan).
- **Chặng 3, webhook**: kiểm chữ ký, insert `BankEvents`, chuyển trạng thái, ghi outbox, tất cả trong một transaction, rồi trả 200 nhanh ([bên nhận webhook](/aspnet-core/rest-api#webhook-receiver)).

::: details Câu hỏi thường gặp
- Walk me through the payout flow from approval to paid.
- Luồng payout từ lúc duyệt tới lúc Paid đi thế nào?
- Why not trust the response of the transfer call?
- Vì sao ghi DB trước rồi mới gọi bank?
:::

## 5. Năm chỗ hỏng của luồng payout và cách chữa {#failure-modes}

**Mỗi chặng đi qua mạng hoặc qua người có một cách hỏng riêng, nên cách chữa cũng nằm ngay tại chặng đó, không có một cơ chế nào che được cả năm.**

::: details Câu hỏi thường gặp
- What can go wrong in a payout system?
- Hệ thống payout hay hỏng ở những chỗ nào?
- How do you make a payout pipeline reliable?
:::

### Finance bấm duyệt hai lần, hai worker cùng nhặt một payout {#double-approve}

**Hai request cùng lúc đều đọc thấy trạng thái cũ, nên chỉ câu `UPDATE` có điều kiện trên `Status` mới quyết được ai thắng.** Request thứ hai cập nhật 0 dòng và trả 409. Cùng cơ chế cho hai worker: worker nào `UPDATE ... SET Status = Processing WHERE Status = Approved` được 1 dòng thì gửi, worker kia bỏ qua. Chi tiết và lab hai cửa sổ query: [UPDATE có điều kiện](/data/transactions#conditional-update), [chống trả hai lần](/system-design/framework#double-payout).

::: details Câu hỏi thường gặp
- Two workers pick the same payout. How do you prevent double sending?
- Hai worker cùng nhặt một payout thì chặn thế nào?
- Finance bấm duyệt hai lần có sao không?
:::

### Gọi FakeBank bị timeout: tiền đã đi chưa? {#bank-timeout}

**Timeout chỉ nói worker chưa nhận được trả lời, không nói bank chưa chuyển, nên payout phải ở `Processing` cho tới khi có bằng chứng.** Gửi lại với cùng `Idempotency-Key: payout-42` để bank tự khử trùng, nếu bank cam kết điều đó. Không có cam kết thì tra trạng thái theo mã tham chiếu trước khi gửi lại. Đừng bao giờ đổi payout sang `Failed` chỉ vì timeout: Finance sẽ bấm gửi lại và affiliate nhận hai lần. Xem [Idempotency key và fallback](/architecture/resilience#fallback).

::: details Câu hỏi thường gặp
- The bank call timed out. Do you retry the transfer?
- Gọi bank bị timeout thì gửi lại hay không?
- Có nên đánh Failed khi timeout không?
:::

### FakeBank sập 30 phút giữa đợt payout {#bank-down}

**Khi bank sập hẳn, mỗi lần retry chỉ thêm tải mà không thêm cơ hội thành công, nên worker phải ngừng gọi và chờ thay vì đốt hết số lần thử.** <T>circuit breaker</T> mở sau một tỷ lệ lỗi, worker tạm dừng nhặt payout mới, các payout chưa gửi vẫn `Approved` trong bảng và đợt chạy tiếp khi breaker đóng lại. Vì bảng `Payouts` là hàng đợi, không có lệnh nào bị mất trong lúc chờ. Chỉ để một tầng retry (phép tính ở [mục 2](#estimation)). Xem [Circuit breaker](/architecture/resilience#circuit-breaker).

::: details Câu hỏi thường gặp
- The bank is down in the middle of a payout run. What happens?
- Bank sập giữa đợt payout thì hệ thống làm gì?
- Vì sao retry không cứu được khi bank sập hẳn?
:::

### Webhook tới hai lần, sai thứ tự, hoặc không tới {#webhook-issues}

**Webhook được giao ít nhất một lần và không theo thứ tự, nên bên nhận phải khử trùng theo event ID, chặn đi lùi bằng máy trạng thái, và có đường khác để biết kết quả khi webhook mất.**

- **Trùng**: `INSERT BankEvents` đụng khoá chính, trả 200 và bỏ qua. Stripe khuyên đúng cách này: lưu event ID đã xử lý.
- **Sai thứ tự**: [máy trạng thái](#state-machine) chỉ cho đi tới, nên `Failed` tới sau `Paid` không đổi gì.
- **Không tới**: job quét payout `Processing` quá hạn, hỏi bank theo mã tham chiếu, đưa kết quả vào cùng handler. Xem [bank báo đã chuyển nhưng vẫn pending](/data/ledger#stuck-pending).

::: details Câu hỏi thường gặp
- How do you handle duplicate or out-of-order webhooks?
- Webhook tới hai lần hoặc sai thứ tự thì xử lý thế nào?
- What if the bank never sends the webhook?
- Webhook không tới thì làm sao biết payout đã trả?
:::

### DB đã ghi Paid nhưng email báo affiliate bị mất {#outbox}

**DB và dịch vụ gửi email không chung transaction, nên ghi việc "cần gửi email" thành một dòng outbox trong cùng transaction với `Paid`, rồi một worker khác gửi đi.** Process chết sau commit thì dòng outbox vẫn còn và được gửi lại; chết trước commit thì cả `Paid` lẫn email đều chưa có. Worker gửi có thể gửi trùng nếu chết sau khi gửi mà trước khi đánh `SentAt`, nên email mang một khoá khử trùng. Xem [Outbox](/architecture/messaging#outbox) và cách gửi thông báo ở quy mô lớn ở [Gửi thông báo cho triệu user](/system-design/notifications).

::: details Câu hỏi thường gặp
- Payout marked paid but the notification email was lost. Why?
- DB đã lưu Paid mà email không gửi, sửa thế nào?
- Why use an outbox for notifications?
:::

## 6. Scale: khi 100.000 affiliate thành 10 triệu {#scale}

**Cổ chai vẫn là tốc độ bank cho phép, nên scale hệ thống payout trước hết là chia đợt và chia provider, không phải thêm máy chủ.**

- **Vì một bank chỉ cho 20 lệnh/s**, 10 triệu lệnh mất khoảng 139 giờ (10.000.000 / 20 / 3.600). Chữa bằng nghiệp vụ: chia đợt theo ngày, dùng API chuyển theo lô nếu bank có, thêm provider cho từng phương thức nhận tiền.
- **Vì nhiều provider có giới hạn riêng**, mỗi provider một hàng đợi và một [bulkhead](/architecture/resilience#bulkhead): PayPal chậm không làm Wise chờ theo.
- **Vì nhiều instance worker tranh một bảng**, đây là tín hiệu "xem lại khi" trong [ADR-007](/system-design/framework#adr): chuyển sang message broker với competing consumers, hoặc giữ bảng và dùng [lease](/architecture/scale-out#leader).
- **Vì sổ cái lên hàng tỷ dòng**, partition theo tháng và giữ bảng số dư tính sẵn. Báo cáo đọc từ [read model](/system-design/read-models#projection), không quét sổ cái.

::: details Câu hỏi thường gặp
- How do you scale a payout system to millions of payouts?
- Scale hệ thống payout lên 10 triệu affiliate thế nào?
- When do you move from a table queue to a message broker?
- Nhiều provider thanh toán thì tách hàng đợi ra sao?
:::

## Câu hỏi phỏng vấn về hệ thống payout {#interview}

### Thiết kế hệ thống trả tiền cho affiliate, đi từ lúc duyệt tới lúc tiền tới nơi <Badge type="warning" text="bài system design" /> {#design-payout-system}

::: tip Trả lời nhanh
Chốt yêu cầu và ước lượng theo [khung](/system-design/framework), chỉ ra bank là cổ chai. Data model quanh [sổ cái](/data/ledger) và [máy trạng thái](#state-machine) chỉ đi tới. Luồng: duyệt có `If-Match`, worker nhặt bằng `UPDATE` có điều kiện và gửi kèm idempotency key, kết quả lấy từ webhook, outbox cho email, đối soát hằng ngày. Rồi đi qua [năm chỗ hỏng](#failure-modes).
:::

::: details Câu trả lời mẫu (English)
- Clarify: no double payouts ever, results within a day, bank allows ~20 transfers/s.
- Model: payouts with a forward-only state machine, an append-only double-entry ledger, bank events and an outbox.
- Flow: approve with optimistic concurrency, worker claims with a conditional update, sends with an idempotency key, final status comes from the signed webhook.
- Failure modes: timeout means unknown, not failed; breaker when the bank is down; dedupe webhooks by event ID; sweeper plus daily reconciliation.
:::

::: warning Bẫy & follow-up
- Vẽ Kafka và năm service ngay từ đầu: không có số nào cần chúng ([vì sao](/system-design/framework#why-not-start-complex)).
- Follow-up: "Timeout thì đánh Failed được không?" Không: [tiền có thể đã đi](#bank-timeout).
:::

::: details Câu hỏi thường gặp
- Design a payout system for affiliates.
- Thiết kế hệ thống payout cho affiliate.
- How would you build a system that pays out money reliably?
:::

### Webhook Failed tới sau Paid. Hệ thống của bạn làm gì? {#late-webhook}

::: tip Trả lời nhanh
Không làm gì với tiền. Chuyển trạng thái là `UPDATE ... WHERE Status = Processing`, nên khi payout đã `Paid` thì câu đó cập nhật 0 dòng. Ghi log và cảnh báo để người xem, vì bank gửi `Failed` sau `Paid` có thể là sự cố thật (bị trả lại). Xem [Máy trạng thái](#state-machine).
:::

::: details Câu trả lời mẫu (English)
- Transitions are conditional updates on the previous status, so a terminal state can't be overwritten.
- Webhooks are at-least-once and unordered; I dedupe by event ID first.
- An unexpected event on a terminal payout raises an alert; a real return becomes a new ledger transaction, not an edit.
:::

::: warning Bẫy & follow-up
- So sánh timestamp để biết sự kiện nào mới hơn: Stripe ghi rõ đừng dùng `created` để xác định thứ tự.
- Follow-up: "Tiền bị bank trả lại sau khi Paid thì sao?" Thêm giao dịch đảo trong [sổ cái](/data/ledger#reversal), không sửa payout cũ.
:::

::: details Câu hỏi thường gặp
- A Failed webhook arrives after Paid. What do you do?
- Webhook đến sai thứ tự xử lý sao?
- How do you handle out-of-order payment events?
:::

## Tự kiểm tra: hệ thống payout {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Worker gọi bank trước rồi mới ghi `Processing`. Process chết giữa hai bước. Điều gì xảy ra ở lần chạy sau?

   ::: details Đáp án
   Payout vẫn `Approved`, worker nhặt lại và gửi lần nữa. Nếu bank khử trùng theo key `payout-42` thì vô hại; nếu không thì trả hai lần. Ghi `Processing` trước khi gọi đóng cửa này. Xem [Luồng](#flow).
   :::

2. Vì sao worker và `HttpClient` không nên cùng retry 3 lần?

   ::: details Đáp án
   Hai tầng nhân nhau: (1 + 3) × (1 + 3) = 16 lần gọi cho một lệnh. Khi bank sập, 20 lệnh/s thành 320 lời gọi/s dội vào bank. Chỉ để một tầng retry và dùng circuit breaker. Xem [Ước lượng](#estimation).
   :::

3. Thêm instance worker thứ hai có làm đợt payout nhanh gấp đôi không?

   ::: details Đáp án
   Không, vì trần là 20 lệnh/s của bank, không phải sức worker. Một worker với 10 lệnh song song đã chạm trần. Thêm worker chỉ có ích khi có thêm provider hoặc bank nâng hạn mức. Xem [Scale](#scale).
   :::

## Nguồn {#sources}

- Microsoft Learn, Azure Architecture Center: [Web-Queue-Worker architecture style](https://learn.microsoft.com/azure/architecture/guide/architecture-styles/web-queue-worker), [Queue-Based Load Leveling](https://learn.microsoft.com/azure/architecture/patterns/queue-based-load-leveling), [Circuit Breaker](https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker), [Competing Consumers](https://learn.microsoft.com/azure/architecture/patterns/competing-consumers).
- Microsoft Learn: [Transactional Outbox pattern](https://learn.microsoft.com/azure/architecture/databases/guide/transactional-outbox-cosmos).
- Stripe: [Idempotent requests](https://docs.stripe.com/api/idempotent_requests), [Receive Stripe events in your webhook endpoint](https://docs.stripe.com/webhooks) (sự kiện trùng, không theo thứ tự, trả 2xx nhanh, retry tới 3 ngày).
- Modern Treasury: [Enforcing Immutability in your Double-Entry Ledger](https://www.moderntreasury.com/journal/enforcing-immutability-in-your-double-entry-ledger) (pending và posted theo nhịp của bank).
- Thời hạn 24 giờ cho `Processing`, quyết định `Failed → Approved` do người làm, và thứ tự scale (chia đợt, chia provider trước khi thêm máy) là nhận định cho bài này.
