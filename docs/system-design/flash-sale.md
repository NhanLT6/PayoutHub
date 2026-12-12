---
title: "Flash sale: kho còn 1, nghìn người cùng mua"
---

# Flash sale: kho còn 1, nghìn người cùng mua

Đề bài system design hay gặp: một món hàng còn 1 cái (hoặc 100 cái), đúng 12:00 mở bán, 1.000 người bấm "Mua" trong cùng một giây. Làm sao **không bán quá số hàng có**, và hệ thống **không sập**? Trang này đi từ cái bug gốc (đọc rồi trừ), dựng một cái thang sáu phương án từ rẻ tới đắt, rồi chỉ cách chọn bậc và cách nói khi phỏng vấn. Cơ chế optimistic concurrency được giải thích kỹ ở [EF Core: concurrency](/data/ef-core#concurrency); trang này chỉ dùng lại. Khung làm một bài system design nói chung: [Khung làm một bài](/system-design/framework).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="fsInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="fsAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker><marker id="fsOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="fsBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: flash sale và cái thang chống bán quá {#topic-map}

**Bài flash sale gồm ba phần: cái bug gốc đọc rồi trừ (check-then-act), cái thang sáu bậc từ rẻ tới đắt (UPDATE có điều kiện, optimistic RowVersion, khoá dòng UPDLOCK, giữ hàng có TTL, queue theo sản phẩm, cổng Redis), và hai thứ luôn đi kèm: idempotency (bấm hai lần là một đơn) và chặn spike trước cửa.** Bên trái còn có cách chọn bậc (trả tiền sau? bao đông? chờ được?) và cách nói khi phỏng vấn. Bẫy đánh dấu đỏ: check-then-act, optimistic làm một người thắng còn cả đám retry, `DECR` của Redis xuống âm, và rate limiter mặc định trả 503.

<div class="fig">
<svg viewBox="0 0 720 560" role="img" aria-label="Bản đồ: bên trái là đề bài, chọn bậc, cách nói; giữa là cái thang sáu bậc, rẻ ở dưới; bên phải là hai thứ luôn đi kèm: idempotency và chặn spike. Bẫy đánh dấu đỏ.">
<text x="10" y="22" font-size="12.5" font-weight="600" class="muted">Đề bài và cách trả lời</text>
<a href="#problem" style="text-decoration:none"><rect class="boxBad" x="10" y="34" width="210" height="150" rx="8"/><text x="22" y="56" font-size="13" font-weight="600" class="badT">Đọc rồi trừ</text><rect class="box" x="80" y="68" width="70" height="26" rx="5"/><text x="115" y="86" font-size="11.5" text-anchor="middle" class="mono">Stock 1</text><circle class="boxAcc" cx="40" cy="120" r="12"/><text x="40" y="125" font-size="12" text-anchor="middle" font-weight="700" class="accT">A</text><circle class="boxAcc" cx="190" cy="120" r="12"/><text x="190" y="125" font-size="12" text-anchor="middle" font-weight="700" class="accT">B</text><line class="ln" x1="52" y1="112" x2="84" y2="96" marker-end="url(#fsInk)"/><line class="ln" x1="178" y1="112" x2="146" y2="96" marker-end="url(#fsInk)"/><text x="115" y="128" font-size="11.5" text-anchor="middle">cả hai thấy 1</text><text x="115" y="152" font-size="12" text-anchor="middle" font-weight="600" class="badT">2 đơn, 1 món</text><circle class="dotBad" cx="24" cy="172" r="4"/><text x="34" y="176" font-size="11" class="badT">bẫy: check-then-act</text></a>
<a href="#choose" style="text-decoration:none"><rect class="box" x="10" y="200" width="210" height="110" rx="8"/><text x="22" y="222" font-size="13" font-weight="600">Chọn bậc nào</text><circle class="boxAcc" cx="45" cy="256" r="15"/><text x="45" y="262" font-size="16" text-anchor="middle" font-weight="700" class="accT">?</text><circle class="boxAcc" cx="115" cy="256" r="15"/><text x="115" y="262" font-size="16" text-anchor="middle" font-weight="700" class="accT">?</text><circle class="boxAcc" cx="185" cy="256" r="15"/><text x="185" y="262" font-size="16" text-anchor="middle" font-weight="700" class="accT">?</text><text x="45" y="292" font-size="11" text-anchor="middle">trả sau?</text><text x="115" y="292" font-size="11" text-anchor="middle">bao đông?</text><text x="185" y="292" font-size="11" text-anchor="middle">chờ được?</text></a>
<a href="#how-to-say" style="text-decoration:none"><rect class="box" x="10" y="326" width="210" height="110" rx="8"/><text x="22" y="348" font-size="13" font-weight="600">Nói thế nào</text><rect class="boxAcc" x="26" y="362" width="178" height="52" rx="14"/><path class="boxAcc" d="M50 414 L44 428 L66 414 Z"/><text x="115" y="384" font-size="11.5" text-anchor="middle">bắt đầu ở bậc 1,</text><text x="115" y="402" font-size="11.5" text-anchor="middle">leo khi có tín hiệu</text></a>
<line class="lnAcc" x1="238" y1="520" x2="238" y2="60" marker-end="url(#fsAcc)"/><text x="232" y="300" font-size="11" text-anchor="middle" class="accT" transform="rotate(-90 232 300)">đắt và phức tạp dần</text>
<text x="375" y="22" font-size="12.5" font-weight="600" text-anchor="middle" class="muted">Cái thang: rẻ ở dưới</text>
<line class="lnMuted" x1="256" y1="34" x2="256" y2="520" style="stroke-width:4"/><line class="lnMuted" x1="494" y1="34" x2="494" y2="520" style="stroke-width:4"/>
<a href="#rung-redis" style="text-decoration:none"><rect class="box" x="262" y="44" width="226" height="62" rx="8"/><circle class="boxAcc" cx="282" cy="66" r="12"/><text x="282" y="71" font-size="13" text-anchor="middle" font-weight="700" class="accT">6</text><text x="300" y="71" font-size="13" font-weight="600">Cổng Redis trước DB</text><circle class="dotBad" cx="304" cy="90" r="4"/><text x="312" y="94" font-size="11" class="badT">DECR xuống âm</text><path class="lnAcc" d="M470 56 L460 76 L470 76 L462 96"/></a>
<a href="#rung-queue" style="text-decoration:none"><rect class="box" x="262" y="122" width="226" height="62" rx="8"/><circle class="boxAcc" cx="282" cy="144" r="12"/><text x="282" y="149" font-size="13" text-anchor="middle" font-weight="700" class="accT">5</text><text x="300" y="149" font-size="13" font-weight="600">Queue theo sản phẩm</text><text x="300" y="172" font-size="11" class="muted">202 ngay, kết quả sau</text><rect class="boxAcc" x="448" y="160" width="10" height="14" rx="2"/><rect class="boxAcc" x="461" y="160" width="10" height="14" rx="2"/><rect class="boxAcc" x="474" y="160" width="10" height="14" rx="2"/></a>
<a href="#rung-reservation" style="text-decoration:none"><rect class="box" x="262" y="200" width="226" height="62" rx="8"/><circle class="boxAcc" cx="282" cy="222" r="12"/><text x="282" y="227" font-size="13" text-anchor="middle" font-weight="700" class="accT">4</text><text x="300" y="227" font-size="13" font-weight="600">Giữ hàng có TTL</text><text x="300" y="250" font-size="11" class="muted">hết hạn thì trả kho</text><path class="ln" d="M456 212 L478 212 L456 246 L478 246 Z"/></a>
<a href="#rung-pessimistic" style="text-decoration:none"><rect class="box" x="262" y="278" width="226" height="62" rx="8"/><circle class="boxAcc" cx="282" cy="300" r="12"/><text x="282" y="305" font-size="13" text-anchor="middle" font-weight="700" class="accT">3</text><text x="300" y="305" font-size="13" font-weight="600">Khoá dòng UPDLOCK</text><text x="300" y="328" font-size="11" class="muted">người sau đứng chờ</text><rect class="ln" x="456" y="304" width="22" height="18" rx="2"/><path class="ln" d="M460 304 L460 296 A7 7 0 0 1 474 296 L474 304"/></a>
<a href="#rung-optimistic" style="text-decoration:none"><rect class="box" x="262" y="356" width="226" height="62" rx="8"/><circle class="boxAcc" cx="282" cy="378" r="12"/><text x="282" y="383" font-size="13" text-anchor="middle" font-weight="700" class="accT">2</text><text x="300" y="383" font-size="13" font-weight="600">Optimistic RowVersion</text><circle class="dotBad" cx="304" cy="402" r="4"/><text x="312" y="406" font-size="11" class="badT">1 thắng, cả đám retry</text><path class="lnBad" d="M478 392 A10 10 0 1 1 470 382" marker-end="url(#fsBad)"/></a>
<a href="#rung-atomic" style="text-decoration:none"><rect class="boxAcc" x="262" y="434" width="226" height="62" rx="8"/><circle cx="282" cy="456" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="282" cy="456" r="12"/><text x="282" y="461" font-size="13" text-anchor="middle" font-weight="700" class="accT">1</text><text x="300" y="461" font-size="13" font-weight="600" class="accT">UPDATE có điều kiện</text><text x="300" y="484" font-size="10.5" class="mono">WHERE Stock &gt;= @qty</text><path class="lnOk" d="M456 466 L464 476 L480 454"/></a>
<text x="375" y="540" font-size="11.5" text-anchor="middle" font-weight="600" class="accT">bắt đầu ở đây</text>
<text x="615" y="22" font-size="12.5" font-weight="600" text-anchor="middle" class="muted">Luôn đi kèm</text>
<a href="#companion-idempotency" style="text-decoration:none"><rect class="box" x="516" y="34" width="194" height="150" rx="8"/><text x="528" y="56" font-size="13" font-weight="600">Bấm 2 lần = 1 đơn</text><line class="ln" x1="540" y1="90" x2="616" y2="112" marker-end="url(#fsInk)"/><line class="ln" x1="540" y1="134" x2="616" y2="116" marker-end="url(#fsInk)"/><text x="530" y="86" font-size="11" class="muted">bấm</text><text x="530" y="150" font-size="11" class="muted">retry</text><rect class="boxOk" x="622" y="98" width="76" height="32" rx="6"/><text x="660" y="119" font-size="12" text-anchor="middle" class="okT">1 đơn</text><text x="528" y="172" font-size="11" class="mono">Idempotency-Key</text></a>
<a href="#companion-spike" style="text-decoration:none"><rect class="box" x="516" y="200" width="194" height="160" rx="8"/><text x="528" y="222" font-size="13" font-weight="600">Chặn spike trước cửa</text><line class="ln" x1="532" y1="244" x2="600" y2="270" marker-end="url(#fsInk)"/><line class="ln" x1="532" y1="262" x2="600" y2="276" marker-end="url(#fsInk)"/><line class="ln" x1="532" y1="282" x2="600" y2="282" marker-end="url(#fsInk)"/><line class="ln" x1="532" y1="302" x2="600" y2="288" marker-end="url(#fsInk)"/><line class="ln" x1="532" y1="320" x2="600" y2="294" marker-end="url(#fsInk)"/><rect class="boxAcc" x="604" y="258" width="16" height="48" rx="3"/><line class="lnOk" x1="622" y1="282" x2="690" y2="282" marker-end="url(#fsOk)"/><text x="656" y="274" font-size="11" text-anchor="middle" class="okT">vừa sức</text><circle class="dotBad" cx="530" cy="344" r="4"/><text x="540" y="348" font-size="11" class="badT">limiter mặc định trả 503</text></a>
</svg>
<p class="fig-caption">Giữa là cái thang: càng lên cao càng chữa được tải lớn hơn, nhưng càng tốn thêm thành phần và trạng thái phải giữ. Chấm đỏ là bẫy hay bị hỏi. Ôn lại: nhìn từng bậc, tự nói nó chữa gì và trả giá gì; bậc nào không nói được thì bấm vào.</p>
</div>

::: details Câu hỏi thường gặp
- How do you design a flash sale system?
- Thiết kế hệ thống flash sale thế nào?
- How do you prevent overselling when many users buy at once?
- Làm sao không bán quá khi nghìn người cùng mua?
- Các phương án chống bán quá từ rẻ tới đắt là gì?
:::

## 1. Vấn đề của flash sale: đọc rồi trừ (check-then-act) {#problem}

**Code kiểm tra ở một bước và ghi ở một bước khác thì giữa hai bước đó là một khe hở; request khác chen vào khe đó sẽ quyết định dựa trên con số đã cũ.** Đây là <T>race condition</T> dạng "kiểm tra rồi mới làm" (check-then-act). Code ngây thơ:

```csharp
var product = await db.Products.SingleAsync(p => p.Id == id, ct);   // đọc: Stock = 1
if (product.Stock >= qty)                                            // kiểm tra trong RAM
{
    product.Stock -= qty;                                            // sửa trong RAM
    db.Orders.Add(new Order(id, userId, qty));
    await db.SaveChangesAsync(ct);                                   // ghi: UPDATE ... SET Stock = 0
}
```

<div class="fig">
<svg viewBox="0 0 720 250" role="img" aria-label="Dòng thời gian: A đọc 1, B đọc 1, A kiểm tra và trừ, B kiểm tra và trừ, A ghi 0, B ghi 0. Hai đơn được tạo, kho chỉ có một.">
<rect class="boxBad" x="96" y="26" width="512" height="160" rx="6" style="opacity:0.35"/>
<text x="352" y="20" font-size="11.5" text-anchor="middle" class="badT">khe hở: cả hai đã đọc, chưa ai ghi</text>
<text x="20" y="72" font-size="13" font-weight="700" class="accT">Request A</text>
<text x="20" y="152" font-size="13" font-weight="700" class="accT">Request B</text>
<line class="lnMuted" x1="100" y1="68" x2="700" y2="68"/><line class="lnMuted" x1="100" y1="148" x2="700" y2="148"/>
<rect class="box" x="104" y="48" width="96" height="40" rx="6"/><text x="152" y="73" font-size="12" text-anchor="middle">đọc: 1</text>
<rect class="box" x="210" y="128" width="96" height="40" rx="6"/><text x="258" y="153" font-size="12" text-anchor="middle">đọc: 1</text>
<rect class="box" x="316" y="48" width="96" height="40" rx="6"/><text x="364" y="73" font-size="12" text-anchor="middle">1 ≥ 1, trừ</text>
<rect class="box" x="422" y="128" width="96" height="40" rx="6"/><text x="470" y="153" font-size="12" text-anchor="middle">1 ≥ 1, trừ</text>
<rect class="boxBad" x="508" y="48" width="96" height="40" rx="6"/><text x="556" y="73" font-size="12" text-anchor="middle" class="mono">ghi 0</text>
<rect class="boxBad" x="604" y="128" width="96" height="40" rx="6"/><text x="652" y="153" font-size="12" text-anchor="middle" class="mono">ghi 0</text>
<line class="ln" x1="100" y1="210" x2="700" y2="210" marker-end="url(#fsInk)"/><text x="700" y="228" font-size="11" text-anchor="end" class="muted">thời gian</text>
<text x="100" y="236" font-size="12.5" font-weight="600" class="badT">Kết quả: 2 đơn cho 1 món; DB vẫn hiện Stock = 0, nhìn bảng không thấy lỗi.</text>
</svg>
<p class="fig-caption">Không có bước nào sai khi đứng riêng. Lỗi nằm ở chỗ quyết định "còn hàng" dựa trên con số đọc từ trước, và không ai kiểm lại lúc ghi.</p>
</div>

Từ nguyên lý trên suy ra:

- **Cùng gốc với "hai người sửa một record"** ở [EF Core: lost update](/data/ef-core#concurrency): đều là đọc, sửa trong RAM, ghi đè. Nếu code ghi `SET Stock = Stock - 1` mà không có điều kiện thì không mất update nữa, nhưng kho xuống **-1**: vẫn bán quá.
- **Nhưng cần câu trả lời khác.** Sửa payout thì hai người cùng bấm là chuyện hiếm, một người nhận lỗi rồi tải lại là xong. Flash sale thì xung đột **là trạng thái bình thường**: 1.000 request cùng nhắm vào **một dòng** (gọi là *hot row*). Cách nào coi xung đột là ngoại lệ sẽ hỏng đúng ở đây, xem [bậc 2](#rung-optimistic).
- **Bọc trong transaction không tự chữa.** Ở READ COMMITTED (mặc định của SQL Server), hai transaction vẫn cùng đọc 1; xem [vì sao transaction vẫn cho hai người duyệt](/data/transactions#why-double-approval).

::: details Câu hỏi thường gặp
- Why does reading stock and then decrementing it oversell?
- Vì sao đọc tồn kho rồi trừ lại bán quá?
- What is a check-then-act race condition?
- Hot row là gì?
- Bọc trong transaction có chữa được bán quá không?
:::

## 2. Cái thang sáu phương án chống bán quá {#ladder}

**Mọi bậc đều làm cùng một việc: biến "kiểm tra còn hàng" và "trừ kho" thành một bước không ai chen vào được; chúng chỉ khác nhau ở chỗ đặt cái cửa hẹp đó.** Bậc 1–3 đặt cửa ở dòng `Products` trong DB, bậc 4 thêm chiều thời gian (giữ hàng có hạn), bậc 5 dời hàng chờ ra queue, bậc 6 lọc bớt trong RAM trước khi tới DB.

<div class="fig">
<svg viewBox="0 0 720 300" role="img" aria-label="Phễu: 1000 request đi qua cổng Redis (bậc 6), còn khoảng số hàng đi vào queue (bậc 5), queue đưa đều đặn vào SQL Server, nơi dòng Products.Stock (bậc 1, 2, 3) và bảng Reservations (bậc 4) nằm">
<text x="40" y="128" font-size="12.5" font-weight="600" text-anchor="middle">1.000</text><text x="40" y="146" font-size="11" text-anchor="middle" class="muted">request</text>
<line class="ln" x1="72" y1="140" x2="124" y2="140" style="stroke-width:9" /><path class="head" d="M124 128 L138 140 L124 152 Z"/>
<rect class="boxAcc" x="142" y="100" width="130" height="80" rx="8"/><circle cx="160" cy="100" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="160" cy="100" r="12"/><text x="160" y="105" font-size="13" text-anchor="middle" font-weight="700" class="accT">6</text>
<text x="207" y="134" font-size="13" font-weight="600" text-anchor="middle">Redis gate</text><text x="207" y="154" font-size="11" text-anchor="middle" class="muted">còn suất? trừ ngay</text>
<line class="lnBad" x1="207" y1="180" x2="207" y2="236" marker-end="url(#fsBad)"/><text x="207" y="256" font-size="11.5" text-anchor="middle" class="badT">hết suất: báo ngay,</text><text x="207" y="272" font-size="11.5" text-anchor="middle" class="badT">không chạm DB</text>
<line class="ln" x1="272" y1="140" x2="314" y2="140" style="stroke-width:4"/><path class="head" d="M312 132 L324 140 L312 148 Z"/><text x="298" y="128" font-size="10.5" text-anchor="middle" class="muted">≈ số hàng</text>
<rect class="boxAcc" x="328" y="100" width="130" height="80" rx="8"/><circle cx="346" cy="100" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="346" cy="100" r="12"/><text x="346" y="105" font-size="13" text-anchor="middle" font-weight="700" class="accT">5</text>
<rect class="box" x="350" y="146" width="16" height="20" rx="2"/><rect class="box" x="370" y="146" width="16" height="20" rx="2"/><rect class="box" x="390" y="146" width="16" height="20" rx="2"/><rect class="box" x="410" y="146" width="16" height="20" rx="2"/>
<text x="393" y="132" font-size="13" font-weight="600" text-anchor="middle">Queue</text>
<line class="ln" x1="458" y1="140" x2="490" y2="140" marker-end="url(#fsInk)"/><text x="474" y="128" font-size="10.5" text-anchor="middle" class="muted">đều</text>
<rect class="box dash" x="494" y="20" width="216" height="270" rx="10"/><text x="602" y="42" font-size="12.5" font-weight="600" text-anchor="middle" class="muted">SQL Server</text>
<rect class="boxOk" x="510" y="60" width="184" height="100" rx="8"/><text x="602" y="84" font-size="12.5" font-weight="600" text-anchor="middle" class="mono">Products.Stock</text><text x="602" y="104" font-size="11" text-anchor="middle" class="muted">nguồn sự thật</text>
<circle class="boxAcc" cx="562" cy="134" r="12"/><text x="562" y="139" font-size="13" text-anchor="middle" font-weight="700" class="accT">1</text><circle class="boxAcc" cx="602" cy="134" r="12"/><text x="602" y="139" font-size="13" text-anchor="middle" font-weight="700" class="accT">2</text><circle class="boxAcc" cx="642" cy="134" r="12"/><text x="642" y="139" font-size="13" text-anchor="middle" font-weight="700" class="accT">3</text>
<rect class="box" x="510" y="180" width="184" height="90" rx="8"/><text x="602" y="206" font-size="12.5" font-weight="600" text-anchor="middle" class="mono">Reservations</text><text x="602" y="226" font-size="11" text-anchor="middle" class="muted">ai giữ, giữ tới khi nào</text>
<circle class="boxAcc" cx="602" cy="250" r="12"/><text x="602" y="255" font-size="13" text-anchor="middle" font-weight="700" class="accT">4</text>
</svg>
<p class="fig-caption">Đọc từ phải sang trái là thứ tự thêm vào: luôn có dòng Stock (bậc 1), cần giữ hàng thì thêm Reservations, DB không chịu nổi thì đặt queue phía trước, vẫn quá tải thì lọc bằng Redis. Bậc nào thêm vào thì DB vẫn là nơi xác nhận cuối.</p>
</div>

::: details Câu hỏi thường gặp
- What are the options to handle inventory concurrency in a flash sale?
- Có những phương án nào để xử lý tranh chấp tồn kho?
- Where should the narrow gate be placed: DB, queue or Redis?
- Các bậc trong thang khác nhau ở điểm nào?
:::

### Bậc 1: trừ kho bằng một câu UPDATE có điều kiện {#rung-atomic}

**Đưa điều kiện "còn đủ hàng" vào chính câu `UPDATE`; một câu lệnh là <T>atomic</T>, nên kiểm tra và trừ xảy ra cùng lúc, không còn khe hở.** Đây là câu trả lời mặc định.

::: code-group

```sql [T-SQL]
UPDATE Products
SET Stock = Stock - @qty
WHERE Id = @id AND Stock >= @qty;

-- @@ROWCOUNT = 1: đã trừ cho request này. 0: không đủ hàng.
```

```csharp [StockService.cs]
using Microsoft.EntityFrameworkCore;

namespace FlashSale.Api;

public sealed class StockService(ShopDbContext db)
{
    // true: đặt được đơn; false: hết hàng
    public async Task<bool> PlaceOrderAsync(int productId, int userId, int qty, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);

        var rows = await db.Products
            .Where(p => p.Id == productId && p.Stock >= qty)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => p.Stock - qty), ct);

        if (rows == 0) return false;          // tx dispose không commit = rollback

        db.Orders.Add(new Order(productId, userId, qty));
        await db.SaveChangesAsync(ct);         // cùng transaction với câu UPDATE ở trên
        await tx.CommitAsync(ct);
        return true;
    }
}
```

```csharp [Program.cs]
builder.Services.AddScoped<StockService>();
```

:::

`ExecuteUpdateAsync` (EF Core 7+) chạy thẳng `UPDATE ... WHERE ...`, trả về **số dòng bị ảnh hưởng**, không load entity và **không đi qua change tracker**. Vì nó chạy ngay chứ không đợi `SaveChanges`, muốn trừ kho và tạo đơn cùng sống cùng chết thì phải mở transaction như trên.

```mermaid
sequenceDiagram
    participant A as Request A
    participant B as Request B
    participant DB as SQL Server
    A->>DB: UPDATE ... WHERE Id=7 AND Stock >= 1
    Note over DB: A giữ khoá ghi trên dòng 7, Stock 1 thành 0
    B->>DB: UPDATE ... WHERE Id=7 AND Stock >= 1
    Note over B,DB: B chờ khoá của A
    DB-->>A: 1 dòng, tạo đơn, COMMIT
    DB-->>B: 0 dòng (Stock = 0), báo hết hàng
```

- **Chữa gì:** không bán quá, không cần version, không cần retry. Điều kiện kiểm **luật nghiệp vụ** ("còn đủ hàng") chứ không kiểm "không ai đổi dòng này", nên 100 món thì 100 request đầu đều thành công, không ai hỏng oan.
- **Trả giá gì:** mọi request vẫn xếp hàng trên **một dòng**, mỗi lượt giữ khoá tới khi transaction commit. Luật nằm trong câu query, không nằm trong entity (cùng trade-off với [ExecuteUpdate có điều kiện](/data/ef-core#conditional-update)).
- **Tín hiệu leo lên:** giữa đọc và ghi cần logic nhiều bước (bậc 3); trả tiền diễn ra **sau** khi bấm mua (bậc 4); DB hoặc connection pool quá tải vì số request (bậc 5, 6).

::: details Câu hỏi thường gặp
- How do you decrement stock atomically in SQL?
- Trừ kho nguyên tử bằng một câu UPDATE thế nào?
- How do you use ExecuteUpdateAsync for a conditional update in EF Core?
- Vì sao `ExecuteUpdateAsync` cần mở transaction khi tạo đơn?
- Conditional UPDATE có cần retry không?
:::

### Bậc 2: optimistic concurrency (RowVersion), và vì sao nó gãy khi hàng nóng {#rung-optimistic}

**<T>Optimistic concurrency</T> kiểm "dòng này có ai đổi từ lúc tôi đọc không" bằng <T>rowversion</T> trong `WHERE`; nó giả định xung đột hiếm, nên mỗi xung đột là một lần làm lại.** Cơ chế đầy đủ: [version nằm trong WHERE](/data/ef-core#rowversion).

```csharp
for (var attempt = 0; attempt < 5; attempt++)
{
    var p = await db.Products.SingleAsync(x => x.Id == id, ct);
    if (p.Stock < qty) return false;
    p.Stock -= qty;
    try { await db.SaveChangesAsync(ct); return true; }      // WHERE Id = @id AND RowVersion = @v
    catch (DbUpdateConcurrencyException) { db.ChangeTracker.Clear(); }  // đọc lại, thử lại
}
return false;   // hết lượt thử: báo thất bại dù có thể vẫn còn hàng
```

Ở đây tự retry là đúng về nghĩa (trừ kho không phụ thuộc dữ liệu người dùng đã thấy, khác với [nút Approve](/data/ef-core#lost-update-api)). Vấn đề là **số lần**:

<div class="fig">
<svg viewBox="0 0 720 230" role="img" aria-label="Trái: optimistic, 10 người tranh 3 món, mỗi vòng chỉ 1 người thắng, tổng 27 lần ghi. Phải: UPDATE có điều kiện, 10 lần ghi, 3 thành công, 7 nhận hết hàng.">
<rect class="boxBad" x="10" y="10" width="345" height="210" rx="8" style="opacity:0.5"/><text x="22" y="32" font-size="12.5" font-weight="600" class="badT">Optimistic: kiểm "không ai đổi"</text>
<g><circle class="boxOk" cx="34" cy="62" r="9"/><circle class="boxBad" cx="58" cy="62" r="9"/><circle class="boxBad" cx="82" cy="62" r="9"/><circle class="boxBad" cx="106" cy="62" r="9"/><circle class="boxBad" cx="130" cy="62" r="9"/><circle class="boxBad" cx="154" cy="62" r="9"/><circle class="boxBad" cx="178" cy="62" r="9"/><circle class="boxBad" cx="202" cy="62" r="9"/><circle class="boxBad" cx="226" cy="62" r="9"/><circle class="boxBad" cx="250" cy="62" r="9"/><text x="272" y="66" font-size="11.5">10 lần ghi</text></g>
<g><circle class="boxOk" cx="34" cy="96" r="9"/><circle class="boxBad" cx="58" cy="96" r="9"/><circle class="boxBad" cx="82" cy="96" r="9"/><circle class="boxBad" cx="106" cy="96" r="9"/><circle class="boxBad" cx="130" cy="96" r="9"/><circle class="boxBad" cx="154" cy="96" r="9"/><circle class="boxBad" cx="178" cy="96" r="9"/><circle class="boxBad" cx="202" cy="96" r="9"/><circle class="boxBad" cx="226" cy="96" r="9"/><text x="272" y="100" font-size="11.5">9 lần ghi</text></g>
<g><circle class="boxOk" cx="34" cy="130" r="9"/><circle class="boxBad" cx="58" cy="130" r="9"/><circle class="boxBad" cx="82" cy="130" r="9"/><circle class="boxBad" cx="106" cy="130" r="9"/><circle class="boxBad" cx="130" cy="130" r="9"/><circle class="boxBad" cx="154" cy="130" r="9"/><circle class="boxBad" cx="178" cy="130" r="9"/><circle class="boxBad" cx="202" cy="130" r="9"/><text x="272" y="134" font-size="11.5">8 lần ghi</text></g>
<text x="22" y="172" font-size="12" font-weight="600" class="badT">3 món = 27 lần ghi, 24 lần hỏng</text><text x="22" y="194" font-size="11" class="muted">mỗi lần thắng đổi version, cả đám</text><text x="22" y="210" font-size="11" class="muted">còn lại thấy 0 dòng và làm lại</text>
<rect class="boxOk" x="365" y="10" width="345" height="210" rx="8" style="opacity:0.5"/><text x="377" y="32" font-size="12.5" font-weight="600" class="okT">Bậc 1: kiểm "còn đủ hàng"</text>
<g><circle class="boxOk" cx="389" cy="62" r="9"/><circle class="boxOk" cx="413" cy="62" r="9"/><circle class="boxOk" cx="437" cy="62" r="9"/><circle class="box" cx="461" cy="62" r="9"/><circle class="box" cx="485" cy="62" r="9"/><circle class="box" cx="509" cy="62" r="9"/><circle class="box" cx="533" cy="62" r="9"/><circle class="box" cx="557" cy="62" r="9"/><circle class="box" cx="581" cy="62" r="9"/><circle class="box" cx="605" cy="62" r="9"/><text x="626" y="66" font-size="11.5">10 ghi</text></g>
<text x="377" y="100" font-size="11.5"><tspan class="okT" font-weight="600">xanh</tspan>: trừ được, 1 dòng</text><text x="377" y="120" font-size="11.5"><tspan font-weight="600">xám</tspan>: 0 dòng = hết hàng, câu trả lời đúng</text>
<text x="377" y="172" font-size="12" font-weight="600" class="okT">3 món = 10 lần ghi, không ai thử lại</text><text x="377" y="194" font-size="11" class="muted">các câu UPDATE chỉ xếp hàng</text><text x="377" y="210" font-size="11" class="muted">chờ khoá, không ai hỏng oan</text>
</svg>
<p class="fig-caption">Mô hình đơn giản hoá: mọi người đọc cùng lúc và thử lại cùng lúc. Tính tay với 1.000 người, 100 món: optimistic tốn 1.000 + 999 + ... + 901 = 95.050 câu UPDATE, bậc 1 tốn 1.000.</p>
</div>

- **Chữa gì:** không bán quá; không giữ khoá lúc đọc. Hợp với hàng **không nóng** (vài người cùng mua một món).
- **Trả giá gì:** xung đột tăng theo số người tranh một dòng, nên đúng lúc tải cao nhất thì phần lớn công việc là làm lại (*retry storm*). Kho còn 1 thì đỡ hơn (vòng 2 ai cũng đọc thấy 0 và dừng), nhưng vẫn tốn trọn một vòng ghi hỏng.
- **Tín hiệu bỏ bậc này:** tỉ lệ `DbUpdateConcurrencyException` cao trên một sản phẩm. Với kho đếm số lượng thì bậc 1 rẻ hơn và đúng hơn; bậc 2 chỉ đáng khi phải kiểm cả dòng (vd giá vừa bị admin sửa).

::: details Câu hỏi thường gặp
- Why does optimistic concurrency fail on a hot row?
- Vì sao optimistic concurrency gãy khi hàng nóng?
- What is a retry storm?
- RowVersion có dùng được cho trừ kho không?
- When is optimistic concurrency still the right choice?
:::

### Bậc 3: khoá dòng ngay lúc đọc (pessimistic locking) {#rung-pessimistic}

**<T>Pessimistic locking</T> khoá dòng lúc đọc và giữ tới khi transaction kết thúc, nên người thứ hai đứng chờ ngay từ bước đọc; cửa hẹp vẫn là dòng đó, nhưng giờ bao trọn nhiều câu lệnh.** Cần khi logic giữa đọc và ghi không gói được vào một `WHERE`.

```sql
BEGIN TRAN;
  SELECT @stock = Stock, @limit = PerUserLimit
  FROM Products WITH (UPDLOCK, ROWLOCK)      -- request thứ 2 chờ ở đây tới khi COMMIT
  WHERE Id = @id;

  -- logic nhiều bước: mỗi user tối đa @limit món, giá theo hạng thành viên...
  IF @stock >= @qty AND (SELECT COUNT(*) FROM Orders WHERE ProductId = @id AND UserId = @uid) < @limit
  BEGIN
    UPDATE Products SET Stock = Stock - @qty WHERE Id = @id;
    INSERT Orders (ProductId, UserId, Qty) VALUES (@id, @uid, @qty);
  END
COMMIT;
```

Với EF Core: mở `BeginTransactionAsync`, đọc bằng `db.Products.FromSql($"SELECT * FROM Products WITH (UPDLOCK, ROWLOCK) WHERE Id = {id}")`, rồi sửa và `SaveChanges` như thường. PostgreSQL dùng `SELECT ... FOR UPDATE`.

- **Vì sao `UPDLOCK` chứ không phải đọc thường rồi update:** nếu hai transaction cùng giữ khoá đọc (S) rồi cùng xin nâng lên khoá ghi (X), chúng chờ nhau: deadlock. Chỉ một transaction được giữ khoá update (U) trên cùng resource, nên người thứ hai chờ từ đầu. Xem [vòng chờ S sang X và cách UPDLOCK đổi lịch chạy](/data/transactions#lock-modes).
- **Trả giá gì:** throughput của sản phẩm đó = 1 / (thời gian giữ khoá). Gọi API ngoài hay làm việc chậm trong lúc giữ khoá là cả hàng chờ theo; connection pool cạn vì request nằm chờ khoá.
- **Tín hiệu leo lên:** hàng chờ khoá dài tới mức timeout. Đó là dấu hiệu nên dời hàng chờ ra khỏi DB (bậc 5).

::: details Câu hỏi thường gặp
- When should you use pessimistic locking with UPDLOCK?
- Khi nào cần khoá dòng bằng UPDLOCK?
- Why UPDLOCK instead of a normal read followed by an update?
- Pessimistic locking ảnh hưởng throughput thế nào?
- SELECT FOR UPDATE trong PostgreSQL tương ứng với gì trong SQL Server?
:::

### Bậc 4: giữ hàng có hạn (reservation với TTL) khi trả tiền sau {#rung-reservation}

**Khi trả tiền diễn ra sau bước "Mua", trừ kho lúc bấm mua mà không có hạn thì người bỏ giỏ giữ hàng mãi; nên trừ kho dưới dạng một lượt *giữ* có <T>TTL</T>, trả tiền thì chốt, hết hạn thì trả lại kho.**

```mermaid
stateDiagram-v2
    [*] --> Held: bấm Mua, trừ kho bằng câu UPDATE của bậc 1
    Held --> Paid: thanh toán xong trước ExpiresAt
    Held --> Expired: quá ExpiresAt, job cộng lại Stock
    Paid --> [*]
    Expired --> [*]
```

```sql
-- Giữ hàng: bậc 1 + một dòng Reservations, cùng một transaction
UPDATE Products SET Stock = Stock - @qty WHERE Id = @id AND Stock >= @qty;
IF @@ROWCOUNT = 1
  INSERT Reservations (ProductId, UserId, Qty, Status, ExpiresAt)
  VALUES (@id, @uid, @qty, 'Held', DATEADD(minute, 10, SYSUTCDATETIME()));

-- Thanh toán xong và job dọn hạn đều chuyển trạng thái CÓ ĐIỀU KIỆN: chỉ một bên thắng
UPDATE Reservations SET Status = 'Paid'    WHERE Id = @rid AND Status = 'Held';
UPDATE Reservations SET Status = 'Expired' WHERE Id = @rid AND Status = 'Held' AND ExpiresAt < SYSUTCDATETIME();
-- (bên Expired thắng thì cộng lại Stock trong cùng transaction)
```

- **Chữa gì:** không bán quá trong lúc người dùng còn đang nhập thẻ; hàng bị bỏ quay lại kho.
- **Trả giá gì:** thêm trạng thái và một background job; tiền về **sau** khi đã hết hạn thì phải quyết: hoàn tiền hay vẫn giao nếu còn hàng (quyết định nghiệp vụ, không phải kỹ thuật). TTL ngắn thì người trả chậm mất suất, dài thì hàng bị giam.
- **Tín hiệu cần bậc này:** câu hỏi "trả tiền trước hay sau khi giữ hàng?" có câu trả lời là "sau".

::: details Câu hỏi thường gặp
- How do you hold inventory while the user is paying?
- Giữ hàng trong lúc khách thanh toán thế nào?
- What is a reservation with TTL?
- Tiền về sau khi reservation đã hết hạn thì xử lý sao?
- Chọn TTL dài hay ngắn?
:::

### Bậc 5: queue theo sản phẩm để san tải {#rung-queue}

**Đặt một queue trước DB để request chỉ cần *được ghi nhận* là xong; consumer lấy ra với tốc độ DB chịu được. Spike dồn vào queue chứ không dồn vào dòng `Products`.** Đây là pattern [Queue-Based Load Leveling](https://learn.microsoft.com/azure/architecture/patterns/queue-based-load-leveling).

```mermaid
sequenceDiagram
    participant U as Người mua
    participant API as API
    participant Q as Queue (theo ProductId)
    participant W as Consumer
    participant DB as SQL Server
    U->>API: POST /orders
    API->>Q: gửi message (orderId, productId, qty)
    API-->>U: 202 Accepted + orderId
    W->>Q: lấy lần lượt
    W->>DB: UPDATE có điều kiện (bậc 1)
    W->>DB: Orders.Status = Confirmed hoặc SoldOut
    U->>API: GET /orders/{id}
    API-->>U: Confirmed / SoldOut
```

- **Chữa gì:** DB nhận tải đều thay vì 1.000 câu một lúc; một consumer mỗi sản phẩm (vd partition hoặc session theo `ProductId`) cho thứ tự ai đến trước được trước. Tính đúng vẫn do câu `UPDATE` của bậc 1 lo; queue lo **tải** và **công bằng**.
- **Trả giá gì:** người dùng không có kết quả ngay (<T>eventual consistency</T>): cần polling, push hoặc email. Queue thường giao **at-least-once**, nên consumer phải idempotent ([idempotent consumer](/architecture/messaging#idempotent-consumer)). Nhiều consumer cùng đọc một queue (<T>competing consumers</T>) thì mất thứ tự.
- **Tín hiệu leo lên:** queue nhận được, nhưng chính API nhận request và người dùng chờ hàng phút cho câu "hết hàng" mà đáng ra biết ngay.

::: details Câu hỏi thường gặp
- How does Queue-Based Load Leveling help a flash sale?
- Queue giúp flash sale chịu tải thế nào?
- Why return 202 Accepted for an order?
- Dùng queue rồi có cần UPDATE có điều kiện nữa không?
- Consumer của queue có cần idempotent không?
:::

### Bậc 6: cổng Redis đếm tồn kho trước DB {#rung-redis}

**Đếm số suất còn lại trong <T>Redis</T> (dữ liệu nằm trong RAM) để trả lời "hết" ngay cho số đông, chỉ cho khoảng số hàng đi tiếp vào DB; DB vẫn là nơi xác nhận cuối.**

```lua
-- KEYS[1] = "stock:7", ARGV[1] = qty. Cả script chạy nguyên khối, không lệnh nào chen vào.
local s = tonumber(redis.call('GET', KEYS[1]) or '0')
if s >= tonumber(ARGV[1]) then
  return redis.call('DECRBY', KEYS[1], ARGV[1])   -- còn: trừ, trả số còn lại
end
return -1                                          -- hết: từ chối, không chạm DB
```

- **Vì sao Lua mà không chỉ `DECR`:** `DECR` là một lệnh nên đã nguyên tử, nhưng nó **trừ cả khi về âm** (key chưa có còn bị coi là 0 rồi thành -1). Muốn "kiểm rồi trừ" thành một khối thì gói hai lệnh vào script; hoặc `DECR`, thấy âm thì `INCR` trả lại.
- **Trả giá gì:** hai nguồn sự thật. Redis trừ xong mà ghi DB lỗi, hay đơn bị huỷ, hay reservation hết hạn, thì số trong Redis lệch với DB: cần cộng bù và một job đối soát định kỳ. Redis mất dữ liệu khi restart thì phải nạp lại từ DB.
- **Khi nào không cần:** DB vẫn trụ được với bậc 1 hoặc bậc 5. Thêm Redis chỉ để "cho nhanh" là thêm một chỗ lệch dữ liệu.

::: details Câu hỏi thường gặp
- How do you use Redis as a gate for flash sale stock?
- Dùng Redis làm cổng lọc tồn kho thế nào?
- Why use a Lua script instead of DECR?
- Vì sao `DECR` một mình vẫn sai?
- Redis lệch với DB thì xử lý sao?
:::

### Đi kèm 1: idempotency, bấm hai lần vẫn là một đơn {#companion-idempotency}

**Người dùng bấm hai lần, hoặc client retry vì timeout, là hai request cho một ý định; server phải nhận ra và trả lại kết quả cũ thay vì trừ kho lần hai.** Hai cách, chi tiết ở [Idempotency](/aspnet-core/rest-api#idempotency):

- **<T>Idempotency key</T>**: client sinh một key cho mỗi lần bấm "Mua", gửi lại đúng key đó khi retry.
- **UNIQUE constraint theo luật nghiệp vụ**: luật "mỗi người một suất" thì `UNIQUE (SaleId, UserId)` trên `Orders`; insert thứ hai lỗi, transaction rollback, kho được cộng lại cùng lúc.

::: details Câu hỏi thường gặp
- How do you prevent double orders from a double click?
- Khách bấm Mua hai lần thì làm sao chỉ ra một đơn?
- What is an idempotency key?
- Dùng UNIQUE constraint để chặn đơn trùng thế nào?
:::

### Đi kèm 2: chặn spike traffic trước khi tới cửa {#companion-spike}

**Hệ thống chỉ xử lý được một lượng request mỗi giây; phần vượt phải bị từ chối, làm chậm, hoặc xếp hàng ở tầng ngoài, trước khi chiếm thread và connection của tầng trong.** Azure Architecture Center tách ba pattern theo **ai** kiểm soát tốc độ:

- **[Throttling](https://learn.microsoft.com/azure/architecture/patterns/throttling)**: phía **server** đặt ngưỡng; vượt thì từ chối (429), tắt bớt tính năng phụ, hoặc xếp hàng. Trong ASP.NET Core là [rate limiting middleware](https://learn.microsoft.com/aspnet/core/performance/rate-limit) (`AddRateLimiter`, .NET 7+). Bẫy: `RejectionStatusCode` mặc định là **503**, phải đặt `StatusCodes.Status429TooManyRequests` nếu muốn client hiểu là "chậm lại". Xem thêm [rate limiting trong bức tranh bảo mật](/aspnet-core/api-security#step-5).
- **[Rate Limiting](https://learn.microsoft.com/azure/architecture/patterns/rate-limiting-pattern)**: phía **gọi** tự giới hạn tốc độ gửi để khỏi bị throttle (vd worker gọi một API ngoài có quota).
- **[Queue-Based Load Leveling](https://learn.microsoft.com/azure/architecture/patterns/queue-based-load-leveling)**: không từ chối mà **cho vào hàng**: chính là [bậc 5](#rung-queue).

*Nhận định (không trích từ docs ở trên):* các sàn lớn còn dùng "phòng chờ ảo" (waiting room) trước trang mua, và phục vụ trang sản phẩm tĩnh qua CDN, để số người thực sự tới được API chỉ còn vừa sức.

::: details Câu hỏi thường gặp
- Throttling vs rate limiting vs queue-based load leveling: what's the difference?
- Throttling, Rate Limiting và Queue-Based Load Leveling khác nhau thế nào?
- What status code does ASP.NET Core rate limiting return by default?
- Rate limiter của ASP.NET Core mặc định trả 503 hay 429?
- Làm sao chặn spike traffic lúc mở bán?
:::

## 3. Chọn bậc nào cho bài flash sale {#choose}

**Bậc cần dùng suy ra từ ba câu hỏi về nghiệp vụ, không suy ra từ độ "xịn" của công nghệ.** Mỗi câu trả lời "có" thêm đúng một thành phần; câu nào "không" thì thành phần đó là thừa.

```mermaid
flowchart TD
    S["Luôn có: bậc 1 UPDATE có điều kiện + idempotency"] --> Q1{"Trả tiền diễn ra sau khi bấm Mua?"}
    Q1 -- có --> R4["Thêm bậc 4: giữ hàng có TTL"]
    Q1 -- không --> Q2
    R4 --> Q2{"Số người tranh một món vượt sức DB?"}
    Q2 -- không --> Done["Dừng ở đây, thêm rate limit ở cửa"]
    Q2 -- có --> Q3{"Người mua chờ kết quả async được?"}
    Q3 -- được --> R5["Thêm bậc 5: queue, trả 202"]
    Q3 -- không, cần biết ngay --> R6["Thêm bậc 6: cổng Redis, DB vẫn xác nhận"]
```

- **"Bao đông" đo bằng gì:** số request mỗi giây trên **một** sản phẩm so với số câu `UPDATE` mỗi giây một dòng chịu được trên DB của mình. Con số này phải đo (load test), không đoán.
- **Bậc 2 và 3 không nằm trên đường chính:** bậc 2 chỉ hợp khi hàng không nóng; bậc 3 chỉ khi logic giữa đọc và ghi không gói được vào một `WHERE`.
- **Các bậc cộng dồn chứ không thay nhau:** hệ thống lớn có thể có đủ Redis, queue, reservation, và câu `UPDATE` của bậc 1 vẫn nằm ở cuối.

::: details Câu hỏi thường gặp
- How do you choose the right approach for a flash sale?
- Chọn bậc nào cho bài flash sale?
- When do you need a queue or Redis for inventory?
- Khi nào thì dừng ở bậc 1?
:::

## 4. Cách trình bày bài flash sale khi phỏng vấn {#how-to-say}

**Người phỏng vấn chấm cách lập luận: bắt đầu từ phương án đơn giản nhất đúng được, rồi nói tín hiệu nào khiến mình trả thêm chi phí.** Khung ý (tự nói bằng lời của mình, không học thuộc):

1. **Gọi tên bug:** check-then-act trên một hot row; bọc transaction không chữa.
2. **Bậc 1 vì:** một câu `UPDATE ... WHERE Stock >= @qty` là nguyên tử, kiểm luật nghiệp vụ, kiểm số dòng bị đổi. Đúng ngay, không thêm thành phần nào.
3. **Vì sao không optimistic:** hot row làm xung đột thành bình thường, retry storm.
4. **Hỏi lại đề:** trả tiền trước hay sau? Bao nhiêu người trên một món? Người mua chờ được không? Mỗi câu "có" mở một bậc.
5. **Bậc trên tốn gì:** queue thì UX async và consumer idempotent; Redis thì hai nguồn sự thật và đối soát.
6. **Hai thứ luôn kèm:** idempotency cho double click, rate limit (429) ở cửa.

Nói thật về kinh nghiệm: hệ thống back-office mình làm không có flash sale, và mình chọn kiến trúc đơn giản có chủ đích. Cách nói đúng là "mình dừng ở bậc 1 vì tải đo được chưa cần hơn, và đây là tín hiệu khiến mình leo" thay vì vẽ ngay Redis + Kafka: người phỏng vấn senior đánh giá cao việc biết **khi nào không cần**.

::: details Câu hỏi thường gặp
- How should I structure my answer to a flash sale design question?
- Trả lời câu flash sale khi phỏng vấn theo khung nào?
- What does the interviewer look for in a system design answer?
- Không có kinh nghiệm flash sale thật thì nói thế nào?
:::

## Câu hỏi phỏng vấn về flash sale {#interview}

### Kho còn 1, 1.000 người bấm Mua cùng lúc. Làm sao không bán quá? <Badge type="warning" text="hay bị hỏi" /> {#flash-sale-oversell}

::: tip Trả lời nhanh
Bug gốc là check-then-act: đọc Stock, kiểm trong RAM, ghi sau, nên hai request cùng thấy 1. Chữa mặc định: một câu `UPDATE Products SET Stock = Stock - @qty WHERE Id = @id AND Stock >= @qty`, kiểm số dòng bị đổi; trong EF Core là `ExecuteUpdateAsync`, cùng transaction với insert đơn. Rồi hỏi lại đề để quyết có leo lên reservation, queue, Redis không. Xem [Vấn đề](#problem), [Bậc 1](#rung-atomic), [Chọn bậc nào](#choose).
:::

::: details Câu trả lời mẫu (English)
- Name the bug: read, check in memory, write later; two requests both see stock = 1. A transaction at READ COMMITTED doesn't fix it.
- Default fix: one conditional `UPDATE ... WHERE Stock >= @qty`, check rows affected; 0 means sold out. Same transaction as the order insert.
- Clarify: is payment after "buy"? Then a reservation with an expiry. Load beyond what one row can take? Queue with 202, or a Redis gate if users need an instant answer.
- Always: idempotency for double clicks, rate limiting at the edge.
:::

::: warning Bẫy & follow-up
**"Dùng `lock` trong C# được không?"** Chỉ khoá trong một process. Chạy hai instance API sau load balancer là hai cái `lock` độc lập, vẫn bán quá. Cửa hẹp phải nằm ở chỗ mọi instance cùng thấy: DB hoặc Redis.

**"Câu UPDATE đó có cần transaction không?"** Bản thân nó đã nguyên tử. Cần transaction vì còn câu insert `Orders`: trừ kho xong mà insert lỗi thì kho bị trừ oan.
:::

::: details Câu hỏi thường gặp
- One item left, 1,000 users click Buy at the same time. How do you avoid overselling?
- Kho còn 1, 1.000 người bấm Mua cùng lúc, làm sao không bán quá?
- How do you handle inventory race conditions?
- Có dùng `lock` trong C# để chống bán quá được không?
:::

### Sao không dùng RowVersion như khi hai người sửa một record? <Badge type="warning" text="câu senior" /> {#optimistic-hot-row}

::: tip Trả lời nhanh
Được về tính đúng, nhưng optimistic giả định xung đột hiếm. Hot row có hàng nghìn người tranh thì mỗi lần một người thắng là version đổi, cả đám còn lại thấy 0 dòng và làm lại: retry storm. Câu `UPDATE` có điều kiện kiểm "còn đủ hàng" chứ không kiểm "không ai đổi", nên các request chỉ xếp hàng chờ khoá, không ai hỏng oan. Xem [Bậc 2](#rung-optimistic).
:::

::: details Câu trả lời mẫu (English)
- Same root cause as a lost update, different load profile: an edit conflict is rare, a hot row conflicts on almost every attempt.
- Each winner bumps the version, everyone else retries: work grows with contenders squared in the worst case.
- A conditional decrement checks the business invariant, not "unchanged", so concurrent buyers of different units all succeed.
:::

::: warning Bẫy & follow-up
**"Thế retry tự động có sai không?"** Với trừ kho thì không sai về nghĩa (không phụ thuộc thứ người dùng đã thấy), chỉ đắt. Với duyệt tiền thì sai, xem [lost update qua API](/data/ef-core#lost-update-api).
:::

::: details Câu hỏi thường gặp
- Why not use RowVersion for stock like for editing a record?
- Sao không dùng RowVersion cho tồn kho?
- Optimistic concurrency vs conditional update for a hot row?
- Retry tự động khi trừ kho có sai không?
:::

### Đưa tồn kho lên Redis được không? {#redis-stock}

::: tip Trả lời nhanh
Được như một **cổng lọc** trước DB, không phải nguồn sự thật. Dùng Lua script để kiểm và trừ trong một khối (vì `DECR` trừ cả khi về âm), cho khoảng số hàng đi tiếp, DB xác nhận lần cuối bằng câu `UPDATE` có điều kiện. Giá: hai nguồn sự thật, phải cộng bù khi ghi DB lỗi và có job đối soát. Xem [Bậc 6](#rung-redis).
:::

::: details Câu trả lời mẫu (English)
- Redis as a gate: atomic check-and-decrement in a Lua script; most users get "sold out" without touching the DB.
- The DB stays the source of truth and still runs the conditional update.
- Cost: two sources of truth; compensate on failure, reconcile periodically, reload after Redis restarts.
- Only worth it when the DB (even behind a queue) can't take the load.
:::

::: warning Bẫy & follow-up
**"Redis có nhanh hơn nên bỏ DB check đi?"** Không. Redis trừ xong mà process chết trước khi ghi đơn thì Redis đã mất một suất không ai mua; chỉ DB biết đơn nào thật.
:::

::: details Câu hỏi thường gặp
- Can you keep inventory in Redis?
- Đưa tồn kho lên Redis được không?
- Is Redis the source of truth for stock?
- Có bỏ được bước kiểm trong DB khi đã có Redis không?
:::

### Làm sao để hệ thống không sập lúc 12:00? {#flash-sale-spike}

::: tip Trả lời nhanh
Cắt tải ở càng xa DB càng tốt: trang sản phẩm tĩnh qua CDN, rate limiting ở cửa (trả 429, nhớ đổi khỏi mặc định 503), queue để san tải (202 + kết quả sau), Redis gate nếu cần trả lời ngay. Ba pattern Azure: Throttling, Rate Limiting, Queue-Based Load Leveling. Xem [Chặn spike](#companion-spike), [Bậc 5](#rung-queue).
:::

::: details Câu trả lời mẫu (English)
- Throttling: the server rejects or degrades above a threshold (429 with Retry-After).
- Queue-Based Load Leveling: accept fast, process at the rate the DB can sustain; consumers must be idempotent.
- Rate Limiting pattern: callers cap their own send rate to avoid being throttled.
- Measure with a load test; autoscaling alone is too slow for a spike that lasts seconds.
:::

::: warning Bẫy & follow-up
**"Auto-scale API là đủ?"** API thêm instance thì càng nhiều request cùng đập vào một dòng DB; nút cổ chai không đổi. Docs Queue-Based Load Leveling cũng cảnh báo scale consumer mà không giới hạn tổng tốc độ chỉ dời quá tải xuống dependency phía sau.
:::

::: details Câu hỏi thường gặp
- How do you keep the system up during a traffic spike at launch?
- Làm sao hệ thống không sập lúc 12:00 mở bán?
- Is auto-scaling enough for a flash sale spike?
- Cắt tải trước DB bằng những cách nào?
:::

## Tự kiểm tra: flash sale và chống bán quá {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Code đọc Stock rồi ghi `SET Stock = Stock - 1` (không có điều kiện). Có mất update không? Có bán quá không?

   ::: details Đáp án
   Không mất update (DB trừ trên giá trị hiện tại), nhưng vẫn bán quá: hai request cùng qua bước kiểm tra trong RAM, kho xuống -1. Xem [Vấn đề của flash sale](#problem).
   :::

2. Tại sao câu UPDATE có điều kiện không bị retry storm như RowVersion?

   ::: details Đáp án
   Nó kiểm luật "còn đủ hàng" trên giá trị hiện tại lúc ghi, không kiểm "dòng có đổi không". Người sau chờ khoá rồi đánh giá lại `WHERE`: còn hàng thì thành công, hết thì 0 dòng là câu trả lời đúng, không ai phải làm lại. Xem [Bậc 1](#rung-atomic) và [Bậc 2](#rung-optimistic).
   :::

3. Nếu dùng `ExecuteUpdateAsync` rồi `SaveChanges` insert đơn mà không mở transaction thì sao?

   ::: details Đáp án
   `ExecuteUpdateAsync` chạy và commit ngay. Insert đơn lỗi thì kho đã bị trừ mà không có đơn. Phải bọc cả hai trong `BeginTransactionAsync`. Xem [Bậc 1](#rung-atomic).
   :::

4. Nếu tiền về sau khi reservation đã hết hạn và job đã trả hàng về kho thì sao?

   ::: details Đáp án
   Hai bên chuyển trạng thái có điều kiện `WHERE Status = 'Held'`, nên chỉ một bên thắng. Bên thanh toán thua thì phải theo luật nghiệp vụ: hoàn tiền, hoặc thử giữ lại hàng nếu kho còn. Đây là câu hỏi cho PO, không có đáp án kỹ thuật. Xem [Bậc 4](#rung-reservation).
   :::

5. Tại sao queue theo sản phẩm vẫn cần câu UPDATE có điều kiện ở consumer?

   ::: details Đáp án
   Queue giao at-least-once và có thể có nhiều consumer khi scale hoặc khi lock hết hạn. Tính đúng không được dựa vào "chỉ có một consumer"; queue lo tải và thứ tự, DB lo không bán quá. Xem [Bậc 5](#rung-queue).
   :::

6. Nếu chỉ dùng `DECR` trong Redis mà không có Lua thì sai ở đâu?

   ::: details Đáp án
   `DECR` trừ cả khi về âm, nên 1.000 request đều trừ được, chỉ biết "hết" khi thấy kết quả âm. Phải coi kết quả âm là từ chối và `INCR` trả lại, hoặc gói kiểm và trừ vào một script. Xem [Bậc 6](#rung-redis).
   :::

## Nguồn {#sources}

- [ExecuteUpdate and ExecuteDelete](https://learn.microsoft.com/ef/core/saving/execute-insert-update-delete): trả số dòng bị ảnh hưởng, không đi qua change tracker, tự làm concurrency check bằng điều kiện trong `Where`.
- [Efficient Updating](https://learn.microsoft.com/ef/core/performance/efficient-updating): `ExecuteUpdateAsync` có từ EF Core 7.0.
- [Handling Concurrency Conflicts](https://learn.microsoft.com/ef/core/saving/concurrency): optimistic giả định xung đột hiếm, `rowversion` làm concurrency token.
- [Table hints (Transact-SQL)](https://learn.microsoft.com/sql/t-sql/queries/hints-transact-sql-table): `UPDLOCK` giữ tới hết transaction, `ROWLOCK`, `READPAST`.
- [Transaction locking and row versioning guide](https://learn.microsoft.com/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide): khoá U, deadlock khi hai bên cùng nâng S lên X, mẫu "SELECT với UPDLOCK rồi UPDATE".
- [Queue-Based Load Leveling pattern](https://learn.microsoft.com/azure/architecture/patterns/queue-based-load-leveling): queue san tải, one-way, consumer idempotent, cảnh báo autoscale.
- [Throttling pattern](https://learn.microsoft.com/azure/architecture/patterns/throttling) và [Rate Limiting pattern](https://learn.microsoft.com/azure/architecture/patterns/rate-limiting-pattern): server từ chối/giảm cấp vs phía gọi tự giới hạn.
- [Rate limiting middleware in ASP.NET Core](https://learn.microsoft.com/aspnet/core/performance/rate-limit): `AddRateLimiter`, bốn thuật toán, đặt `RejectionStatusCode` sang 429; mặc định 503 theo [API reference của RejectionStatusCode](https://learn.microsoft.com/dotnet/api/microsoft.aspnetcore.ratelimiting.ratelimiteroptions.rejectionstatuscode).
- [Redis DECR](https://redis.io/docs/latest/commands/decr/): key chưa có coi là 0, kết quả có thể âm.
- [Scripting with Lua (Redis)](https://redis.io/docs/latest/develop/programmability/eval-intro/): script chạy nguyên tử, `KEYS` / `ARGV`.
- Nhận định, không có nguồn trích: waiting room và CDN cho trang sản phẩm; con số 95.050 là tính tay theo mô hình đơn giản hoá ở [Bậc 2](#rung-optimistic), không phải số đo.
