---
title: "Kiến trúc ứng dụng: chia code theo cái đau"
---

# Kiến trúc ứng dụng: chia code theo cái đau

**Kiến trúc ứng dụng** là cách quyết định code nào được biết code nào, và phần nào chạy ở đâu. Mỗi kiểu (N-layer, Clean, Vertical slice, modular monolith, microservices) là một cách chữa một cái đau cụ thể, và mỗi cách chữa có giá. Trang này đi theo **một trang cấu hình gói dịch vụ viết bằng WebForms**, cho nó tiến hoá qua từng kiểu để thấy mỗi bước chữa gì và tốn gì, rồi suy ra khi nào chọn, khi nào tránh. Cuối trang là cách migrate chính trang đó thành một module. Đọc kèm: [Microservices](/architecture/microservices), [DDD](/architecture/ddd), [Hệ thống legacy nhiều host](/architecture/legacy-system).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="aaInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="aaAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker><marker id="aaOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="aaBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: kiến trúc ứng dụng {#topic-map}

**Kiến trúc ứng dụng có hai trục độc lập: trục 1 là cách sắp code bên trong một app (N-layer, Clean/Onion/Hexagonal, Vertical slice), trục 2 là chia hệ thống thành mấy đơn vị deploy (modular monolith, microservices).** CQRS và event-driven gắn vào được ở cả hai trục; nền tảng và áp dụng gồm layer khác tier, migrate một trang legacy và chọn nấc theo tín hiệu. Bốn bẫy hay bị hỏi: Clean biến CRUD thành thủ tục, tách microservices sớm mà vẫn dính nhau, CQRS không bắt buộc hai DB, và 3 layer không phải 3 tier.

::: details Câu hỏi thường gặp
- What architecture styles are there for a .NET backend?
- Có những kiểu kiến trúc ứng dụng nào, khác nhau ở trục nào?
- How do Clean architecture, modular monolith and microservices relate?
- CQRS với event-driven có phải là một kiến trúc riêng không?
:::

<div class="fig">
<svg viewBox="0 0 800 400" role="img" aria-label="Bản đồ: trục 1 bên trong một app gồm N-layer, Clean, Vertical slice; trục 2 chia và deploy gồm modular monolith, microservices; gắn vào cả hai trục: CQRS, event-driven; nền tảng và áp dụng: layer khác tier, migrate một trang legacy, chọn theo tín hiệu">
<text x="16" y="24" font-size="12.5" font-weight="600" class="accT">Trục 1 · bên trong một app</text>
<text x="470" y="24" font-size="12.5" font-weight="600" class="accT">Trục 2 · chia và deploy</text>
<line class="lnMuted" x1="455" y1="34" x2="455" y2="178"/>
<!-- N-layer -->
<a href="#n-layer-vs-clean" style="text-decoration:none">
<rect class="box" x="16" y="36" width="134" height="142" rx="8"/>
<g font-size="10" text-anchor="middle"><rect class="box" x="48" y="46" width="70" height="17" rx="3"/><text x="83" y="58">UI</text><rect class="box" x="48" y="71" width="70" height="17" rx="3"/><text x="83" y="83">BLL</text><rect class="box" x="48" y="96" width="70" height="17" rx="3"/><text x="83" y="108">DAL</text></g>
<line class="ln" x1="83" y1="63" x2="83" y2="69" marker-end="url(#aaInk)"/><line class="ln" x1="83" y1="88" x2="83" y2="94" marker-end="url(#aaInk)"/><line class="ln" x1="83" y1="113" x2="83" y2="119" marker-end="url(#aaInk)"/>
<path class="box" d="M71 123 L71 135 A12 3 0 0 0 95 135 L95 123 A12 3 0 0 0 71 123 Z"/><ellipse class="box" cx="83" cy="123" rx="12" ry="3"/>
<text x="83" y="158" font-size="11.5" font-weight="600" text-anchor="middle">N-layer</text>
<text x="83" y="172" font-size="10" text-anchor="middle" class="muted">phụ thuộc đi xuống DB</text>
</a>
<!-- Clean -->
<a href="#n-layer-vs-clean" style="text-decoration:none">
<rect class="box" x="160" y="36" width="134" height="142" rx="8"/>
<circle class="box" cx="227" cy="92" r="44"/><circle class="boxAcc" cx="227" cy="92" r="27"/><circle class="boxOk" cx="227" cy="92" r="11"/>
<line class="lnAcc" x1="282" y1="52" x2="240" y2="80" marker-end="url(#aaAcc)"/>
<text x="227" y="158" font-size="11.5" font-weight="600" text-anchor="middle">Clean · Onion · Hexagonal</text>
<text x="227" y="172" font-size="10" text-anchor="middle" class="badT">bẫy: CRUD thành thủ tục</text>
</a>
<!-- Vertical slice -->
<a href="#vertical-slice" style="text-decoration:none">
<rect class="box" x="304" y="36" width="134" height="142" rx="8"/>
<g><rect class="box" x="322" y="48" width="26" height="86" rx="3"/><rect class="boxAcc" x="358" y="48" width="26" height="86" rx="3"/><rect class="box" x="394" y="48" width="26" height="86" rx="3"/></g>
<g class="lnMuted"><line x1="326" y1="76" x2="344" y2="76"/><line x1="326" y1="104" x2="344" y2="104"/><line x1="362" y1="76" x2="380" y2="76"/><line x1="362" y1="104" x2="380" y2="104"/><line x1="398" y1="76" x2="416" y2="76"/><line x1="398" y1="104" x2="416" y2="104"/></g>
<text x="371" y="158" font-size="11.5" font-weight="600" text-anchor="middle">Vertical slice</text>
<text x="371" y="172" font-size="10" text-anchor="middle" class="muted">cắt theo tính năng</text>
</a>
<!-- Modular -->
<a href="#modular-monolith" style="text-decoration:none">
<rect class="box" x="470" y="36" width="152" height="142" rx="8"/>
<rect class="boxAcc" x="482" y="48" width="128" height="80" rx="6"/>
<rect class="box" x="492" y="62" width="46" height="54" rx="4"/><rect class="box" x="554" y="62" width="46" height="54" rx="4"/>
<rect class="boxOk" x="550" y="80" width="8" height="18" rx="2"/>
<line class="lnOk" x1="538" y1="89" x2="548" y2="89" marker-end="url(#aaOk)"/>
<text x="546" y="158" font-size="11.5" font-weight="600" text-anchor="middle">Modular monolith</text>
<text x="546" y="172" font-size="10" text-anchor="middle" class="muted">1 deploy, module có cổng</text>
</a>
<!-- Microservices -->
<a href="#microservices" style="text-decoration:none">
<rect class="box" x="632" y="36" width="152" height="142" rx="8"/>
<rect class="boxOk" x="646" y="56" width="46" height="40" rx="4"/><rect class="boxOk" x="724" y="56" width="46" height="40" rx="4"/>
<path class="lnAcc dash" d="M694 76 l6 -6 l6 12 l6 -12 l6 6" fill="none"/>
<g class="box"><path d="M660 106 L660 116 A9 3 0 0 0 678 116 L678 106 A9 3 0 0 0 660 106 Z"/><ellipse cx="669" cy="106" rx="9" ry="3"/><path d="M738 106 L738 116 A9 3 0 0 0 756 116 L756 106 A9 3 0 0 0 738 106 Z"/><ellipse cx="747" cy="106" rx="9" ry="3"/></g>
<text x="708" y="158" font-size="11.5" font-weight="600" text-anchor="middle">Microservices</text>
<text x="708" y="172" font-size="10" text-anchor="middle" class="badT">bẫy: tách sớm, vẫn dính</text>
</a>
<!-- Row 2 -->
<text x="16" y="218" font-size="12.5" font-weight="600" class="accT">Gắn vào cả hai trục</text>
<text x="332" y="218" font-size="12.5" font-weight="600" class="accT">Nền tảng và áp dụng</text>
<!-- CQRS -->
<a href="#cqrs" style="text-decoration:none">
<rect class="box" x="16" y="230" width="146" height="150" rx="8"/>
<line class="lnAcc" x1="30" y1="262" x2="72" y2="262" marker-end="url(#aaAcc)"/><text x="30" y="254" font-size="9.5" class="accT">ghi</text>
<line class="lnOk" x1="30" y1="300" x2="72" y2="300" marker-end="url(#aaOk)"/><text x="30" y="316" font-size="9.5" class="okT">đọc</text>
<rect class="boxAcc" x="76" y="250" width="34" height="24" rx="4"/><rect class="boxOk" x="76" y="288" width="34" height="24" rx="4"/>
<line class="lnMuted" x1="110" y1="262" x2="126" y2="278"/><line class="lnMuted" x1="110" y1="300" x2="126" y2="286"/>
<path class="box" d="M124 274 L124 290 A10 3 0 0 0 144 290 L144 274 A10 3 0 0 0 124 274 Z"/><ellipse class="box" cx="134" cy="274" rx="10" ry="3"/>
<text x="89" y="350" font-size="11.5" font-weight="600" text-anchor="middle">CQRS</text>
<text x="89" y="366" font-size="10" text-anchor="middle" class="badT">bẫy: không bắt buộc 2 DB</text>
</a>
<!-- Event-driven -->
<a href="#event-driven" style="text-decoration:none">
<rect class="box" x="172" y="230" width="146" height="150" rx="8"/>
<circle class="boxAcc" cx="200" cy="282" r="10"/>
<line class="lnAcc dash" x1="210" y1="278" x2="262" y2="250" marker-end="url(#aaAcc)"/><line class="lnAcc dash" x1="211" y1="282" x2="262" y2="282" marker-end="url(#aaAcc)"/><line class="lnAcc dash" x1="210" y1="286" x2="262" y2="314" marker-end="url(#aaAcc)"/>
<rect class="box" x="266" y="240" width="34" height="20" rx="3"/><rect class="box" x="266" y="272" width="34" height="20" rx="3"/><rect class="box" x="266" y="304" width="34" height="20" rx="3"/>
<text x="245" y="350" font-size="11.5" font-weight="600" text-anchor="middle">Event-driven</text>
<text x="245" y="366" font-size="10" text-anchor="middle" class="muted">một tin, nhiều bên tự làm</text>
</a>
<!-- Layer vs tier -->
<a href="#layer-vs-tier" style="text-decoration:none">
<rect class="box" x="332" y="230" width="146" height="150" rx="8"/>
<rect class="box dash" x="342" y="248" width="44" height="66" rx="4"/>
<g><rect class="boxAcc" x="348" y="254" width="32" height="10" rx="2"/><rect class="boxAcc" x="348" y="268" width="32" height="10" rx="2"/><rect class="boxAcc" x="348" y="282" width="32" height="10" rx="2"/><rect class="boxAcc" x="348" y="296" width="32" height="10" rx="2"/></g>
<text x="364" y="330" font-size="9.5" text-anchor="middle" class="muted">layer</text>
<rect class="boxOk" x="398" y="262" width="20" height="30" rx="3"/><rect class="boxOk" x="428" y="262" width="20" height="30" rx="3"/><rect class="boxOk" x="458" y="262" width="12" height="30" rx="3"/>
<path class="lnAcc" d="M418 277 l3 -4 l4 8 l3 -4" fill="none"/><path class="lnAcc" d="M448 277 l3 -4 l4 8 l3 -4" fill="none"/>
<text x="434" y="330" font-size="9.5" text-anchor="middle" class="muted">tier</text>
<text x="405" y="350" font-size="11.5" font-weight="600" text-anchor="middle">Layer khác tier</text>
<text x="405" y="366" font-size="10" text-anchor="middle" class="badT">bẫy: 3 layer ≠ 3 tier</text>
</a>
<!-- Migrate -->
<a href="#migrate-page" style="text-decoration:none">
<rect class="box" x="488" y="230" width="146" height="150" rx="8"/>
<path class="box" d="M504 248 L536 248 L546 258 L546 316 L504 316 Z"/>
<g><rect class="boxAcc" x="510" y="262" width="30" height="7"/><rect class="boxBad" x="510" y="273" width="30" height="7"/><rect class="boxOk" x="510" y="284" width="30" height="7"/><rect class="boxBad" x="510" y="295" width="30" height="7"/></g>
<line class="ln" x1="552" y1="282" x2="572" y2="282" marker-end="url(#aaInk)"/>
<g><rect class="boxAcc" x="578" y="250" width="44" height="12" rx="2"/><rect class="box" x="578" y="266" width="44" height="12" rx="2"/><rect class="boxOk" x="578" y="282" width="44" height="12" rx="2"/><rect class="boxBad" x="578" y="298" width="44" height="12" rx="2"/></g>
<text x="561" y="350" font-size="11.5" font-weight="600" text-anchor="middle">Migrate trang legacy</text>
<text x="561" y="366" font-size="10" text-anchor="middle" class="muted">xếp theo thứ nó phụ thuộc</text>
</a>
<!-- Ladder -->
<a href="#choose" style="text-decoration:none">
<rect class="box" x="644" y="230" width="140" height="150" rx="8"/>
<g class="ln"><line x1="690" y1="244" x2="690" y2="322"/><line x1="738" y1="244" x2="738" y2="322"/><line x1="690" y1="310" x2="738" y2="310"/><line x1="690" y1="290" x2="738" y2="290"/><line x1="690" y1="270" x2="738" y2="270"/><line x1="690" y1="250" x2="738" y2="250"/></g>
<line class="lnOk" x1="756" y1="316" x2="756" y2="250" marker-end="url(#aaOk)"/>
<text x="714" y="350" font-size="11.5" font-weight="600" text-anchor="middle">Chọn: leo khi đau</text>
<text x="714" y="366" font-size="10" text-anchor="middle" class="muted">mỗi nấc có tín hiệu</text>
</a>
</svg>
<p class="fig-caption">Hai trục độc lập: trục 1 là cách sắp code trong một đơn vị deploy, trục 2 là hệ thống chia thành mấy đơn vị deploy. CQRS và event-driven gắn vào được ở cả hai. Bấm một ô để tới mục đó.</p>
</div>

## 1. Vấn đề của code-behind: một trang làm bốn việc {#problem}

**Một trang WebForms gom mọi thứ vào code-behind, vì event handler là chỗ duy nhất có sẵn cả control, dữ liệu và sự kiện.** Lấy trang **Cấu hình gói** của một nền tảng affiliate: bảng tính năng, mỗi cột là một gói `Basic < Pro < Enterprise`, mỗi ô là một checkbox hoặc một giá trị.

Bảng dưới cho thấy bốn việc (đọc và bind dữ liệu, lọc, luật cascade giữa các gói, validate và lưu) đều nằm trong các event handler của cùng một code-behind.

| Việc | Nằm ở đâu trong code-behind |
|---|---|
| Đọc DB, dựng bảng, bind lên grid | `Page_Load`, `new DataContext()` ngay trong method, chuỗi `if (Id == ...)` dài |
| Lọc theo tên tính năng | `txtSearch_TextChanged` |
| **Luật**: bật ở gói thấp thì gói cao phải bật | `cbToggle_CheckedChanged` + thuộc tính `Enabled` trong markup |
| Validate, gán vào entity, lưu | `btnSave_Click` đọc control, so sánh, `SubmitChanges()` |

Vì bốn việc dính nhau trong một class nên ba cái đau xuất hiện cùng lúc:

- **Luật chỉ sống ở UI**: nó nằm trong sự kiện checkbox. Một API, một job import, hay một request sửa tay gửi `Basic=true, Pro=false` thì server vẫn lưu.
- **Không test được luật** mà không dựng trang, dựng control và có DB.
- **Không tái dùng được**: trang khác cần đọc giới hạn của gói thì copy query, vì logic không nằm ở chỗ nào gọi được.

::: details Câu hỏi thường gặp
- What is wrong with putting business logic in WebForms code-behind?
- Vì sao luật nghiệp vụ nằm trong event handler của UI là nguy hiểm?
- Why can a rule enforced only in the UI be bypassed?
- Code-behind trộn UI, luật và SQL thì khó test ở đâu?
:::

## 2. Layer khác tier {#layer-vs-tier}

**Layer là ranh giới logic trong code, tier là ranh giới vật lý giữa các chỗ chạy.** Đi qua một layer là một lời gọi hàm trong cùng process; đi qua một tier là một lời gọi qua mạng (HTTP, TCP tới DB). Vì vậy hai thứ có giá khác hẳn nhau.

<div class="fig">
<svg viewBox="0 0 760 236" role="img" aria-label="Trái: bốn layer nằm trong một process, gọi nhau bằng lời gọi hàm. Phải: ba tier browser, app server, DB server nối bằng mạng; bốn layer nằm gọn trong tier app server">
<text x="150" y="22" font-size="13" font-weight="600" text-anchor="middle" class="accT">Layer: chia code</text>
<text x="520" y="22" font-size="13" font-weight="600" text-anchor="middle" class="okT">Tier: chia chỗ chạy</text>
<rect class="box dash" x="40" y="38" width="220" height="164" rx="8"/>
<text x="150" y="56" font-size="10.5" text-anchor="middle" class="muted">một process</text>
<g font-size="11" text-anchor="middle"><rect class="boxAcc" x="70" y="66" width="160" height="22" rx="4"/><text x="150" y="81">Endpoints</text><rect class="boxAcc" x="70" y="100" width="160" height="22" rx="4"/><text x="150" y="115">Application</text><rect class="boxAcc" x="70" y="134" width="160" height="22" rx="4"/><text x="150" y="149">Domain</text><rect class="boxAcc" x="70" y="168" width="160" height="22" rx="4"/><text x="150" y="183">Infrastructure</text></g>
<text x="150" y="222" font-size="10.5" text-anchor="middle">qua ranh giới = gọi hàm, không có lỗi mạng</text>
<line class="lnMuted" x1="300" y1="30" x2="300" y2="226"/>
<g font-size="11" text-anchor="middle">
<rect class="boxOk" x="330" y="96" width="86" height="56" rx="6"/><text x="373" y="128">Browser</text>
<rect class="boxOk" x="476" y="40" width="108" height="168" rx="6"/><text x="530" y="58" font-weight="600">App server</text>
<rect class="boxAcc" x="488" y="70" width="84" height="22" rx="3"/><text x="530" y="85" font-size="9.5">Endpoints</text>
<rect class="boxAcc" x="488" y="100" width="84" height="22" rx="3"/><text x="530" y="115" font-size="9.5">Application</text>
<rect class="boxAcc" x="488" y="130" width="84" height="22" rx="3"/><text x="530" y="145" font-size="9.5">Domain</text>
<rect class="boxAcc" x="488" y="160" width="84" height="22" rx="3"/><text x="530" y="175" font-size="9.5">Infrastructure</text>
<rect class="boxOk" x="644" y="96" width="96" height="56" rx="6"/><text x="692" y="122">DB server</text><text x="692" y="138" font-size="9.5" class="muted">SQL Server</text>
</g>
<path class="lnAcc" d="M418 124 l8 -8 l8 16 l8 -16 l8 16 l8 -16 l8 8 l8 0" fill="none"/><text x="446" y="166" font-size="10" text-anchor="middle" class="accT">HTTP</text>
<path class="lnAcc" d="M586 124 l7 -8 l7 16 l7 -16 l7 16 l7 -16 l7 8 l8 0" fill="none"/><text x="614" y="166" font-size="10" text-anchor="middle" class="accT">TCP</text>
<text x="535" y="226" font-size="10.5" text-anchor="middle">qua ranh giới = mạng: chậm hơn, có thể lỗi, phải serialize</text>
</svg>
<p class="fig-caption">Bốn layer bên trái chính là bốn hộp nằm gọn trong tier App server bên phải. Tự hỏi: app 4 layer này có mấy tier? Đổi layer thành service riêng thì cái gì thay đổi?</p>
</div>

- Vì layer chỉ là cách sắp code, nên **app N-layer chạy trên một tier là bình thường**: Microsoft ghi rõ đây là trường hợp rất phổ biến.
- Vì mỗi tier thêm một lần đi qua mạng, nên tách tier là quyết định vận hành (scale, bảo mật, deploy riêng), không phải quyết định tổ chức code.
- "3-tier" cổ điển là presentation, business, data chạy ở ba chỗ (vd web server, app server, DB server). "3-layer" là UI, BLL, DAL trong cùng một app. Nói đúng từ khi phỏng vấn là một điểm cộng nhỏ, vì nhiều người dùng lẫn.

::: details Câu hỏi thường gặp
- What is the difference between a layer and a tier?
- Layer với tier khác nhau thế nào?
- Can an N-layer app run on a single tier?
- 3-layer và 3-tier có phải là một không?
- Tách một layer ra chạy riêng thì tốn thêm gì?
:::

## 3. Một trang tiến hoá qua các kiến trúc {#story}

**Mỗi bước dưới đây chữa đúng cái đau của bước trước, và tên kiến trúc chỉ là nhãn dán lên bước đó.** Năm bước trong hình: Bước 0 code-behind trộn UI, luật, SQL; Bước 1 N-layer tách UI, BLL, DAL nhưng BLL phụ thuộc DAL; Bước 2 Clean đảo mũi tên, test bằng Fake; Bước 3 module có cổng Contracts, gọi phần internal bị chặn; Bước 4 tách thành service với DB riêng qua mạng.

<div class="fig">
<svg viewBox="0 0 800 452" role="img" aria-label="Năm bước: 0 code-behind trộn UI, luật, SQL; 1 N-layer tách UI, BLL, DAL nhưng BLL phụ thuộc DAL; 2 Clean đảo mũi tên, test bằng Fake; 3 module có cổng Contracts, gọi phần internal bị chặn; 4 tách thành service với DB riêng qua mạng">
<!-- P0 -->
<rect class="boxBad" x="8" y="8" width="252" height="206" rx="8"/>
<text x="20" y="30" font-size="12.5" font-weight="600">Bước 0 · Code-behind</text>
<path class="box" d="M88 44 L164 44 L180 60 L180 146 L88 146 Z"/>
<text x="134" y="58" font-size="9" text-anchor="middle" class="mono muted">Plans.aspx.cs</text>
<g><rect class="boxAcc" x="98" y="66" width="72" height="8"/><rect class="boxBad" x="98" y="78" width="72" height="8"/><rect class="boxOk" x="98" y="90" width="72" height="8"/><rect class="boxAcc" x="98" y="102" width="72" height="8"/><rect class="boxBad" x="98" y="114" width="72" height="8"/><rect class="boxOk" x="98" y="126" width="72" height="8"/></g>
<g font-size="9.5"><rect class="boxAcc" x="196" y="70" width="10" height="8"/><text x="210" y="78">UI</text><rect class="boxOk" x="196" y="88" width="10" height="8"/><text x="210" y="96">luật</text><rect class="boxBad" x="196" y="106" width="10" height="8"/><text x="210" y="114">SQL</text></g>
<text x="20" y="176" font-size="10.5" class="muted">mọi thứ trộn trong event handler</text>
<text x="20" y="196" font-size="10.5" class="badT">đau: luật chỉ ở checkbox, không test được</text>
<line class="ln" x1="262" y1="110" x2="278" y2="110" marker-end="url(#aaInk)"/>
<!-- P1 -->
<rect class="box" x="282" y="8" width="252" height="206" rx="8"/>
<text x="294" y="30" font-size="12.5" font-weight="600">Bước 1 · N-layer</text>
<g font-size="10.5" text-anchor="middle"><rect class="boxAcc" x="350" y="44" width="110" height="22" rx="4"/><text x="405" y="59">UI</text><rect class="boxOk" x="350" y="78" width="110" height="22" rx="4"/><text x="405" y="93">BLL: luật</text><rect class="boxBad" x="350" y="112" width="110" height="22" rx="4"/><text x="405" y="127">DAL: SQL</text></g>
<line class="ln" x1="405" y1="66" x2="405" y2="76" marker-end="url(#aaInk)"/><line class="lnBad" x1="405" y1="100" x2="405" y2="110" marker-end="url(#aaBad)"/><line class="ln" x1="405" y1="134" x2="405" y2="142" marker-end="url(#aaInk)"/>
<path class="box" d="M393 146 L393 156 A12 3 0 0 0 417 156 L417 146 A12 3 0 0 0 393 146 Z"/><ellipse class="box" cx="405" cy="146" rx="12" ry="3"/>
<text x="294" y="176" font-size="10.5" class="okT">chữa: mỗi việc một chỗ, gọi lại được</text>
<text x="294" y="196" font-size="10.5" class="badT">đau: BLL phụ thuộc DAL, test cần DB</text>
<line class="ln" x1="536" y1="110" x2="552" y2="110" marker-end="url(#aaInk)"/>
<!-- P2 -->
<rect class="box" x="556" y="8" width="236" height="206" rx="8"/>
<text x="568" y="30" font-size="12.5" font-weight="600">Bước 2 · Clean</text>
<g font-size="10" text-anchor="middle"><rect class="boxAcc" x="600" y="42" width="96" height="20" rx="4"/><text x="648" y="56">Endpoints</text>
<rect class="boxOk" x="590" y="72" width="116" height="40" rx="4"/><text x="648" y="86">Application, Domain</text>
<rect class="box dash" x="612" y="92" width="72" height="16" rx="3"/><text x="648" y="104" font-size="9" class="mono">IPlanRepo</text>
<rect class="boxBad" x="600" y="132" width="96" height="20" rx="4"/><text x="648" y="146">Infrastructure</text>
<rect class="box" x="726" y="88" width="54" height="22" rx="4"/><text x="753" y="103">Fake</text></g>
<line class="ln" x1="648" y1="62" x2="648" y2="70" marker-end="url(#aaInk)"/>
<line class="lnAcc" x1="648" y1="132" x2="648" y2="112" marker-end="url(#aaAcc)"/>
<line class="lnOk dash" x1="726" y1="100" x2="686" y2="100" marker-end="url(#aaOk)"/>
<text x="568" y="176" font-size="10.5" class="okT">chữa: mũi tên đảo, test luật bằng Fake</text>
<text x="568" y="196" font-size="10.5" class="badT">đau: app lớn, các phần gọi chéo nhau</text>
<!-- P3 -->
<rect class="box" x="142" y="238" width="252" height="206" rx="8"/>
<text x="154" y="260" font-size="12.5" font-weight="600">Bước 3 · Module có cổng</text>
<rect class="boxAcc" x="160" y="272" width="216" height="104" rx="6"/>
<g font-size="10" text-anchor="middle"><rect class="box" x="172" y="290" width="76" height="70" rx="4"/><text x="210" y="306">Merchants</text><rect class="box" x="288" y="290" width="76" height="70" rx="4"/><text x="326" y="306">Plans</text><rect class="box dash" x="304" y="322" width="52" height="28" rx="3"/><text x="330" y="340" font-size="9" class="muted">internal</text></g>
<rect class="boxOk" x="282" y="312" width="12" height="20" rx="2"/>
<line class="lnOk" x1="248" y1="322" x2="279" y2="322" marker-end="url(#aaOk)"/>
<path class="lnBad dash" d="M248 348 Q 276 368 302 342" fill="none" marker-end="url(#aaBad)"/><text x="272" y="372" font-size="12" font-weight="700" text-anchor="middle" class="badT">✕</text>
<text x="154" y="406" font-size="10.5" class="okT">chữa: ranh giới do compiler giữ</text>
<text x="154" y="426" font-size="10.5" class="badT">còn: deploy chung, scale chung</text>
<line class="ln" x1="396" y1="340" x2="412" y2="340" marker-end="url(#aaInk)"/>
<!-- P4 -->
<rect class="box" x="416" y="238" width="252" height="206" rx="8"/>
<text x="428" y="260" font-size="12.5" font-weight="600">Bước 4 · Tách service</text>
<g font-size="10" text-anchor="middle"><rect class="box" x="432" y="292" width="80" height="44" rx="4"/><text x="472" y="318">Merchants</text><rect class="boxOk" x="572" y="292" width="80" height="44" rx="4"/><text x="612" y="318">Plans</text></g>
<path class="lnAcc" d="M514 314 l7 -7 l7 14 l7 -14 l7 14 l7 -14 l7 7 l10 0" fill="none" marker-end="url(#aaAcc)"/>
<g class="box"><path d="M462 344 L462 356 A10 3 0 0 0 482 356 L482 344 A10 3 0 0 0 462 344 Z"/><ellipse cx="472" cy="344" rx="10" ry="3"/><path d="M602 344 L602 356 A10 3 0 0 0 622 356 L622 344 A10 3 0 0 0 602 344 Z"/><ellipse cx="612" cy="344" rx="10" ry="3"/></g>
<text x="428" y="406" font-size="10.5" class="okT">chữa: deploy riêng, scale riêng</text>
<text x="428" y="426" font-size="10.5" class="badT">giá: mạng lỗi, dữ liệu phân tán</text>
</svg>
<p class="fig-caption">Đọc Bước 0 tới Bước 4. Tự trả lời: Bước 1 sang Bước 2 đổi đúng mũi tên nào? Bước 3 chặn được gì mà Bước 2 không chặn? Bước 4 thêm gì so với Bước 3, và trả bằng gì?</p>
</div>

Bước 0 là điểm xuất phát; bước 1 và 2 thuộc trục 1 (sắp code bên trong), bước 3 và 4 thuộc trục 2 (chia hệ thống). Không phải trang nào cũng cần đi hết: phần lớn app dừng ở bước 1 hoặc 2 là đúng. [Mục 8](#choose) nói khi nào leo tiếp.

::: details Câu hỏi thường gặp
- How does an app evolve from code-behind to N-layer, Clean, modules and services?
- Từ code-behind lên microservices thì mỗi bước chữa cái đau gì?
- Does every app need to go all the way to microservices?
- Phần lớn app nên dừng ở bước nào?
:::

## 4. Trục 1: sắp code bên trong một app {#axis-inside}

**Cả ba kiểu ở trục này đều chạy trong một process; chúng chỉ khác nhau ở câu hỏi dùng để xếp code**: theo kỹ thuật (N-layer), theo hướng phụ thuộc (Clean), hay theo tính năng (Vertical slice).

::: details Câu hỏi thường gặp
- How should I organise code inside a single application?
- N-layer, Clean và Vertical slice khác nhau ở điểm nào?
- Are N-layer, Clean and Vertical slice deployment choices?
- Sắp code theo layer hay theo tính năng?
:::

### N-layer và Clean: khác đúng một mũi tên {#n-layer-vs-clean}

**Trong N-layer, phụ thuộc lúc compile đi từ trên xuống: UI biết BLL, BLL biết DAL. Clean đảo đúng mũi tên BLL → DAL**: Application khai báo interface nó cần, Infrastructure cài đặt interface đó. Mọi khác biệt về test và đổi hạ tầng suy ra từ mũi tên này.

<div class="fig">
<svg viewBox="0 0 760 252" role="img" aria-label="Trái N-layer: BLL trỏ xuống DAL, test BLL phải kéo theo DAL và DB. Phải Clean: interface nằm trong Application, Infrastructure trỏ lên để cài đặt, test dùng Fake cắm vào interface, không cần DB">
<text x="180" y="22" font-size="13" font-weight="600" text-anchor="middle" class="badT">N-layer</text>
<text x="560" y="22" font-size="13" font-weight="600" text-anchor="middle" class="okT">Clean</text>
<g font-size="11" text-anchor="middle">
<rect class="box" x="110" y="40" width="140" height="26" rx="4"/><text x="180" y="57">UI</text>
<rect class="box" x="110" y="86" width="140" height="26" rx="4"/><text x="180" y="103">BLL: luật</text>
<rect class="box" x="110" y="132" width="140" height="26" rx="4"/><text x="180" y="149">DAL: DataContext</text>
<rect class="boxBad" x="10" y="86" width="70" height="26" rx="4"/><text x="45" y="103">Test</text>
</g>
<line class="ln" x1="180" y1="66" x2="180" y2="84" marker-end="url(#aaInk)"/>
<line class="lnBad" x1="180" y1="112" x2="180" y2="130" marker-end="url(#aaBad)"/>
<line class="ln" x1="180" y1="158" x2="180" y2="174" marker-end="url(#aaInk)"/>
<path class="boxBad" d="M164 178 L164 194 A16 4 0 0 0 196 194 L196 178 A16 4 0 0 0 164 178 Z"/><ellipse class="boxBad" cx="180" cy="178" rx="16" ry="4"/>
<line class="lnBad" x1="80" y1="99" x2="108" y2="99" marker-end="url(#aaBad)"/>
<text x="180" y="226" font-size="10.5" text-anchor="middle" class="badT">test luật kéo theo DAL và cần DB thật</text>
<line class="lnMuted" x1="370" y1="30" x2="370" y2="240"/>
<g font-size="11" text-anchor="middle">
<rect class="box" x="490" y="40" width="140" height="26" rx="4"/><text x="560" y="57">Endpoints</text>
<rect class="boxOk" x="470" y="86" width="180" height="56" rx="6"/><text x="560" y="104">Application + Domain</text>
<rect class="box dash" x="510" y="114" width="100" height="20" rx="3"/><text x="560" y="128" font-size="10" class="mono">IPlanRepository</text>
<rect class="box" x="490" y="180" width="140" height="26" rx="4"/><text x="560" y="197">Infrastructure: EF</text>
<rect class="boxOk" x="680" y="112" width="70" height="26" rx="4"/><text x="715" y="129">Fake</text>
<rect class="boxOk" x="390" y="100" width="56" height="26" rx="4"/><text x="418" y="117">Test</text>
</g>
<line class="ln" x1="560" y1="66" x2="560" y2="84" marker-end="url(#aaInk)"/>
<line class="lnAcc" x1="560" y1="180" x2="560" y2="136" marker-end="url(#aaAcc)"/><text x="572" y="164" font-size="10" class="accT">implement</text>
<line class="lnOk dash" x1="680" y1="125" x2="612" y2="125" marker-end="url(#aaOk)"/>
<line class="lnOk" x1="446" y1="113" x2="468" y2="113" marker-end="url(#aaOk)"/>
<text x="560" y="232" font-size="10.5" text-anchor="middle" class="okT">test cắm Fake vào interface, không cần DB</text>
</svg>
<p class="fig-caption">Mũi tên đỏ bên trái và mũi tên "implement" bên phải nối cùng hai phần (luật và truy cập DB), nhưng ngược chiều. Tự hỏi: đổi LINQ to SQL sang EF Core thì bên nào phải sửa phần luật?</p>
</div>

Vì Application không còn biết Infrastructure, nên:

- **Chọn Clean khi luật nghiệp vụ là phần đáng giá nhất**: test được luật bằng Fake viết tay, đổi LINQ to SQL sang EF Core chỉ sửa Infrastructure. Trang cấu hình gói có luật cascade và validate giảm giá: đáng.
- **Tránh Clean khi app là CRUD thuần**: không có luật để bảo vệ, nên interface, mapping, DTO chỉ là thêm file cho mỗi cột mới. N-layer, hoặc thậm chí endpoint gọi thẳng `DbContext`, là đủ.
- **Onion và Hexagonal (ports and adapters)** là các biến thể rất gần nhau (khác ở chi tiết như số vòng của Onion, port của Hexagonal), chung một nguyên lý: domain ở giữa, mọi thứ chạm thế giới ngoài (DB, HTTP, queue) là adapter cắm vào interface (port) do lõi định nghĩa. Khi phỏng vấn, nói được "cả ba là một nguyên lý: phụ thuộc chỉ hướng vào trong" là đủ.

Ở PayoutHub, chiều reference `Api → Infrastructure → Core` là đúng mô hình này: `Core` khai báo interface, `Infrastructure` cài đặt, và `Core` không reference project nào. Nguyên lý đứng sau là [DIP](/dotnet/solid-patterns), còn chỗ ghép interface với class cài đặt là <T>composition root</T> trong `Program.cs` ([DI](/aspnet-core/dependency-injection)).

::: details Câu hỏi thường gặp
- What is the difference between Clean architecture and N-layer?
- Clean architecture khác N-layer ở mũi tên nào?
- When should I not use Clean architecture?
- Onion, Hexagonal và Clean có khác nhau không?
- Vì sao Clean giúp test luật mà không cần DB?
:::

### Vertical slice: cắt theo tính năng thay vì theo layer {#vertical-slice}

**Vertical slice gom mọi thứ của một use case (endpoint, handler, query, validate) vào một chỗ, vì thay đổi thường đến theo tính năng chứ không theo layer.** Nguyên tắc gốc của Jimmy Bogard: giảm coupling giữa các slice, tăng coupling bên trong một slice.

<div class="fig">
<svg viewBox="0 0 760 236" role="img" aria-label="Trái: folder theo layer, tính năng Tìm gói chạm cả ba folder Controllers, Services, Repositories. Phải: folder theo tính năng, cùng thay đổi chỉ chạm folder SearchPlans">
<text x="180" y="22" font-size="13" font-weight="600" text-anchor="middle" class="badT">Cắt ngang theo layer</text>
<text x="560" y="22" font-size="13" font-weight="600" text-anchor="middle" class="okT">Cắt dọc theo tính năng</text>
<g font-size="11"><rect class="box" x="30" y="42" width="270" height="34" rx="5"/><text x="44" y="64" class="mono">Controllers/</text><rect class="box" x="30" y="88" width="270" height="34" rx="5"/><text x="44" y="110" class="mono">Services/</text><rect class="box" x="30" y="134" width="270" height="34" rx="5"/><text x="44" y="156" class="mono">Repositories/</text></g>
<line class="lnBad" x1="250" y1="46" x2="250" y2="164"/><circle class="dotBad" cx="250" cy="59" r="5"/><circle class="dotBad" cx="250" cy="105" r="5"/><circle class="dotBad" cx="250" cy="151" r="5"/>
<text x="165" y="196" font-size="10.5" text-anchor="middle">thêm "tìm gói theo tên"</text>
<text x="165" y="216" font-size="10.5" text-anchor="middle" class="badT">sửa 3 folder, mỗi folder đầy file không liên quan</text>
<line class="lnMuted" x1="370" y1="14" x2="370" y2="226"/>
<g font-size="10" text-anchor="middle">
<rect class="box" x="400" y="38" width="98" height="134" rx="5"/><text x="449" y="56" font-weight="600" class="mono">GetPlans/</text>
<rect class="box" x="512" y="38" width="98" height="134" rx="5"/><text x="561" y="56" font-weight="600" class="mono">UpdatePlan/</text>
<rect class="boxOk" x="624" y="38" width="110" height="134" rx="5"/><text x="679" y="56" font-weight="600" class="mono okT">SearchPlans/</text>
<g class="muted"><text x="449" y="84">endpoint</text><text x="449" y="112">handler</text><text x="449" y="140">query</text><text x="561" y="84">endpoint</text><text x="561" y="112">handler</text><text x="561" y="140">validator</text></g>
<text x="679" y="84">endpoint</text><text x="679" y="112">handler</text><text x="679" y="140">query</text>
</g>
<text x="565" y="196" font-size="10.5" text-anchor="middle">cùng thay đổi đó</text>
<text x="565" y="216" font-size="10.5" text-anchor="middle" class="okT">chỉ thêm một folder, không đụng slice khác</text>
</svg>
<p class="fig-caption">Cùng một tính năng mới. Tự hỏi: khi xoá tính năng "tìm gói", bên nào xoá sạch được mà không sợ sót?</p>
</div>

Vì mỗi slice tự quyết cách làm của nó, nên:

- **Chọn khi app có nhiều use case độc lập** và phần lớn là đọc, ghi đơn giản: slice CRUD dùng thẳng `DbContext`, slice có luật thì gọi domain. Không phải ép mọi request qua cùng 4 layer.
- **Tránh khi team chưa quen refactor**: code chung giữa các slice dễ bị copy thay vì rút ra domain. Bogard viết rằng kiểu này giả định team hiểu code smell và refactor, nhận ra lúc một handler làm quá nhiều để dời logic vào domain.
- **Không loại trừ Clean**: slice là cách xếp folder theo trục tính năng, domain thuần vẫn có thể nằm ở giữa. Nhiều codebase dùng slice cho tầng Application và Clean cho phần lõi.

::: details Câu hỏi thường gặp
- What is vertical slice architecture?
- Vertical slice là gì, khác cắt theo layer thế nào?
- When should I choose vertical slice over Clean?
- Vertical slice có dùng chung với Clean được không?
:::

## 5. Trục 2: chia hệ thống thành mấy phần {#axis-deploy}

**Trục này hỏi ranh giới giữa các phần nghiệp vụ (gói, merchant, thanh toán) do ai giữ.** Không ai giữ thì là monolith gọi chéo; compiler giữ thì là modular monolith; mạng giữ thì là microservices.

::: details Câu hỏi thường gặp
- Monolith, modular monolith or microservices: what is the difference?
- Ranh giới giữa các module do ai giữ trong từng kiểu?
- How do I decide how many deployable units a system should have?
- Modular monolith khác monolith thường ở đâu?
:::

### Modular monolith: ranh giới do compiler giữ {#modular-monolith}

**Mỗi module chỉ lộ ra một hợp đồng (interface + DTO trong project `.Contracts`), còn lại là `internal`, nên module khác dùng nhầm phần bên trong là lỗi compile.** Điều kiện: mỗi module là một project (assembly) riêng và không mở `InternalsVisibleTo`; module chỉ là folder trong cùng một project thì `internal` không chặn gì. Vẫn một lần deploy, một process.

<div class="fig">
<svg viewBox="0 0 760 270" role="img" aria-label="Một app chứa hai module Merchants và Plans. Merchants gọi Plans qua cổng Contracts được, gọi thẳng class internal bị lỗi compile. Dưới là một DB với schema riêng cho mỗi module, JOIN sang bảng của module khác bị cấm">
<rect class="boxAcc" x="20" y="20" width="720" height="150" rx="10"/>
<text x="36" y="42" font-size="12" font-weight="600" class="accT">Một app, một deploy · Program.cs chỉ gọi AddPlansModule(), MapPlansEndpoints()</text>
<g font-size="11" text-anchor="middle">
<rect class="box" x="60" y="60" width="230" height="96" rx="8"/><text x="175" y="80" font-weight="600">Merchants</text>
<rect class="box" x="440" y="60" width="270" height="96" rx="8"/><text x="575" y="80" font-weight="600">Plans</text>
<rect class="boxOk" x="404" y="78" width="70" height="28" rx="5"/><text x="439" y="96" font-size="10" class="mono">.Contracts</text>
<rect class="box dash" x="490" y="96" width="200" height="46" rx="5"/><text x="590" y="116" font-size="10" class="muted">internal: entity, service,</text><text x="590" y="130" font-size="10" class="muted">repository, luật</text>
</g>
<line class="lnOk" x1="290" y1="92" x2="400" y2="92" marker-end="url(#aaOk)"/><text x="352" y="84" font-size="10" text-anchor="middle" class="okT">IPlansApi</text>
<path class="lnBad dash" d="M290 134 Q 390 150 486 124" fill="none" marker-end="url(#aaBad)"/><text x="388" y="160" font-size="10" text-anchor="middle" class="badT">✕ lỗi compile</text>
<path class="box" d="M250 196 L250 240 A130 12 0 0 0 510 240 L510 196 A130 12 0 0 0 250 196 Z"/><ellipse class="box" cx="380" cy="196" rx="130" ry="12"/>
<g font-size="10" text-anchor="middle"><rect class="box" x="270" y="214" width="104" height="24" rx="3"/><text x="322" y="230" class="mono">merchants.*</text><rect class="boxOk" x="390" y="214" width="104" height="24" rx="3"/><text x="442" y="230" class="mono">plans.*</text></g>
<line class="lnMuted" x1="200" y1="156" x2="322" y2="212"/>
<line class="lnMuted" x1="575" y1="156" x2="442" y2="212"/>
<path class="lnBad dash" d="M120 156 Q 160 262 404 244" fill="none" marker-end="url(#aaBad)"/><text x="30" y="214" font-size="10" class="badT">✕ JOIN bảng module khác</text>
</svg>
<p class="fig-caption">Hai cách chặn: compiler chặn gọi class <code>internal</code> (khi mỗi module là một project riêng); quy ước (schema riêng, test kiến trúc) chặn đọc bảng của module khác. Tự hỏi: cái nào khó giữ hơn, và vì sao nó quyết định việc tách service sau này?</p>
</div>

Vì ranh giới đã có mà chưa phải trả giá mạng, nên:

- **Chọn khi hệ thống đủ lớn để nhiều người sửa đè lên nhau** ("sửa trang gói làm vỡ trang merchant") nhưng chưa có phần nào cần deploy riêng. Nó cũng là đường kẻ sẵn: tách một module ra service sau này chủ yếu là đổi lời gọi `IPlansApi` thành HTTP hoặc message.
- **Phần khó nhất là dữ liệu**, không phải code: module chỉ đụng bảng của mình, bỏ `JOIN` xuyên module. Schema riêng cho mỗi module là một cách giữ, không phải mục đích.
- **Tránh khi app nhỏ, một người làm**: không ai sửa đè ai, nên `.Contracts` và quy ước dữ liệu chỉ là thủ tục.
- **Bên trong mỗi module chọn kiểu nào ở trục 1 cũng được**: module Plans có luật thì Clean, module Reports chỉ đọc thì slice gọi SQL thẳng.

::: code-group

```csharp [Plans.Contracts/IPlansApi.cs]
namespace Affiliate.Plans.Contracts;

// Thứ duy nhất module khác được thấy: interface và DTO.
public interface IPlansApi
{
    Task<PlanLimitsDto?> GetLimitsAsync(PlanTier tier, CancellationToken ct);
}

public sealed record PlanLimitsDto(PlanTier Tier, int MaxCampaigns, decimal MaxDiscountPercent);

public enum PlanTier { Basic = 100, Pro = 200, Enterprise = 300 }
```

```csharp [Plans/PlansModule.cs]
// Class library muốn dùng IEndpointRouteBuilder cần <FrameworkReference Include="Microsoft.AspNetCore.App" /> trong .csproj.
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Affiliate.Plans.Contracts;

namespace Affiliate.Plans;

public static class PlansModule
{
    public static IServiceCollection AddPlansModule(this IServiceCollection services)
    {
        services.AddScoped<IPlanRepository, EfPlanRepository>(); // internal class
        services.AddScoped<PlanSettingsService>();               // internal class
        services.AddScoped<IPlansApi, PlansApi>();               // internal, lộ qua interface
        return services;
    }

    public static IEndpointRouteBuilder MapPlansEndpoints(this IEndpointRouteBuilder app)
    {
        PlanEndpoints.Map(app); // internal static class, chứa MapGet/MapPut của module
        return app;
    }
}
```

```csharp [Program.cs]
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddPlansModule();     // host không thấy repo, service hay entity của Plans
builder.Services.AddMerchantsModule();

var app = builder.Build();
app.MapPlansEndpoints();
app.MapMerchantsEndpoints();
app.Run();
```

:::

::: details Câu hỏi thường gặp
- What is a modular monolith?
- Modular monolith giữ ranh giới module bằng cách nào?
- Does `internal` still protect a module if it lives in the same project?
- Phần khó nhất của modular monolith là gì?
- When is a modular monolith overkill?
:::

### Microservices: ranh giới do mạng giữ {#microservices}

**Mỗi module thành một process riêng, deploy riêng, DB riêng; so với modular monolith, cái thêm vào là tách deploy, runtime và DB** (tách DB thường là phần khó nhất), và cái giá là mọi lời gọi giữa module thành lời gọi qua mạng. Khi nào đáng và khi nào không đã có ở trang riêng: [ba nấc monolith, modular, microservices](/architecture/microservices#evolution), [khi nào không nên tách](/architecture/microservices#when-not).

Tóm một câu để nối hai trang: tách thẳng từ Bước 2 lên Bước 4, bỏ qua Bước 3, thì ranh giới được vẽ lần đầu trên mạng; vẽ sai sẽ thành <T>distributed monolith</T> ([vì sao modular hoá trước](/architecture/microservices#modularize-first)).

::: details Câu hỏi thường gặp
- What do microservices add compared to a modular monolith?
- Microservices thêm gì và trả giá gì so với modular monolith?
- What happens if you jump straight to microservices without modules?
- Distributed monolith là gì, vì sao bị?
:::

## 6. Gắn vào cả hai trục: CQRS và event-driven {#add-ons}

**CQRS và event-driven không phải "kiến trúc thứ sáu, thứ bảy" mà là pattern gắn vào bất kỳ bước nào ở trên, mỗi cái chữa một cái đau riêng.**

::: details Câu hỏi thường gặp
- Are CQRS and event-driven architectures on their own?
- CQRS và event-driven gắn vào kiến trúc nào được?
- Can I use CQRS inside a monolith?
- Event-driven có bắt buộc microservices không?
:::

### CQRS: đường ghi và đường đọc tách model {#cqrs}

**CQRS tách model dùng để ghi (có luật, validate) khỏi model dùng để đọc (DTO phẳng, query thẳng), vì hai việc này cần hình dạng dữ liệu khác nhau.** Bảng cấu hình gói là ví dụ rõ: màn hình đọc cần một lưới tính năng × gói đã lọc theo tên, còn đường ghi cần entity `Plan` và luật cascade.

```mermaid
flowchart LR
  C["PUT /plans<br/>lệnh ghi"] --> W["Write model<br/>Plan + luật cascade"]
  Q["GET /plans?search=<br/>truy vấn đọc"] --> R["Read model<br/>DTO phẳng, SQL thẳng"]
  W --> DB[("Cùng một DB")]
  R --> DB
  W -. "mức nâng cao, tuỳ chọn" .-> RS[("Read store riêng<br/>có độ trễ")]
  classDef opt fill:#94a3b824,stroke:#94a3b8,stroke-dasharray:4 3
  class RS opt
```

- **Mức cơ bản dùng chung một DB**: chỉ tách code đọc và code ghi, nên không có gì phải đồng bộ. Nhiều người tưởng CQRS bắt buộc hai DB hoặc event sourcing; Microsoft mô tả rõ đó là mức nâng cao.
- **Read store riêng** mới sinh ra độ trễ: đọc có thể chưa thấy thay đổi vừa ghi (<T>eventual consistency</T>). Chỉ đáng khi đọc nhiều gấp bội ghi và cần scale riêng.
- **Tránh khi domain đơn giản, giao diện CRUD**: đọc và ghi cùng một hình dạng thì tách model chỉ là viết hai lần.

::: details Câu hỏi thường gặp
- What is CQRS?
- CQRS có cần hai database không?
- Does CQRS cause eventual consistency?
- Khi nào không nên dùng CQRS?
- CQRS có bắt buộc event sourcing không?
:::

### Event-driven: báo "đã xảy ra", ai cần thì tự làm {#event-driven}

**Module phát một event ("gói Pro vừa đổi giới hạn") và không biết ai nghe; các bên nghe tự phản ứng, nên thêm một bên mới không phải sửa bên phát.**

```mermaid
flowchart LR
  P["Plans<br/>lưu thay đổi"] -- "PlanLimitsChanged" --> B["Kênh event<br/>trong process hoặc broker"]
  B --> M["Merchants<br/>kiểm lại campaign vượt giới hạn"]
  B --> E["Email<br/>báo merchant"]
  B --> S["Search<br/>cập nhật index"]
```

- **Chọn khi việc phụ không cần xong trong cùng request**: email, đồng bộ hệ thống ngoài, cập nhật index. Request lưu xong là trả về, việc phụ làm sau, **với điều kiện** event đi qua broker hoặc hàng đợi nền. Publish trong process thường chạy handler ngay trong request, nên chỉ tách rời code, không tách rời thời gian.
- **Giá là khó theo luồng**: không còn một call stack đọc từ trên xuống, phải dựa vào log và <T k="distributed tracing">tracing</T>. Qua broker thì thêm at-least-once, idempotency, outbox: xem [Messaging](/architecture/messaging).
- **Tránh khi bên phát cần kết quả ngay** ("còn hàng không?"): đó là một câu hỏi, gọi thẳng interface hoặc API.

::: details Câu hỏi thường gặp
- What is event-driven architecture?
- Event-driven giúp thêm bên nghe mà không sửa bên phát thế nào?
- Does an in-process event make work asynchronous?
- Khi nào không nên dùng event mà gọi thẳng?
- Event-driven trả giá gì khi debug?
:::

## 7. Migrate một trang legacy thành module {#migrate-page}

**Xếp mỗi đoạn code vào layer theo thứ nó phụ thuộc, không theo tên method.** Một method `btnSave_Click` thường chứa cả bốn loại, nên phải tách theo từng đoạn.

<div class="fig">
<svg viewBox="0 0 760 236" role="img" aria-label="Các đoạn trong code-behind được xếp theo thứ chúng phụ thuộc: đọc control và trả kết quả vào Endpoints; load, áp luật, save vào Application; luật cascade và validate vào Domain; DataContext và SubmitChanges vào Infrastructure">
<path class="box" d="M30 20 L230 20 L250 40 L250 216 L30 216 Z"/>
<text x="140" y="40" font-size="10.5" text-anchor="middle" class="mono muted">Plans.aspx.cs</text>
<g font-size="10.5"><rect class="boxAcc" x="44" y="54" width="192" height="30" rx="3"/><text x="54" y="73">đọc control, bind grid</text>
<rect class="box" x="44" y="94" width="192" height="30" rx="3"/><text x="54" y="113">load, lặp change, save</text>
<rect class="boxOk" x="44" y="134" width="192" height="30" rx="3"/><text x="54" y="153">luật cascade, validate giảm giá</text>
<rect class="boxBad" x="44" y="174" width="192" height="30" rx="3"/><text x="54" y="193" class="mono">new DataContext(), Submit…</text></g>
<g font-size="10.5" text-anchor="middle" class="muted"><text x="345" y="64">phụ thuộc HTTP</text><text x="345" y="104">điều phối</text><text x="345" y="144">không phụ thuộc gì</text><text x="345" y="184">DB, hệ thống ngoài</text></g>
<line class="lnAcc" x1="238" y1="69" x2="476" y2="69" marker-end="url(#aaAcc)"/>
<line class="ln" x1="238" y1="109" x2="476" y2="109" marker-end="url(#aaInk)"/>
<line class="lnOk" x1="238" y1="149" x2="476" y2="149" marker-end="url(#aaOk)"/>
<line class="lnBad" x1="238" y1="189" x2="476" y2="189" marker-end="url(#aaBad)"/>
<g font-size="11" text-anchor="middle"><rect class="boxAcc" x="482" y="54" width="250" height="30" rx="5"/><text x="607" y="73">Endpoints: route, status code</text>
<rect class="box" x="482" y="94" width="250" height="30" rx="5"/><text x="607" y="113">Application: PlanSettingsService</text>
<rect class="boxOk" x="482" y="134" width="250" height="30" rx="5"/><text x="607" y="153">Domain: TierCascade, Plan</text>
<rect class="boxBad" x="482" y="174" width="250" height="30" rx="5"/><text x="607" y="193">Infrastructure: EF repository</text></g>
</svg>
<p class="fig-caption">Câu hỏi để xếp: "đoạn này cần biết gì để chạy?". Tự hỏi: đoạn nào chuyển sang được mà không phải viết lại, đoạn nào bắt buộc viết lại khi bỏ WebForms?</p>
</div>

Hình trên xếp các đoạn trong code-behind theo thứ chúng phụ thuộc: đọc control và trả kết quả vào Endpoints; load, áp luật, save vào Application; luật cascade và validate vào Domain; `DataContext` và `SubmitChanges` vào Infrastructure.

::: details Câu hỏi thường gặp
- How do you migrate a legacy WebForms page into a module?
- Migrate một trang legacy thì xếp code vào layer theo tiêu chí gì?
- How do I decide which layer a piece of code-behind belongs to?
- Một method `btnSave_Click` chứa mấy loại code?
:::

### Năm bước migrate trang cấu hình gói {#migrate-steps}

**Migrate đi qua năm bước, mỗi bước là một câu hỏi trả lời bằng bằng chứng trong code cũ:**

1. **Khoá hành vi cũ trước khi đụng code.** Viết <T>characterization test</T> cho luật đang chạy (cascade, validate giảm giá), kể cả hành vi trông lạ. Vì luật cũ nằm trong UI, nên cách thực tế là ghi lại bảng ví dụ vào/ra từ trang thật rồi biến thành test cho hàm mới.
2. **Liệt kê và xếp trách nhiệm** theo hình trên. Đoạn nào phụ thuộc HTTP vào Endpoints, điều phối vào Application, luật thuần vào Domain, DB vào Infrastructure.
3. **Đưa luật từ UI lên server.** Luật cascade là luật trên một hàng qua cả ba gói, không thuộc riêng `Plan` nào, nên nó là một hàm thuần ở Domain: nhận trạng thái ba gói, trả trạng thái mới, không I/O. UI vẫn nên khoá checkbox để người dùng thấy luật; server áp lại để dữ liệu luôn đúng.
4. **Vẽ ranh giới module**: module khác cần gì? Chỉ cần đọc giới hạn của gói, nên `.Contracts` lộ đúng `IPlansApi` và DTO, còn lại `internal`.
5. **Chạy song song theo <T>strangler fig</T>.** App mới đứng trước, route của trang này chuyển sang, các trang khác vẫn về app cũ ([chạy song song](/dotnet/framework-vs-core#side-by-side)). Vì hai app **dùng chung DB** trong giai đoạn này, nên schema cũ là hợp đồng: cột cũ lưu tính năng dạng bitmask `bigint` thì giữ nguyên, domain mới dùng kiểu rõ nghĩa (vd `HashSet<Feature>`), việc đổi qua lại nằm ở một `ValueConverter` trong Infrastructure. Kiểu đích là collection nên cần thêm `ValueComparer`: thiếu nó, EF Core không thấy thay đổi khi `Add`/`Remove` trong set và lặng lẽ không lưu.

::: details Câu hỏi thường gặp
- What are the steps to migrate a legacy page safely?
- Vì sao phải viết characterization test trước khi refactor?
- How do old and new apps share a database during a strangler fig migration?
- Cột bitmask cũ thì domain mới đổi kiểu ở đâu?
- Vì sao cần `ValueComparer` khi dùng `ValueConverter` cho collection?
:::

### Bài tập: hàm luật cascade giữa các gói {#tier-cascade-exercise}

**Luật cascade là một hàm thuần ở Domain; hàm luật chỉ cần chữ ký và bảng ví dụ, phần thân là bài tập:**

```csharp
namespace Affiliate.Plans.Domain;

// Hàm thuần. Gói thấp bật thì mọi gói cao hơn phải bật; gói thấp hơn giữ nguyên.
// PlanTier nằm ở Plans.Contracts nên Domain reference Contracts của chính module: chấp nhận được,
// vì Contracts chỉ chứa kiểu dữ liệu, không kéo theo hạ tầng.
internal static class TierCascade
{
    public static IReadOnlyDictionary<PlanTier, bool> Apply(IReadOnlyDictionary<PlanTier, bool> input)
        => throw new NotImplementedException(); // bài tập
}
```

Bảng ví dụ cho thấy: gói thấp nhất đang bật kéo mọi gói cao hơn bật theo, gói thấp hơn giữ nguyên.

| Vào: Basic / Pro / Enterprise | Ra |
|---|---|
| bật / tắt / tắt | bật / bật / bật |
| tắt / bật / tắt | tắt / bật / bật |
| tắt / tắt / bật | tắt / tắt / bật |
| bật / tắt / bật | bật / bật / bật |

Hai bẫy khi viết: duyệt theo thứ tự tăng dần của `PlanTier`, không theo thứ tự trong dictionary (thứ tự phần tử của `Dictionary` không được đảm bảo); và trả dictionary mới, không sửa input.

Trang này là chi tiết của pha "trang lớn tách nghiệp vụ trước khi viết lại" trong [thứ tự các pha migrate](/architecture/legacy-system#phases).

::: details Câu hỏi thường gặp
- How do you implement a tier cascade rule as a pure function?
- Luật cascade gói thấp bật thì gói cao bật viết thế nào?
- Why not rely on Dictionary order when iterating plan tiers?
- Vì sao hàm luật nên trả dictionary mới thay vì sửa input?
:::

## 8. Chọn thế nào: đứng ở nấc thấp có chủ đích {#choose}

**Mỗi nấc chữa một cái đau và tốn một cái giá, nên chỉ leo khi cái đau đã xuất hiện.** "Giữ đơn giản" không sai; nó chỉ cần đi kèm tín hiệu để leo. Tên trong ngành của cách nghĩ này là *evolutionary architecture*: kiến trúc được thiết kế để đổi dần theo nhu cầu.

<div class="fig">
<svg viewBox="0 0 760 270" role="img" aria-label="Thang bốn nấc từ dưới lên: N-layer một app; Clean ở chỗ nhiều luật; modular monolith; tách một service. Giữa các nấc là tín hiệu để leo: test luật cần DB, nhiều người sửa đè nhau, một phần cần deploy hoặc scale riêng">
<g class="ln"><line x1="120" y1="20" x2="120" y2="250"/><line x1="300" y1="20" x2="300" y2="250"/></g>
<g font-size="11.5" text-anchor="middle" font-weight="600">
<rect class="boxOk" x="110" y="214" width="200" height="30" rx="5"/><text x="210" y="234">N-layer, một app</text>
<rect class="box" x="110" y="152" width="200" height="30" rx="5"/><text x="210" y="172">Clean ở module nhiều luật</text>
<rect class="box" x="110" y="90" width="200" height="30" rx="5"/><text x="210" y="110">Modular monolith</text>
<rect class="box" x="110" y="28" width="200" height="30" rx="5"/><text x="210" y="48">Tách một service</text>
</g>
<g font-size="10.5">
<line class="lnAcc" x1="330" y1="212" x2="330" y2="186" marker-end="url(#aaAcc)"/><text x="344" y="196">leo khi: muốn test luật mà phải dựng DB; luật bị copy nhiều chỗ</text>
<line class="lnAcc" x1="330" y1="150" x2="330" y2="124" marker-end="url(#aaAcc)"/><text x="344" y="134">leo khi: nhiều người sửa đè nhau; sửa phần A làm vỡ phần B</text>
<line class="lnAcc" x1="330" y1="88" x2="330" y2="62" marker-end="url(#aaAcc)"/><text x="344" y="72">leo khi: một phần cần deploy riêng hoặc tải khác hẳn</text>
</g>
<text x="20" y="234" font-size="10.5" class="okT">bắt đầu</text>
<text x="344" y="234" font-size="10.5" class="muted">CQRS, event: gắn vào nấc nào cũng được, khi màn đọc hoặc việc phụ cần</text>
</svg>
<p class="fig-caption">Đọc từ dưới lên. Tự hỏi: dự án hiện tại của bạn đang ở nấc nào, và đã có tín hiệu nào để leo chưa?</p>
</div>

Khi phỏng vấn, người hỏi không chấm việc chọn phức tạp; họ chấm việc biết các lựa chọn, biết tín hiệu để chuyển, và lý do. Khung bốn ý để nói (tự điền bằng chuyện thật, không học thuộc câu):

1. Nấc đang đứng và vì sao nó đủ (CRUD, team nhỏ).
2. Tín hiệu sẽ làm mình leo nấc (đọc từ hình trên).
3. Một lần đã leo thật: luật nằm ở UI được đưa vào domain và tách thành module.
4. Nếu được yêu cầu vẽ hệ thống: vẽ bản đầy đủ, rồi chủ động nói lúc đầu sẽ cắt bớt phần nào.

Các con số như "hơn 2 team thì modular" là ước lượng, không phải luật: tín hiệu thật là người phải chờ nhau hoặc sửa đè nhau, đếm team chỉ là cách đoán nhanh.

::: details Câu hỏi thường gặp
- How do you choose an architecture for a new project?
- Khi nào nên leo từ N-layer lên Clean, modular, microservices?
- What signals tell you it is time to change architecture?
- What is evolutionary architecture?
- Phỏng vấn hỏi chọn kiến trúc thì trả lời theo khung nào?
:::

## Câu hỏi phỏng vấn về kiến trúc ứng dụng {#interview}

### Layer và tier khác nhau thế nào? {#layer-vs-tier-q}

::: tip Trả lời nhanh
Layer là ranh giới logic trong code, qua nó là gọi hàm trong process. Tier là ranh giới vật lý, qua nó là đi qua mạng. App 4 layer chạy trên một tier là chuyện bình thường. Xem [mục 2](#layer-vs-tier).
:::

::: details Câu trả lời mẫu (English)
- Layers: logical separation of code by responsibility; crossing one is an in-process call.
- Tiers: physical deployment targets (e.g. web, app and database servers); crossing one is a network call.
- An N-layer app deployed to a single tier is common.
- Adding a tier is an operational decision (scale, security), not a code-organisation one.
:::

::: warning Bẫy & follow-up
- Nói "3-tier" khi ý là UI, BLL, DAL.
- Follow-up: "Tách một layer thành service thì có gì mới?" Lời gọi có thể chậm, lỗi, phải serialize, không còn transaction chung.
:::

::: details Câu hỏi thường gặp
- Layer vs tier: what is the difference?
- Layer và tier khác nhau thế nào?
- Is a 3-layer app the same as a 3-tier app?
- App 4 layer chạy một máy thì có mấy tier?
:::

### Clean architecture khác N-layer ở đâu, khi nào không nên dùng? <Badge type="warning" text="hay bị hỏi" /> {#clean-vs-n-layer}

::: tip Trả lời nhanh
Khác đúng một mũi tên: N-layer thì BLL phụ thuộc DAL; Clean thì Application khai báo interface, Infrastructure cài đặt. Nhờ vậy test luật bằng Fake, đổi DB không sửa luật. Không nên khi app là CRUD thuần, vì interface và mapping không bảo vệ luật nào. Xem [N-layer và Clean](#n-layer-vs-clean).
:::

::: details Câu trả lời mẫu (English)
- N-layer: compile-time dependencies go top-down, so business logic depends on data access and tests need a database.
- Clean (also Onion, Hexagonal): dependencies point inward; the core defines interfaces, infrastructure implements them.
- Benefit: test rules with hand-written fakes; swap data access without touching rules.
- Cost: more interfaces and mapping; not worth it for pure CRUD.
- Real example: a legacy plan-settings page whose cascade rule lived in a checkbox handler; moved into a pure domain function with unit tests.
:::

::: warning Bẫy & follow-up
- Coi Clean là "nhiều project hơn". Số project không quan trọng; hướng mũi tên mới quan trọng.
- Follow-up: "Dùng EF Core thì còn cần repository không?" Xem [DDD: repository với EF Core](/architecture/ddd#repository-with-ef-core).
:::

::: details Câu hỏi thường gặp
- How does Clean architecture differ from N-layer?
- Clean architecture khác N-layer ở đâu?
- When is Clean architecture not worth it?
- Clean có phải chỉ là nhiều project hơn không?
:::

### Vertical slice là gì, chọn nó thay Clean khi nào? {#vertical-slice-q}

::: tip Trả lời nhanh
Gom mọi thứ của một use case vào một folder vì thay đổi đến theo tính năng. Hợp khi nhiều use case độc lập, phần lớn CRUD; mỗi slice tự chọn cách làm. Giá: dễ copy code giữa slice, cần team biết refactor. Không loại trừ Clean. Xem [Vertical slice](#vertical-slice).
:::

::: details Câu trả lời mẫu (English)
- Organise by request or feature instead of technical layer.
- Minimise coupling between slices, maximise coupling inside a slice.
- Each slice picks its own approach: simple ones query the DbContext directly, rich ones call the domain.
- Risk: duplication across slices; the team must notice when logic belongs in the domain.
:::

::: warning Bẫy & follow-up
- Nói vertical slice "thay thế" Clean. Hai cái trả lời hai câu hỏi khác nhau và dùng chung được.
:::

::: details Câu hỏi thường gặp
- What is vertical slice architecture and when would you pick it?
- Vertical slice là gì, chọn khi nào thay Clean?
- Does vertical slice replace Clean architecture?
- Rủi ro của vertical slice là gì?
:::

### Modular monolith là gì, vì sao không lên microservices luôn? <Badge type="warning" text="hay bị hỏi" /> {#modular-monolith-q}

::: tip Trả lời nhanh
Một deploy, nhưng mỗi module chỉ lộ `.Contracts`, còn lại `internal`, và chỉ đụng bảng của mình. Chữa được việc sửa chỗ này vỡ chỗ kia mà chưa trả giá mạng. Lên microservices chỉ khi một phần cần deploy hoặc scale riêng. Xem [Modular monolith](#modular-monolith).
:::

::: details Câu trả lời mẫu (English)
- One deployable, modules with explicit public contracts; internals are `internal`, so the compiler enforces boundaries.
- Hardest part is data: each module owns its tables, no cross-module joins.
- Fixes coupling without network cost: no partial failures, one transaction still possible.
- Clear modules make a later extraction mostly a matter of turning interface calls into HTTP or messages.
- Split into services only when a module needs independent deployment or scaling.
:::

::: warning Bẫy & follow-up
- Follow-up: "Module gọi nhau thế nào?" Gọi interface trong `.Contracts` qua DI, trong process; cần tách rời hơn thì event.
- Follow-up: "Ai giữ ranh giới layer bên trong module?" Compiler không giữ nếu cùng project; dùng test kiến trúc hoặc tách project, xem [Hỏi đáp](#qa-boundaries).
:::

::: details Câu hỏi thường gặp
- What is a modular monolith and why not go straight to microservices?
- Modular monolith là gì?
- How do modules talk to each other in a modular monolith?
- Vì sao không lên microservices luôn?
:::

### CQRS là gì, có cần hai database không? {#cqrs-q}

::: tip Trả lời nhanh
Tách model ghi (luật) khỏi model đọc (DTO phẳng). Không cần hai DB: mức cơ bản dùng chung một DB nên không có gì phải đồng bộ. Read store riêng là mức nâng cao, đổi lấy độ trễ. Không nên với CRUD đơn giản. Xem [CQRS](#cqrs).
:::

::: details Câu trả lời mẫu (English)
- Separate the write model (rules, validation) from the read model (flat DTOs, direct queries).
- Basic form shares one database; no synchronisation needed.
- Advanced form uses separate read stores; reads can be stale (eventual consistency).
- Not worth it for simple CRUD where reads and writes have the same shape.
:::

::: warning Bẫy & follow-up
- Gộp CQRS với event sourcing. Hai pattern riêng; CQRS không cần event sourcing.
:::

::: details Câu hỏi thường gặp
- What is CQRS and does it need two databases?
- CQRS là gì, có cần hai DB không?
- Is CQRS the same as event sourcing?
- Khi nào không nên dùng CQRS?
:::

### Dự án mới bạn chọn kiến trúc nào? {#choose-architecture}

::: tip Trả lời nhanh
Nấc thấp nhất đủ dùng, kèm tín hiệu để leo: N-layer cho CRUD; Clean khi luật cần test không DB; modular khi nhiều người sửa đè nhau; tách service khi một phần cần deploy riêng. Xem [mục 8](#choose).
:::

::: details Câu trả lời mẫu (English)
- Start with the simplest structure that fits, and name the signals that would move me up.
- Two separate axes: how code is organised inside a deployable, and how many deployables.
- Signals: tests need a database for business rules → Clean; people keep breaking each other's code → modules; a part needs its own deploy or scale → service.
- Real story: legacy page with a UI-only rule → domain function + module.
:::

::: warning Bẫy & follow-up
- Chỉ nói "mình thích giữ đơn giản" mà không nêu tín hiệu chuyển: nghe như chưa biết các lựa chọn.
:::

::: details Câu hỏi thường gặp
- Which architecture would you choose for a new project?
- Dự án mới bạn chọn kiến trúc nào?
- What signals would make you move to a more complex architecture?
- Chỉ nói "giữ đơn giản" khi phỏng vấn có đủ không?
:::

### Migrate một trang legacy thế nào? <Badge type="warning" text="câu migration" /> {#migrate-legacy-page}

::: tip Trả lời nhanh
Khoá hành vi bằng characterization test, xếp từng đoạn code theo thứ nó phụ thuộc, đưa luật từ UI lên domain, vẽ ranh giới module bằng `.Contracts`, chạy song song theo strangler fig trên chung DB. Xem [mục 7](#migrate-page).
:::

::: details Câu trả lời mẫu (English)
- Lock current behaviour with characterization tests first.
- Sort code by what it depends on: HTTP, orchestration, pure rules, database.
- Move rules that lived only in the UI to the server, as pure domain functions.
- Expose only a contract to other modules.
- Run side by side behind a proxy; the shared database schema is the contract, convert old formats in infrastructure.
:::

::: warning Bẫy & follow-up
- Follow-up: "Làm sao biết refactor không làm hỏng?" Test hành vi cũ viết trước, xanh trước và sau.
- Follow-up: "Hai app cùng ghi một bảng thì sao?" Mỗi tính năng chỉ một nơi sở hữu tại một thời điểm, xem [Rủi ro chính](/architecture/legacy-system#risks).
:::

::: details Câu hỏi thường gặp
- How would you migrate a legacy page?
- Migrate một trang legacy thế nào?
- How do you know a refactor did not break behaviour?
- Hai app cùng ghi một bảng thì xử lý sao?
:::

## Hỏi đáp {#qa}

**Các câu đào sâu ở đây bàn về ranh giới: nên tách bao nhiêu project cho một module, và ai giữ ranh giới layer bên trong module.**

### Ranh giới module và layer bên trong module {#qa-boundaries}

**Ranh giới giữa các module do `internal` giữ, còn ranh giới layer bên trong một module chỉ được giữ khi tách project hoặc có test kiến trúc.**

::: details Một project cho mỗi module, hay bốn project (Domain, Application, Infrastructure, Api)?
Một project + `.Contracts`: gọn, `internal` đã chặn module khác; nhưng layer **bên trong** module chỉ giữ bằng quy ước. Bốn project: compiler chặn sai hướng phụ thuộc trong module, đổi lại số project nhân bốn theo số module. Hợp khi module lớn và nhiều người cùng sửa. Bắt đầu bằng một project là hợp lý; khi thấy quy ước bị vi phạm lặp lại thì mới tách.
:::

::: details Ai giữ ranh giới layer bên trong một module?
Nếu cùng một project thì không ai: endpoint gọi thẳng repository vẫn compile. Hai cách giữ: tách project (compiler chặn), hoặc thêm test kiến trúc như NetArchTest, fail khi `Domain` reference `Infrastructure`. Test kiến trúc rẻ hơn và chạy trong CI cùng unit test.
:::

::: details Câu hỏi thường gặp
- One project per module or four projects per module?
- Mỗi module nên là một project hay bốn project?
- Who enforces layer boundaries inside a module?
- Test kiến trúc như NetArchTest dùng để làm gì?
:::

## Tự kiểm tra: kiến trúc ứng dụng {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Một app có 4 layer chạy trên một máy chủ web và một máy DB. Nó có mấy tier? Nếu tách Application ra process riêng thì cái gì mới phát sinh?

   ::: details Đáp án
   Bốn layer nằm gọn trong một tier (máy chủ web), máy DB là một tier khác, nên phía server có hai tier (tính cả browser như hình ở mục 2 là ba). Số layer không quyết định số tier. Tách Application ra process riêng thì lời gọi giữa hai bên thành lời gọi qua mạng: chậm hơn, có thể lỗi, phải serialize, không còn transaction chung. Xem [Layer khác tier](#layer-vs-tier).
   :::

2. Đổi LINQ to SQL sang EF Core: trong N-layer phần nào phải sửa, trong Clean phần nào? Vì sao?

   ::: details Đáp án
   Trong N-layer, BLL phụ thuộc DAL lúc compile, nên đổi DAL kéo theo phần luật phải sửa. Trong Clean, Application chỉ biết interface nó tự khai báo, nên chỉ Infrastructure (phần cài đặt interface) phải sửa. Lý do là mũi tên BLL → DAL bị đảo. Xem [N-layer và Clean](#n-layer-vs-clean).
   :::

3. Vì sao luật cascade không đặt làm method của entity `Plan`?

   ::: details Đáp án
   Vì luật cascade là luật trên một hàng qua cả ba gói, không thuộc riêng `Plan` nào. Nên nó là một hàm thuần ở Domain: nhận trạng thái ba gói, trả trạng thái mới, không I/O. Xem [Năm bước migrate](#migrate-steps).
   :::

4. Module Merchants cần biết giới hạn của gói. Nó được thấy gì từ module Plans, và nếu nó `JOIN` thẳng bảng `plans.Plan` thì việc tách service sau này khó hơn ở đâu?

   ::: details Đáp án
   Merchants chỉ thấy `IPlansApi` và DTO trong `Plans.Contracts`, phần còn lại là `internal`. Tách một module ra service chủ yếu là đổi lời gọi `IPlansApi` thành HTTP hoặc message; một câu `JOIN` thẳng bảng của Plans thì không đổi được như vậy, vì khi tách, mỗi service có DB riêng. Vì thế dữ liệu là phần khó nhất của ranh giới. Xem [Modular monolith](#modular-monolith).
   :::

5. CQRS mức cơ bản có gây eventual consistency không? Vì sao?

   ::: details Đáp án
   Không. Mức cơ bản dùng chung một DB, chỉ tách code đọc và code ghi, nên không có gì phải đồng bộ. Độ trễ chỉ sinh ra khi có read store riêng. Xem [CQRS](#cqrs).
   :::

6. Hai app cũ và mới dùng chung DB, cột cũ là bitmask. Vì sao không đổi schema ngay, và việc đổi kiểu nằm ở layer nào?

   ::: details Đáp án
   Trong giai đoạn chạy song song theo strangler fig, hai app dùng chung DB nên schema cũ là hợp đồng: app cũ vẫn đọc cột bitmask. Domain mới dùng kiểu rõ nghĩa (vd `HashSet<Feature>`), việc đổi qua lại nằm ở một `ValueConverter` (kèm `ValueComparer`) trong Infrastructure. Xem [Năm bước migrate](#migrate-steps).
   :::

## Nguồn {#sources}

- Microsoft Learn: [Common web application architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures) (layer vs tier, N-layer, Clean, khi nào monolith là đủ)
- Microsoft Learn: [N-tier architecture style](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/n-tier), [Architecture styles](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/)
- Microsoft Learn: [CQRS pattern](https://learn.microsoft.com/azure/architecture/patterns/cqrs) (mức một DB và mức nhiều store, khi nào không nên)
- Microsoft Learn: [Event-driven architecture style](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven)
- Jimmy Bogard: [Vertical Slice Architecture](https://jimmybogard.com/vertical-slice-architecture/)
- Alistair Cockburn: [Hexagonal architecture](https://alistair.cockburn.us/hexagonal-architecture/) (ports and adapters, ở [N-layer và Clean](#n-layer-vs-clean))
- Martin Fowler: [Strangler Fig Application](https://martinfowler.com/bliki/StranglerFigApplication.html), [MonolithFirst](https://martinfowler.com/bliki/MonolithFirst.html)
- Kamil Grzybek: [Modular Monolith with DDD](https://github.com/kgrzybek/modular-monolith-with-ddd) (mẫu module, schema riêng, test kiến trúc)
- [NetArchTest](https://github.com/BenMorris/NetArchTest)
- Neal Ford, Rebecca Parsons, Patrick Kua: *Building Evolutionary Architectures* (O'Reilly)
- Nhận định (không có nguồn chính thức): các tín hiệu leo nấc ở [mục 8](#choose) và ngưỡng "hơn 2 team" là kinh nghiệm thực hành, không phải quy tắc.
