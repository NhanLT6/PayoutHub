---
title: "Sổ cái và đối soát: tiền không được lệch một đồng"
---

# Sổ cái và đối soát: tiền không được lệch một đồng

Hệ thống có tiền đi qua phải trả lời được ba câu bất cứ lúc nào: affiliate đang được nợ bao nhiêu, con số đó từ đâu ra, và nó có khớp với tiền thật ở ngân hàng không. Trang này đi theo một ví dụ: affiliate A1 có commission 500, PayoutHub trả 500 qua FakeBank (bank giả lập trong repo). Ta bắt đầu từ cột `Balance` bị `UPDATE`, rồi lần lượt thêm **bút toán kép**, **số dư tính từ bút toán**, **bút toán đảo**, **idempotency key** và **đối soát** với sao kê ngân hàng.

Liên quan: [Transaction và lock](/data/transactions), [Idempotency](/aspnet-core/rest-api#idempotency), [Hệ thống payout](/system-design/payout-system) (bài system design dùng sổ cái này làm data model).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="lgInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: sổ cái của payout 42 {#topic-map}

**Lệnh trả tiền đi vào sổ cái thành các bút toán có tổng bằng 0, số dư được cộng từ bút toán, và sao kê ngân hàng được dò lại với từng dòng của sổ.** Bốn bẫy đỏ trên hình là bốn triệu chứng hay gặp: bấm hai lần bị trừ hai lần, sửa thẳng cột số dư, xoá bút toán sai, và payout nằm ở pending mãi dù bank đã chuyển.

<div class="fig">
<svg viewBox="0 0 720 320" role="img" aria-label="Bản đồ sổ cái. Bên trái: lệnh duyệt payout 42 kèm idempotency key đi vào sổ cái. Giữa: sổ cái gồm giao dịch T1 ghi commission, T2 trả tiền, T3 đảo một giao dịch sai; mỗi giao dịch có tổng bằng 0. Dưới: số dư A1 bằng tổng bút toán. Bên phải: sao kê FakeBank, dòng payout-42 khớp, dòng payout-57 không có trong sổ. Bẫy đỏ: bấm hai lần, UPDATE Balance, xoá bút toán, pending mãi.">
<a :href="$withBase('/data/ledger#idempotency')" style="text-decoration:none"><rect class="box" x="20" y="90" width="160" height="70" rx="8"/><text x="100" y="114" font-size="12" text-anchor="middle">Duyệt payout 42</text><rect class="boxOk" x="36" y="126" width="128" height="22" rx="11"/><text x="100" y="141" font-size="10" text-anchor="middle" class="mono">key: payout-42</text><circle class="dotBad" cx="30" cy="180" r="4"/><text x="40" y="184" font-size="11" class="badT">bấm 2 lần, trừ 2 lần</text>
</a><line class="ln" x1="180" y1="125" x2="207" y2="125" marker-end="url(#lgInk)"/><rect class="box" x="210" y="40" width="300" height="190" rx="8"/><text x="360" y="30" font-size="12" font-weight="600" text-anchor="middle" class="muted">Sổ cái (chỉ thêm dòng)</text>
<a :href="$withBase('/data/ledger#double-entry')" style="text-decoration:none"><g font-size="11" class="mono"><text x="224" y="64">T1 Chi phí commission  +500</text><text x="224" y="82">T1 Phải trả A1         −500</text></g><text x="496" y="74" font-size="11" text-anchor="end" class="okT">Σ 0</text><line class="lnMuted" x1="220" y1="94" x2="500" y2="94"/><g font-size="11" class="mono"><text x="224" y="116">T2 Phải trả A1         +500</text><text x="224" y="134">T2 Tiền ở FakeBank     −500</text></g><text x="496" y="126" font-size="11" text-anchor="end" class="okT">Σ 0</text>
</a><line class="lnMuted" x1="220" y1="146" x2="500" y2="146"/>
<a :href="$withBase('/data/ledger#reversal')" style="text-decoration:none"><rect class="boxAcc dash" x="220" y="156" width="280" height="40" rx="4"/><text x="232" y="174" font-size="11" class="mono accT">T3 đảo T1 (nhập sai số tiền)</text><text x="232" y="189" font-size="10" class="muted">dòng cũ giữ nguyên, thêm dòng ngược dấu</text><circle class="dotBad" cx="228" cy="214" r="4"/><text x="238" y="218" font-size="11" class="badT">xoá hay sửa dòng cũ</text>
</a><line class="ln" x1="360" y1="230" x2="360" y2="247" marker-end="url(#lgInk)"/>
<a :href="$withBase('/data/ledger#balance')" style="text-decoration:none"><rect class="boxOk" x="210" y="250" width="300" height="36" rx="8"/><text x="360" y="273" font-size="12" text-anchor="middle" class="mono">Số dư A1 = SUM(bút toán của A1)</text><circle class="dotBad" cx="228" cy="304" r="4"/><text x="238" y="308" font-size="11" class="badT">UPDATE Balance = Balance − 500</text>
</a>
<a :href="$withBase('/data/ledger#reconciliation')" style="text-decoration:none"><rect class="box" x="540" y="40" width="160" height="190" rx="8"/><text x="620" y="30" font-size="12" font-weight="600" text-anchor="middle" class="muted">Sao kê FakeBank</text><text x="552" y="130" font-size="10.5" class="mono">payout-42  −500</text><text x="690" y="130" font-size="12" text-anchor="end" class="okT">✓</text><text x="552" y="176" font-size="10.5" class="mono">payout-57  −300</text><text x="690" y="176" font-size="12" text-anchor="end" class="badT">✗</text><text x="552" y="196" font-size="9.5" class="badT">có ở bank, không có ở sổ</text>
</a><line class="lnOk dash" x1="510" y1="126" x2="540" y2="126"/>
<a :href="$withBase('/data/ledger#stuck-pending')" style="text-decoration:none"><circle class="dotBad" cx="548" cy="250" r="4"/><text x="558" y="254" font-size="11" class="badT">bank đã chuyển,</text><text x="558" y="270" font-size="11" class="badT">sổ vẫn pending</text>
</a>
</svg>
<p class="fig-caption">Đọc trái sang phải: lệnh đi vào sổ, sổ sinh ra số dư, sao kê được dò với sổ. Tự hỏi: dòng payout-57 có ở bank mà không có ở sổ thì chuyện gì đã xảy ra giữa lúc gọi bank và lúc ghi sổ?</p>
</div>

## 1. Vấn đề: số dư affiliate không khớp với tổng giao dịch {#problem}

**Một cột `Balance` bị `UPDATE` chỉ giữ kết quả cuối cùng, nên khi nó sai thì không còn dấu vết nào để biết sai từ lần ghi nào.**

Cách viết quen ở nhiều hệ thống back-office: bảng `Affiliates` có cột `Balance`. Duyệt conversion thì `Balance += 500`, trả payout thì `Balance -= 500`. Ba tháng sau, finance thấy A1 có `Balance = 200` trong khi cộng tay các conversion và payout ra 0. Không ai trả lời được 200 đó đến từ đâu, vì:

- Mỗi lần `UPDATE` ghi đè giá trị cũ. Một code path quên cộng, hay hai request cùng đọc rồi cùng ghi (<T>lost update</T>), đều để lại một con số trông hợp lệ.
- Sửa tay bằng `UPDATE Affiliates SET Balance = 0` làm số "đúng" lại, nhưng xoá luôn bằng chứng cho lần kiểm toán sau.
- PayoutHub hiện chưa có cột này: `Conversion` giữ `Commission` và `PayoutId`, còn sổ cái là thiết kế cho các milestone payout. Đây là lúc chọn đúng trước khi có dữ liệu thật.

::: details Câu hỏi thường gặp
- Why doesn't the affiliate balance match the sum of transactions?
- Số dư affiliate không khớp với tổng giao dịch, lỗi ở đâu?
- Is it bad to store a Balance column and update it?
- Lưu cột Balance rồi UPDATE thì sai ở chỗ nào?
:::

## 2. Bút toán kép: mỗi giao dịch ghi cả hai phía, tổng bằng 0 {#double-entry}

**Mỗi giao dịch ghi tiền đi ra từ đâu và đi vào đâu, nên tổng các bút toán (entry) của một giao dịch luôn bằng 0; tiền không tự sinh ra hay mất đi.** Modern Treasury tóm nguyên lý này là mỗi giao dịch phải ghi cả "nguồn tiền" lẫn "tiền dùng vào việc gì".

Ví dụ của A1 thành hai giao dịch, mỗi giao dịch hai bút toán:

```text
T1  merchant duyệt conversion, A1 được 500
    Chi phí commission     +500   (debit)
    Phải trả A1            −500   (credit)    Σ = 0

T2  PayoutHub chuyển 500 cho A1 qua FakeBank
    Phải trả A1            +500   (debit)
    Tiền ở FakeBank        −500   (credit)    Σ = 0
```

Bảng chỉ cần ba thứ: tài khoản, giao dịch, bút toán. Luật Σ = 0 được kiểm trong cùng transaction lúc ghi:

```sql
LedgerAccounts     (Id, Code, NormalSide)
    -- NormalSide: 'Debit' hoặc 'Credit'
LedgerTransactions (Id, IdempotencyKey, Status, Description, CreatedAt)
    UNIQUE (IdempotencyKey)
LedgerEntries      (Id, TransactionId, AccountId, Amount, Currency)
    -- Amount có dấu: debit dương, credit âm; không có UPDATE, không có DELETE
```

::: details Câu hỏi thường gặp
- What is double-entry bookkeeping for developers?
- Bút toán kép (double-entry) là gì?
- Why must entries in a transaction sum to zero?
- Vì sao tổng bút toán của một giao dịch phải bằng 0?
- Cần những bảng nào để làm sổ cái?
:::

### Debit, credit và dấu của số tiền {#debit-credit}

**Tài khoản debit normal tăng khi ghi debit, tài khoản credit normal tăng khi ghi credit, nên cùng một dấu cộng có nghĩa ngược nhau trên hai loại tài khoản.**

- **Debit normal** theo dõi tiền được dùng vào đâu: tài sản (tiền ở bank), chi phí (commission). Ghi debit thì số dư tăng.
- **Credit normal** theo dõi tiền đến từ đâu hoặc đang nợ ai: nợ phải trả (Phải trả A1), doanh thu. Ghi credit thì số dư tăng.
- Vì vậy "Phải trả A1" sau T1 là −500 theo dấu lưu trong DB, nhưng hiển thị là "đang nợ A1 500". Quy ước dấu chỉ là cách lưu; màn hình đổi dấu theo `NormalSide`.

::: details Câu hỏi thường gặp
- What is the difference between debit normal and credit normal accounts?
- Tài khoản debit normal và credit normal khác nhau thế nào?
- Debit có phải lúc nào cũng là trừ tiền không?
:::

## 3. Số dư là tổng bút toán, không phải một cột bị UPDATE {#balance}

**Số dư được tính lại từ bút toán, nên bất kỳ con số nào trên màn hình cũng truy ngược được về từng dòng đã tạo ra nó, kể cả số dư tại một ngày trong quá khứ.**

```csharp
// Số PayoutHub đang nợ A1 tại thời điểm asOfUtc (tài khoản credit normal nên đổi dấu)
var owed = -await db.LedgerEntries
    .Where(e => e.AccountId == affiliatePayableAccountId)
    .Where(e => e.Transaction.Status == LedgerStatus.Posted)
    .Where(e => e.Transaction.CreatedAt <= asOfUtc)
    .SumAsync(e => e.Amount, ct);
```

- **Bảng phình to thì cộng chậm.** Cách chữa là lưu thêm một bảng số dư tính sẵn, cập nhật trong **cùng transaction** với lúc thêm bút toán. Bảng đó chỉ là bản sao dựng lại được; bút toán vẫn là nguồn sự thật. Xem [materialized view](/system-design/read-models#projection).
- **Chặn trả quá số dư** cần khoá đúng tài khoản trong lúc kiểm và ghi, nếu không hai payout cùng lúc đều thấy đủ tiền. Dùng `UPDATE ... WHERE` có điều kiện trên bảng số dư hoặc `UPDLOCK`: xem [UPDATE có điều kiện](/data/transactions#conditional-update) và [S, U, X lock](/data/transactions#lock-modes).

::: details Câu hỏi thường gặp
- How do you compute an account balance from ledger entries?
- Tính số dư từ sổ cái thế nào?
- Summing millions of entries is slow. What do you do?
- Cộng hàng triệu bút toán chậm thì làm sao?
- Làm sao không trả quá số dư khi hai payout chạy cùng lúc?
:::

## 4. Ghi sai thì thêm bút toán đảo, không sửa và không xoá {#reversal}

**Bút toán đã posted là bất biến, nên sửa sai bằng cách thêm giao dịch mới: hoặc đảo toàn bộ rồi ghi lại số đúng, hoặc chỉ ghi phần chênh lệch.**

Merchant báo conversion của A1 thật ra chỉ 400 chứ không phải 500. Hai cách đều để lại lịch sử đầy đủ:

```text
Cách 1: đảo toàn bộ rồi ghi lại
  T3  đảo T1:   Chi phí commission −500   Phải trả A1 +500
  T4  ghi lại:  Chi phí commission +400   Phải trả A1 −400

Cách 2: chỉ ghi chênh lệch
  T3  điều chỉnh: Chi phí commission −100   Phải trả A1 +100
```

- Kiểm toán đọc được: "ngày X ghi 500, ngày Y điều chỉnh về 400, lý do Z". `DELETE` hay `UPDATE` thì câu chuyện đó biến mất.
- Cách 1 dễ đọc hơn khi cả giao dịch gốc sai; cách 2 gọn hơn khi chỉ lệch số tiền (nhận định).
- Ở mức DB, chặn `UPDATE` và `DELETE` trên `LedgerEntries` bằng quyền: user của app chỉ có `INSERT` và `SELECT` (nhận định).

::: details Câu hỏi thường gặp
- How do you fix a wrong entry in an immutable ledger?
- Ghi sai bút toán thì sửa thế nào?
- Why not just update or delete the wrong ledger row?
- Bút toán đảo (reversal) là gì?
- Có nên cho app quyền DELETE trên bảng bút toán không?
:::

### Pending và posted: tiền đang trên đường tới bank {#pending-posted}

**Giao dịch được sửa khi còn pending và trở nên bất biến khi posted, vì chuyển khoản qua bank mất thời gian và vẫn có thể thất bại.**

T2 được ghi ngay khi worker gửi lệnh sang FakeBank, ở trạng thái `Pending`. Webhook `Paid` tới thì chuyển `Posted`; webhook `Failed` tới thì chuyển `Archived` và payout quay về chờ xử lý. Số dư "đã chắc chắn" chỉ cộng giao dịch `Posted`, còn số dư "đang chờ" cộng thêm `Pending`. Modern Treasury dùng đúng ba trạng thái này vì chúng khớp với cách bank chuyển tiền.

::: details Câu hỏi thường gặp
- What is the difference between pending and posted ledger transactions?
- Pending và posted khác nhau thế nào trong sổ cái?
- When does a ledger transaction become immutable?
:::

## 5. Khách bấm thanh toán 2 lần, bị trừ tiền 2 lần: idempotency key {#idempotency}

**Mỗi lệnh ghi tiền mang một idempotency key, và cột key có ràng buộc `UNIQUE`, nên lần gửi thứ hai đụng ràng buộc và nhận lại kết quả của lần đầu thay vì tạo giao dịch thứ hai.**

Khách bấm "Thanh toán" hai lần, hay finance bấm "Duyệt và chuyển" khi mạng chậm, đều sinh hai request giống hệt nhau. Không có key thì sổ ghi hai giao dịch T2 và A1 bị trừ hai lần.

- **Key sinh từ nghiệp vụ, không từ thời gian**: `payout-42:send` cho lần chuyển của payout 42. Gửi lại bao nhiêu lần cũng ra đúng key đó.
- **DB quyết, không phải code kiểm trước**: hai request đến cùng lúc đều thấy "chưa có key" nếu kiểm bằng `SELECT` rồi mới `INSERT`. Xem [vì sao phải là UNIQUE](/aspnet-core/rest-api#unique-constraint) và [header Idempotency-Key](/aspnet-core/rest-api#idempotency-key).
- **Cùng key đi tiếp sang bank**: worker gửi `Idempotency-Key: payout-42` cho FakeBank, để timeout rồi gửi lại cũng không chuyển hai lần. Stripe giữ key ít nhất 24 giờ và báo lỗi nếu cùng key mà tham số khác; bank thật mỗi nơi một hạn, phải đọc hợp đồng.

::: details Câu hỏi thường gặp
- Customer clicked pay twice and got charged twice. How do you prevent it?
- Khách bấm thanh toán 2 lần bị trừ tiền 2 lần, chống thế nào?
- Where should the idempotency key be enforced?
- Idempotency key nên sinh thế nào?
- Vì sao kiểm key bằng SELECT rồi INSERT vẫn trùng?
:::

## 6. Đối soát: dò sổ cái với sao kê ngân hàng {#reconciliation}

**Sổ cái chỉ ghi điều PayoutHub tin là đã xảy ra, nên phải dò định kỳ với điều bank nói đã xảy ra; mọi dòng lệch là một ngoại lệ cần người xem.** Modern Treasury định nghĩa đối soát giao dịch là ghép hai tập dữ liệu ở mức từng giao dịch.

Mỗi sáng một job lấy sao kê hôm qua từ FakeBank (endpoint sao kê là thiết kế cho lab, FakeBank hiện chưa có) và ghép theo mã tham chiếu, chính là idempotency key đã gửi đi:

```text
SỔ CÁI (T2, Pending/Posted)        SAO KÊ FAKEBANK             KẾT QUẢ
payout-42   −500                    payout-42   −500            khớp
payout-51   −250                    (không có)                  sổ có, bank không: chờ, quá hạn thì hỏi bank
(không có)                          payout-57   −300            bank có, sổ không: lỗi nặng, báo ngay
payout-60   −100                    payout-60   −102            lệch số: phí bank? ghi bút toán phí
```

- **Không tự sửa sổ cho khớp bank.** Job chỉ phân loại và tạo ngoại lệ; người duyệt quyết, rồi ghi [bút toán điều chỉnh](#reversal).
- **"Bank có, sổ không"** thường là worker gọi bank thành công rồi chết trước khi ghi sổ. Ghi sổ `Pending` **trước** khi gọi bank thì loại lỗi này đổi thành "sổ có, bank không", loại dễ xử lý hơn (nhận định).
- Lệch do thời điểm (giao dịch cuối ngày rơi sang sao kê hôm sau) và do gộp lô là hai nguyên nhân hay gặp nhất theo Modern Treasury, nên job phải chờ một khoảng trước khi báo lệch.

::: details Câu hỏi thường gặp
- What is bank reconciliation in a payout system?
- Đối soát với ngân hàng làm thế nào?
- How do you match ledger entries with a bank statement?
- Sổ cái và sao kê lệch nhau thì xử lý sao?
- Có nên tự động sửa sổ cho khớp với bank không?
:::

### Ngân hàng báo đã chuyển nhưng hệ thống vẫn ghi pending {#stuck-pending}

**Webhook có thể mất hoặc bị từ chối, nên trạng thái pending phải có hạn: quá hạn thì hệ thống tự hỏi bank thay vì chờ mãi.**

Triệu chứng: A1 báo đã nhận tiền, nhưng payout 42 vẫn `Processing` và T2 vẫn `Pending`. Nguyên nhân hay gặp: webhook bị lỗi chữ ký vì secret mới chưa cập nhật, endpoint trả 500 quá số lần bank retry, hoặc deploy đúng lúc webhook tới.

- Một job quét payout `Processing` quá N giờ, gọi API tra trạng thái theo mã tham chiếu `payout-42`, rồi đưa kết quả vào **cùng handler** mà webhook dùng.
- Vì handler đó khử trùng theo `BankEventId` hoặc theo trạng thái, webhook đến muộn sau đó bị bỏ qua, không ghi sổ hai lần. Xem [idempotent consumer](/architecture/messaging#idempotent-consumer).
- Đối soát cuối ngày là lưới cuối cùng nếu cả webhook lẫn job tra trạng thái đều hụt.

::: details Câu hỏi thường gặp
- The bank says the transfer is done but our system still shows pending. Why?
- Ngân hàng báo đã chuyển mà hệ thống vẫn pending, sửa sao?
- What if a webhook is lost?
:::

## 7. Trade-off khi làm sổ cái {#trade-offs}

**Sổ cái đổi sự đơn giản của một cột số dư lấy khả năng giải thích mọi con số, nên nó đáng giá khi tiền thật đi qua và thừa khi con số chỉ để hiển thị.**

- **Cần sổ cái** khi có người khác đối chiếu số của bạn: kế toán, kiểm toán, affiliate khiếu nại. PayoutHub trả tiền thật nên thuộc loại này.
- **Không cần** cho điểm thưởng nội bộ hay bộ đếm hiển thị: cột `UPDATE` có điều kiện là đủ, mất vài điểm không ai kiện (nhận định).
- **Chi phí**: nhiều dòng hơn, query số dư phức tạp hơn, và phải có bảng số dư tính sẵn khi dữ liệu lớn. Đổi lại, lỗi nào cũng truy được về một dòng cụ thể.

::: details Câu hỏi thường gặp
- When do you need a double-entry ledger?
- Khi nào cần sổ cái bút toán kép, khi nào thừa?
- What does a ledger cost compared to a balance column?
:::

## Câu hỏi phỏng vấn về sổ cái và đối soát {#interview}

### Vì sao không lưu số dư trong một cột rồi UPDATE? <Badge type="warning" text="câu senior" /> {#why-not-balance-column}

::: tip Trả lời nhanh
Cột `Balance` chỉ giữ kết quả cuối, sai thì không biết sai từ đâu. Sổ cái lưu bút toán bất biến, tổng mỗi giao dịch bằng 0, số dư là `SUM`; sửa sai bằng bút toán đảo. Muốn nhanh thì thêm bảng số dư tính sẵn cập nhật cùng transaction. Xem [Số dư là tổng bút toán](#balance).
:::

::: details Câu trả lời mẫu (English)
- A mutable balance column loses history: when it's wrong, nothing explains why.
- I store immutable double-entry entries; each transaction sums to zero, and the balance is derived by summing.
- Corrections are new reversing entries, never updates or deletes, so audits can replay history.
- For read speed I keep a cached balance table updated in the same DB transaction; it can always be rebuilt.
:::

::: warning Bẫy & follow-up
- "Vậy cộng hàng triệu dòng mỗi lần xem số dư à?" Không: bảng số dư tính sẵn hoặc snapshot theo kỳ, bút toán vẫn là nguồn sự thật.
- "Hai payout cùng lúc thì sao?" Khoá tài khoản bằng `UPDATE` có điều kiện hoặc `UPDLOCK` ([Transaction](/data/transactions#conditional-update)).
:::

::: details Câu hỏi thường gặp
- Why use a ledger instead of a balance column?
- Vì sao dùng sổ cái thay cho cột số dư?
- Explain double-entry ledger in an interview.
- Giải thích sổ cái bút toán kép khi phỏng vấn.
:::

### Bank báo đã chuyển tiền nhưng hệ thống ghi pending. Bạn thiết kế thế nào để không xảy ra? {#reconciliation-design}

::: tip Trả lời nhanh
Ba lớp: webhook xử lý idempotent; job quét payout pending quá hạn và hỏi bank theo mã tham chiếu, đưa vào cùng handler; đối soát sao kê cuối ngày phân loại lệch thành ngoại lệ cho người duyệt. Xem [Đối soát](#reconciliation) và [pending mãi](#stuck-pending).
:::

::: details Câu trả lời mẫu (English)
- Webhooks are at-least-once and can be lost, so they can't be the only signal.
- A sweeper polls the bank for payouts stuck in Processing past a threshold and feeds the same idempotent handler.
- Daily reconciliation matches the ledger to the bank statement by reference and raises exceptions; humans resolve them with adjusting entries.
- Writing the pending entry before calling the bank turns "bank has it, we don't" into the easier case.
:::

::: warning Bẫy & follow-up
- "Tự sửa sổ cho khớp bank luôn cho nhanh?" Không: bank cũng có thể sai hoặc trễ; mọi điều chỉnh là bút toán có người duyệt.
- Follow-up: "Lệch 2 đồng trên một lệnh?" Thường là phí bank: thêm tài khoản phí và ghi bút toán phí.
:::

::: details Câu hỏi thường gặp
- How do you design reconciliation with a bank?
- Thiết kế đối soát với ngân hàng thế nào?
- What happens if the bank webhook never arrives?
- Webhook ngân hàng không tới thì sao?
:::

## Tự kiểm tra: sổ cái và đối soát {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Một giao dịch có bút toán +500 và −499. Lỗi này nên bị chặn ở đâu, và vì sao không để job đối soát bắt?

   ::: details Đáp án
   Chặn ngay lúc ghi, trong cùng transaction: kiểm Σ = 0 rồi mới commit. Đối soát dò sổ với bank, nó không thấy được một giao dịch nội bộ lệch 1 đồng nếu phía bank vẫn đúng 500. Xem [Bút toán kép](#double-entry).
   :::

2. Merchant huỷ một conversion đã ghi T1 tháng trước. Bạn làm gì với T1?

   ::: details Đáp án
   Giữ nguyên T1, thêm giao dịch đảo T1 với ngày hiện tại và lý do huỷ. Số dư tháng trước vẫn tính ra như cũ, số dư hiện tại phản ánh việc huỷ. Xem [Bút toán đảo](#reversal).
   :::

3. Worker ghi sổ sau khi gọi bank thành công. Process bị kill giữa hai bước. Đối soát sẽ thấy gì, và đổi thứ tự thì sao?

   ::: details Đáp án
   Đối soát thấy "bank có, sổ không": tiền đã đi mà sổ không biết, loại lỗi nặng nhất. Ghi sổ `Pending` trước rồi mới gọi bank thì lỗi tương ứng là "sổ có, bank không", chỉ cần hỏi bank hoặc gửi lại cùng key. Xem [Đối soát](#reconciliation).
   :::

## Nguồn {#sources}

- Modern Treasury: [Accounting for Developers, Part I](https://www.moderntreasury.com/journal/accounting-for-developers-part-i) (bút toán kép, debit normal và credit normal, số dư tính từ giao dịch bất biến).
- Modern Treasury: [Enforcing Immutability in your Double-Entry Ledger](https://www.moderntreasury.com/journal/enforcing-immutability-in-your-double-entry-ledger) (pending, posted, archived; hai cách sửa sai bằng giao dịch mới).
- Modern Treasury: [What is Transaction Reconciliation?](https://www.moderntreasury.com/learn/what-is-transaction-reconciliation) (các bước đối soát, nguyên nhân lệch).
- Stripe: [Idempotent requests](https://docs.stripe.com/api/idempotent_requests) (key giữ ít nhất 24 giờ, báo lỗi khi cùng key khác tham số).
- Stripe: [Receive Stripe events in your webhook endpoint](https://docs.stripe.com/webhooks) (sự kiện có thể tới nhiều lần, khử trùng theo event ID).
- Quyền chỉ `INSERT`/`SELECT` trên bảng bút toán, thứ tự "ghi pending trước khi gọi bank", và ranh giới khi nào cần sổ cái là nhận định.
