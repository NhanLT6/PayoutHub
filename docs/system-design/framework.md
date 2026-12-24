---
title: "Khung làm một bài system design"
---

# Khung làm một bài system design

Bài system design bắt đầu bằng một câu mơ hồ ("thiết kế hệ thống trả commission cho affiliate") và kết thúc khi bạn **bảo vệ được** từng mảnh trong bản thiết kế: vì sao có nó, nó tốn gì, và tín hiệu nào sẽ làm bạn đổi nó. Trang này đi qua sáu bước trên **một đề bài duy nhất**: hệ thống payout cho khoảng 100.000 affiliate và 200 merchant, mỗi tháng chạy một đợt chuyển tiền qua API của ngân hàng (chậm, có lúc lỗi), kết quả trả về bằng <T>webhook</T>. Bước 4 là chỗ "đào sâu": mỗi điểm nghẽn dẫn tới một trang đã có trên site. Dạng đề tranh chấp hàng tồn ("flash sale, kho còn 1") có trang riêng: [Flash sale](/system-design/flash-sale).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="sdInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="sdAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: sáu bước làm bài system design {#topic-map}

**Một bài system design đi qua sáu bước có thứ tự: hỏi và chốt phạm vi, ước lượng tải, API và data model, sơ đồ tổng quan rồi đào sâu, trade-off theo năm trụ Well-Architected, ghi quyết định bằng ADR; dưới cùng là nguyên tắc đơn giản có chủ ý.** Câu trả lời của bước trước là đầu vào của bước sau, và các ô đỏ trên hình là bẫy hay bị bắt. R S C O P ở bước 5 là năm trụ: Reliability, Security, Cost Optimization, Operational Excellence, Performance Efficiency.

<div class="fig">
<svg viewBox="0 0 720 452" role="img" aria-label="Sáu bước làm bài system design: hỏi và chốt phạm vi, ước lượng tải, API và data model, sơ đồ và đào sâu, trade-off theo năm trụ, ghi quyết định ADR; dưới cùng là nguyên tắc đơn giản có chủ ý">
<a href="#requirements" style="text-decoration:none">
<rect class="box" x="20" y="40" width="210" height="150" rx="10"/>
<circle class="boxAcc" cx="42" cy="62" r="13"/><text x="42" y="67" font-size="13" font-weight="700" text-anchor="middle" class="accT">1</text>
<text x="62" y="67" font-size="13" font-weight="600">Hỏi, chốt phạm vi</text>
<rect class="boxAcc" x="34" y="88" width="56" height="40" rx="10"/><text x="62" y="117" font-size="26" font-weight="700" text-anchor="middle" class="accT">?</text>
<line class="ln" x1="94" y1="108" x2="116" y2="108" marker-end="url(#sdInk)"/>
<rect class="box dash" x="120" y="82" width="98" height="52" rx="6"/>
<text x="128" y="98" font-size="11" class="okT">✓ payout</text><text x="128" y="113" font-size="11" class="okT">✓ webhook</text><text x="128" y="128" font-size="11" class="muted">✗ chống fraud</text>
<rect class="boxBad" x="30" y="162" width="190" height="20" rx="4"/><text x="40" y="176" font-size="11" class="badT">Bẫy: vẽ ngay, chưa hỏi gì</text>
</a>
<line class="ln" x1="232" y1="115" x2="251" y2="115" marker-end="url(#sdInk)"/>
<a href="#estimation" style="text-decoration:none">
<rect class="box" x="255" y="40" width="210" height="150" rx="10"/>
<circle class="boxAcc" cx="277" cy="62" r="13"/><text x="277" y="67" font-size="13" font-weight="700" text-anchor="middle" class="accT">2</text>
<text x="297" y="67" font-size="13" font-weight="600">Ước lượng tải</text>
<text x="270" y="98" font-size="11.5" class="mono">100.000 × 0,5 s</text>
<text x="270" y="119" font-size="12" font-weight="600" class="badT">≈ 14 giờ tuần tự</text>
<text x="270" y="140" font-size="12" font-weight="600" class="okT">÷ 20 lệnh/s ≈ 83 phút</text>
<rect class="boxBad" x="265" y="162" width="190" height="20" rx="4"/><text x="275" y="176" font-size="11" class="badT">Bẫy: số không ghi giả định</text>
</a>
<line class="ln" x1="467" y1="115" x2="486" y2="115" marker-end="url(#sdInk)"/>
<a href="#api-data" style="text-decoration:none">
<rect class="box" x="490" y="40" width="210" height="150" rx="10"/>
<circle class="boxAcc" cx="512" cy="62" r="13"/><text x="512" y="67" font-size="13" font-weight="700" text-anchor="middle" class="accT">3</text>
<text x="532" y="67" font-size="13" font-weight="600">API và data model</text>
<rect class="box" x="504" y="84" width="86" height="56" rx="4"/><rect class="boxAcc" x="504" y="84" width="86" height="16" rx="4"/>
<text x="547" y="96" font-size="10" text-anchor="middle" class="accT">Payouts</text>
<line class="lnMuted" x1="504" y1="113" x2="590" y2="113"/><line class="lnMuted" x1="504" y1="126" x2="590" y2="126"/><line class="lnMuted" x1="540" y1="100" x2="540" y2="140"/>
<rect class="boxAcc" x="600" y="88" width="92" height="20" rx="10"/><text x="646" y="102" font-size="11" text-anchor="middle" class="mono">POST</text>
<rect class="boxOk" x="600" y="116" width="92" height="20" rx="10"/><text x="646" y="130" font-size="9" text-anchor="middle" class="mono">Idempotency-Key</text>
<rect class="boxBad" x="500" y="162" width="190" height="20" rx="4"/><text x="510" y="176" font-size="11" class="badT">Bẫy: POST trả tiền không key</text>
</a>
<path class="ln" d="M595 190 V214 H125 V236" marker-end="url(#sdInk)"/>
<a href="#drill-down" style="text-decoration:none">
<rect class="box" x="20" y="240" width="210" height="150" rx="10"/>
<circle class="boxAcc" cx="42" cy="262" r="13"/><text x="42" y="267" font-size="13" font-weight="700" text-anchor="middle" class="accT">4</text>
<text x="62" y="267" font-size="13" font-weight="600">Sơ đồ, rồi đào sâu</text>
<rect class="box" x="30" y="294" width="44" height="24" rx="4"/><text x="52" y="310" font-size="11" text-anchor="middle">API</text>
<line class="ln" x1="74" y1="306" x2="88" y2="306"/>
<rect class="box" x="88" y="294" width="54" height="24" rx="4"/><text x="115" y="310" font-size="11" text-anchor="middle">Worker</text>
<line class="ln" x1="142" y1="306" x2="160" y2="306"/>
<rect class="boxBad" x="160" y="294" width="48" height="24" rx="4"/><text x="184" y="310" font-size="11" text-anchor="middle" class="badT">Bank</text>
<circle class="lnAcc" cx="184" cy="306" r="26"/><line class="lnAcc" x1="203" y1="324" x2="216" y2="338" style="stroke-width:4"/>
<rect class="boxBad" x="30" y="362" width="190" height="20" rx="4"/><text x="40" y="376" font-size="11" class="badT">Bẫy: đào chỗ không nghẽn</text>
</a>
<line class="ln" x1="232" y1="315" x2="251" y2="315" marker-end="url(#sdInk)"/>
<a href="#trade-offs" style="text-decoration:none">
<rect class="box" x="255" y="240" width="210" height="150" rx="10"/>
<circle class="boxAcc" cx="277" cy="262" r="13"/><text x="277" y="267" font-size="13" font-weight="700" text-anchor="middle" class="accT">5</text>
<text x="297" y="267" font-size="13" font-weight="600">Trade-off theo 5 trụ</text>
<rect class="boxOk" x="278" y="290" width="20" height="30"/><rect class="box" x="314" y="316" width="20" height="4"/><rect class="boxBad" x="350" y="320" width="20" height="14"/><rect class="boxBad" x="386" y="320" width="20" height="20"/><rect class="boxOk" x="422" y="302" width="20" height="18"/>
<line class="ln" x1="268" y1="320" x2="452" y2="320"/>
<text x="288" y="354" font-size="10.5" text-anchor="middle" class="muted">R</text><text x="324" y="354" font-size="10.5" text-anchor="middle" class="muted">S</text><text x="360" y="354" font-size="10.5" text-anchor="middle" class="muted">C</text><text x="396" y="354" font-size="10.5" text-anchor="middle" class="muted">O</text><text x="432" y="354" font-size="10.5" text-anchor="middle" class="muted">P</text>
<rect class="boxBad" x="265" y="362" width="190" height="20" rx="4"/><text x="275" y="376" font-size="11" class="badT">Bẫy: chỉ kể lợi, không kể giá</text>
</a>
<line class="ln" x1="467" y1="315" x2="486" y2="315" marker-end="url(#sdInk)"/>
<a href="#adr" style="text-decoration:none">
<rect class="box" x="490" y="240" width="210" height="150" rx="10"/>
<circle class="boxAcc" cx="512" cy="262" r="13"/><text x="512" y="267" font-size="13" font-weight="700" text-anchor="middle" class="accT">6</text>
<text x="532" y="267" font-size="13" font-weight="600">Ghi quyết định (ADR)</text>
<rect class="box" x="506" y="284" width="108" height="66" rx="4"/>
<text x="516" y="301" font-size="10.5">Bối cảnh</text><text x="516" y="318" font-size="10.5">Quyết định</text><text x="516" y="335" font-size="10.5">Trade-off</text>
<line class="ln" x1="614" y1="328" x2="624" y2="328"/>
<rect class="boxAcc" x="624" y="308" width="68" height="38" rx="6"/><text x="658" y="323" font-size="10" text-anchor="middle" class="accT">xem lại</text><text x="658" y="338" font-size="10" text-anchor="middle" class="accT">khi …</text>
<text x="506" y="374" font-size="11" class="muted">append-only, không sửa bản cũ</text>
</a>
<a href="#simple-by-design" style="text-decoration:none">
<rect class="boxAcc dash" x="20" y="404" width="680" height="36" rx="8"/>
<text x="360" y="427" font-size="12.5" font-weight="600" text-anchor="middle" class="accT">Đơn giản có chủ ý: bắt đầu nhỏ, gọi tên tín hiệu để thêm mảnh tiếp theo</text>
</a>
</svg>
<p class="fig-caption">Sáu bước có thứ tự thật: câu trả lời của bước trước là đầu vào của bước sau. Ô đỏ là bẫy hay bị bắt. R S C O P ở bước 5 là năm trụ Well-Architected: Reliability, Security, Cost Optimization, Operational Excellence, Performance Efficiency.</p>
</div>

::: details Câu hỏi thường gặp
- How do you approach a system design interview?
- Làm bài system design theo những bước nào?
- What is a framework for answering system design questions?
- Khung sáu bước system design gồm gì?
- Bẫy hay gặp trong bài system design là gì?
:::

## Đề bài payout và cái bẫy đầu tiên của system design {#problem}

**Người phỏng vấn chấm cách bạn đi từ yêu cầu tới quyết định, không chấm số hộp trên bảng.** Đề nhận được chỉ có một câu:

> Thiết kế hệ thống tính commission và trả tiền cho affiliate.

Cách trả lời hay trượt: vẽ ngay Kafka, Redis, năm microservice. Mỗi hộp sau đó bị hỏi "vì sao cần?" và không có số nào để dựa vào, vì chưa ai hỏi có bao nhiêu affiliate hay tiền phải tới trong bao lâu. Sáu bước dưới đây biến câu mơ hồ thành các con số và ràng buộc, rồi mới chọn hộp. (Khung sáu bước là cách làm phổ biến trong tài liệu luyện phỏng vấn system design, không phải chuẩn của Microsoft; xem [Nguồn](#sources).)

::: details Câu hỏi thường gặp
- What is the most common mistake at the start of a system design interview?
- Sai lầm hay gặp khi bắt đầu bài system design là gì?
- What does the interviewer evaluate in system design?
- Vì sao không nên vẽ Kafka, Redis ngay từ đầu?
:::

## 1. Hỏi yêu cầu, chốt phạm vi {#requirements}

**Chỉ hỏi những câu mà câu trả lời làm đổi thiết kế; câu nào trả lời kiểu gì thiết kế cũng như nhau thì bỏ.** Tách hai loại yêu cầu:

- **Functional** (hệ thống làm gì): merchant gửi conversion, hệ thống tính commission, affiliate xem số dư, finance duyệt, mỗi tháng chạy một đợt payout, bank báo kết quả qua webhook. Chốt luôn cái **không làm**: chống gian lận, đa tiền tệ, app mobile.
- **Non-functional** (làm tốt tới mức nào): tải, độ trễ, độ nhất quán, thời gian một đợt payout. Đây là phần quyết định kiến trúc, nên hỏi kỹ nhất.

Các câu hỏi đáng hỏi cho đề này, kèm câu trả lời giả định và thiết kế đổi thế nào:

- **Trả trùng một lần có chấp nhận được không?** Trả lời: không bao giờ. Thiết kế: mọi bước ghi tiền phải idempotent, có ràng buộc trong DB ([bước 3](#api-data)).
- **Đợt payout phải xong trong bao lâu?** Trả lời: trong một ngày làm việc. Thiết kế: chạy nền theo lô là đủ, không cần realtime.
- **Số dư trên dashboard chậm vài phút được không?** Trả lời: được. Thiết kế: không cần cập nhật số dư trong cùng transaction với conversion.
- **Bank cho gọi bao nhiêu lệnh mỗi giây?** Trả lời: giới hạn theo hợp đồng. Thiết kế: worker phải tự giới hạn tốc độ ([bước 2](#estimation)).
- **Đọc nhiều hay ghi nhiều?** Trả lời: ghi conversion liên tục, đọc theo giờ hành chính. Thiết kế: chưa cần cache; xem số ở bước 2.

::: tip Tiền thì hỏi về nhất quán trước
Với hệ thống tiền, "nhanh" thường thương lượng được, "trả hai lần" thì không. Câu hỏi về consistency đáng hỏi trước câu hỏi về tải.
:::

::: details Câu hỏi thường gặp
- What questions should you ask to clarify requirements in system design?
- Nên hỏi gì để chốt yêu cầu trong bài system design?
- Functional vs non-functional requirements: what's the difference?
- Yêu cầu functional và non-functional khác nhau thế nào?
- Với hệ thống tiền thì nên hỏi gì trước?
:::

## 2. Ước lượng tải (back-of-the-envelope) {#estimation}

**Ước lượng không nhằm ra số đúng; nó cho biết thành phần nào sắp chạm trần, và vì thế có cần queue, cache hay sharding hay không.** Một con số chỉ có giá trị khi người nghe thấy nó suy ra từ đâu, nên viết giả định trước, phép tính sau:

```text
GIẢ ĐỊNH (nói to và hỏi lại; không phải số đo thật)
  A1  100.000 affiliate, 200 merchant                        (đề bài)
  A2  500.000 conversion mỗi ngày                            (giả định)
  A3  giờ cao điểm gấp 10 lần trung bình                     (giả định)
  A4  20% affiliate mở dashboard mỗi ngày, 10 request mỗi lần (giả định)
  A5  một dòng conversion ≈ 200 byte kể cả index             (giả định)
  A6  bank: 0,5 s mỗi lệnh, tối đa 20 lệnh/s                 (giả định, hỏi hợp đồng)

GHI   500.000 / 86.400 s           ≈ 6 dòng ghi/s  → đỉnh ≈ 60 dòng ghi/s
ĐỌC   100.000 × 20% × 10           = 200.000 request/ngày ≈ 2,3 request/s → đỉnh ≈ 23 request/s
LƯU   500.000 × 200 B              = 100 MB/ngày ≈ 36 GB/năm (≈ 180 triệu dòng)
RUN   100.000 lệnh × 0,5 s         = 50.000 s ≈ 14 giờ nếu gọi tuần tự
      100.000 lệnh / 20 lệnh/s     = 5.000 s  ≈ 83 phút ở trần của bank
      đạt 20 lệnh/s khi mỗi lệnh 0,5 s → cần 20 × 0,5 = 10 lệnh song song
```

<div class="fig">
<svg viewBox="0 0 720 210" role="img" aria-label="So sánh tải cần với sức chứa: DB chỉ cần 60 ghi mỗi giây, rộng thênh thang; bank chỉ cho 20 lệnh mỗi giây, là cổ chai của đợt payout">
<text x="20" y="24" font-size="12.5" font-weight="600" class="muted">Tải cần chở so với ống chứa</text>
<rect class="boxOk" x="200" y="44" width="500" height="54" rx="8"/>
<rect class="boxAcc" x="200" y="60" width="40" height="22" rx="4"/>
<text x="20" y="68" font-size="13" font-weight="600">SQL Server</text><text x="20" y="86" font-size="11.5" class="muted">ghi đỉnh ≈ 60 dòng/s</text>
<text x="252" y="76" font-size="12" class="okT">còn rất nhiều chỗ: chưa cần cache, sharding (nhận định, cần đo)</text>
<rect class="boxBad" x="200" y="128" width="500" height="54" rx="8"/>
<rect class="boxAcc" x="200" y="128" width="500" height="54" rx="8" style="fill-opacity:0.35"/>
<text x="20" y="152" font-size="13" font-weight="600">Bank API</text><text x="20" y="170" font-size="11.5" class="muted">trần 20 lệnh/s</text>
<text x="216" y="160" font-size="12.5" font-weight="600" class="badT">100.000 lệnh dồn vào một ống hẹp → đây là chỗ đào sâu</text>
</svg>
<p class="fig-caption">Phần tô xanh dương là tải cần chở. DB gần như trống; bank đầy kín. Phép tính chỉ ra điểm nghẽn trước khi vẽ hộp nào.</p>
</div>

- **Vì ghi đỉnh chỉ khoảng 60 dòng mỗi giây** (60 conversion mới được INSERT vào SQL Server mỗi giây lúc cao điểm), một SQL Server đủ. <T>Sharding</T> là chia dữ liệu ra nhiều database server, mỗi server giữ một phần dòng; nó chỉ cần khi một server không chịu nổi lượng ghi, nên ở đây là thêm độ phức tạp không có lý do. Ngưỡng thật của DB phải đo bằng load test, không đoán. Bảng tăng 180 triệu dòng mỗi năm thì thứ đau trước là đọc và xoá dữ liệu cũ, không phải ghi: xem [Bảng phình to](/data/large-tables).
- **Vì đọc ít và mỗi affiliate chỉ xem dữ liệu của mình**, cache chưa có việc để làm.
- **Vì đợt payout bị chặn bởi bank chứ không phải DB**, mọi công sức thiết kế dồn vào chặng gọi bank. Dòng cuối là định luật Little (số việc đang chạy = tốc độ × thời gian mỗi việc): nó cho biết cần bao nhiêu lệnh song song, không hơn.

::: details Câu hỏi thường gặp
- How do you do a back-of-the-envelope estimation?
- Ước lượng tải back-of-the-envelope làm thế nào?
- How do you find the bottleneck from capacity estimates?
- Khi nào cần sharding?
- Định luật Little dùng để tính gì?
:::

## 3. API và data model {#api-data}

**Mỗi luật "không được trùng" phải có một chỗ trong DB thực thi nó, vì code "kiểm tra rồi mới ghi" luôn có khe hở giữa hai bước.** API vì thế xoay quanh vài endpoint, và mỗi endpoint ghi tiền đều có cách nhận ra lần gửi lại:

```http
POST /api/conversions                merchant gửi; trùng (MerchantId, ExternalOrderId) → trả kết quả cũ
GET  /api/affiliates/{id}/balance    affiliate xem số dư
POST /api/payout-runs                finance mở đợt tháng; header Idempotency-Key: run-2026-11
POST /api/payouts/{id}/approve       If-Match: "AAAAAAAAB9E="  (rowversion người duyệt đã thấy)
POST /api/webhooks/bank              kiểm chữ ký HMAC; trùng BankEventId → bỏ qua, trả 200
```

```sql
Conversions (Id, MerchantId, ExternalOrderId, AffiliateId, Amount, Commission, OccurredAt)
    UNIQUE (MerchantId, ExternalOrderId)          -- merchant gửi lại không tính commission hai lần
Payouts     (Id, AffiliateId, Period, Amount, Status, BankReference, RowVersion)
    UNIQUE (AffiliateId, Period)                  -- một affiliate một payout mỗi kỳ
IdempotencyKeys (Key PK, RequestHash, ResponseJson, CreatedAt)
BankEvents  (BankEventId PK, PayoutId, Type, ReceivedAt)   -- webhook tới hai lần = trùng PK
```

- **<T>Idempotency key</T> trên `POST /payout-runs`**: finance bấm hai lần hoặc client timeout rồi gửi lại thì nhận lại đúng đợt đã tạo, không mở đợt thứ hai. Cơ chế và code: [Idempotency-Key](/aspnet-core/rest-api#idempotency-key).
- **`UNIQUE (AffiliateId, Period)` là lưới cuối**: dù key bị mất hay code có lỗi, DB vẫn từ chối payout thứ hai cho cùng kỳ.
- `Status` đi theo một đường: `Pending → Approved → Processing → Paid | Failed`. Chuyển trạng thái bằng câu `UPDATE` có điều kiện, dùng ở [bước 4](#double-payout).

::: details Câu hỏi thường gặp
- How do you design the API and data model for a payout system?
- Thiết kế API và bảng cho hệ thống payout thế nào?
- Where should uniqueness rules be enforced?
- Vì sao luật không được trùng phải nằm trong DB?
- Idempotency key dùng cho endpoint nào?
:::

## 4. Sơ đồ tổng quan, rồi đào sâu điểm nghẽn {#drill-down}

**Sơ đồ đầu tiên chỉ cần đủ để chỉ tay vào điểm nghẽn; chiều sâu dành cho chỗ bước 2 và bước 1 đã đánh dấu đỏ, không rải đều mọi hộp.**

```mermaid
flowchart LR
  M["Merchant"] -->|"POST conversions"| API
  A["Affiliate"] -->|"xem số dư"| API
  F["Finance"] -->|"duyệt, mở đợt"| API
  API["PayoutHub.Api"] --> DB[("SQL Server")]
  W["Payout worker<br/>BackgroundService"] -->|"lấy Payouts Approved"| DB
  W -->|"lệnh chuyển tiền"| B["Bank API<br/>chậm, có lúc lỗi"]
  B -.->|"webhook kết quả"| API
  R["Báo cáo tháng"] -->|"quét 180 triệu dòng"| DB
  classDef hot fill:#f43f5e24,stroke:#e5484d,stroke-width:2px
  class W,B,R hot
```

Ba chỗ đỏ là ba hướng đào sâu. Mỗi hướng kết thúc ở một trang đã có trên site; trong phỏng vấn, đào tới đâu là tuỳ người hỏi kéo.

::: details Câu hỏi thường gặp
- How detailed should the high-level diagram be?
- Sơ đồ tổng quan nên chi tiết tới mức nào?
- Where should you go deep in a system design interview?
- Chọn chỗ đào sâu dựa vào đâu?
:::

### Đào sâu: đợt payout và bank API chậm {#payout-run}

**Việc chậm hơn một request thì tách khỏi request: ghi việc vào hàng đợi, worker rút ra với tốc độ mà bên nhận chịu được.** Azure gọi đây là Queue-Based Load Leveling; kiến trúc web + hàng đợi + worker là style Web-Queue-Worker.

- **Hàng đợi chưa cần là message broker**: bảng `Payouts` với `Status = Approved` đã là hàng đợi. Worker lấy từng lô, giới hạn 10 lệnh song song (số từ [bước 2](#estimation)). Lý do và cái giá của việc thêm broker nằm ở [bước 5](#trade-offs).
- **Bank chậm hay sập thì worker không được kéo cả hệ thống theo**: timeout, retry có backoff, <T>circuit breaker</T>. Xem [Cascading failure](/architecture/microservices#cascading-failure).
- **Nếu sau này dùng broker**, đổi trạng thái payout và gửi message phải nằm trong cùng một transaction, nếu không sẽ có payout `Processing` mà không có message nào. Xem [Outbox](/architecture/messaging#outbox).

::: details Câu hỏi thường gặp
- How do you handle a slow external bank API in a batch payout?
- Bank API chậm thì thiết kế đợt payout thế nào?
- Do you need a message broker for a payout queue?
- Dùng bảng làm hàng đợi được không?
- What is the Web-Queue-Worker style?
:::

### Đào sâu: chống trả tiền hai lần {#double-payout}

**Trả trùng có bốn cửa vào, và mỗi cửa cần một chốt riêng; chốt ở cửa này không che cửa kia.**

```mermaid
sequenceDiagram
    participant W as Worker
    participant DB as SQL Server
    participant B as Bank API
    participant API as PayoutHub.Api
    W->>DB: UPDATE Status=Processing WHERE Id=42 AND Status=Approved
    DB-->>W: 1 dòng (worker khác nhận 0 dòng → bỏ qua)
    W->>B: chuyển 500, Idempotency-Key: payout-42
    B--xW: timeout: tiền đã đi chưa?
    W->>B: gửi lại, cùng key payout-42
    B-->>W: đã xử lý, trả kết quả cũ
    B-)API: webhook Paid (có thể tới hai lần)
    API->>DB: INSERT BankEvents (trùng PK → bỏ qua)
```

- **Hai worker, hai người duyệt cùng lúc**: `UPDATE` có điều kiện trên `Status`, hoặc rowversion qua `If-Match` cho màn hình duyệt. Xem [optimistic concurrency](/data/ef-core#concurrency) và [ExecuteUpdate có điều kiện](/data/ef-core#conditional-update).
- **Timeout khi gọi bank**: không biết tiền đã đi chưa, nên gửi lại với **cùng** key để bank tự khử trùng. Điều này giả định bank hỗ trợ key; không có thì hỏi trạng thái theo mã tham chiếu trước khi gửi lại (nhận định). Xem [gửi idempotency key ra ngoài](/architecture/messaging#external-idempotency).
- **Client gửi lại POST và webhook tới hai lần**: [Idempotency](/aspnet-core/rest-api#idempotency) phía API, [idempotent consumer](/architecture/messaging#idempotent-consumer) phía webhook.

::: details Câu hỏi thường gặp
- What are the ways a payout can be sent twice?
- Trả tiền trùng có thể xảy ra ở những chỗ nào?
- What do you do when the bank call times out?
- Gọi bank bị timeout thì gửi lại thế nào cho an toàn?
:::

### Đào sâu: báo cáo làm chậm màn hình duyệt {#reporting}

**Báo cáo quét nhiều dòng và màn hình duyệt cùng đọc một DB, nên báo cáo nặng sẽ tranh I/O với thao tác của finance.** Chữa theo thứ tự rẻ trước:

- **Đo và sửa query trước**: index đúng cột, covering index, keyset pagination. Xem [SQL chậm](/data/sql-performance).
- **Còn chậm thì tính sẵn**: bảng tổng hợp theo affiliate và kỳ, cập nhật sau mỗi đợt (Azure gọi là Materialized View). Đổi lại: số liệu báo cáo trễ hơn dữ liệu gốc.
- **Read replica** là nấc sau nữa, khi chính tải đọc làm DB chính quá tải; nó thêm độ trễ đồng bộ và chi phí một máy chủ.

::: info Dạng đề khác: tranh chấp hàng tồn
"Flash sale, kho còn 1, 10.000 người cùng bấm" đào sâu vào một điểm khác: nhiều writer tranh một dòng. Trang riêng: [Flash sale](/system-design/flash-sale).
:::

::: details Câu hỏi thường gặp
- Heavy reports slow down the main screens. What do you do?
- Báo cáo nặng làm chậm màn hình chính thì xử lý sao?
- When should you add a read replica?
- Materialized view hay read replica trước?
:::

## 5. Trade-off theo năm trụ Well-Architected {#trade-offs}

**Mỗi mảnh thêm vào đều mua một thứ bằng một thứ khác; chấm nó qua năm trụ để chắc không bỏ sót phần phải trả.** Quyết định đem ra chấm: thay bảng `Payouts` làm hàng đợi bằng một message broker (vd Azure Service Bus) cho đợt payout.

Chấm theo năm trụ, hình dưới cho thấy:

- **Reliability**: mất là thêm một thành phần có thể hỏng, DB và queue không chung transaction; được là lệnh lỗi tự retry, hỏng hẳn vào DLQ, nhiều worker không giẫm chân nhau.
- **Security**: mất là thêm một nơi chứa dữ liệu tiền (phân quyền, mã hoá, quản lý khoá); gần như không được thêm gì.
- **Cost Optimization**: mất là tiền dịch vụ broker, thêm giờ công học và vận hành; với 100.000 lệnh mỗi tháng thì bảng làm hàng đợi đã đủ, tiết kiệm gần bằng 0.
- **Operational Excellence**: mất là thêm thứ phải theo dõi (độ dài queue, DLQ, message trùng); được là DLQ, retry, độ dài queue có sẵn, không phải tự viết.
- **Performance Efficiency**: mất là thêm một chặng mạng mỗi lệnh (nhỏ so với 0,5 s của bank); được là scale worker độc lập với API, nhưng trần vẫn là 20 lệnh/s của bank.

<div class="fig">
<svg viewBox="0 0 720 330" role="img" aria-label="Thêm message broker cho đợt payout, chấm theo năm trụ: bên trái cái mất, bên phải cái được">
<text x="145" y="24" font-size="13" font-weight="600" text-anchor="middle" class="badT">Mất (giá phải trả)</text>
<text x="360" y="24" font-size="12.5" text-anchor="middle" class="muted">Trụ</text>
<text x="575" y="24" font-size="13" font-weight="600" text-anchor="middle" class="okT">Được</text>
<rect class="boxBad" x="20" y="40" width="250" height="46" rx="6"/><text x="32" y="59" font-size="11.5">Thêm một thành phần có thể hỏng;</text><text x="32" y="76" font-size="11.5">DB và queue không chung transaction</text>
<rect class="box" x="285" y="40" width="150" height="46" rx="6"/><text x="360" y="68" font-size="12.5" font-weight="600" text-anchor="middle">Reliability</text>
<rect class="boxOk" x="450" y="40" width="250" height="46" rx="6"/><text x="462" y="59" font-size="11.5">Lệnh lỗi tự retry, hỏng hẳn vào DLQ;</text><text x="462" y="76" font-size="11.5">nhiều worker không giẫm chân nhau</text>
<rect class="boxBad" x="20" y="96" width="250" height="46" rx="6"/><text x="32" y="115" font-size="11.5">Thêm một nơi chứa dữ liệu tiền:</text><text x="32" y="132" font-size="11.5">phân quyền, mã hoá, quản lý khoá</text>
<rect class="box" x="285" y="96" width="150" height="46" rx="6"/><text x="360" y="124" font-size="12.5" font-weight="600" text-anchor="middle">Security</text>
<rect class="box" x="450" y="96" width="250" height="46" rx="6"/><text x="462" y="124" font-size="11.5" class="muted">Gần như không được thêm gì</text>
<rect class="boxBad" x="20" y="152" width="250" height="46" rx="6"/><text x="32" y="171" font-size="11.5">Tiền dịch vụ broker, thêm giờ công</text><text x="32" y="188" font-size="11.5">học và vận hành</text>
<rect class="box" x="285" y="152" width="150" height="46" rx="6"/><text x="360" y="171" font-size="12.5" font-weight="600" text-anchor="middle">Cost</text><text x="360" y="188" font-size="12.5" font-weight="600" text-anchor="middle">Optimization</text>
<rect class="box" x="450" y="152" width="250" height="46" rx="6"/><text x="462" y="171" font-size="11.5" class="muted">100.000 lệnh mỗi tháng: bảng làm</text><text x="462" y="188" font-size="11.5" class="muted">hàng đợi đã đủ, tiết kiệm ≈ 0</text>
<rect class="boxBad" x="20" y="208" width="250" height="46" rx="6"/><text x="32" y="227" font-size="11.5">Thêm thứ phải theo dõi: độ dài</text><text x="32" y="244" font-size="11.5">queue, DLQ, message trùng</text>
<rect class="box" x="285" y="208" width="150" height="46" rx="6"/><text x="360" y="227" font-size="12.5" font-weight="600" text-anchor="middle">Operational</text><text x="360" y="244" font-size="12.5" font-weight="600" text-anchor="middle">Excellence</text>
<rect class="boxOk" x="450" y="208" width="250" height="46" rx="6"/><text x="462" y="227" font-size="11.5">DLQ, retry, độ dài queue có sẵn,</text><text x="462" y="244" font-size="11.5">không phải tự viết</text>
<rect class="boxBad" x="20" y="264" width="250" height="46" rx="6"/><text x="32" y="283" font-size="11.5">Thêm một chặng mạng mỗi lệnh</text><text x="32" y="300" font-size="11.5">(nhỏ so với 0,5 s của bank)</text>
<rect class="box" x="285" y="264" width="150" height="46" rx="6"/><text x="360" y="283" font-size="12.5" font-weight="600" text-anchor="middle">Performance</text><text x="360" y="300" font-size="12.5" font-weight="600" text-anchor="middle">Efficiency</text>
<rect class="boxOk" x="450" y="264" width="250" height="46" rx="6"/><text x="462" y="283" font-size="11.5">Scale worker độc lập với API; nhưng</text><text x="462" y="300" font-size="11.5">trần vẫn là 20 lệnh/s của bank</text>
</svg>
<p class="fig-caption">Cách chấm là nhận định cho đề bài này, không phải kết luận chung. Ở quy mô 100.000 lệnh mỗi tháng, phần được chủ yếu là "có sẵn, không phải tự viết"; phần mất là một thành phần mới phải giữ an toàn và vận hành.</p>
</div>

- **Vì trần là bank chứ không phải hàng đợi**, broker không làm đợt payout nhanh hơn; ai nói "thêm Kafka cho nhanh" đã bỏ qua [bước 2](#estimation).
- **Vì broker giao ít nhất một lần (<T>at-least-once</T>)**, consumer phải idempotent; chốt ở [Trả tiền hai lần](#double-payout) vẫn cần nguyên vẹn.
- Kết luận cho đề này: **chưa thêm**. Quyết định và tín hiệu để đổi được ghi ở bước 6.

::: details Câu hỏi thường gặp
- How do you evaluate trade-offs in system design?
- Đánh giá trade-off trong system design thế nào?
- What are the five pillars of the Azure Well-Architected Framework?
- Năm trụ Well-Architected là gì?
- Thêm message broker có làm đợt payout nhanh hơn không?
:::

## 6. Ghi quyết định kiến trúc bằng ADR {#adr}

**Một quyết định chỉ bảo vệ được về sau nếu lý do và điều kiện để xem lại được ghi ngay lúc quyết, vì sáu tháng sau không ai nhớ con số 20 lệnh/s từ đâu ra.** ADR (Architecture Decision Record) là một ghi chú ngắn cho mỗi quyết định; Microsoft khuyên giữ nó **append-only**: quyết định đổi thì viết bản mới thay thế và link hai bản, không sửa bản cũ.

```md
# ADR-007: Dùng bảng Payouts làm hàng đợi cho đợt payout

Trạng thái: Accepted · 2026-12

Bối cảnh: 100.000 payout mỗi tháng; bank giới hạn 20 lệnh/s, 0,5 s mỗi lệnh
(giả định A6, chờ xác nhận hợp đồng). Đợt payout phải xong trong một ngày làm việc.

Các lựa chọn: (a) bảng Payouts + BackgroundService, (b) Azure Service Bus + worker.

Quyết định: (a). Worker lấy lô Status=Approved bằng UPDATE có điều kiện,
tối đa 10 lệnh song song, gửi Idempotency-Key payout-{Id} sang bank.

Trade-off: tự viết retry và theo dõi lệnh kẹt ở Processing; một instance worker.
Được: không thêm thành phần, cùng transaction với dữ liệu payout.

Độ tự tin: cao ở quy mô hiện tại.

Xem lại khi: cần nhiều instance worker tranh nhau một bảng, HOẶC đợt payout
vượt 4 giờ, HOẶC có hệ thống khác cần nghe sự kiện "payout đã trả".
```

- Các mục trên theo trang ADR của Azure Well-Architected: bối cảnh, lựa chọn đã cân nhắc, quyết định kèm trade-off, độ tự tin, trạng thái. Dạng ngắn "Context, Decision, Consequences" của Michael Nygard cũng phổ biến.
- **"Xem lại khi" là tín hiệu đo được**, không phải "khi cần scale". Nó nối thẳng sang mục dưới.

::: details Câu hỏi thường gặp
- What is an Architecture Decision Record (ADR)?
- ADR là gì, gồm những mục nào?
- Why should ADRs be append-only?
- Vì sao ADR nên ghi tín hiệu đo được để xem lại?
:::

## Đơn giản có chủ ý: khi nào thêm mảnh tiếp theo {#simple-by-design}

**Bắt đầu đơn giản là một thiết kế hợp lệ khi bạn gọi tên được tín hiệu sẽ khiến mình thêm mảnh tiếp theo và cái giá của mảnh đó.** Hai nguyên tắc thiết kế của Azure Architecture Center nói đúng điều này: *Build for the needs of business* (quyết định dựa trên yêu cầu nghiệp vụ, có kế hoạch cho tăng trưởng) và *Design for evolution* (ứng dụng thành công nào cũng thay đổi, nên giữ coupling lỏng để đổi từng phần).

```mermaid
flowchart TB
  V0["v0<br/>API + SQL + bảng làm hàng đợi"] -->|"cần nhiều worker,<br/>đợt payout quá 4 giờ"| V1["v1<br/>Service Bus + Outbox"]
  V1 -->|"báo cáo làm chậm<br/>màn hình duyệt"| V2["v2<br/>bảng tổng hợp,<br/>sau đó read replica"]
  V2 -->|"ghi vượt sức<br/>một SQL Server (đo được)"| V3["v3<br/>partition dữ liệu"]
  classDef now fill:#10b98124,stroke:#10b981,stroke-width:2px
  class V0 now
```

- **Vì mỗi mũi tên có tín hiệu đo được**, người phỏng vấn thấy bạn biết đường đi tiếp, chứ không phải không biết tới broker hay replica.
- **Vì mỗi nấc thêm một thứ phải vận hành**, nhảy thẳng tới v3 là trả trước chi phí cho tải chưa có. Đây là nhận định, cùng tinh thần với [khi nào không nên tách microservices](/architecture/microservices#when-not).
- Câu chốt khi bị hỏi "sao không dùng X?": "chưa cần vì số Y; sẽ thêm khi thấy tín hiệu Z, và cái giá là W."

::: details Câu hỏi thường gặp
- Is starting with a simple design acceptable in an interview?
- Bắt đầu với thiết kế đơn giản có ổn không khi phỏng vấn?
- How do you justify not using microservices or Kafka?
- Trả lời câu "sao không dùng X?" thế nào?
- Design for evolution nghĩa là gì?
:::

## Câu hỏi phỏng vấn về khung system design {#interview}

### "Thiết kế hệ thống X": bạn bắt đầu thế nào? <Badge type="warning" text="gần như chắc chắn bị hỏi" /> {#how-to-start}

::: tip Trả lời nhanh
Không vẽ ngay. Hỏi để chốt functional, non-functional và cái không làm; ước lượng tải từ giả định nói to; phác API và bảng chính; vẽ sơ đồ tổng quan rồi đào sâu đúng điểm nghẽn; nói trade-off; chốt bằng tín hiệu để đổi. Xem [bản đồ](#topic-map) và [Hỏi yêu cầu](#requirements).
:::

::: details Câu trả lời mẫu (English)
- Clarify scope: functional, non-functional, explicitly out of scope.
- For money: ask about consistency (can we ever pay twice?) before scale.
- Rough numbers from stated assumptions; find the component closest to its limit.
- APIs and core tables; uniqueness rules enforced in the DB.
- High-level diagram, then deep-dive on the bottleneck the numbers point to.
- Trade-offs, and the signal that would change the design.
:::

::: warning Bẫy & follow-up
**"Có bao nhiêu thời gian cho từng bước?"** Đây là nhận định: hỏi và ước lượng ngắn, dành phần lớn thời gian cho đào sâu, vì đó là chỗ thể hiện chiều sâu kỹ thuật.

**Bẫy:** hỏi cả chục câu không đổi thiết kế (màu giao diện, ngôn ngữ lập trình). Mỗi câu hỏi phải gắn được với một cột "thiết kế đổi thế nào".
:::

::: details Câu hỏi thường gặp
- "Design system X": how do you start?
- Được giao "thiết kế hệ thống X" thì bắt đầu thế nào?
- Walk me through your approach to system design.
- Phân bổ thời gian cho từng bước system design ra sao?
:::

### Vì sao phải ước lượng tải, khi số chắc chắn không chính xác? {#why-estimate}

::: tip Trả lời nhanh
Để biết thành phần nào chạm trần trước, và vì thế cần hay không cần queue, cache, sharding. Ở đề payout: DB chỉ ~60 ghi/s đỉnh, còn bank 20 lệnh/s cho 100.000 lệnh là ~83 phút. Kết luận: không sharding, không cache, dồn công vào chặng gọi bank. Xem [Ước lượng tải](#estimation).
:::

::: details Câu trả lời mẫu (English)
- Order of magnitude matters, not precision.
- State assumptions first, so they can be challenged.
- The numbers rule things out: ~60 writes/s means no sharding.
- They point to the bottleneck: bank limit, not the database.
- Little's law gives concurrency: 20/s × 0.5 s = 10 in flight.
:::

::: warning Bẫy & follow-up
**"Số 500.000 conversion mỗi ngày lấy ở đâu?"** Đó là giả định, nói rõ là giả định và hỏi lại. Bịa ra một "thống kê thật" là mất điểm ngay khi bị hỏi nguồn.

**"Nếu tải gấp 100 lần?"** Ghi đỉnh ~6.000/s: lúc đó mới đáng đo giới hạn DB và bàn tới partition. Đợt payout vẫn bị chặn bởi bank, trừ khi đàm phán trần cao hơn.
:::

::: details Câu hỏi thường gặp
- Why estimate load when the numbers will be wrong anyway?
- Vì sao phải ước lượng tải khi số không chính xác?
- What do capacity estimates tell you?
- Nếu tải gấp 100 lần thì sao?
:::

### Làm sao bảo đảm không trả tiền hai lần? <Badge type="warning" text="câu senior" /> {#no-double-payout}

::: tip Trả lời nhanh
Có bốn cửa vào, mỗi cửa một chốt: client gửi lại POST (Idempotency-Key), hai worker hoặc hai người duyệt cùng lúc (`UPDATE` có điều kiện, rowversion), timeout khi gọi bank (gửi lại cùng key cho bank), webhook trùng (khoá chính trên BankEventId). Lưới cuối: `UNIQUE (AffiliateId, Period)`. Xem [Trả tiền hai lần](#double-payout).
:::

::: details Câu trả lời mẫu (English)
- Inbound retries: Idempotency-Key, store and replay the first response.
- Concurrent workers or approvers: conditional update on Status, rowversion.
- Timeout to the bank: retry with the same key; never a new one.
- Duplicate webhooks: idempotent consumer, unique BankEventId.
- DB constraint as the last safety net.
:::

::: warning Bẫy & follow-up
**"Bọc tất cả trong một transaction là xong?"** Không: lời gọi bank nằm ngoài DB, transaction không rollback được tiền đã chuyển.

**"Bank không hỗ trợ idempotency key thì sao?"** Trước khi gửi lại, hỏi bank trạng thái theo mã tham chiếu của mình; chưa rõ thì để lệnh ở trạng thái chờ đối soát thay vì gửi lại (nhận định).
:::

::: details Câu hỏi thường gặp
- How do you guarantee a payout is never sent twice?
- Làm sao bảo đảm không trả tiền hai lần?
- How do you make payments idempotent?
- Bank không hỗ trợ idempotency key thì sao?
:::

### Sao không dùng microservices, Kafka ngay từ đầu cho chắc? {#why-not-start-complex}

::: tip Trả lời nhanh
Vì số ở bước 2 không đòi hỏi, và mỗi mảnh thêm vào có giá ở cả năm trụ. Thiết kế đơn giản hợp lệ khi kèm tín hiệu để nâng cấp và cái giá của nấc sau, ghi trong ADR. Xem [Trade-off](#trade-offs) và [Đơn giản có chủ ý](#simple-by-design).
:::

::: details Câu trả lời mẫu (English)
- Numbers don't justify it: the bottleneck is the bank, not throughput.
- A broker adds a failure point, security surface and ops work.
- Start with the table as a queue; the ADR names when to switch.
- Signals: multiple competing workers, run over 4 hours, other consumers.
:::

::: warning Bẫy & follow-up
**Bẫy:** trả lời "đơn giản là tốt" mà không có tín hiệu nào. Nghe như không biết phương án phức tạp hơn.

**"Khi chuyển sang broker thì vấn đề mới là gì?"** Dual write giữa DB và broker (cần Outbox) và giao trùng (cần idempotent consumer). Xem [Outbox](/architecture/messaging#outbox).
:::

::: details Câu hỏi thường gặp
- Why not start with microservices and Kafka to be safe?
- Sao không dùng microservices, Kafka ngay từ đầu?
- When would you switch from a table queue to a message broker?
- Chuyển sang broker thì phát sinh vấn đề gì?
:::

## Tự kiểm tra: khung làm bài system design {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Tại sao câu "trả trùng có chấp nhận được không" nên hỏi trước câu "bao nhiêu request mỗi giây"?

   ::: details Đáp án
   Vì nó quyết định cả data model (unique constraint, idempotency key) và cách gọi bank, bất kể tải. Tải chỉ quyết định có cần thêm thành phần hay không. Xem [Hỏi yêu cầu](#requirements).
   :::

2. Nếu bank nâng trần lên 200 lệnh/s mà vẫn 0,5 s mỗi lệnh, cần bao nhiêu lệnh song song? Đợt payout mất bao lâu?

   ::: details Đáp án
   200 × 0,5 = 100 lệnh song song; 100.000 / 200 = 500 s, khoảng 8 phút. Lúc đó đáng kiểm tra lại DB (100 worker cùng `UPDATE` một bảng) chứ không còn là bank. Xem [Ước lượng tải](#estimation).
   :::

3. Tại sao thêm message broker không làm đợt payout nhanh hơn trong đề này?

   ::: details Đáp án
   Vì cổ chai là trần 20 lệnh/s của bank. Broker chỉ đổi chỗ chứa việc chờ, không mở rộng ống. Xem [Ước lượng tải](#estimation) và [Trade-off](#trade-offs).
   :::

4. Worker gọi bank bị timeout. Nếu gửi lại với key mới thì sao?

   ::: details Đáp án
   Bank coi là lệnh mới; nếu lần đầu thực ra đã thành công thì affiliate nhận hai lần. Key phải gắn với payout (`payout-42`), không sinh mới mỗi lần thử. Xem [Chống trả tiền hai lần](#double-payout).
   :::

5. Tại sao ADR ghi "xem lại khi đợt payout vượt 4 giờ" tốt hơn "xem lại khi cần scale"?

   ::: details Đáp án
   Vì tín hiệu đo được thì ai cũng kiểm tra được và biết lúc nào phải hành động. "Khi cần scale" không chỉ ra con số nào, nên không bao giờ kích hoạt hoặc kích hoạt theo cảm tính. Xem [ADR](#adr).
   :::

6. Báo cáo tháng làm chậm màn hình duyệt. Tại sao không thêm read replica ngay?

   ::: details Đáp án
   Vì replica tốn một máy chủ và thêm độ trễ đồng bộ, trong khi nguyên nhân thường là query thiếu index. Đo và sửa query trước, rồi bảng tổng hợp, replica sau cùng. Xem [Báo cáo làm chậm màn hình duyệt](#reporting).
   :::

## Nguồn {#sources}

**Khung sáu bước** (hỏi yêu cầu, ước lượng, API, sơ đồ, đào sâu, trade-off) là cách làm phổ biến trong tài liệu luyện phỏng vấn system design, **không phải** tài liệu của Microsoft. Cách sắp xếp và mọi con số trong đề bài là giả định và nhận định của trang này.

Từ Azure Architecture Center và Azure Well-Architected Framework:

- [Azure Well-Architected Framework pillars](https://learn.microsoft.com/en-us/azure/well-architected/pillars): năm trụ dùng ở [bước 5](#trade-offs).
- [Design principles for Azure applications](https://learn.microsoft.com/en-us/azure/architecture/guide/design-principles/): *Build for the needs of business*, *Design for evolution* ở [Đơn giản có chủ ý](#simple-by-design).
- [Architecture styles](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/) và [Web-Queue-Worker](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/web-queue-worker): web, hàng đợi, worker; trang này cũng nêu rủi ro ghi DB xong mà chưa gửi message và gợi ý Transactional Outbox.
- [Cloud design patterns](https://learn.microsoft.com/en-us/azure/architecture/patterns/) và [Queue-Based Load Leveling](https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling): hàng đợi san tải, giới hạn tốc độ consumer, consumer phải idempotent; Circuit Breaker, Retry, Materialized View ở [bước 4](#drill-down).
- [Maintain an architecture decision record (ADR)](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record): các mục của một ADR và nguyên tắc append-only ở [bước 6](#adr).

Khác:

- [Architecture Decision Record (Martin Fowler)](https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html): nguồn gốc dạng ADR ngắn của Michael Nygard.
